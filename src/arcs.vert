// Each ribbon follows a curved path above the same moving surface as the mesh.
varying float across, along, phase;
void main(){
  float id=position.z;
  float s=position.x;
  float spin=id*2.39996 + .15*time;
  float y=(id+.5)/22.*1.9-.95;
  vec3 axis=vec3(cos(spin)*sqrt(1.-y*y),y,sin(spin)*sqrt(1.-y*y));
  vec3 tangent=normalize(cross(axis,vec3(.35,1.,0.)));
  vec3 normal=cross(axis,tangent);
  float t=time*1.22+id*5.1;
  float envelope=sin(3.141593*s);
  float wobble=.068*sin(s*11.+t)+.025*sin(s*37.-t*2.)+.012*sin(s*92.+t);
  float span=.48+.36*sin(id*5.2);
  vec3 p=normalize(axis + tangent*(s-.5)*span + normal*wobble*envelope);
  float height=.12+.08*sin(id*6.7+t*.3)+.07*hit+.06*sound.z;
  vec3 path=p*(radiusAt(p)+envelope*(height+.016*sin(61.*s+t*1.5))-.008);
  vec4 view=modelViewMatrix*vec4(path,1.);
  vec2 side=(normalMatrix*normal).xy;
  view.xy+=normalize(side+vec2(.0001))*position.y*.026*(.48+.52*envelope);
  across=position.y;
  along=s;
  phase=t;
  gl_Position=projectionMatrix*view;
}
