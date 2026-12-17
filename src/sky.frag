uniform float center, size, density;
uniform float atmosphere, skyTime, brightness, swell;
uniform sampler2D noiseMap;
varying vec2 coord;

float hash(vec2 id) {return fract(sin(dot(id,vec2(57.1,173.9)))*43758.54);}

// The bright lower edge of each curtain fades into a broad veil above it.
float curtain(float y, float width) {
  float d = y / width;
  return .19*exp(-.28*abs(d)) + .36*exp(-.5*d*d) +
         .45*exp(-abs(d)*(.98-.68*sign(d)));
}

vec3 aurora(vec2 q, vec3 blue, vec3 violet) {
  float t = skyTime*.16;
  float x = q.x + .15*sin(3.*q.y + t);
  float y = q.y - .38*q.x;
  float fold = sin(7.8*x - t + 1.2*sin(2.7*x + .7*t));
  float sweep = .086*sin(4.6*x + t) + .034*fold;
  float a = curtain(y - sweep + .02, .052 + .029*fold);
  float b = curtain(y + .23 + .11*sin(3.*x - .8*t) - .05*fold, .067);
  float c = curtain(y - .19 - .18*sin(3.8*x + t) - .06*fold, .036);
  float light = .77+.23*cos(5.*x - t + 3.*y);
  violet *= mix(mid,vec3(1.),.36);
  vec3 silk = mix(violet,blue,smoothstep(-1.1,1.1,x + .36*fold));
  return light * (.78*a*silk + .49*b*violet + .37*c*blue);
}

vec4 noiseAt(vec2 p) {
  vec2 f = fract(p);
  vec2 uv = floor(p) + f*f*(3.-2.*f);
  return texture2D(noiseMap,(uv+.5)/256.)-.5;
}

// Rotate the sampling grid at each scale to hide the axes of the texture.
vec4 clouds(vec2 p) {
  vec4 sum = vec4(0.);
  float weight = 1.;
  for(int i=0;i<7;i++) {
    sum += weight*noiseAt(p);
    p = mat2(1.62,1.26,-1.26,1.62)*p+13.7;
    weight *= .58;
  }
  return sum;
}

vec3 nebula(vec2 q, vec3 blue, vec3 violet) {
  float t = skyTime*.031;
  vec2 drift = vec2(sin(t), cos(t*.83));
  vec2 p = q * vec2(2.4,3.2);
  // Warp a second, finer cloud field to form billowing filaments.
  vec4 gas = clouds(p + .34*drift);
  vec4 dust = clouds(p*2.8 + gas.xy*2.6 - .43*drift);
  float arc = q.y + .37*q.x + .47*gas.z + .14*dust.y;
  float bank = exp(-2.6*arc*arc);
  float edge = arc + .26*gas.x + .045*dust.x;
  float scatter = exp(-6.*abs(edge));
  float filament = exp(-52.*abs(edge)) * (.77+.55*gas.w);
  float light = .14 + .52*scatter + .95*filament;
  light *= bank * smoothstep(-.49,.76, .22+gas.y+.64*dust.z);
  vec3 tint = mix(violet,blue,smoothstep(-.68,.68,q.x+.22*gas.w));
  vec3 glow = mix(tint*tint, tint, smoothstep(.15,.68,light));
  return glow * light + .063*tint*bank*(.7+dust.w);
}

void main(){
  vec2 xy = vec2(coord.x*aspect,coord.y-center);
  vec2 p = xy/size;
  float r = length(p);
  vec3 glow = mix(cold,mid,smoothstep(-1.2,1.2,p.x-.3*p.y));
  float d = max(0.,r-1.-sound.x*.13-hit*.13);
  float fog = .5+.5*sin(p.x*2.5-time*.21+sin(p.y*3.+time*.1));
  vec3 col=vec3(.006,.006,.025)+glow*(.095+.045*hit+.055*drive)*exp(-2.55*d);
  col+=glowIntensity*(glow*.11*exp(-d*9.) + mix(mid,cold,fog)*exp(-d*1.35)*(.055+.065*fog+.05*drive));
  col+=hot*.036*drive*exp(-abs(p.y)*1.8-r*.5);

  if (atmosphere > .5 && brightness > 0.) {
    // Anchor the sky to the viewport so a camera pulse won't shake it.
    vec2 q = vec2(coord.x*clamp(aspect,1.,2.),coord.y-center*.5);
    vec3 blue = clamp(cold - .55*cross(vec3(.577),cold),0.,1.);
    vec3 violet = mix(mid,hot,.14);
    vec3 sky = atmosphere < 1.5 ? aurora(q,blue,violet) : nebula(q,blue,violet);
    float fade = 1.-.7*smoothstep(.68,1.12,abs(coord.y));
    float mask = smoothstep(.35,.96,length(q)) * fade;
    col += (1.-col)*(1.-exp(-sky*mask*brightness*(1.+.76*swell)));
  }

  vec2 uv = xy*19.;
  vec2 id = floor(uv);
  float seed = hash(id);
  vec2 offset = vec2(hash(id+4.),hash(id+13.))*.8+.1;
  float star = length(fract(uv)-offset);
  float spark = exp(-star*63.)*step(1.-density*.36, seed);
  col += spark*glow*(.76+.38*sin(time+seed*134.)+sound.z);
  gl_FragColor=vec4(col,1.);
}
