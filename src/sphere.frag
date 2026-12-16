varying vec3 viewPosition, surfaceNormal, direction;
varying float relief, crest;

float ribbon(float distanceToLine, float width) {
  float x = distanceToLine / width;
  return exp(-x*x);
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
