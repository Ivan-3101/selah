varying float across, along, phase;
void main(){
  float d=abs(across);
  float pulse=.6+.4*cos(phase-along*5.);
  vec3 col=mix(mid,cold,pulse);
  col=col*exp(-d*3.3)+vec3(.75,.91,1.)*exp(-d*10.);
  gl_FragColor=vec4(col,(.65+.66*pulse+.38*sound.z)*(1.-burst));
}
