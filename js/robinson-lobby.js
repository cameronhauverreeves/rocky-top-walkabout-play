import {ROBINSON_LOBBY, ROBINSON_PASSAGE, robinsonFloor, robinsonLocal, robinsonPoint} from './robinson-layout.js';
import {addRobinsonPassage} from './robinson-passage.js';

const name = 'Noah Cartwright';
const tribute = 'Best RA in UT history';
export const ROBINSON_DEDICATION = name + ' - ' + tribute;

function canvasTexture(T, width, height, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext('2d'), width, height);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

function paintPlaque(ctx, w, h) {
  ctx.fillStyle = '#173b3c';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#c89c66';
  ctx.lineWidth = 3;
  ctx.strokeRect(16, 16, w - 32, h - 32);
  // The restrained Tennessee-orange inlay is part of the physical plaque.
  ctx.fillStyle = '#ec9149';
  ctx.fillRect(w / 2 - 25, 36, 50, 5);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff0d6';
  ctx.font = 'bold 98px Georgia, serif';
  ctx.fillText(name, w / 2, 141, w - 90);
  ctx.fillStyle = '#f4dcb6';
  ctx.font = '600 55px system-ui, sans-serif';
  ctx.fillText('- ' + tribute, w / 2, 220, w - 100);
}

function paintMountainPrint(ctx, w, h) {
  // A small screen-print of the Smokies hangs over the visitor bench.
  ctx.fillStyle = '#ecc591';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#dc7950';
  ctx.beginPath(); ctx.arc(.72 * w, .29 * h, .155 * h, 0, Math.PI * 2); ctx.fill();
  const ridge = (color, points) => {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.moveTo(0, h);
    for (const [x, y] of points) ctx.lineTo(w * x, h * y);
    ctx.lineTo(w, h); ctx.closePath(); ctx.fill();
  };
  ridge('#a5aca1', [[0,.46],[.10,.51],[.20,.40],[.25,.42],[.34,.33],[.42,.43],[.52,.37],[.60,.47],[.72,.36],[.76,.39],[.87,.28],[1,.44]]);
  ridge('#7a9291', [[0,.59],[.12,.51],[.21,.61],[.33,.53],[.40,.49],[.47,.52],[.57,.42],[.66,.49],[.74,.61],[.82,.55],[.88,.50],[1,.65]]);
  ridge('#426a6b', [[0,.59],[.06,.62],[.10,.57],[.17,.67],[.24,.66],[.35,.78],[.47,.64],[.57,.70],[.67,.62],[.78,.67],[.89,.49],[1,.46]]);
  ridge('#28514d', [[0,.65],[.08,.70],[.16,.66],[.26,.75],[.40,.82],[.49,.81],[.58,.86],[.72,.73],[.82,.62],[.89,.67],[1,.60]]);
  for (const x of [.02,.06,.11,.14,.18,.84,.87,.93,.98]) {
    const size = (1.2 + Math.sin(x * 71) * .45) * .19 * h;
    const base = (.83 + Math.sin(x * 21) * .055) * h;
    ctx.fillStyle = '#264d49';
    for (let i = 0; i < 3; i++) {
      const y = base - size + i * .20 * size;
      const radius = size * (.11 + .043 * i);
      ctx.beginPath(); ctx.moveTo(w*x, y);
      ctx.lineTo(w*x + radius, y + .51 * size); ctx.lineTo(w*x - radius, y + .51 * size);
      ctx.closePath(); ctx.fill();
    }
  }
}

function paintTerrazzo(ctx, w, h) {
  ctx.fillStyle = '#cfc7b1'; ctx.fillRect(0, 0, w, h);
  let seed = 30137;
  function random() { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; }
  const chips = ['#c4bba6','#d8d2be','#bfbaa9','#dcd3bc','#cbc0aa'];
  for (let i = 0; i < 850; i++) {
    const x = random()*w, y = random()*h, r = 1 + 2.2*random();
    ctx.fillStyle = chips[i % chips.length];
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + r, y - .3*r);
    ctx.lineTo(x + .7*r, y + .8*r); ctx.lineTo(x - .2*r, y + r); ctx.fill();
  }
  ctx.fillStyle = '#a8a18e'; ctx.fillRect(0, 0, 2, h); ctx.fillRect(0, 0, w, 2);
}

export function addRobinsonLobby(T, scene, groundAt) {
  const {width, depth, height} = ROBINSON_LOBBY;
  const half = width / 2;
  const floor = robinsonFloor(groundAt);
  const [ox, oz] = robinsonPoint(0, 0);
  const [ix, iz] = robinsonPoint(0, 1);
  const yaw = Math.atan2(ix - ox, iz - oz);
  // A proper rotation keeps all lettering readable for either footprint winding.
  const [ux, uz] = robinsonPoint(1, 0);
  const xSign = Math.sign((ux - ox) * Math.cos(yaw) - (uz - oz) * Math.sin(yaw));
  function world(x, y, v) {
    const [wx, wz] = robinsonPoint(x * xSign, v);
    return {x: wx, y: floor + y, z: wz};
  }
  const room = new T.Group();
  room.name = 'Robinson Hall public reception';
  room.position.set(ox, floor, oz); room.rotation.y = yaw;
  scene.add(room);

  const solidMaterial = new T.MeshLambertMaterial({emissive:0x403b31, emissiveIntensity:.45});
  const cube = new T.BoxGeometry(1, 1, 1);
  const trim = [], obstacles = [], furniture = [];
  function box(x, y, z, w, h, d, ink, obstacle=false) {
    (obstacle ? obstacles : trim).push({x,y,z,w,h,d,ink});
  }
  function furnitureBase(x, y, z, w, h, d, ink, top=Infinity) {
    box(x, y, z, w, h, d, ink, true);
    furniture.push({x,z,top,halfWidth:w/2,halfDepth:d/2});
  }
  function face(x, y, z, w, h, rotation, map, title) {
    const mesh = new T.Mesh(new T.PlaneGeometry(w,h), new T.MeshBasicMaterial({map, toneMapped:false}));
    mesh.position.set(x,y,z); mesh.rotation.y = rotation; mesh.name = title; room.add(mesh);
    return mesh;
  }
  const cream = '#e5d9bb', darkWood = '#674a36', oak = '#b38356', metal = '#334742';
  // The masonry has its own front face. Recess the partition ends inside that skin.
  const inset = .09, wallDepth = depth-inset, wallCenter = inset+wallDepth/2;
  for (const side of [-1,1]) {
    box(side*(half+.055),height/2,wallCenter,.11,height,wallDepth,cream,true);
    box(side*(half-.014),.077,wallCenter,.028,.154,wallDepth,'#9e8a70');
  }
  const join = ROBINSON_PASSAGE.openEdges[0], polygon = ROBINSON_PASSAGE.polygon;
  const [leftJamb,rightJamb] = [polygon[join][0]*xSign,polygon[(join+1)%polygon.length][0]*xSign].sort((a,b)=>a-b);
  const openingX = (leftJamb+rightJamb)/2, openingW = rightJamb-leftJamb, openingH = 2.52;
  for (const [x1,x2] of [[-half-.11,leftJamb],[rightJamb,half+.11]]) {
    box((x1+x2)/2,height/2,depth+.065,x2-x1,height,.13,cream,true);
  }
  box(openingX,(height+openingH)/2,depth+.065,openingW,height-openingH,.13,cream,true);
  for (const j of [leftJamb-.025,rightJamb+.025]) box(j,openingH/2,depth+.066,.05,openingH,.16,darkWood);
  box(openingX,openingH+.03,depth+.066,openingW+.10,.06,.16,darkWood);
  const deskMarker = canvasTexture(T,384,80,(ctx,w,h)=>{
    ctx.fillStyle='#214444'; ctx.fillRect(0,0,w,h);
    ctx.font='bold 54px system-ui, sans-serif'; ctx.textAlign='center'; ctx.fillStyle='#fff0d6';
    ctx.fillText('Front desk',w/2,h*.73);
  });
  face(openingX,openingH+.18,depth+.14,.94,.20,0,deskMarker,'Front desk wayfinding');
  box(0,height+.05,wallCenter+.03,width+.22,.10,wallDepth+.06,'#e4d7b6',true);

  const stone = canvasTexture(T, 256, 256, paintTerrazzo);
  stone.wrapS = stone.wrapT = T.RepeatWrapping;
  stone.repeat.set(width/.95,depth/.95);
  const tile = new T.Mesh(new T.PlaneGeometry(width,depth),
    new T.MeshLambertMaterial({map:stone, emissive:0x473e31, emissiveIntensity:.41}));
  tile.name = 'Terrazzo reception floor';
  tile.userData.cameraFloor = true;
  tile.rotation.x = -Math.PI/2; tile.position.set(0,.014,depth/2); room.add(tile);
  addRobinsonPassage(T,room,groundAt,floor,xSign,tile.material);
  box(0,.022,.99,2.07,.013,1.25,'#475750');
  for (let i=0; i<22; i++) box(0,.031,.42+.054*i,1.96,.006,.012,'#596659');

  // A built-in welcome desk with an accessible lower end counter and a recessed toe kick.
  const deskZ = depth - 2.18, deskX = -.74, mainWidth = 3.04, lowWidth = 1.02;
  const lowX = deskX+mainWidth/2+lowWidth/2;
  for (const [x,w,h] of [[deskX,mainWidth,1.00],[lowX,lowWidth,.76]]) {
    box(x,.055,deskZ,w-.12,.11,.70,darkWood);
    furnitureBase(x,(h+.10)/2,deskZ,w,h-.10,.84,oak);
    box(x,h+.036,deskZ,w+.055,.072,.98,'#f3e3c4',true);
    for (let j=0; j<Math.floor((w-.16)/.102); j++) {
      box(x-w/2+.11+j*.102,(h+.10)/2,deskZ-.429,.026,h-.15,.025,'#8b6648');
    }
  }
  // The inside aisle behind the counter remains usable.
  box(lowX,.874,deskZ+.19,.38,.033,.21,'#38413c');
  box(lowX,.978,deskZ+.21,.065,.18,.065,'#53615b');
  box(lowX,1.165,deskZ+.18,.54,.32,.041,'#36413f');
  box(lowX,1.165,deskZ+.205,.48,.25,.008,'#718784');
  box(deskX-.99,1.09,deskZ-.10,.31,.036,.23,'#c38757');
  box(deskX-.99,1.115,deskZ-.10,.28,.014,.205,'#f2e4cc');

  // Timber battens frame the check-in alcove, keeping the wall directly behind the name quiet.
  const plaqueX = -.70, plaqueY = Math.min(height-.78,2.30);
  const plaqueW = 3.54, plaqueH = .92, plaqueZ = depth - .221;
  const panelStart = -half+.15, panelEnd = leftJamb-.10;
  box((panelStart+panelEnd)/2,height/2,depth-.047,panelEnd-panelStart,height-.12,.084,'#9a7150');
  for (let x = panelStart+.064; x < panelEnd-.025; x+=.145) {
    box(x,height/2,depth-.100,.066,height-.15,.040,'#b58a63');
  }
  box(plaqueX,plaqueY,depth-.137,plaqueW+.11,plaqueH+.11,.062,darkWood);
  box(plaqueX,plaqueY,depth-.186,plaqueW+.035,plaqueH+.035,.057,'#bd9863');
  face(plaqueX,plaqueY,plaqueZ,plaqueW,plaqueH,Math.PI,canvasTexture(T,1024,272,paintPlaque),ROBINSON_DEDICATION);

  // Upholstered waiting bench against the side wall, with its own walkable approach.
  const benchX = half - .40, benchZ = depth*.35, benchLength = 2.62;
  furnitureBase(benchX,.38,benchZ,.68,.18,benchLength,'#536e60',.47);
  box(benchX+.26,.68,benchZ,.13,.55,benchLength,'#526957');
  box(benchX,.255,benchZ,.62,.085,benchLength+.05,oak);
  for (const z of [benchZ-1.02,benchZ+1.02]) box(benchX,.13,z,.48,.26,.085,metal);
  const artW = 2.37, artH = 1.05;
  box(half-.031,1.96,benchZ,.060,artH+.12,artW+.12,darkWood);
  box(half-.068,1.96,benchZ,.015,artH+.065,artW+.065,'#efe5cc');
  face(half-.080,1.96,benchZ,artW,artH,-Math.PI/2,
    canvasTexture(T,640,280,paintMountainPrint),'Framed Smoky Mountains print');

  // A broad-leaf floor plant softens the end of the timber wall. Folded leaf pairs
  // share one mesh so the individual leaf silhouettes read from the courtyard.
  const plantX = -half+.52, plantZ = depth-.69;
  furnitureBase(plantX,.25,plantZ,.46,.47,.46,'#a86649');
  box(plantX,.49,plantZ,.49,.075,.49,'#ba7a52');
  box(plantX,.529,plantZ,.44,.01,.44,'#574d3a');
  const leaves=[], pigments=[];
  function leafTriangle(a,b,c,ink) {
    leaves.push(...a,...b,...c);
    const shade = new T.Color(ink);
    for (let i=0;i<3;i++) pigments.push(shade.r,shade.g,shade.b);
  }
  for (let i=0; i<19; i++) {
    const theta=i*2.39996, dx=Math.cos(theta), dz=Math.sin(theta);
    const y=.62+i*.043, reach=.27+.12*Math.sin(i*3.2+.8), peak=.21+.11*Math.cos(i);
    const root=[plantX,y,plantZ], tip=[plantX+dx*reach,y+peak*.83,plantZ+dz*reach];
    const rib=[plantX+dx*reach*.45,y+peak*.98,plantZ+dz*reach*.45];
    const left=[rib[0]-.088*dz,rib[1]-.043,rib[2]+.088*dx];
    const right=[rib[0]+.088*dz,rib[1]-.043,rib[2]-.088*dx];
    const light=i%3?'#67835d':'#88a074', dark=i%3?'#496b54':'#678b62';
    leafTriangle(root,left,rib,light); leafTriangle(left,tip,rib,light);
    leafTriangle(root,rib,right,dark); leafTriangle(rib,tip,right,dark);
  }
  box(plantX,.963,plantZ,.026,.87,.026,'#596447');
  const foliage=new T.BufferGeometry();
  foliage.setAttribute('position',new T.Float32BufferAttribute(leaves,3));
  foliage.setAttribute('color',new T.Float32BufferAttribute(pigments,3));
  const plant=new T.Mesh(foliage,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false}));
  plant.name='Broad-leaf reception planter'; room.add(plant);

  // Shallow linear fixtures use luminous faces and require no additional shadow maps.
  for (const x of [-2.0,2.0]) for (const z of [depth*.29,depth*.72]) {
    box(x,height-.035,z,.21,.065,1.43,'#a9a797');
    box(x,height-.073,z,.15,.012,1.33,'#fff2cb');
  }
  function batch(records, title, cameraObstacle) {
    const mesh = new T.InstancedMesh(cube,solidMaterial,records.length);
    const matrix = new T.Matrix4(), color = new T.Color();
    records.forEach(({x,y,z,w,h,d,ink}, i) => {
      matrix.makeScale(w,h,d).setPosition(x,y,z);
      mesh.setMatrixAt(i,matrix); mesh.setColorAt(i,color.set(ink));
    });
    mesh.computeBoundingSphere(); mesh.name=title;
    mesh.userData.cameraObstacle=cameraObstacle; room.add(mesh);
  }
  batch(obstacles,'Reception partitions, desk and seating',true);
  batch(trim,'Reception joinery, fixtures and furniture details',false);

  function blocked(x,z,feet=-Infinity) {
    if (Math.abs(x-ox)>depth+width || Math.abs(z-oz)>depth+width) return false;
    const [u,v] = robinsonLocal(x,z);
    return furniture.some(b => feet<floor+b.top && Math.abs(u*xSign-b.x)<b.halfWidth+.21 && Math.abs(v-b.z)<b.halfDepth+.22);
  }
  function update(x,z) {
    room.visible = (x-ox)**2 + (z-oz)**2 < 55**2;
  }
  room.visible=false;
  return {floor, blocked, update, signCenter:world(plaqueX,plaqueY,plaqueZ), deskView:world(.20,1.69,depth-4.60)};
}
