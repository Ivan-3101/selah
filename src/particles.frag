varying vec3 light;
varying float alpha;
void main(){
  vec2 d=gl_PointCoord*2.-1.;
  float r2=dot(d,d);
  float glow=exp(-5.*r2)+.16*exp(-1.8*r2);
  gl_FragColor=vec4(light,alpha*glow);
}
