// Each leg has two ambushes, measured from the next gate. The index only
// moves forward, so crossing a boundary twice cannot summon another wave.
const rushAt = [[160,65],[112,27]];
export const examLeadCap=36;
export function startCurse({x,y,z,mode}){
  return {x,z,mode,path:[{x,y,z}],gap:27,tightest:27,breakLeft:0,
    wave:0,rushLeft:0,rushing:false,urgent:false};
}
export function freezeExams(curse){
  curse.gap=examLeadCap;
  curse.breakLeft=4;
  curse.wave=curse.rushLeft=0;
  curse.rushing=curse.urgent=false;
}

export function pursueExams(curse,pose,leg,goal,dt) {
  const {x,y,z,mode}=pose;
  // The medal clock uses wall time. The swarm moves on simulation time so
  // a stalled frame or the brief pause on a collision can't cost the run.
  const seconds=Number.isFinite(pose.frameDt) ? Math.max(0,pose.frameDt) : dt;
  const travel=mode===curse.mode ? Math.hypot(x-curse.x,z-curse.z) : 0;
  curse.x=x;curse.z=z;curse.mode=mode;
  // Sample breadcrumbs sparsely but credit movement every frame. Even a
  // few centimetres of running can save a photo finish at the bridge.
  const last=curse.path.at(-1);
  if(Math.hypot(x-last.x,z-last.z)>.4) {
    curse.path.push({x,y,z});
    if(curse.path.length>96)curse.path.shift();
  }
  if(!seconds)return;
  const at=rushAt[leg-1]?.[curse.wave];
  if (at && Math.hypot(x-goal.x,z-goal.z)<=at) {
    curse.wave++;
    // A fast rider can beat a second rush by reaching it during the
    // bridge freeze or while the previous rush is still in progress.
    if(!curse.breakLeft && !curse.rushLeft)curse.rushLeft=3;
  }
  const frozen=Math.min(seconds,curse.breakLeft);
  const surge=Math.min(seconds-frozen,curse.rushLeft);
  curse.breakLeft-=frozen;
  curse.rushLeft-=surge;
  if(curse.breakLeft<1e-9)curse.breakLeft=0;
  if(curse.rushLeft<1e-9)curse.rushLeft=0;
  // At a steady walking pace the papers drift back slightly. Stop and
  // they'll close at 3.35 m/s. Sprinting recovers the lead much faster.
  const speed=travel/seconds;
  const gain=Math.max(speed,Math.min(speed*2,4))-3.35;
  const rushGain=Math.min(gain,2.65)-8.4;
  curse.gap=Math.min(examLeadCap,curse.gap+surge*rushGain+(seconds-frozen-surge)*gain);
  if(curse.gap>0)curse.tightest=Math.min(curse.tightest,curse.gap);
  curse.rushing=curse.rushLeft>0;
  curse.urgent=curse.gap<=9;
}

// One shared, unlit mesh per sheet. The folded corner and circled F match
// the challenge card, with enough contrast to read in the shadow of the Hill.
export function examPage(T) {
  const positions=[],colors=[];
  const ink=new T.Color('#173c3b'),red=new T.Color('#c72418');
  function face(color,z,...points) {
    for(let i=2;i<points.length;i++)for(const [x,y] of [points[0],points[i-1],points[i]]){
      positions.push(x,y,z);
      colors.push(color.r,color.g,color.b);
    }
  }
  function line(color,x,y,w,h){
    face(color,.004,[x,y],[x+w,y],[x+w,y+h],[x,y+h]);
  }
  face(ink,0,[-.165,-.212],[.165,-.212],[.165,.139],[.092,.212],[-.165,.212]);
  face(new T.Color('#ffffff'),.001,[-.155,-.202],[.155,-.202],[.155,.14],[.092,.202],[-.155,.202]);
  face(new T.Color('#bcad93'),.002,[.092,.202],[.092,.14],[.155,.14]);
  line(ink,-.121,.141,.139,.014);
  line(ink,-.121,-.154,.234,.012);
  line(ink,-.121,-.129,.187,.009);
  line(red,-.042,-.073,.034,.146);
  line(red,-.014,.04,.07,.033);
  line(red,-.014,-.018,.052,.03);
  const arc=(i,r)=>[r*Math.cos(i*Math.PI/12),r*Math.sin(i*Math.PI/12)];
  for(let i=0;i<24;i++)face(red,.004,arc(i,.116),arc(i+1,.116),arc(i+1,.1),arc(i,.1));
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  return g;
}
