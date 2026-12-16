varying float across, along, phase, power;
void main(){
  float d=abs(across);
  float pulse=.6+.4*cos(phase-along*5.);
  vec3 col=mix(mid,cold,pulse);
  col=col*exp(-d*3.1)+vec3(.75,.91,1.)*exp(-d*10.);
  gl_FragColor=vec4(col,lightning*power*(.56+.52*pulse+.33*sound.z));
}
