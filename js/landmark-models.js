import { ayresModel } from './ayres-facade.js';

// Original architectural details are made in local model coordinates, then oriented and
// sized to the mapped building axes by the campus renderer.
export function landmarkModel(THREE, id) {
  if (id === 'ayres') return ayresModel(THREE);
  const scene = new THREE.Group();
  const groups = new Map();
  const colliders = [];
  const colorCache = new Map();
  const groundHeight = () => 0;
  function tint(value) {
    if (!colorCache.has(value)) colorCache.set(value, new THREE.Color(value));
    return colorCache.get(value);
  }

  function group(key) {
    if (!groups.has(key)) groups.set(key, { positions: [], normals: [], colors: [] });
    return groups.get(key);
  }

  const pole = new THREE.Vector3(0, 1, 0);
  const tempObject = new THREE.Object3D();
  const position = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const normalMatrix = new THREE.Matrix3();
  const boxGeometry = new THREE.BoxGeometry(1, 1, 1);
  const globeGeometry = new THREE.IcosahedronGeometry(1, 1);
  const pebbleGeometry = new THREE.IcosahedronGeometry(1, 0);
  const cylinderCache = new Map();
  function model(geometry, x, y, z, color, scale = [1, 1, 1], rotation = [0, 0, 0], key = 'solid') {
    const target = group(key);
    const vertex = geometry.attributes.position;
    const normals = geometry.attributes.normal;
    const index = geometry.index;
    const value = tint(color);
    tempObject.position.set(x, y, z);
    tempObject.rotation.set(...rotation);
    tempObject.scale.set(...scale);
    tempObject.updateMatrix();
    normalMatrix.getNormalMatrix(tempObject.matrix);
    const count = index ? index.count : vertex.count;
    for (let i = 0; i < count; i += 1) {
      const n = index ? index.getX(i) : i;
      position.fromBufferAttribute(vertex, n).applyMatrix4(tempObject.matrix);
      normal.fromBufferAttribute(normals, n).applyNormalMatrix(normalMatrix);
      target.positions.push(position.x, position.y, position.z);
      target.normals.push(normal.x, normal.y, normal.z);
      target.colors.push(value.r, value.g, value.b);
    }
  }

  function box(x, y, z, w, h, d, color, rotate = 0, key = 'solid') {
    model(boxGeometry, x, y, z, color, [w, h, d], [0, rotate, 0], key);
  }

  function globe(x, y, z, w, h, d, color, rotate = 0, detail = true, key = 'solid') {
    model(detail ? globeGeometry : pebbleGeometry, x, y, z, color, [w, h, d], [0.12, rotate, 0.08], key);
  }

  function cylinder(x, y, z, widthBottom, widthTop, height, color, sides = 10, rotation = [0, 0, 0], key = 'solid') {
    const ratio = widthTop / widthBottom;
    const id = `${ratio.toFixed(3)}_${sides}`;
    if (!cylinderCache.has(id)) cylinderCache.set(id, new THREE.CylinderGeometry(ratio, 1, 1, sides));
    model(cylinderCache.get(id), x, y, z, color, [widthBottom, height, widthBottom], rotation, key);
  }

  function join(a, b, start, end, color, sides = 7, key = 'solid') {
    const from = new THREE.Vector3(...a);
    const to = new THREE.Vector3(...b);
    const delta = to.clone().sub(from);
    const middle = from.addScaledVector(delta, 0.5);
    const rotation = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(pole, delta.clone().normalize()));
    cylinder(middle.x, middle.y, middle.z, start, end, delta.length(), color, sides, [rotation.x, rotation.y, rotation.z], key);
  }

  function collision(x, z, w, d) {
    colliders.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 });
  }

  function textSign(text, x, y, z, w, h, opts = {}) {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = Math.max(48, Math.round(1024 * h / w));
    const paint = canvas.getContext('2d');
    if (opts.background) {
      paint.fillStyle = opts.background;
      paint.fillRect(0, 0, canvas.width, canvas.height);
    }
    paint.fillStyle = opts.color || '#ffeed4';
    paint.textAlign = 'center';
    paint.textBaseline = 'middle';
    paint.font = `800 ${Math.floor(canvas.height * 0.56)}px ${opts.serif ? 'Georgia' : 'Arial'}, sans-serif`;
    paint.fillText(text, canvas.width / 2, canvas.height / 2, canvas.width * 0.92);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({
      map: texture, transparent: !opts.background, toneMapped: false, depthWrite: Boolean(opts.background),
    }));
    sign.position.set(x, y, z);
    sign.rotation.y = opts.rotation || 0;
    scene.add(sign);
  }

  function bronzeStatue() {
    const x = -39;
    const z = 25;
    const y = groundHeight(x, z);
    const bronze = '#6e694f';
    const edge = '#858064';
    const flame = '#e38c3e';
    const stone = '#bca588';
    cylinder(x, y + 0.13, z, 3.5, 3.43, 0.32, '#a98e70', 28, [0, Math.PI / 12, 0]);
    cylinder(x, y + 0.33, z, 2.55, 2.50, 0.24, '#c2a88b', 28);
    box(x, y + 0.65, z, 2.4, 0.40, 2.4, stone);
    box(x, y + 1.3, z, 1.77, 1.27, 1.82, '#b6a084');
    box(x, y + 1.955, z, 1.98, 0.19, 1.94, '#d7ba97');
    box(x, y + 1.32, z + 0.928, 1.34, 0.86, 0.058, '#75644d');
    textSign('TORCHBEARER', x, y + 1.4, z + 0.969, 1.23, 0.3);
    const foot = y + 2.05;
    const at = (px, dy, pz) => [x + px, foot + dy, z + pz];
    join(at(-0.29, 0.14, 0.08), at(-0.17, 0.68, -0.03), 0.1, 0.13, bronze);
    join(at(-0.17, 0.68, -0.03), at(-0.15, 1.14, 0), 0.136, 0.17, bronze);
    join(at(0.27, 0.14, -0.19), at(0.2, 0.66, -0.03), 0.095, 0.13, bronze);
    join(at(0.2, 0.66, -0.03), at(0.17, 1.14, 0), 0.13, 0.16, edge);
    globe(...at(-0.278, 0.07, 0.11), 0.138, 0.085, 0.235, bronze);
    globe(...at(0.274, 0.07, -0.14), 0.138, 0.085, 0.235, bronze);
    globe(...at(0, 1.29, 0), 0.32, 0.41, 0.2, bronze, 0.2);
    globe(...at(-0.035, 1.58, 0), 0.39, 0.37, 0.235, edge, 0.2);
    join(at(0, 1.64, 0), at(-0.015, 1.87, 0.025), 0.13, 0.108, bronze);
    globe(...at(-0.015, 1.98, 0.042), 0.16, 0.2, 0.161, edge);
    join(at(-0.32, 1.64, 0), at(-0.61, 1.98, 0.05), 0.135, 0.091, bronze);
    join(at(-0.61, 1.98, 0.05), at(-0.71, 2.37, 0.045), 0.091, 0.073, edge);
    globe(...at(-0.72, 2.39, 0.08), 0.086, 0.112, 0.105, bronze);
    join(at(0.31, 1.62, 0), at(0.48, 1.27, 0.12), 0.13, 0.093, bronze);
    join(at(0.48, 1.27, 0.12), at(0.49, 1.04, 0.27), 0.094, 0.073, edge);
    join(at(-0.74, 2.29, 0.07), at(-0.75, 2.75, 0.075), 0.063, 0.092, bronze);
    cylinder(...at(-0.75, 2.76, 0.075), 0.086, 0.154, 0.17, edge, 7);
    globe(...at(-0.75, 2.93, 0.079), 0.141, 0.20, 0.132, flame);
    globe(...at(-0.71, 3.03, 0.085), 0.078, 0.162, 0.104, '#efba55');
    collision(x, z, 3.15, 3.15);
  }



  if (id === 'torch') bronzeStatue();
  for (const [key, data] of groups) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(data.positions, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(data.normals, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(data.colors, 3));
    const material = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: key === 'water' ? 0.44 : 0.87,
      metalness: key === 'water' ? 0.14 : 0,
      side: key === 'foliage' || key === 'scenery' ? THREE.DoubleSide : THREE.FrontSide,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = `Campus ${key}`;
    mesh.receiveShadow = key !== 'scenery' && key !== 'water';
    mesh.castShadow = key === 'solid' || key === 'trees';
    scene.add(mesh);
  }
  groups.clear();


  boxGeometry.dispose();
  globeGeometry.dispose();
  pebbleGeometry.dispose();
  for (const geometry of cylinderCache.values()) geometry.dispose();
  return { object: scene, colliders };
}
