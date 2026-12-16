varying vec3 viewPosition, surfaceNormal, direction;
varying float relief, crest;

varying vec3 barycentric;
void main(){
  vec3 p = normalize(position);
  // Differentiate the displaced surface along two perpendicular tangents.
  vec3 axis = abs(p.y) > .97 ? vec3(1.,0.,0.) : vec3(0.,1.,0.);
  vec3 u = normalize(cross(axis,p)), v = cross(p,u);
  float eps = .006;
  float r = radiusAt(p);
  float du = radiusAt(normalize(p+eps*u)) - radiusAt(normalize(p-eps*u));
  float dv = radiusAt(normalize(p+eps*v)) - radiusAt(normalize(p-eps*v));
  surfaceNormal = normalMatrix * normalize(p - (u*du + v*dv)/(2.*eps*r));
  int corner = gl_VertexID % 3;
  barycentric = corner == 0 ? vec3(1.,0.,0.) : (corner == 1 ? vec3(0.,1.,0.) : vec3(0.,0.,1.));
  direction = p;
  relief = r-1.;
  crest = ridge(p);
  vec4 positionInView = modelViewMatrix * vec4(p*r,1.);
  viewPosition = positionInView.xyz;
  gl_Position = projectionMatrix * positionInView;
}
