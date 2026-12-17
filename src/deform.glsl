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
  float impact = min(hit, 1.25);
  float low = min(sound.x, 1.35);
  float middle = min(sound.y, 1.35);
  float top = min(sound.z, 1.35);
  float detail=1.-.94*softness;
  if (responseMode > .5) {
    // Sample three parts of the spectrum along different axes. Each note
    // keeps its place on the mesh, including across the longitude seam.
    float lowBand = note(.17 + .17*dot(p,vec3(.8,.6,0.)));
    float midBand = note(.53 + .19*dot(p,vec3(-.48,.8,.36)));
    float highBand = note(.86 + .14*dot(p,vec3(.6,0.,-.8)));
    bool flowing = responseMode > 1.5;
    float depth = mode == METAL ? .55 : 1.;
    float body = (flowing ? .103 : .078)*low + (flowing ? .115 : .158)*impact;
    float shape = (flowing ? .007 : .0015) + (flowing ? .11 : .057)*low;
    float movement = shape*folds + .033*lowBand;
    movement += (.046*middle + .057*midBand)*lobes*(1.-.5*softness);
    movement += .036*midBand + .039*highBand*ripples*(.5+.55*top)*detail;
    movement += (flowing ? .083 : .04)*ridge(p)*(1.-.46*softness);
    float offset = deformation*(body + depth*movement);
    return 1. + .34*tanh(offset/.34);
  }
  // Classic maps local directions to a continuously moving frequency.
  float level = note(.53 + .33*p.y + .09*p.x + .06*folds);
  if (mode == METAL) {
    // Larger, rounder waves keep reflections readable on the polished metal.
    return 1. + deformation*(.06*low + .04*impact + (.065+.103*low+.07*impact)*folds
      + (.02+.043*middle)*lobes + .008*top*ripples*detail + .042*ridge(p)*detail);
  }
  float r = 1. + .095 * low + .085 * impact;
  r += (.016 + .155 * low + .12 * impact) * folds;
  r += (.008 + .112 * middle*(1.-.5*softness)) * lobes;
  r += (.044 * top * ripples + .068 * level)*detail + .089 * ridge(p)*(1.-.46*softness);
  r=1.+deformation*(r-1.);
  // Roll off extreme peaks to keep the silhouette clear of the controls.
  return r > 1.18 ? 1.18 + .19*tanh((r-1.18)/.19) : r;
}
