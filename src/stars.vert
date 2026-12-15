varying vec3 color;
varying float flare;
void main(){
  float x=position.x, y=position.y, z=position.z;
  float id=float(gl_VertexID);
  float b=fract(153.17*x+23.72*y);
  float s=fract(173.53*z+185.22*y);
  float flicker=.83+.17*sin(9.*x+time*(1.+b*2.));
  vec2 screen;
  flare=0.;
  if(mod(id,10.)==0.) {
    screen=position.xy*2.-1.;
    screen.y+=.007*sin(time*.17+x*5.);
    color=mix(cold,vec3(1.),z)*(.22+.68*b)*flicker;
    gl_PointSize=(1.1+pow(z,6.)*3.)*pixel;
    if(z>.994){
      flare=1.;
      color*=1.9;
      gl_PointSize= (10.+b*19.)*pixel;
    }
  } else {
    float r=.035+pow(x, .74)*1.46;
    float spread=(y+z+b+s-2.);
    float a=mod(id,2.)*3.141593 - 3.55*log(1.+2.7*r) + time*.054;
    a+=spread*(.46+.12*r)+(s<.17?y*6.28:0.);
    vec3 pos = vec3(r*cos(a),r*sin(a), (z-.5)*(.12+.16*x)*(.27+b));
    float hue=.42+.31*cos(a-time*.054+1.)+.42*y-.25*r;
    float intensity= .42*(1.-smoothstep(.64,1.54,r));
    if(mode>.5 && mode<1.5) {
      a=x*6.283+time*.13;
      r=.56+.036*sin(a*8.+time)+spread*(.084+.05*sin(a*3.+time));
      pos=vec3(r*cos(a),r*sin(a),.08*sin(a*6.+time)+.1*(b-.5));
      hue=y;
      intensity=.22;
    } else if(mode>1.5) {
      float t=x*4.-2.;
      float d=y*2.-1.;
      pos=vec3(t,.19*sin(t*3.+d*4.+time)+.1*cos(d*6.-t*2.+time)+z*.04,d);
      hue=y;
      intensity=.39;
    }
    float inclination=mode<.5?1.098:(mode<1.5?.4:.28);
    pos.yz=rot(inclination)*pos.yz;
    screen=rot(mode>1.5?tilt-.34:tilt)*pos.xy*scale;
    screen.y+=.086;
    screen.x/=aspect;
    color=mix(tint(hue),vec3(1.,.93,1.),.12+s*.44);
    color*=intensity*(.36+1.7*pow(b,3.))*flicker*(1.+sound.z*3.);
    gl_PointSize=(1.15+pow(s,5.)*3.6+sound.y)*pixel*(1.+pos.z*.25);
    if(s>.9994){
      flare=1.;
      color*=2.;
      gl_PointSize=22.*pixel;
    }
  }
  gl_Position=vec4(screen,0.,1.);
}
