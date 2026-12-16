// Each of 22 parent ribbons carries two thinner forks. They share one
// attachment function, so the forks stay connected as the parent moves.
varying float across, along, phase, power;
vec3 pathAt(float s, float t, float id, vec3 axis, vec3 tangent, vec3 normal) {
  float envelope=sin(3.141593*s);
  float wobble=.062*sin(s*11.+t)+.024*sin(s*37.-t*2.)+.012*sin(s*92.+t);
  float span=.65+.31*sin(id*5.2);
  vec3 p=normalize(axis+tangent*(s-.5)*span+normal*wobble*envelope);
  float activeArc=.5+.5*sin(id*6.7+t*.3);
  float height=.042+.09*activeArc+lightning*(.07*hit+.16*drive+.04*sound.z)*(.35+.65*activeArc);
  return p*(radiusAt(p)+envelope*(height+.014*sin(61.*s+t*1.5))-.004);
}
void main(){
  float id=mod(position.z,22.);
  float fork=floor(position.z/22.);
  float s=position.x;
  float spin=id*2.39996+.105*time;
  float y=(id+.5)/22.*1.9-.95;
  vec3 axis=vec3(cos(spin)*sqrt(1.-y*y),y,sin(spin)*sqrt(1.-y*y));
  vec3 tangent=normalize(cross(axis,vec3(.35,1.,0.)));
  vec3 normal=cross(axis,tangent);
  float t=time*1.04+id*5.1;
  vec3 path;
  vec3 sideAxis=normal;
  if(fork<.5){
    path=pathAt(s,t,id,axis,tangent,normal);
    power=1.;
  }else{
    float signY=fork<1.5?1.:-1.;
    float root=.48+.165*signY+.058*sin(id+t*.56);
    vec3 start=pathAt(root,t,id,axis,tangent,normal);
    vec3 target=normalize(start+normal*(signY*.22)+tangent*.12);
    vec3 direction=normalize(mix(normalize(start),target,s));
    float wave=sin(3.141593*s);
    direction=normalize(direction+tangent*wave*(.026*sin(s*23.+t)+.008*sin(s*63.-t*3.)));
    float lift=length(start)-radiusAt(normalize(start));
    path=direction*(radiusAt(direction)+lift*(1.-s)+wave*(.04+.05*drive));
    sideAxis=tangent;
    power=(1.-.72*s)*(.54+.26*sin(t+fork));
  }
  vec4 view=modelViewMatrix*vec4(path,1.);
  vec2 side=(normalMatrix*sideAxis).xy;
  view.xy+=normalize(side+vec2(.0001))*position.y*(fork<.5?.029:.017)*(.55+.45*sin(3.141593*s));
  across=position.y;
  along=s;
  phase=t;
  gl_Position=projectionMatrix*view;
}
