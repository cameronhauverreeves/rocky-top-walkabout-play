// The finished 21st Mortgage Plaza is an occupied green roof between the Union
// and Haslam. The 2016 bare-earth survey recorded the Phase II excavation.
// The gallery's plaza-facing corner and wall set the edge above the lower court.
const cornerX = 134.84, cornerZ = -307.83;
const wallLength = Math.hypot(14.06, 30.62);
const vx = 14.06 / wallLength, vz = 30.62 / wallLength;
const apronFinish = .15;

function blend(from, to, value) {
  const t = Math.max(0, Math.min(1, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
}

function plazaGrade(u, v) {
  // The lower end meets the gallery threshold. The western walk rises gently
  // to Volunteer Boulevard and the south end drains towards the bridge.
  return 37.24 - v * .002 + (1.64 + .032 * Math.max(0, v)) * blend(71, 111, u);
}

export function mortgagePlazaGround(x, z, survey) {
  if (x < 18 || x > 184 || z < -333 || z > -180) return survey;
  const dx = x - cornerX, dz = z - cornerZ;
  const u = dz * vx - dx * vz, v = dx * vx + dz * vz;
  if (u <= -2 || u >= 122 || v <= -16 || v >= 99) return survey;
  const grade = plazaGrade(u, v);
  const weight = blend(-2, 0, u) * (1 - blend(109, 122, u)) *
    blend(-16, -4, v) * (1 - blend(82, 99, v));
  // Only cut bumps within the public court. Retain the banks outside it.
  const trim = blend(-3, 1, v) * (1 - blend(66, 87, v));
  return survey + (grade - survey) * weight * (grade < survey ? trim : 1);
}

function galleryPosition(x, z) {
  if (x < 129 || x > 152 || z < -311 || z > -273) return;
  const dx = x - cornerX, dz = z - cornerZ;
  return [dz * vx - dx * vz, dx * vx + dz * vz];
}

export function galleryApronFloor(x, z) {
  const p = galleryPosition(x, z);
  if (p && p[0] >= 0 && p[0] <= 4.2 && p[1] >= 0 && p[1] <= wallLength)
    return plazaGrade(...p) + apronFinish;
}

export function gallerySoilCeiling(x, z) {
  const p = galleryPosition(x, z);
  if (!p || p[1] < -.5 || p[1] > wallLength + .5) return Infinity;
  // Tuck the ground triangles behind the drop face so the lower sidewalk
  // stays clear under the gallery. Walkers above use the deck's exact top.
  if (p[0] > -2.65 && p[0] < 2.75) return 29.94;
  return Infinity;
}

export function drawGalleryApron(batch, registerBlock) {
  const point = (u, v, y) => [cornerX - u * vz + v * vx, y, cornerZ + u * vx + v * vz];
  const top = (u, v) => point(u, v, plazaGrade(u, v) + apronFinish);
  registerBlock([cornerX, cornerZ], [148.90, -277.21], .12, 29, plazaGrade(0, 0),
    29, plazaGrade(0, wallLength));
  // A concrete apron caps the roof terrace against the gallery. Its lower
  // face sits behind the gallery's open Fulmer-side ground floor.
  for (let i = 0; i < 12; i++) {
    const a = i * wallLength / 12, b = (i + 1) * wallLength / 12;
    batch.quad('concrete', top(0, a), top(0, b), top(4.2, b), top(4.2, a), '#cbc2af',
      [[0, a / 2.8], [0, b / 2.8], [1.5, b / 2.8], [1.5, a / 2.8]]);
    batch.quad('walls-unionMasonry', point(0, a, 29), point(0, b, 29), top(0, b), top(0, a),
      '#cbbda9', [[a / 2.71, 0], [b / 2.71, 0], [b / 2.71, 7], [a / 2.71, 7]]);
  }
}
