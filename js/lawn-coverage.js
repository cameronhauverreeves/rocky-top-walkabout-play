import { along } from './campus-surfaces.js';
import { mapBounds } from './aerial.js';
import { sidewalkAreas, crosswalkAreas } from './hardscape-survey.js';
import { haslamDoorApron, hillArrival, unionDoorApron } from './ped-paths.js';
import { inferredLawn, inferredWood, railLines, extraGround } from './ground-survey.js';
import { campusStreetIds, campusStreetOutlines } from './campus-street-survey.js';
import { streetMedianCover } from './campus-street-medians.js';

const {minX,maxX,minZ,maxZ}=mapBounds;
const pixelsPerMeter=1.8;
const width=Math.round((maxX-minX)*pixelsPerMeter);
const height=Math.round((maxZ-minZ)*pixelsPerMeter);
const garden=new Set(['flowerbed','shrubbery','garden','mulch']);
const organicInk={grass:'#f00',wood:'#00f',mulch:'#0f0'};
const hard=new Set(['construction','pitch','swimming_pool','track','sand','bleachers','stadium']);

// Boundaries of untagged lawns traced between the actual sidewalk edges. Under
// tree shade these cannot be reliably recovered from aerial colors alone.
const hodgesLawns=[
  // Main green opening southeast of the library, including its shaded northeast corner.
  [[18.2,-43.0],[51.9,-73.6],[54.2,-70.3],[57.4,-67.0],[79.7,-42.2],
    [58.7,-24.8],[45.0,-13.9],[36.1,-23.7],[26.1,-34.8]],
  // Lower grassy amphitheater. The narrow concrete walk separates the two greens.
  [[-20.7,-7.1],[-1.2,-25.3],[12.9,-38.5],[16.3,-41.5],[43.5,-11.6],
    [35.7,-4.7],[25.4,3.5],[17.1,9.2],[10.5,13.0],[5.9,14.0],[-.7,13.6],[-11.2,10.7],[-17.0,6.5]],
  // The tree-shaded strip immediately in front of the stepped brick stacks.
  [[10.6,-50.1],[17.5,-58.1],[26.4,-67.1],[37.3,-77.3],[50.0,-88.5],[62.4,-99.0],
    [61.8,-101.2],[55.5,-99.8],[51.2,-97.1],[42.1,-93.5],[38.8,-92.4],[35.1,-88.8],
    [21.2,-82.0],[12.8,-78.5],[5.8,-74.4],[-2.2,-71.5],[-4.5,-69.2]],
];

// A narrow camera-height look down the mall shows dark rectangular paving in
// the middle and light concrete on both sides. Use the opposite banks of the
// two mapped parallel paths; their end connectors bound this single section.
function mallSections(ways) {
  const west=ways.find(w=>w.id==='w1352359032'),east=ways.find(w=>w.id==='w1352359034');
  if(!west?.segments||!east?.segments)return [];
  const cuts=new Set([0,1]);
  for(const seg of west.segments)cuts.add(seg.start/west.length);
  for(const seg of east.segments)cuts.add(1-seg.start/east.length);
  const count=Math.ceil(Math.max(west.length,east.length)/.85);
  for(let i=1;i<count;i++)cuts.add(i/count);
  return [...cuts].sort((a,b)=>a-b).map(t=>{
    const a=along(west,t*west.length),b=along(east,(1-t)*east.length);
    const len=Math.hypot(b.x-a.x,b.z-a.z),nx=(b.x-a.x)/len,nz=(b.z-a.z)/len;
    // A short underlap hides sub-centimetre cracks at the sidewalk joints.
    const l=west.width/2-.13,r=len-east.width/2+.13;
    return [l,l+.18,r-.18,r].map(d=>[a.x+d*nx,a.z+d*nz]);
  });
}
export function addHodgesMallPaving(batch,ways,terrain) {
  const spans=mallSections(ways);
  let station=0;
  for(let i=1;i<spans.length;i++){
    const a=spans[i-1],b=spans[i],length=Math.hypot(a[0][0]-b[0][0],a[0][1]-b[0][1]);
    if(length<.001)continue;
    for(let row=0;row<3;row++){
      const verts=[a[row],b[row],b[row+1],a[row+1]];
      const across=Math.hypot(a[row+1][0]-a[row][0],a[row+1][1]-a[row][1]);
      batch.quad(row===1?'pavers':'concrete',...verts.map(([x,z])=>[x,terrain(x,z)+.15,z]),
        row===1?'#777970':'#bcbab0',[[0,station/2.7],[0,(station+length)/2.7],[across/2.7,(station+length)/2.7],[across/2.7,station/2.7]]);
    }
    station+=length;
  }
}

// The south face of the Ayres west wing is set back from its walk. The
// photographed shrub border hugs the projecting bay and opens into turf at the walk.
const ayresSouthYard=[[312.9,-382.5],[325.0,-347.4],[338.2,-354.7],[365.8,-369.6],
  [363.6,-375.6],[357.8,-377.4],[341.8,-369.2],[326.9,-357.8]];
const ayresFoundation=[[325.6,-356.9],[326.9,-355.2],[345.3,-364.9],[343.8,-367.8],
  [357.8,-374.9],[358.8,-372.3],[364.3,-375.2],[363.8,-376.4],[358.0,-376.9],
  [341.6,-368.7],[343.1,-365.5],[326.5,-357.1]];
// Banks on both sides and the point where the pondless stone channel meets
// the public path. The lower half narrows between the two mapped lawns.
const fallsBed=[[166.2,-148.5],[168.85,-149.5],[170.56,-143.66],[171.7,-142.12],[172.58,-139.6],
  [172.54,-137.1],[171.9,-135.1],[170.45,-132.95],[167.9,-131.28],[166.4,-132.2],
  [164.55,-125.3],[165.4,-123.0],[164.30,-121.22],[162.19,-125.28],[164.46,-133.1],
  [164.0,-136.1],[164.13,-139.2],[164.85,-141.8],[166.2,-144.71]];

function trace(ctx,ring) {
  if(ring.length<3)return;
  ctx.moveTo(ring[0][0],ring[0][1]);
  for(let i=1;i<ring.length;i++)ctx.lineTo(ring[i][0],ring[i][1]);
  ctx.closePath();
}
function fillArea(ctx,a,color) {
  ctx.fillStyle=color;
  ctx.beginPath();trace(ctx,a.ring);
  for(const hole of a.holes||[])trace(ctx,hole);
  ctx.fill('evenodd');
}

// One planar mask drives close-up shading and the CPU blade placement test.
// Its width stays below the 4096 texture limit. A packed two-bit copy suffices
// for frequent lookups and avoids retaining another full RGBA image.
export function createLawnCoverage({landcover,ways,buildings,waters=[],routeBeds=[],trees=[],clearAt,overrides=[]}) {
  const canvas=document.createElement('canvas');
  canvas.width=width;canvas.height=height;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  ctx.fillStyle='#000';ctx.fillRect(0,0,width,height);
  ctx.setTransform(pixelsPerMeter,0,0,pixelsPerMeter,-minX*pixelsPerMeter,-minZ*pixelsPerMeter);
  ctx.save();
  ctx.scale(.5,.5);
  ctx.fillStyle='#f00';
  ctx.fill(new Path2D(inferredLawn),'evenodd');
  ctx.fillStyle='#00f';ctx.fill(new Path2D(inferredWood),'evenodd');
  ctx.restore();
  for(const a of overrides)if(a.base)fillArea(ctx,a,organicInk[a.type]||'#000');
  for(const ring of [...hodgesLawns,ayresSouthYard])fillArea(ctx,{ring},'#f00');
  // Clear large mixed-use footprints before restoring specifically mapped islands.
  for(const a of landcover)if(a.type==='parking'||a.type==='paved')fillArea(ctx,a,'#000');
  const plantedAreas=landcover.concat(routeBeds);
  for(const a of plantedAreas)if(a.type==='wood')fillArea(ctx,a,'#00f');
  for(const a of plantedAreas)if(a.type==='grass'||a.type==='grassland')fillArea(ctx,a,'#f00');
  for(const a of plantedAreas)if(garden.has(a.type))fillArea(ctx,a,'#0f0');
  for(const ring of [ayresFoundation,fallsBed])fillArea(ctx,{ring},'#0f0');
  for(const a of streetMedianCover)fillArea(ctx,a,organicInk[a.type]||'#000');
  const median=mallSections(ways);
  if(median.length)fillArea(ctx,{ring:[...median.map(s=>s[0]),...median.slice().reverse().map(s=>s[3])]},'#000');
  // The top coat of each walk physically conceals grass. Let surrounding turf
  // and beds reach that surface even where a tag's outline was digitized a
  // fraction of a metre short of the constructed concrete edge.
  ctx.lineWidth=1.75;ctx.lineJoin='round';
  for(const a of plantedAreas){
    if(!['w1314758198','w1475984192','w1477806505','w1477806498','w1477806503','w1477806504','w1477806499'].includes(a.id))continue;
    ctx.beginPath();trace(ctx,a.ring);ctx.strokeStyle='#f00';ctx.stroke();
  }
  for(const a of [...buildings,...waters,...landcover.filter(a=>hard.has(a.type)),
    ...campusStreetOutlines,...sidewalkAreas,...crosswalkAreas])fillArea(ctx,a,'#000');
  for(const ring of [haslamDoorApron,hillArrival,unionDoorApron])fillArea(ctx,{ring},'#000');

  ctx.strokeStyle='#000';ctx.lineJoin='round';ctx.lineCap='round';
  for(const w of ways){
    if(w.bridge||w.tags?.tunnel==='yes'||campusStreetIds.has(w.id)||w.points.length<2)continue;
    const [a,...rest]=w.points;
    ctx.lineWidth=w.width+.16;ctx.beginPath();ctx.moveTo(a[0],a[1]);
    for(const p of rest)ctx.lineTo(p[0],p[1]);
    ctx.stroke();
  }
  for(const line of railLines){
    ctx.lineWidth=3.6;ctx.beginPath();ctx.moveTo(...line[0]);
    for(let i=1;i<line.length;i++)ctx.lineTo(...line[i]);ctx.stroke();
  }
  for(const a of [...extraGround,...overrides.filter(a=>!a.base)]){
    const color=organicInk[a.type]||'#000';
    fillArea(ctx,a,color);
  }
  // Current exterior plans may sit over an older land-use polygon.
  for(const a of [...buildings,...waters])fillArea(ctx,a,'#000');
  // Paver disks mark the upper mall junctions. Cut them at the actual outer rim.
  for(const [x,z,r] of [[124.13,-142.94,8.55],[76.55,-101.30,9.14]]){
    ctx.fillStyle='#000';ctx.beginPath();ctx.arc(x,z,r,0,Math.PI*2);ctx.fill();
  }

  const classes=new Uint8Array(Math.ceil(width*height/4));
  const stripHeight=64,treesByStrip=new Map();
  for(const [x,z,h,r,kind,terraced] of trees){
    if(terraced||x<minX||x>=maxX||z<minZ||z>=maxZ)continue;
    const mature=Math.min(1,Math.max(0,(h-3)/9));
    const trunk=Math.max(.18,Math.min(.53,r*.105));
    const radius=trunk+.20+mature*.22;
    const tree={x,z,trunk,radius};
    const a=Math.max(0,Math.floor((z-radius-minZ)*pixelsPerMeter/stripHeight));
    const b=Math.floor((z+radius-minZ)*pixelsPerMeter/stripHeight);
    for(let i=a;i<=b;i++){
      if(!treesByStrip.has(i))treesByStrip.set(i,[]);
      treesByStrip.get(i).push(tree);
    }
  }
  for(let start=0;start<height;start+=stripHeight){
    const rows=Math.min(stripHeight,height-start),strip=ctx.getImageData(0,start,width,rows),d=strip.data;
    // Lost vegetation in the recent Union and stadium projects supersedes
    // the older ortho. TDOT sidewalk footprints elsewhere were painted above.
    if(clearAt&&start/pixelsPerMeter+minZ<42&&(start+rows)/pixelsPerMeter+minZ> -425){
      const left=Math.floor((86-minX)*pixelsPerMeter),right=Math.ceil((409-minX)*pixelsPerMeter);
      for(let y=0;y<rows;y++){
        const z=(start+y+.5)/pixelsPerMeter+minZ;
        if(z< -425||z>42)continue;
        for(let x=left;x<=right;x++){
          const i=(y*width+x)*4;
          if((d[i]||d[i+1]||d[i+2])&&clearAt((x+.5)/pixelsPerMeter+minX,z))d[i]=d[i+1]=d[i+2]=0;
        }
      }
    }
    // A thin worn margin immediately around trunks blends turf into earthy
    // ground. Only green ground is modified. Mapped beds retain their outline.
    for(const t of treesByStrip.get(start/stripHeight)||[]){
      const px=(t.x-minX)*pixelsPerMeter,pz=(t.z-minZ)*pixelsPerMeter,rad=t.radius*pixelsPerMeter;
      for(let y=Math.max(start,Math.floor(pz-rad));y<Math.min(start+rows,Math.ceil(pz+rad));y++)
        for(let x=Math.max(0,Math.floor(px-rad));x<Math.min(width,Math.ceil(px+rad));x++){
          const i=((y-start)*width+x)*4;
          if(d[i]<160||d[i+1]>45||d[i+2]>45)continue;
          const dist=Math.hypot((x+.5-px)*.93,y+.5-pz)/pixelsPerMeter;
          const mix=Math.min(1,Math.max(0,(t.radius-dist)/(t.radius-t.trunk)));
          d[i+1]=Math.round(d[i]*mix);
          d[i]-=d[i+1];
        }
    }
    for(let p=0,i=0;p<width*rows;p++,i+=4){
      const a=d[i],b=d[i+1],c=d[i+2],j=start*width+p;
      const type=a>=105&&a>b&&a>c?1:b>=105&&b>c?2:c>=105?3:0;
      classes[j>>2]|=type<<((j&3)*2);
    }
    ctx.putImageData(strip,0,start);
  }
  function sample(x,z){
    if(x<minX||z<minZ||x>=maxX||z>=maxZ)return 0;
    const pos=Math.floor((z-minZ)*pixelsPerMeter)*width+Math.floor((x-minX)*pixelsPerMeter);
    return (classes[pos>>2]>>((pos&3)*2))&3;
  }
  // For the visible terrain only, continue each finish a little way under the
  // surveyed hard surface. Linear filtering otherwise reveals the old pale
  // aerial along the edge. Grass blades still use the untouched class raster.
  // The small overlap is limited to the two guided walk corridors.
  const left=Math.floor((-32-minX)*pixelsPerMeter),top=Math.floor((-443-minZ)*pixelsPerMeter);
  const rw=Math.ceil(458*pixelsPerMeter),rh=Math.ceil(468*pixelsPerMeter);
  const overlap=ctx.getImageData(left,top,rw,rh),pixels=overlap.data;
  const offsets=[[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,-1],[-1,1],[1,1],
    [-2,0],[2,0],[0,-2],[0,2],[-2,-1],[2,-1],[-2,1],[2,1],[-1,-2],[1,-2],[-1,2],[1,2]];
  for(let iz=0;iz<rh;iz++)for(let ix=0;ix<rw;ix++){
    const i=4*(iz*rw+ix);
    if(Math.max(pixels[i],pixels[i+1],pixels[i+2])>=235)continue;
    const pos=(iz+top)*width+ix+left;
    for(const [dx,dz] of offsets){
      const n=pos+dx+dz*width,category=(classes[n>>2]>>((n&3)*2))&3;
      if(!category)continue;
      pixels[i]=pixels[i+1]=pixels[i+2]=0;pixels[i+category-1]=255;
      break;
    }
  }
  ctx.putImageData(overlap,left,top);
  return {canvas,overrides,sample,isTurf:(x,z)=>sample(x,z)===1};
}
