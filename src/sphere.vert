varying vec3 viewPosition, surfaceNormal, direction;
varying float relief, crest;

// A moving ridge follows the surface from one pole to the opposite pole.
float ridge(vec3 p) {
  float latitude = dot(p, vec3(.48, .8, .36));
  float offset = latitude + 1.04 - waveRadius * 1.15;
  return wavePower * exp(-34. * offset * offset);
}

float radiusAt(vec3 p) {
  float t = time * .48;
  vec3 q = p * 3.7;
  float folds = sin(q.x + t) * sin(q.y - t * .83) * cos(q.z + .7);
  float lobes = cos(2. * q.z + .7 * sin(q.y) - t) * sin(q.x + q.y + t);
  float ripples = sin(q.y * 4. + sin(q.x * 2.) + 2. * t) * sin(3.5 * q.z - t);
  // Map local directions to frequency, keeping the field continuous at the seam.
  float level = note(.53 + .33*p.y + .09*p.x + .06*folds);
  float impact = min(hit, 1.25);
  float low = min(sound.x, 1.35);
  float middle = min(sound.y, 1.35);
  float top = min(sound.z, 1.35);
  float r = 1. + .095 * low + .085 * impact;
  r += (.016 + .155 * low + .12 * impact) * folds;
  r += (.008 + .112 * middle) * lobes;
  r += .044 * top * ripples + .068 * level + .089 * ridge(p);
  // Roll off extreme peaks to keep the silhouette clear of the controls.
  return r > 1.18 ? 1.18 + .19*tanh((r-1.18)/.19) : r;
}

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
  direction = p;
  relief = r-1.;
  crest = ridge(p);
  vec4 positionInView = modelViewMatrix * vec4(p*r,1.);
  viewPosition = positionInView.xyz;
  gl_Position = projectionMatrix * positionInView;
}
