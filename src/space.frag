varying vec2 coord;
float hash(vec2 p){
  vec3 a = fract(p.xyx*vec3(.1031,.1030,.0973));
  a += dot(a,a.yzx+33.33);
  return fract((a.x+a.y)*a.z);
}
float noise(vec2 p){
  vec2 i=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
             mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
float cloud(vec2 p){
  float sum=0., k=.52;
  for(int i=0;i<7;i++){
    sum+=k*noise(p);
    p=mat2(1.72,1.24,-1.24,1.72)*p+18.;
    k*=.51;
  }
  return sum;
}
void main(){
  vec2 v = vec2(coord.x*aspect,coord.y-.086);
  vec2 p = rot(-tilt)*v/scale;
  vec3 col = vec3(.009,.011,.035);
  float haze = cloud(p*2.+time*.006);
  col += mix(cold,mid,haze)*(.017+.22*pow(haze,3.))*exp(-abs(p.y)*1.6);
  if (mode<.5) {
    vec2 q=p/vec2(1.,.455);
    float r=length(q);
    float a=atan(q.y,q.x)-time*.054;
    float spin=3.55*log(1.+2.7*r);
    vec2 warped=rot(-time*.054+spin)*q;
    float dust=cloud(warped*4.2+4.);
    float grit=cloud(warped*17.+13.*dust);
    float arm=.5+.5*cos(2.*(a+spin)+dust*4.-2.);
    float filaments=pow(arm,2.)+.38*pow(.5+.5*cos(4.*(a+spin)+grit*5.),3.);
    float gas=pow(max(.0,dust*.94+grit*.56-.32),2.2);
    float disk=exp(-r*r*1.33);
    vec3 hue=tint(.42+.32*cos(a+1.)+.38*grit-.27*r);
    col+=hue*disk*(.07+gas*(.55+2.6*filaments))*(1.+sound.y*.75);
    col+=mid*exp(-length(p*vec2(1.5,4.))*2.6)*.39;
    col+=hot*exp(-length(p*vec2(1.,2.))*7.)*(.8+sound.x*.4);
    col+=vec3(1.,.85,.76)*exp(-length(p*vec2(1.,1.65))*18.)*1.45;
    col+=hot*exp(-abs(p.y)*160.-abs(p.x)*4.)*.28;
  } else if(mode<1.5) {
    float r=length(p);
    float d=abs(r-.56-.036*sin(8.*atan(p.y,p.x)+time));
    col+=tint(haze)*(.46*exp(-9.*d)+.085*exp(-r));
  } else {
    col+=tint(haze)*.28*exp(-abs(p.y-.14*sin(p.x*3.+time))*4.);
  }
  col+=.014*(hash(gl_FragCoord.xy)-.5);
  gl_FragColor=vec4(col,1.);
}
