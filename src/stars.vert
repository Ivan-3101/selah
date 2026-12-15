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
    screen*=1.+(.04+.18*z)*hit;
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
    float band=note(x);
    float shock=front(r);
    a+=twist(r)+.13*band*spread;
    float radius=r+.12*shock+(.035+.13*s)*band+.2*hit*pow(b,4.);
    vec3 pos = vec3(radius*cos(a),radius*sin(a), (z-.5)*((.12+.16*x)*(.27+b)+band*.37+shock*.34));
    float hue=.42+.31*cos(a-time*.054+1.)+.42*y-.25*r;
    float intensity= .42*(1.-smoothstep(.64,1.54,r));
    if(mode>.5 && mode<1.5) {
      a=x*6.283+time*.13;
      band=note(abs(2.*x-1.));
      shock=front(.56);
      r=haloRadius(a,band)+.27*band*(z-.5)+spread*(.084+.05*sin(a*3.+time));
      pos=vec3(r*cos(a),r*sin(a),.08*sin(a*6.+time)+.1*(b-.5));
      hue=y;
      intensity=.22;
    } else if(mode>1.5) {
      float t=x*4.-2.;
      float d=y*2.-1.;
      band=note(abs(t)*.6);
      shock=front(abs(t));
      float peak=sin(t*3.+d*4.+time);
      float surge=(.19+.34*band+.2*shock)*peak+.1*cos(d*6.-t*2.+time);
      surge+=.1*sound.z*sin(t*15.+time*3.+d*8.);
      pos=vec3(t,surge+z*(.04+.08*band),d);
      hue=y;
      intensity=.39;
    }
    float inclination=mode<.5?1.098:(mode<1.5?.4:.28);
    pos.yz=rot(inclination)*pos.yz;
    screen=rot(mode>1.5?tilt-.34:tilt)*pos.xy*scale;
    screen.y+=.086;
    screen.x/=aspect;
    hue+=.22*band+.24*shock-.22*sound.z;
    color=mix(tint(hue),vec3(1.,.93,1.),.12+s*.44);
    color*=intensity*(.36+1.7*pow(b,3.))*flicker*(1.+.65*sound.z+.8*band+1.6*shock);
    gl_PointSize=(1.15+pow(s,5.)*3.6+.5*sound.y+.55*band+.9*shock)*pixel*(1.+pos.z*.25);
    if(s>.9994){
      flare=1.;
      color*=2.;
      gl_PointSize=22.*pixel;
    }
  }
  gl_Position=vec4(screen,0.,1.);
}
