import { westDeckWays, westDeckLevel, kingstonDeckProfile } from './west-deck-levels.js';
import { walkwayWidth } from './ped-paths.js';
import { upperEntryDeck } from './ped-upper.js';
import {musicEntryBridge} from './music-block-grounds.js';
import { henleyDeckY, henleyWalkY, isHenleyWay } from './henley-bridge.js';
// Distances and heights are metres in the same local frame as the USGS survey.
export class SpatialGrid {
  constructor(size = 32) {
    this.size = size;
    this.cells = new Map();
  }
  add(item, minX, minZ, maxX, maxZ) {
    for (let x = Math.floor(minX / this.size); x <= Math.floor(maxX / this.size); x++) {
      for (let z = Math.floor(minZ / this.size); z <= Math.floor(maxZ / this.size); z++) {
        const key = x + '/' + z;
        if (!this.cells.has(key)) this.cells.set(key, []);
        this.cells.get(key).push(item);
      }
    }
  }
  get(x,z) { return this.cells.get(Math.floor(x / this.size) + '/' + Math.floor(z / this.size)) || []; }
}

export function inRing(x, z, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, az] = ring[i], [bx, bz] = ring[j];
    if ((az > z) !== (bz > z) && x < ax + (bx-ax) * (z-az) / (bz-az)) inside = !inside;
  }
  return inside;
}
export function inPolygon(x,z,polygon) {
  return inRing(x,z,polygon.ring) && !(polygon.holes || []).some(hole => inRing(x,z,hole));
}
export function boundsOf(ring) {
  return {minX:Math.min(...ring.map(p=>p[0])),maxX:Math.max(...ring.map(p=>p[0])),
    minZ:Math.min(...ring.map(p=>p[1])),maxZ:Math.max(...ring.map(p=>p[1]))};
}
export function makePath(way) {
  const points = way.points.filter((p,i,all) => !i || Math.hypot(p[0]-all[i-1][0],p[1]-all[i-1][1]) > 0.01);
  const segments = [];
  let length = 0;
  for (let i=1; i<points.length;i++) {
    const [ax,az] = points[i-1], [bx,bz] = points[i];
    const size = Math.hypot(bx-ax,bz-az);
    segments.push({ax,az,bx,bz,ux:(bx-ax)/size,uz:(bz-az)/size,length:size,start:length});
    length += size;
  }
  return {...way,points,segments,length};
}
export function along(path,d) {
  // Binary search: segments are in order along the path and long traffic
  // loops are queried for every car on every frame.
  const list=path.segments;
  let lo=0,hi=list.length-1;
  while(lo<hi){const mid=(lo+hi)>>1;if(list[mid].start+list[mid].length>=d)hi=mid;else lo=mid+1;}
  const s = list[lo];
  const t = Math.max(0, Math.min(s.length,d-s.start));
  return {x:s.ax+s.ux*t,z:s.az+s.uz*t,nx:-s.uz,nz:s.ux};
}
export function nearestOnSegment(s,x,z) {
  const dist = Math.max(0,Math.min(s.length,(x-s.ax)*s.ux+(z-s.az)*s.uz));
  return {dist: Math.hypot(s.ax+s.ux*dist-x,s.az+s.uz*dist-z),at:s.start+dist};
}

export function buildSurfaceNetwork(ways, terrain) {
  const all = ways.map(makePath).filter(p=>p.length>0);
  const indexed = new SpatialGrid();
  for (const path of all) {
    const entry=upperEntryDeck(path.id);
    path.width=entry?.width??walkwayWidth(path.id)??path.width;
    if (path.id === 'w681634781') path.width = 3.8;
    for (const seg of path.segments) {
      const margin = path.width/2 + 1;
      indexed.add({path,seg},Math.min(seg.ax,seg.bx)-margin,Math.min(seg.az,seg.bz)-margin,
        Math.max(seg.ax,seg.bx)+margin,Math.max(seg.az,seg.bz)+margin);
    }
  }
  const bridges = all.filter(p=>p.bridge).sort((a,b)=>b.length-a.length);
  // Anchor each span on its approaches. A short tributary deck sharing a node
  // with an already resolved longer span inherits the elevation at that joint.
  function abutment(point, current) {
    let h=terrain(...point);
    for (const {path,seg} of indexed.get(...point)) {
      if (path === current || !path.deckY) continue;
      const hit=nearestOnSegment(seg,...point);
      const onBoardwalk=path.tags?.bridge==='boardwalk' && current.type==='steps' &&
        hit.dist<=path.width/2 && hit.at>0 && hit.at<path.length;
      if (hit.dist<0.35 || onBoardwalk) h=Math.max(h,path.deckY(hit.at));
    }
    return h;
  }
  for (const path of bridges) {
    if(path.id===musicEntryBridge.id){
      path.deckY=()=>musicEntryBridge.floor;
      continue;
    }
    if(westDeckWays.has(path.id)){
      const lip=path.type==='footway'?.105:path.type==='cycleway'?.015:0;
      path.deckY=d=>{const p=along(path,d);return westDeckLevel(p.x,p.z)+lip;};
      continue;
    }
    const measured=kingstonDeckProfile(path);
    if(measured){path.deckY=measured;continue;}
    if(isHenleyWay(path.id)){
      path.deckY=d=>{
        const p=along(path,d);
        return henleyDeckY(p.x,p.z,path.type==='footway');
      };
      continue;
    }
    const entry=upperEntryDeck(path.id);
    const first=entry?.startY??(abutment(path.points[0],path)+0.14),last=entry?.endY??(abutment(path.points.at(-1),path)+0.14);
    path.deckY=d=>first+(last-first)*Math.max(0,Math.min(1,d/path.length));
  }
  for (const path of all.filter(p=>p.type==='steps')) {
    const first=abutment(path.points[0],path)+0.12, last=abutment(path.points.at(-1),path)+0.12;
    const rise=Math.abs(last-first);
    // Some mapped counts describe grouped steps. Divide these runs into individual
    // treads so the drawn staircase and its collision rise agree at both ends.
    path.count = Math.max(1, Math.ceil(rise/.22), Math.min(250,path.steps || Math.round(Math.max(rise/.17,path.length/.85))));
    // The lidar locates landings and changes in grade along longer runs. Fit
    // monotone tread elevations within the two surveyed terminal elevations.
    const sign=Math.sign(last-first)||1;
    const heights=[first];
    for (let i=1;i<path.count;i++) {
      const at=path.length*i/path.count;
      const pos=along(path,at);
      const surveyed=terrain(pos.x,pos.z)+0.12;
      const linear=first+(last-first)*i/path.count;
      const target=linear*0.35+surveyed*0.65;
      const clamped=sign>0?Math.min(last,Math.max(heights[i-1],target)):Math.max(last,Math.min(heights[i-1],target));
      heights.push(clamped);
    }
    heights.push(last);
    // The survey can see landings but its noise is larger than one tread.
    // Distribute the surveyed rise into plausible risers while anchoring both ends.
    const average=Math.abs(last-first)/path.count;
    if(average>.015){
      const minRise=Math.min(.10,average*.6),maxRise=Math.max(average*1.02,Math.min(.22,average*1.55));
      const proposed=heights.slice(1).map((h,i)=>average*.45+Math.abs(h-heights[i])*.55);
      const bounded=(r,adjust)=>Math.max(minRise,Math.min(maxRise,r+adjust));
      let lo=-Math.abs(last-first),hi=Math.abs(last-first);
      for(let i=0;i<30;i++){
        const mid=(lo+hi)/2;
        if(proposed.reduce((sum,r)=>sum+bounded(r,mid),0)>Math.abs(last-first))hi=mid;else lo=mid;
      }
      for(let i=0;i<proposed.length;i++) heights[i+1]=heights[i]+sign*bounded(proposed[i],(lo+hi)/2);
      heights[path.count]=last;
    }
    path.treadY = d=>heights[Math.max(0,Math.min(path.count,Math.floor(d/path.length*path.count+0.000001)))];
  }
  function hits(x,z,slack=0) {
    const nearest=new Map();
    for (const {path,seg} of indexed.get(x,z)) {
      const hit=nearestOnSegment(seg,x,z);
      if(hit.dist>path.width/2+slack) continue;
      if(isHenleyWay(path.id)&&henleyWalkY(x,z)===undefined)continue;
      const previous=nearest.get(path);
      if(!previous || hit.dist<previous.dist) nearest.set(path,{...hit,path});
    }
    return [...nearest.values()];
  }
  // Some long OSM flights cross other walks at intermediate nodes. Cut a
  // level landing there and distribute each adjoining flight's own rise.
  const joins=new Map();
  const walk=p=>['footway','path','pedestrian'].includes(p.type)&&!p.deckY&&!p.treadY;
  function sharedLanding(path,at,flat,y){
    let list=joins.get(path);
    if(!list)joins.set(path,list=[]);
    list.push({at,flat,y});
  }
  for(const flight of all.filter(p=>p.treadY)){
    const landings=[];
    for(const s of flight.segments.slice(1)){
      const paths=hits(s.ax,s.az).filter(hit=>walk(hit.path)&&hit.dist<.025);
      if(!paths.length)continue;
      const y=terrain(s.ax,s.az)+.18;
      const flat=Math.max(...paths.map(h=>h.path.width/2))+.5;
      landings.push({at:s.start,flat,y,paths});
    }
    if(!landings.some(j=>Math.abs(flight.treadY(j.at)-j.y)>.3))continue;
    const first=flight.treadY(0),last=flight.treadY(flight.length);
    const sections=[[0,first]];
    for(const j of landings){
      sections.push([Math.max(sections.at(-1)[0],j.at-j.flat),j.y],
        [Math.min(flight.length,j.at+j.flat),j.y]);
      for(const h of j.paths)sharedLanding(h.path,h.at,flight.width/2+.60,j.y);
    }
    sections.push([flight.length,last]);
    const edges=[0],levels=[first],spacing=flight.length/flight.count;
    for(let i=1;i<sections.length;i++){
      const [d0,y0]=sections[i-1],[d1,y1]=sections[i];
      if(d1-d0<.001)continue;
      const count=y0===y1?1:Math.max(1,Math.round((d1-d0)/spacing),Math.ceil(Math.abs(y1-y0)/.20));
      for(let k=1;k<=count;k++){
        edges.push(d0+(d1-d0)*k/count);
        levels.push(y0+(y1-y0)*k/count);
      }
    }
    flight.treadEdges=edges;
    flight.treadY=d=>{
      let lo=0,hi=edges.length;
      while(hi-lo>1){
        const mid=(lo+hi)>>1;
        if(edges[mid]<=d+.00001)lo=mid;
        else hi=mid;
      }
      return levels[lo];
    };
  }

  // On steep ground an approach needs to meet the side of the intersecting
  // sidewalk, including its full width. An old lidar embankment can otherwise
  // leave the surface of a hairpin several feet below the walk it joins.
  for(const path of all.filter(walk)){
    if(path.segments.length<2)continue;
    for(const [s,at] of [[path.segments[0],0],[path.segments.at(-1),path.length]]){
      if(s.length>3.5 || Math.abs(terrain(s.ax,s.az)-terrain(s.bx,s.bz))<s.length*.85)continue;
      const p=at?path.points.at(-1):path.points[0];
      for(const hit of hits(...p).filter(h=>h.path!==path&&walk(h.path)&&h.dist<.025)){
        const y=terrain(...p)+.18;
        sharedLanding(path,at,hit.path.width/2+.65,y);
        sharedLanding(hit.path,hit.at,path.width/2+.65,y);
      }
    }
  }
  const nodes=new Map();
  function nodeKey(p){return p[0]+','+p[1];}
  for(const path of all) {
    const profile=path.treadY||path.deckY;
    if(!profile)continue;
    for(const [point,d] of [[path.points[0],0],[path.points.at(-1),path.length]]) {
      nodes.set(nodeKey(point),profile(d));
    }
  }
  for(const path of all){
    if(path.deckY||path.treadY||!['footway','path','pedestrian','cycleway'].includes(path.type))continue;
    const first=nodes.get(nodeKey(path.points[0])),last=nodes.get(nodeKey(path.points.at(-1)));
    if(first===undefined&&last===undefined)continue;
    const span=path.length;
    if(first!==undefined&&last!==undefined&&span<16){
      path.landingY=d=>first+(last-first)*d/span;
    } else {
      const startChange=(first??terrain(...path.points[0]))-terrain(...path.points[0]);
      const endChange=(last??terrain(...path.points.at(-1)))-terrain(...path.points.at(-1));
      const blend=Math.min(4,span/2);
      path.landingY=(d,x,z)=>terrain(x,z)+startChange*Math.max(0,1-d/blend)+endChange*Math.max(0,1-(span-d)/blend);
    }
  }
  for(const [path,landings] of joins){
    const grade=path.landingY??((d,x,z)=>terrain(x,z)+.18);
    path.landingY=(d,x,z)=>{
      const j=landings.reduce((a,b)=>Math.abs(d-a.at)<Math.abs(d-b.at)?a:b);
      const t=Math.max(0,Math.min(1,(Math.abs(d-j.at)-j.flat)/4.5));
      return j.y+(grade(d,x,z)-j.y)*t;
    };
    path.landingEdges=landings.flatMap(j=>[-j.flat-4.5,-j.flat,0,j.flat,j.flat+4.5]
      .map(delta=>Math.max(0,Math.min(path.length,j.at+delta))));
  }
  function surfaceHeight(x,z,previousY,deckOnly=false,ceiling) {
    const floor=terrain(x,z);
    let best=null;
    for (const h of hits(x,z)) {
      const {path,at,dist}=h;
      if(deckOnly&&!path.deckY)continue;
      let y;
      if(path.treadY) y=path.treadY(at);
      else if(path.landingY) y=path.landingY(at,x,z);
      else if(path.deckY){
        // Centerline searches have round end caps, whereas a bridge hands off
        // at its rectangular abutment. The shared western slab is queried by
        // its exact mesh before reaching this fallback.
        if(westDeckWays.has(path.id))continue;
        if(at<.001||at>path.length-.001){
          const start=at<.001,s=start?path.segments[0]:path.segments.at(-1);
          const over=start?(s.ax-x)*s.ux+(s.az-z)*s.uz:(x-s.bx)*s.ux+(z-s.bz)*s.uz;
          if(over>.06)continue;
        }
        y=path.deckY(at);
        if(Number.isFinite(previousY)&&Math.abs(previousY-y)>=.9&&Math.abs(y-floor)>=.75)continue;
      } else continue;
      if(ceiling!==undefined){
        if(y<=ceiling&&(!best||y>best.y))best={y};
        continue;
      }
      // Centerline distance resolves consecutive segments and round end caps.
      // A connected landing must take over as soon as the player leaves a flight.
      // At Kingston the lower greenway and upper carriageway both cross the
      // exact centerline. Stay on the traveler's level before comparing offsets.
      const change=Number.isFinite(previousY)?Math.abs(y-previousY):0;
      const sameLevel=change<.9;
      if(!best||sameLevel&&!best.sameLevel||sameLevel===best.sameLevel&&(
        dist<best.dist-1e-5||Math.abs(dist-best.dist)<1e-5&&change<best.change
      ))best={dist,y,change,sameLevel};
    }
    return best?best.y:deckOnly?undefined:floor;
  }
  return { paths:all, hits, surfaceHeight, deckHeight:(x,z,y)=>surfaceHeight(x,z,y,true),
    deckBelow:(x,z,ceiling)=>surfaceHeight(x,z,undefined,true,ceiling) };
}
