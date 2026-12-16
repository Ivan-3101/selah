varying vec3 viewPosition, surfaceNormal, direction;
varying float relief, crest;

float ribbon(float distanceToLine, float width) {
  float x = distanceToLine / width;
  return exp(-x*x);
}

varying vec3 barycentric;

// A dark studio with two tall softboxes, ceiling panels and a low horizon.
vec3 studio(vec3 r, float fresnel){
  vec3 metal = vec3(.022,.024,.045);
  float sky = smoothstep(-.04,.1,r.y);
  metal += sky*mix(cold,vec3(1.),.48)*(.06+.53*r.y*r.y);
  metal += mix(mid,hot,.64)*(.25*ribbon(r.y+.19,.12)+.15*ribbon(r.y+.45,.38));
  metal += mix(vec3(1.),cold,.29)*1.6*ribbon(r.y-.085,.064);
  metal += vec3(1.,.94,.87)*2.3*ribbon(r.y-.028,.012);
  float window = dot(r, normalize(vec3(-.98,.33,-.08)));
  float edge = dot(r, normalize(vec3(.8,.14,.5)));
  metal += mix(cold,vec3(1.),.64)*(.8*ribbon(window-.85,.062)+1.6*ribbon(window-.935,.017));
  metal += mid*(1.2*ribbon(edge-.82,.038)+.4*ribbon(edge-.73,.019));
  metal += hot*.72*ribbon(r.y+.58,.035);
  metal += mix(cold,mid,.5)*.46*ribbon(r.y+.7,.115);
  metal += vec3(.75,.84,1.)*1.9*ribbon(r.y+.84,.024);
  metal += 2.8*vec3(.92,.96,1.)*ribbon(r.y-.83,.082);
  metal += (cold+hot)*.42*fresnel;
  return 1.-exp(-metal*1.24);
}

// Surface lightning. A continuous 3D field avoids a seam at the poles.
float veins(vec3 p, float t){
  vec3 q = p*4.2;
  q += .52*sin(q.yzx*1.5+t)+.26*sin(q.zxy*3.6-t*.8);
  q += .105*cos(q.zxy*8.+t)+.048*sin(q.yxz*16.-t*1.6);
  return abs(sin(q.x+t*.7)+sin(q.y+q.z*.54-t*.5)+.65*cos(q.z*1.42+t));
}

void main(){
  vec3 p = normalize(direction);
  vec3 n = normalize(surfaceNormal);
  vec3 eye = normalize(-viewPosition);
  vec3 reflection = reflect(-eye,n);
  float rim = pow(1.-clamp(dot(n,eye),0.,1.), 2.25);
  float t = time*.22;
  float flow = p.y + .23*sin(p.x*3.6 + t + p.z) +
               .14*cos(p.z*5.2 + p.y*3.8 - t) + .055*sin(9.*p.x-6.*p.z+t);
  float bands = flow + relief*.64;
  float tintMix = .5+.5*sin(3.2*bands - t + p.x*1.8);
  vec3 ice = mix(cold, vec3(.16,.96,1.), .72);
  vec3 rose = mix(mid, hot, .38);
  vec3 iridescent = mix(ice,rose,tintMix);
  if(mode == METAL) {
    gl_FragColor = vec4(studio(reflection,rim),1.);
    return;
  }
  if(mode == WIREFRAME) {
    // Non-indexed icosphere vertices give one barycentric coordinate per corner.
    vec3 edge = barycentric / max(fwidth(barycentric),vec3(.00001));
    float d = min(edge.x,min(edge.y,edge.z));
    float line = 1.-smoothstep(.14,.93,d);
    vec3 neon = mix(ice,mid,.5+.5*sin(4.*p.y+time*.43+2.*p.x));
    vec3 glow = neon*(.035 + .47*rim + .23*exp(-d*.95));
    glow += (neon+.19)*line*(.7+crest+sound.z*.46);
    glow += hot*crest*.32;
    gl_FragColor = vec4(1.-exp(-glow*1.45),1.);
    return;
  }
  if(mode == ENERGY) {
    float bolt = min(veins(p,time*.55),veins(p.zxy*1.48,-time*.32+2.)*1.7);
    float pool = .5+.5*sin(4.*p.x+5.*p.y+time*.58);
    vec3 plasma = mix(cold,mid,pool);
    float fire = exp(-bolt*5.)*.65 + (1.-smoothstep(.005,.024+.48*fwidth(bolt),bolt))*1.6;
    vec3 radiance = plasma*(.065+.23*pool+rim*1.6+.35*crest);
    // The central light is seen through the surface. Keep its pulse
    // independent of the user-controlled geometric deformation.
    float radius=length(viewPosition.xy);
    float depth=1.-rim*.48;
    float core=exp(-pow(radius/(.29+.11*sound.x+.064*hit),2.));
    vec3 coreColour=mix(mid,hot,.68);
    radiance += coreColour*core*depth*(.36+1.18*sound.x+.58*hit);
    radiance += mix(plasma,ice,.37)*fire*lightning*(.52+sound.z+.42*pool);
    radiance += plasma*lightning*.19*drive*exp(-bolt*2.);
    radiance += (ice+.2)*rim*rim*1.8 + hot*crest*.34;
    gl_FragColor=vec4(1.-exp(-radiance*1.13),1.);
    return;
  }
  vec3 base = vec3(.009,.006,.035) + cold*vec3(.025,.025,.11);
  vec3 col = base + mid * (.025+.085*tintMix);
  // Broad studio reflections give the moving ridges a sense of volume.
  float key = reflection.y + .32*reflection.x + .14*sin(reflection.z*4.+t);
  float strip = reflection.x - .34*reflection.y + .1*sin(5.*reflection.z);
  col += cold * ribbon(key-.52,.4)*.34;
  col += iridescent * ribbon(key-.6,.115)*.65;
  col += vec3(.92,.96,1.) * ribbon(key-.66,.035)*.62;
  col += rose * ribbon(strip-.73,.21)*.52;
  col += hot * ribbon(strip-.76,.045)*.49;
  col += ice * ribbon(strip+.88,.15)*.69;
  col += mid * ribbon(key+.83,.14)*.62;
  // Narrow contours ride the mesh, with antialiasing at grazing angles.
  float phase = bands*36. + 1.9*sin(p.x*4.7+t) - time*.48;
  float width = max(.035,fwidth(phase));
  float line = abs(fract(phase)-.5);
  float mask = smoothstep(-.86,.65,sin(bands*7.2+p.z*2.-t));
  float thread = (1.-smoothstep(.012,.025+width*.68,line)) *
                 (1.-smoothstep(.26,.75,width));
  col += iridescent * thread * (.14+.83*mask+.44*sound.z);
  col += iridescent * rim * 1.45;
  col += mix(ice,hot,tintMix) * crest * (.34+.42*rim);
  col += hot * max(0.,relief-.06)*.36;
  col += .45 * pow(max(0.,dot(reflection,normalize(vec3(-.35,.7,.6)))),38.);
  gl_FragColor = vec4(1.-exp(-col*1.23),1.);
}
