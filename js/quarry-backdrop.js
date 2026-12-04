import {regionalHalfSize as half, regionalGroundHeight, regionalRidgeMaterial, regionalInkShader} from './knoxville-ridges.js';
import {groves} from './knoxville-survey.js';
import {quarryBounds, quarryOrigin, groundAt} from './quarry-layout.js';
import {adjacentRoofs, adjacentStreets} from './quarry-neighbors.js';
import {boundsOf, inRing, makePath, nearestOnSegment, SpatialGrid} from './campus-surfaces.js';

// The road survey continues past the bounds of the detailed property imagery.
const survey=boundsOf([...adjacentStreets.flatMap(([,line])=>line), ...adjacentRoofs.flatMap(([,ring])=>ring)]);
export const travelBounds={minX:survey.minX-12,maxX:survey.maxX+12,minZ:survey.minZ-12,maxZ:survey.maxZ+12};
const roads=new SpatialGrid(), roofs=new SpatialGrid();
for(const [width,points] of adjacentStreets)for(const s of makePath({points}).segments){
  const r=width*.55+4;
  roads.add({s,width},Math.min(s.ax,s.bx)-r,Math.min(s.az,s.bz)-r,Math.max(s.ax,s.bx)+r,Math.max(s.az,s.bz)+r);
}
for(const [height,ring] of adjacentRoofs){
  const b=boundsOf(ring); roofs.add({height,ring},b.minX,b.minZ,b.maxX,b.maxZ);
}
export const neighboringRoad=(x,z,pad=0)=>roads.get(x,z).some(({s,width})=>nearestOnSegment(s,x,z).dist<=width*.55+pad);
const neighboringHome=(x,z)=>roofs.get(x,z).find(h=>inRing(x,z,h.ring));

// Contact heights from the same three vertices that draw a road or hillside.
function triangleHeights(){
  const grid=new SpatialGrid(24);
  return {
    add(a,b,c){
      const ux=b[0]-a[0],uz=b[2]-a[2],vx=c[0]-a[0],vz=c[2]-a[2],det=ux*vz-uz*vx;
      if(Math.abs(det)<1e-7)return;
      grid.add({a,ux,uz,vx,vz,det,dy:b[1]-a[1],ey:c[1]-a[1]},
        Math.min(a[0],b[0],c[0]),Math.min(a[2],b[2],c[2]),Math.max(a[0],b[0],c[0]),Math.max(a[2],b[2],c[2]));
    },
    at(x,z){
      let y;
      for(const t of grid.get(x,z)){
        const dx=x-t.a[0],dz=z-t.a[2],u=(dx*t.vz-dz*t.vx)/t.det,v=(dz*t.ux-dx*t.uz)/t.det;
        if(u>=-1e-7 && v>=-1e-7 && u+v<=1.0000001)y=Math.max(y??-Infinity,t.a[1]+t.dy*u+t.ey*v);
      }
      return y;
    }
  };
}

// The regional survey is in metres from the campus origin; Quarry Trail has its own origin.
// Both elevation samplers use 240 m NAVD88 as their vertical zero.
const degrees = Math.PI / 180, meters = 6378137 * degrees;
const campusLat = 35.954, campusLon = -83.930;
const campusScale = Math.cos(campusLat * degrees);
const scaleX = campusScale / Math.cos(quarryOrigin.lat * degrees);
const originX = (quarryOrigin.lon - campusLon) * meters * campusScale;
const originZ = (campusLat - quarryOrigin.lat) * meters;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// Match the property's 2.5 m mesh exactly, including the last partial map cell.
function propertyEdge(lo, hi) {
  const start = lo - 62;
  return [start, start + 2.5 * Math.ceil((hi + 62 - start) / 2.5)];
}
const [west, east] = propertyEdge(quarryBounds.minX, quarryBounds.maxX);
const [north, south] = propertyEdge(quarryBounds.minZ, quarryBounds.maxZ);
const collar = 16;

let regionMap;
function regionalTexture(T) {
  if (!regionMap) {
    regionMap = new T.TextureLoader().load('./assets/knoxville-distance.jpg');
    regionMap.colorSpace = T.SRGBColorSpace;
    regionMap.anisotropy = 4;
  }
  return regionMap;
}

// Fade the unbuilt buffer into the very same survey ink as the outer terrain.
// The playable property's painted lanes, paths and sports surfaces stay fully opaque.
export function blendQuarryTerrainEdge(T, material) {
  const prior = material.onBeforeCompile;
  material.onBeforeCompile = function(shader, renderer) {
    prior.call(this, shader, renderer);
    shader.uniforms.quarryRegion = {value: regionalTexture(T)};
    const vars = 'varying vec2 vBorderMeters; varying float vBorderSlope; varying float vBorderDepth;\n';
    shader.vertexShader = vars + shader.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vBorderMeters=position.xz;
      vBorderSlope=dot(normal.xz,vec2(-.77,-.64));
      vBorderDepth=length(mvPosition.xyz);`);
    shader.fragmentShader = vars + 'uniform sampler2D quarryRegion;\n' + shader.fragmentShader
      .replace('#include <common>', '#include <common>' + regionalInkShader)
      .replace('#include <fog_fragment>', `
        vec2 borderDelta=max(vec2(${quarryBounds.minX}.0, ${quarryBounds.minZ}.0)-vBorderMeters,
                             vBorderMeters-vec2(${quarryBounds.maxX}.0, ${quarryBounds.maxZ}.0));
        float edgeFade=smoothstep(4.0,56.0,length(max(borderDelta,vec2(0.0))));
        if(edgeFade>0.0){
          vec2 location=vec2(${originX.toFixed(7)}, ${originZ.toFixed(7)})+vBorderMeters*vec2(${scaleX.toFixed(9)},1.0);
          vec2 regionUv=vec2(.5)+location*vec2(1.0,-1.0)/${(half * 2).toFixed(1)};
          vec3 regional=regionalInk(texture2D(quarryRegion,regionUv).rgb,vBorderSlope,vBorderDepth);
          gl_FragColor.rgb=mix(gl_FragColor.rgb,linearToOutputTexel(vec4(regional,1.)).rgb,edgeFade);
        }
        #include <fog_fragment>`);
  };
  material.customProgramCacheKey = () => 'quarry-landscape-and-region-v1';
}

function blendedHeight(x, z) {
  const nearX = clamp(x, west, east), nearZ = clamp(z, north, south);
  const t = Math.min(1, Math.hypot(x - nearX, z - nearZ) / 100);
  const h = regionalGroundHeight(originX + x * scaleX, originZ + z);
  const blend = t * t * (3 - 2 * t);
  return t === 1 ? h : (1 - blend) * groundAt(nearX, nearZ) + blend * h;
}

function gridAxis(lo, hi, start, end) {
  const axis = [start];
  function append(to, gap) {
    const from = axis.at(-1), count = Math.ceil((to - from) / gap);
    for (let i = 1; i <= count; i++) axis.push(i === count ? to : from + (to - from) * i / count);
  }
  append(lo - 1350, 100);
  append(lo - 280, 42);
  append(lo, 15);
  append(hi, 24);
  append(hi + 280, 15);
  append(hi + 1350, 42);
  append(end, 100);
  return axis;
}

function interval(axis, value) {
  let lo = 0, hi = axis.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (axis[mid] <= value) lo = mid;
    else hi = mid;
  }
  return lo;
}

function addRidges(T, scene) {
  const x0 = west - collar, x1 = east + collar, z0 = north - collar, z1 = south + collar;
  const xs = gridAxis(x0, x1, (-half - originX) / scaleX, (half - originX) / scaleX);
  const zs = gridAxis(z0, z1, -half - originZ, half - originZ);
  const positions = [], uvs = [], indices = [];
  function vertex(x, z) {
    positions.push(x, blendedHeight(x, z), z);
    uvs.push(.5 + (originX + x * scaleX) / (2 * half), .5 - (originZ + z) / (2 * half));
    return positions.length / 3 - 1;
  }
  const cols = xs.length;
  for (const z of zs) for (const x of xs) vertex(x, z);
  for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < cols - 1; i++) {
    if (zs[j] >= z0 && zs[j] < z1 && xs[i] >= x0 && xs[i] < x1) continue;
    const a = j * cols + i, b = a + cols;
    indices.push(a, b, a + 1, a + 1, b, b + 1);
  }

  // Stitch each fine property-edge vertex into the coarser regional mesh. This leaves
  // no T-junctions, overlapping ground surfaces or vertical skirts over the ridgeline.
  const collarStart=indices.length,collarHeights=triangleHeights();
  const corners = [[west, north], [east, north], [east, south], [west, south]];
  const sides = [
    xs.filter(x => x >= x0 && x <= x1).map(x => [x, z0]),
    zs.filter(z => z >= z0 && z <= z1).map(z => [x1, z]),
    xs.filter(x => x >= x0 && x <= x1).reverse().map(x => [x, z1]),
    zs.filter(z => z >= z0 && z <= z1).reverse().map(z => [x0, z]),
  ];
  for (let side = 0; side < 4; side++) {
    const [ax, az] = corners[side], [bx, bz] = corners[(side + 1) % 4];
    const n = Math.round(Math.hypot(bx - ax, bz - az) / 2.5);
    const inner = Array.from({length: n + 1}, (_, i) => vertex(ax + (bx - ax) * i / n, az + (bz - az) * i / n));
    const outer = sides[side].map(([x, z]) => zs.indexOf(z) * cols + xs.indexOf(x));
    const m = outer.length - 1;
    let i = 0, j = 0;
    while (i < n || j < m) {
      if (i < n && (j === m || (i + 1) * m <= (j + 1) * n)) {
        indices.push(inner[i], inner[i + 1], outer[j]);
        i++;
      } else {
        indices.push(inner[i], outer[j + 1], outer[j]);
        j++;
      }
    }
  }
  for(let i=collarStart;i<indices.length;i+=3){
    const vertices=indices.slice(i,i+3).map(k=>positions.slice(3*k,3*k+3));
    collarHeights.add(...vertices);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const mesh = new T.Mesh(geometry, regionalRidgeMaterial(T, regionalTexture(T)));
  mesh.name = 'Surveyed ridges surrounding Quarry Trail';
  scene.add(mesh);

  // Road ribbons and the adjacent houses sit on the same triangles as the rendered hills.
  return (x, z) => {
    if (x > x0 && x < x1 && z > z0 && z < z1) return collarHeights.at(x,z)??blendedHeight(x,z);
    const i = interval(xs, x), j = interval(zs, z), k = 3 * (j * cols + i) + 1;
    const u = (x - xs[i]) / (xs[i + 1] - xs[i]), v = (z - zs[j]) / (zs[j + 1] - zs[j]);
    const a = positions[k], b = positions[k + 3], c = positions[k + cols * 3], d = positions[k + cols * 3 + 3];
    return u + v <= 1 ? a + u * (b - a) + v * (c - a) : d + (1 - v) * (b - d) + (1 - u) * (c - d);
  };
}

function addNeighbors(T, scene, height) {
  const positions = [], colors = [], ink = new T.Color();
  const roadsY=triangleHeights(),roofsY=triangleHeights();
  function face(a, b, c, color) {
    positions.push(...a, ...b, ...c);
    ink.set(color);
    for (let i = 0; i < 3; i++) colors.push(ink.r, ink.g, ink.b);
  }
  for (const [width, line] of adjacentStreets) {
    const samples = [];
    for (let i = 1; i < line.length; i++) {
      const [ax, az] = line[i - 1], [bx, bz] = line[i];
      const steps = Math.ceil(Math.hypot(bx - ax, bz - az) / 4.2);
      for (let j = 0; j < steps; j++) samples.push([ax + (bx - ax) * j / steps, az + (bz - az) * j / steps]);
    }
    samples.push(line.at(-1));
    let last;
    for (let i = 0; i < samples.length; i++) {
      const [x, z] = samples[i], a = samples[Math.max(0, i - 1)], b = samples[Math.min(samples.length - 1, i + 1)];
      const dx = b[0] - a[0], dz = b[1] - a[1], d = Math.hypot(dx, dz) || 1;
      const ribbon = [-.55, -.47, .47, .55].map(f => {
        const xx = x - width * f * dz / d, zz = z + width * f * dx / d;
        return [xx, height(xx, zz) + .17, zz];
      });
      if (last) for (let k = 0; k < 3; k++) {
        const col = k === 1 ? '#68716b' : '#aaa789';
        face(last[k], ribbon[k], ribbon[k + 1], col);
        face(last[k], ribbon[k + 1], last[k + 1], col);
        roadsY.add(last[k],ribbon[k],ribbon[k+1]);
        roadsY.add(last[k],ribbon[k+1],last[k+1]);
      }
      last = ribbon;
    }
  }
  const walls = ['#b4ac87', '#b89472', '#a79c7c', '#9a8f78'];
  const roofs = ['#6c7570', '#777b6e', '#726e64'];
  adjacentRoofs.forEach(([h, ring], i) => {
    const floor = Math.min(...ring.map(([x, z]) => height(x, z)));
    const base = ring.map(([x, z]) => [x, floor - 1.4, z]);
    const eaves = Math.max(floor + h, ...ring.map(([x, z]) => height(x, z) + 2.4));
    const e = ring.map(([x, z]) => [x, eaves, z]);
    for (let j = 0; j < 4; j++) {
      const k = (j + 1) % 4;
      face(base[j], base[k], e[k], walls[i % 4]); face(base[j], e[k], e[j], walls[i % 4]);
    }
    const ridge = (a, b) => [(e[a][0] + e[b][0]) / 2, e[a][1] + (h > 6 ? 2.7 : 1.65), (e[a][2] + e[b][2]) / 2];
    const p = ridge(0, 3), q = ridge(1, 2), color = roofs[i % 3];
    face(e[0], e[3], p, walls[i % 4]); face(e[1], q, e[2], walls[i % 4]);
    face(e[0], p, q, color); face(e[0], q, e[1], color);
    face(e[2], q, p, color); face(e[2], p, e[3], color);
    for(const tri of [[e[0],p,q],[e[0],q,e[1]],[e[2],q,p],[e[2],p,e[3]]])roofsY.add(...tri);
  });
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  const mesh = new T.Mesh(g, new T.MeshLambertMaterial({vertexColors: true, side: T.DoubleSide}));
  mesh.name = 'Neighboring homes and connecting roads';
  mesh.userData.cameraObstacle=true;
  scene.add(mesh);
  return {roadY:roadsY.at,roofY:roofsY.at};
}

function addWoodland(T, scene, height) {
  const sites = [];
  for (const [rx, rz] of groves) {
    const x = (rx - originX) / scaleX, z = rz - originZ;
    const distance = Math.hypot(x, z);
    if (distance > 1700 || (x > west + 7 && x < east - 7 && z > north + 7 && z < south - 7)) continue;
    const density = 1 - .82 * clamp((distance - 500) / 850, 0, 1);
    const hash = Math.imul(rx, 73856093) ^ Math.imul(rz, 19349663);
    if ((hash >>> 0) / 4294967296 > density || neighboringRoad(x,z,4) || neighboringHome(x,z)) continue;
    sites.push([x, z]);
  }
  const mesh = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), new T.MeshLambertMaterial({flatShading: true}), sites.length);
  const stamp = new T.Object3D(), color = new T.Color(), palette = ['#708251', '#968252', '#667d53', '#a38b54'];
  sites.forEach(([x, z], i) => {
    const size = 5.8 + ((i * 349) % 37) / 6;
    stamp.position.set(x, height(x, z) + size * .69, z);
    stamp.scale.set(size * .79, size * .66, size * .89);
    stamp.rotation.y = i * 2.39996;
    stamp.updateMatrix();
    mesh.setMatrixAt(i, stamp.matrix); mesh.setColorAt(i, color.set(palette[i % 4]));
  });
  mesh.name = 'Wooded ridges toward the river';
  mesh.computeBoundingSphere();
  scene.add(mesh);
}

export function addQuarryBackdrop(T, scene) {
  const height = addRidges(T, scene);
  const {roadY,roofY}=addNeighbors(T, scene, height);
  addWoodland(T, scene, height);
  return {height,roadY,roofY,blocked:(x,z)=>Boolean(neighboringHome(x,z))};
}
