// One world marker follows the current objective. The route and distance stay
// available on the map while a building or hillside occludes the marker.
export function createChallengeMarker(T, scene) {
  const root = new T.Group();
  root.name = 'Campus activity destination';
  root.visible = false;
  scene.add(root);

  const materials = new Map();
  function paint(color) {
    if (!materials.has(color)) materials.set(color, new T.MeshBasicMaterial({ color }));
    return materials.get(color);
  }
  const cream = '#ffefcb', orange = '#ff902f', green = '#174846', leather = '#854522';
  const boxGeometry = new T.BoxGeometry(1, 1, 1);
  function part(parent, geometry, material, x, y, z) {
    const mesh = new T.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }
  function box(parent, color, x, y, z, width, height, depth) {
    const mesh = part(parent, boxGeometry, paint(color), x, y, z);
    mesh.scale.set(width, height, depth);
    return mesh;
  }
  function flag(parent, x, height) {
    box(parent, green, x, height / 2, 0, .064, height, .064);
    const direction = Math.sign(x) || 1;
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
      box(parent, (i + j) % 2 ? orange : cream, x + direction * (.09 + i * .18), height - .10 - j * .18,
        0, .181, .181, .045);
    }
  }
  const race = new T.Group();
  root.add(race);
  flag(race, -1.76, 1.75);
  flag(race, 1.76, 1.75);

  const marker = new T.Group();
  root.add(marker);
  const halo = part(marker, new T.RingGeometry(.76, .84, 28), paint(orange), 0, .12, 0);
  halo.rotation.x = -Math.PI / 2;

  // A pointed leather football with end stripes and raised lacing. The
  // carried ball is a clone of the pickup, scaled to Davy's arm.
  const football = new T.Group();
  const seam = [
    [-.46,.012],[-.36,.135],[-.32,.17],[-.29,.185],[-.18,.224],[0,.245],
    [.18,.224],[.29,.185],[.32,.17],[.36,.135],[.46,.012],
  ];
  for (let i = 1; i < seam.length; i++) {
    const [lo, r0] = seam[i - 1], [hi, r1] = seam[i];
    const geometry = new T.CylinderGeometry(r1, r0, hi - lo, 12, 1, true);
    part(football, geometry, paint(i === 3 || i === 8 ? cream : leather), 0, (lo + hi) / 2, 0);
  }
  box(football, cream, 0, 0, .243, .022, .26, .015);
  for (let i = -2; i <= 2; i++) box(football, cream, 0, i * .048, .245, .095, .018, .015);
  const pickup = new T.Group();
  football.rotation.z = -1.2;
  pickup.add(football);
  marker.add(pickup);

  const camera = new T.Group();
  box(camera, orange, 0, .02, 0, .75, .45, .26);
  box(camera, green, 0, .03, .15, .73, .23, .045);
  box(camera, green, -.17, .265, 0, .27, .10, .19);
  const lens = new T.CylinderGeometry(.18, .18, .13, 12);
  part(camera, lens, paint(cream), .045, .035, .22).rotation.x = Math.PI / 2;
  const glass = new T.CylinderGeometry(.125, .125, .04, 12);
  part(camera, glass, paint(green), .045, .035, .30).rotation.x = Math.PI / 2;
  const landing = new T.Group();
  flag(landing, 0, 1.62);
  marker.add(camera, landing);

  const carried = football.clone();
  carried.scale.setScalar(.4);
  carried.position.set(.17, .15, .13);
  carried.rotation.set(.68, -.24, -.47);
  carried.visible = false;
  let current = null;
  function update(target, surfaceY, time = 0, reducedMotion = false) {
    if (target !== current) {
      current = target;
      const carrying = target?.marker === 'relay';
      if (carrying && !carried.parent) scene.getObjectByName('Buckskin hunting shirt')?.add(carried);
      carried.visible = carrying;
      root.visible = Boolean(target);
      if (target) {
        race.visible = target.marker === 'race';
        marker.visible = !race.visible;
        camera.visible = target.marker === 'postcard';
        pickup.visible = target.marker === 'ball';
        landing.visible = carrying;
        root.rotation.y = target.heading || 0;
      }
    }
    if (!target || !Number.isFinite(surfaceY)) {
      root.visible = false;
      return;
    }
    root.visible = true;
    root.position.set(target.x, surfaceY, target.z);
    if (camera.visible || pickup.visible) {
      const object = camera.visible ? camera : pickup;
      object.position.y = 1.58 + (reducedMotion ? 0 : .09 * Math.sin(time * 2.1));
      object.rotation.y = reducedMotion ? .6 : time * .8;
    }
  }
  return { update };
}
