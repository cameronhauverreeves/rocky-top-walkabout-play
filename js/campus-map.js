import {regionalBounds} from './quarry-connection.js';
import {cityStreets,riverReach,skyline} from './knoxville-survey.js';
import {hperStreetCover} from './hper-sidewalks.js';
import {buildings} from './campus-footprints.js';
import {quadMapBuildings} from './quad-grounds.js';
import {districtCover} from './district-ground-cover.js';
import {inferredPaving,inferredEarth,inferredLawn,inferredWood,railLines,extraGround} from './ground-survey.js';
import {campusStreetIds,campusStreetOutlines} from './campus-street-survey.js';
import {streetMedianCover} from './campus-street-medians.js';
import {westDeckWays} from './west-deck-levels.js';
import {westRoadDeck,westCycleDeck,westWalkDeck,westDeckRails} from './west-deck-survey.js';
import { sidewalkAreas, crosswalkAreas, wallLines } from './hardscape-survey.js';
import { campusWays as ways } from './campus-ways.js';
import { exteriorProfiles,belowGrade,student } from './campus-profiles.js';
import { waters, landcover } from './geography.js';
import { groundHeight } from './elevation.js';
import { aerialURL, mapBounds } from './aerial.js';
import { roadSpans, roadOutlines, medianOutlines, summittAprons } from './hper-road-survey.js';
import { hperId } from './hper.js';

const { minX, minZ, maxX, maxZ } = mapBounds;
const worldWidth = maxX - minX, worldHeight = maxZ - minZ;
const trail = new Set(['footway', 'steps', 'path', 'cycleway', 'pedestrian']);
const coverColors = {
  construction: '#5c5140', pitch: '#667b51', grass: '#7e905c', park: '#6e8459',
  wood: '#375b4d', garden: '#728456', shrubbery: '#496a50', parking: '#646e69',
  asphalt:'#536366',concrete:'#a59e8d',pavers:'#a38e78',soil:'#836f55',gravel:'#777563',water:'#467c86',sport:'#526c4e',mulch:'#685842',paved: '#666257', track: '#656967', flowerbed: '#5f624a', sand: '#8b816a',
};
let base, aerial;

export function polyline(ctx, points, close) {
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
  if (close) ctx.closePath();
}
export function polygon(ctx, feature, fill, stroke) {
  ctx.beginPath();
  for (const ring of [feature.ring, ...(feature.holes || [])]) {
    if (ring.length) polyline(ctx, ring, true);
  }
  ctx.fillStyle = fill;
  ctx.fill('evenodd');
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.45; ctx.stroke(); }
}

export function contours(ctx, bounds=mapBounds, heightAt=groundHeight) {
  const {minX,maxX,minZ,maxZ}=bounds;
  const step = 8;
  ctx.beginPath();
  for (let z = minZ; z < maxZ; z += step) {
    for (let x = minX; x < maxX; x += step) {
      const corners = [[x,z],[x+step,z],[x+step,z+step],[x,z+step]];
      const h = corners.map(([a,b]) => heightAt(a,b));
      for (let level = Math.ceil(Math.min(...h) / 5) * 5; level < Math.max(...h); level += 5) {
        const hits = [];
        for (let i = 0; i < 4; i++) {
          const j = (i + 1) % 4;
          if ((h[i] > level) === (h[j] > level)) continue;
          const t = (level - h[i]) / (h[j] - h[i]);
          hits.push([corners[i][0] + t * (corners[j][0] - corners[i][0]), corners[i][1] + t * (corners[j][1] - corners[i][1])]);
        }
        for (let i = 1; i < hits.length; i += 2) { ctx.moveTo(...hits[i-1]); ctx.lineTo(...hits[i]); }
      }
    }
  }
  ctx.strokeStyle = '#c5cda538'; ctx.lineWidth = 1.3; ctx.stroke();
}

function drawWay(ctx, way, casing = false) {
  if (way.points.length < 2 || westDeckWays.has(way.id)) return;
  ctx.beginPath();
  const span=roadSpans[way.id];
  if(span){
    if(span[0]>0)polyline(ctx,way.points.slice(0,span[0]+1),false);
    if(span[1]<way.points.length-1)polyline(ctx,way.points.slice(span[1]),false);
  }else polyline(ctx,way.points,false);
  ctx.lineWidth = Math.max(way.width, trail.has(way.type) ? 2.8 : 4) + (casing ? 2.6 : 0);
  ctx.strokeStyle = casing ? '#303c35' : way.type === 'steps' ? '#ffae70' :
    way.bridge ? '#eacb9b' : trail.has(way.type) ? '#dbccaa' : '#8e9990';
  ctx.stroke();
}

function cartography() {
  if (base) return base;
  base = document.createElement('canvas');
  base.width = worldWidth; base.height = worldHeight;
  const ctx = base.getContext('2d');
  ctx.fillStyle = coverColors.asphalt; ctx.fillRect(0, 0, worldWidth, worldHeight);
  ctx.translate(-minX, -minZ);
  ctx.save();ctx.scale(.5,.5);
  for(const [path,color] of [[inferredPaving,coverColors.concrete],[inferredEarth,coverColors.soil],
    [inferredLawn,coverColors.grass],[inferredWood,coverColors.wood]]){
    ctx.fillStyle=color;ctx.fill(new Path2D(path),'evenodd');
  }
  ctx.restore();
  for(const a of districtCover)if(a.base)polygon(ctx,a,coverColors[a.type]);
  for(const a of landcover){
    // A park extent can contain paths, parking and buildings; the physical
    // ground survey supplies the colors within that administrative boundary.
    if(a.type!=='park' && coverColors[a.type])polygon(ctx,a,coverColors[a.type]);
  }
  for(const a of extraGround)polygon(ctx,a,coverColors[a.type]);
  for(const a of districtCover)if(!a.base)polygon(ctx,a,coverColors[a.type]??'#777565');
  ctx.beginPath();for(const line of railLines)polyline(ctx,line,false);
  ctx.strokeStyle='#706c5f';ctx.lineWidth=1.65;ctx.stroke();
  contours(ctx);
  for (const a of waters) polygon(ctx, a, '#427685', '#78a298');
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  for (const w of ways) if (!w.bridge && !trail.has(w.type) && !campusStreetIds.has(w.id)) drawWay(ctx, w, true);
  for(const road of campusStreetOutlines)polygon(ctx,road,'#8e9990','#35473f');
  for(const road of roadOutlines)polygon(ctx,road,'#8e9990','#303c35');
  for(const apron of summittAprons)polygon(ctx,apron,'#dbccaa');
  for(const island of medianOutlines)polygon(ctx,island,coverColors.grass);
  for(const median of streetMedianCover)polygon(ctx,median,coverColors[median.type]);
  for (const w of ways) if (!w.bridge && !campusStreetIds.has(w.id)) drawWay(ctx, w);
  for(const a of hperStreetCover)polygon(ctx,a,coverColors[a.type]??'#cbbda2');
  for (const a of sidewalkAreas) polygon(ctx,a,'#cbbda2');
  for (const a of crosswalkAreas) if(a.kind!=='no') polygon(ctx,a,'#aaa89d');
  ctx.strokeStyle='#766754';ctx.lineWidth=1.25;
  for (const wall of wallLines) {ctx.beginPath();polyline(ctx,wall.points,false);ctx.stroke();}
  for (const b of buildings) {
    if(belowGrade(b)||exteriorProfiles[b.id]?.retired)continue;
    const roofs=b.id==='w155024518'?student.arenaMapDecks:[b];
    for(const roof of roofs)polygon(ctx,roof,b.type==='parking'?'#777869':'#ac7554','#d7b389');
    if(b.id===hperId){
      // Show the open ground-level route beneath the brick canopy.
      polygon(ctx,{ring:[b.ring[4],b.ring[5],b.ring[14],b.ring[15]]},'#c7bba1');
    }
  }
  for (const wing of quadMapBuildings) polygon(ctx,wing,'#ac7554','#d7b389');
  for (const w of ways) if (w.bridge) { drawWay(ctx, w, true); drawWay(ctx, w); }
  for(const [shapes,color] of [[westRoadDeck,'#a8a38f'],[westCycleDeck,'#b5b39b'],[westWalkDeck,'#dbccaa']]){
    for(const area of shapes)polygon(ctx,area,color);
  }
  ctx.beginPath();for(const edge of westDeckRails)polyline(ctx,edge,false);
  ctx.strokeStyle='#536052';ctx.lineWidth=1;ctx.stroke();
  return base;
}

let regionalBase;
function southKnoxvilleMap(){
  if(regionalBase)return regionalBase;
  const {minX,maxX,minZ,maxZ}=regionalBounds;
  const base=document.createElement('canvas');base.width=(maxX-minX)/2;base.height=(maxZ-minZ)/2;
  const ctx=base.getContext('2d');ctx.setTransform(.5,0,0,.5,-minX/2,-minZ/2);
  ctx.fillStyle='#68774c';ctx.fillRect(minX,minZ,maxX-minX,maxZ-minZ);
  for(const water of riverReach)polygon(ctx,water,'#487d86');
  for(const [width,line] of cityStreets){
    ctx.beginPath();polyline(ctx,line,false);ctx.lineWidth=width;ctx.strokeStyle='#aca48d';ctx.stroke();
  }
  for(const [,,ring] of skyline)polygon(ctx,{ring},'#ad8062');
  regionalBase=base;return base;
}
function layout(canvas, options) {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || !h) return null;
  const bounds = options.district?.bounds ?? (options.regional?regionalBounds:mapBounds);
  let scale, cx, cz;
  if (options.full) {
    scale = Math.min(w / (bounds.maxX-bounds.minX), h / (bounds.maxZ-bounds.minZ)) * (options.zoom ?? 1);
    cx = options.cx ?? (bounds.minX + bounds.maxX) / 2; cz = options.cz ?? (bounds.minZ + bounds.maxZ) / 2;
  } else {
    const span = options.district?.miniSpan ?? 425;
    scale = w / (options.flying ? span*2 : span);
    cx = options.player?.x ?? 360; cz = options.player?.z ?? -425;
  }
  return { w, h, scale, left: w / 2 - cx * scale, top: h / 2 - cz * scale };
}
// Translate the world point under the cursor (or two-finger midpoint)
// with the gesture. Use the same scale as drawing and hit markers.
export function moveMap(canvas, view, factor, from, to=from) {
  const before=layout(canvas,view);
  if (!before) return;
  const bounds=view.district?.bounds ?? (view.regional ? regionalBounds : mapBounds);
  const zoom=Math.min(8,Math.max(1,view.zoom*factor));
  if (zoom===1) {
    Object.assign(view,{zoom,cx:(bounds.minX+bounds.maxX)/2,cz:(bounds.minZ+bounds.maxZ)/2});
    return;
  }
  if (from) {
    const scale=before.scale*zoom/view.zoom;
    const cx=(from.x-before.left)/before.scale - (to.x-before.w/2)/scale;
    const cz=(from.y-before.top)/before.scale - (to.y-before.h/2)/scale;
    view.cx=Math.max(bounds.minX,Math.min(bounds.maxX,cx));
    view.cz=Math.max(bounds.minZ,Math.min(bounds.maxZ,cz));
  }
  view.zoom=zoom;
}

export function mapPoint(canvas, _landmarks, x, z, options = {}) {
  const v = layout(canvas, options);
  return v ? { x: v.left + x * v.scale, y: v.top + z * v.scale } : {x:0,y:0};
}
// Separate tappable stops in screen space, leaving the world coordinates
// (and the objective flag and player arrow) exactly where they are.
export function spaceMapStops(anchors,w,h,reserved=[]) {
  const pins=anchors.map(({x,y})=>({x,y,hidden:x<0||y<0||x>w||y>h}));
  function repel(a,b,gap,fixed) {
    const dx=a.x-b.x,dy=a.y-b.y,d=Math.hypot(dx,dy);
    if (d>=gap) return;
    const amount=(gap-d)*(fixed?1:.5);
    const tx=d ? dx/d*amount : amount, ty=d ? dy/d*amount : 0;
    a.x+=tx;a.y+=ty;
    if (!fixed) { b.x-=tx;b.y-=ty; }
  }
  for (let pass=0;pass<20;pass++) {
    pins.forEach((p,i)=>{
      if (p.hidden) return;
      for(let j=0;j<i;j++)if(!pins[j].hidden)repel(p,pins[j],31,false);
      for(const anchor of reserved)repel(p,anchor,24,true);
      p.x=Math.min(w-14,Math.max(14,p.x));
      p.y=Math.min(h-14,Math.max(14,p.y));
      if (p.x>w-112 && p.y>h-51) p.y=h-51; // zoom controls
    });
  }
  return pins;
}

function disk(ctx, x, y, radius, color) {
  ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2); ctx.fillStyle = color; ctx.fill();
}

export function drawMap(canvas, landmarks, player, visited, selected, options = {}) {
  const view = layout(canvas, { ...options, player });
  if (!view) return;
  const { w, h, left, top, scale } = view;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  if (canvas.width !== Math.round(w * dpr)) canvas.width = Math.round(w * dpr);
  if (canvas.height !== Math.round(h * dpr)) canvas.height = Math.round(h * dpr);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#29483e'; ctx.fillRect(0, 0, w, h);
  if(options.regional){
    const b=regionalBounds;ctx.drawImage(southKnoxvilleMap(),left+b.minX*scale,top+b.minZ*scale,(b.maxX-b.minX)*scale,(b.maxZ-b.minZ)*scale);
  }
  options.district?.surroundings?.(ctx,view);
  const bounds = options.district?.bounds ?? mapBounds;
  let backdrop = options.district ? options.district.cartography() : cartography();
  if (options.aerial) {
    if (!aerial) { aerial = new Image(); aerial.onload = () => window.dispatchEvent(new Event('aerialready')); aerial.src = options.district?.aerialURL ?? aerialURL; }
    if (aerial.complete && aerial.naturalWidth) backdrop = aerial;
  }
  ctx.drawImage(backdrop, left + bounds.minX * scale, top + bounds.minZ * scale,
    (bounds.maxX-bounds.minX)*scale, (bounds.maxZ-bounds.minZ)*scale);
  if (options.route) {
    ctx.save();
    ctx.beginPath();
    for (const [i, [x,z]] of options.route.entries()) {
      if (!i) ctx.moveTo(left+x*scale,top+z*scale);
      else ctx.lineTo(left+x*scale,top+z*scale);
    }
    ctx.lineWidth=4.0; ctx.strokeStyle='#563118'; ctx.stroke();
    ctx.setLineDash([4,3]); ctx.lineWidth=2.2; ctx.strokeStyle='#ffac4a'; ctx.stroke();
    ctx.restore();
  }
  if (options.parkedRides?.length && (options.full || !options.flying)) {
    ctx.save();
    ctx.font = 'bold 9px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const drawn = [];
    for (const ride of options.parkedRides) {
      const x = left+ride.x*scale, y = top+ride.z*scale;
      if (x<3 || x>w-3 || y<3 || y>h-3) continue;
      if (!options.full && Math.hypot(ride.x-player.x,ride.z-player.z) > 90) continue;
      if (drawn.some(mark => Math.hypot(x-mark[0],y-mark[1])<13)) continue;
      drawn.push([x,y]);
      disk(ctx,x,y,6.5,'#254641');
      ctx.fillStyle = ride.kind === 'bike' ? '#e4f4df' : '#ffc06b';
      ctx.fillText(ride.kind === 'bike' ? 'B' : 'S',x,y+.4);
    }
    ctx.restore();
  }
  if (!options.full) {
    for (const l of landmarks) {
      const x = left + l.x * scale, y = top + l.z * scale;
      disk(ctx,x,y,4.2,'#222a22'); disk(ctx,x,y,3, l.id === selected || visited.has(l.id) ? '#ffab56':'#ece2cb');
    }
  }
  let stops;
  if (options.full) {
    const project=p=>({x:left+p.x*scale,y:top+p.z*scale});
    const anchors=landmarks.map(project), reserved=[project(player)];
    if (options.objective) {
      const flag=project(options.objective);
      reserved.push({x:flag.x+3,y:flag.y-6});
    }
    stops=spaceMapStops(anchors,w,h,reserved);
    for(const [i,stop] of stops.entries()) {
      const a=anchors[i];
      if(stop.hidden || Math.hypot(stop.x-a.x,stop.y-a.y)<13)continue;
      ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(stop.x,stop.y);
      ctx.strokeStyle='#1c322f';ctx.lineWidth=2.5;ctx.stroke();
      ctx.strokeStyle='#ffcc98';ctx.lineWidth=1;ctx.stroke();
      disk(ctx,a.x,a.y,2,'#1c322f');
    }
  }
  if (options.objective) {
    const x = left + options.objective.x * scale, y = top + options.objective.z * scale;
    disk(ctx, x, y, 5, '#203c35');
    disk(ctx, x, y, 3, '#ffa348');
    ctx.fillStyle = '#203c35';
    ctx.fillRect(x - 1, y - 14, 12, 8);
    ctx.fillRect(x - 1, y - 9, 2, 10);
    for (let row = 0; row < 2; row++) for (let col = 0; col < 3; col++) {
      ctx.fillStyle = (row + col) % 2 ? '#ff9b3d' : '#fff2cf';
      ctx.fillRect(x + col * 3, y - 13 + row * 3, 3, 3);
    }
  }
  ctx.save();
  ctx.translate(left + player.x * scale, top + player.z * scale); ctx.rotate(-player.yaw);
  ctx.beginPath(); ctx.moveTo(0,-8); ctx.lineTo(5.5,6); ctx.lineTo(0,3); ctx.lineTo(-5.5,6); ctx.closePath();
  ctx.fillStyle = '#fff6df'; ctx.fill(); ctx.strokeStyle = '#313c31'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.restore();
  ctx.font = 'bold 10px monospace'; ctx.textAlign = 'center';
  ctx.fillStyle = '#262c24cc'; ctx.fillRect(w - 21, 3, 17, 17);
  ctx.fillStyle = '#fff0d6'; ctx.fillText('N', w - 12, 15);
  if (options.full) {
    const meters = [10, 25, 50, 100, 200, 500].find(length => length * scale >= w * 0.10) ?? 500, bar = meters * scale;
    ctx.fillStyle='#202921d9'; ctx.fillRect(6,h-23,bar+12,19);
    ctx.fillStyle='#f7ebd4'; ctx.fillRect(12,h-8,bar,1.5);
    ctx.fillText(meters+' m',12+bar/2,h-11);
  }
  return stops;
}
