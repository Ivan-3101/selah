attribute vec3 seed;
varying vec3 light;
varying float alpha;
void main(){
  vec3 p = normalize(position);
  float radius = radiusAt(p);
  float pulse = mode==2. ? scatter : 0.;
  float amount = burst*(.31+1.32*seed.y) + pulse*(.07+.62*pow(seed.x,3.));
  vec3 tangent = cross(p,vec3(.4,.8,-.45));
  vec3 point = p*(radius+amount+.035*(seed.z-.5));
  point += amount*(seed.x-.5)*tangent;
  vec4 view = modelViewMatrix*vec4(point,1.);
  float depth = clamp(4.4/-view.z,.52,1.9);
  float facing = dot(normalMatrix*p,normalize(-view.xyz));
  float limb = pow(1.-abs(facing),2.);
  float hue = .5+.5*sin(p.x*4.+p.y*2.6+.75*time);
  light = mix(mix(cold,vec3(.24,.94,1.),.68),mid,hue);
  light = mix(light,hot,.44*seed.z+.33*burst);
  float sparkle = pow(seed.z,6.);
  float brightness = .74+limb*.66+facing*.32+sparkle*.68;
  light *= brightness*(.84+.16*sin(seed.y*40.+time*2.));
  alpha = (mode==2. ? 1. : smoothstep(.015,.44,burst))*(.58+seed.y*.42);
  gl_PointSize = pixel*depth*(1.85+2.7*sparkle+sound.z*.5+burst*1.2);
  gl_Position = projectionMatrix*view;
}
