import { contours, polygon, polyline } from './campus-map.js';
import { boundsOf } from './campus-surfaces.js';
import { groundAt, quarryBounds, quarryBuildings, quarryLots, quarryRoads } from './quarry-layout.js';
import { deckRing, quarryCourt, quarryPools, walks } from './quarry-amenities.js';
import { travelBounds } from './quarry-backdrop.js';
import { adjacentRoofs,adjacentStreets } from './quarry-neighbors.js';

let plate;
let outside;
function surroundings(ctx,{left,top,scale}){
  const {minX,maxX,minZ,maxZ}=travelBounds,w=maxX-minX,h=maxZ-minZ;
  if(!outside){
    outside=document.createElement('canvas');outside.width=Math.ceil(w*2);outside.height=Math.ceil(h*2);
    const ink=outside.getContext('2d');ink.scale(2,2);ink.translate(-minX,-minZ);
    ink.fillStyle='#527058';ink.fillRect(minX,minZ,w,h);ink.lineJoin=ink.lineCap='round';
    for(const [width,points] of adjacentStreets){
      ink.beginPath();polyline(ink,points,false);ink.strokeStyle='#40564c';ink.lineWidth=width+.9;ink.stroke();
      ink.strokeStyle='#a5a18e';ink.lineWidth=width;ink.stroke();
    }
    for(const [,ring] of adjacentRoofs)polygon(ink,{ring},'#ab9375','#665c50');
  }
  ctx.drawImage(outside,left+minX*scale,top+minZ*scale,w*scale,h*scale);
}
function cartography() {
  if (plate) return plate;
  const {minX,maxX,minZ,maxZ}=quarryBounds;
  const scale=2;
  plate=document.createElement('canvas');
  plate.width=Math.ceil((maxX-minX)*scale);
  plate.height=Math.ceil((maxZ-minZ)*scale);
  const ctx=plate.getContext('2d');
  ctx.scale(scale,scale);
  ctx.translate(-minX,-minZ);
  ctx.fillStyle='#527058';
  ctx.fillRect(minX,minZ,maxX-minX,maxZ-minZ);
  contours(ctx,quarryBounds,groundAt);
  for(const lot of quarryLots)polygon(ctx,lot,'#73776e','#475b50');
  ctx.lineCap='round';ctx.lineJoin='round';
  for(const road of quarryRoads){
    const walk=['footway','path','steps'].includes(road.type);
    ctx.beginPath();polyline(ctx,road.points,false);
    ctx.lineWidth=(road.width || (walk?2:6))+.9;
    ctx.strokeStyle='#40564c';ctx.stroke();
    ctx.lineWidth=road.width || (walk?2:6);
    ctx.strokeStyle=walk?'#dbccab':'#a5a18e';ctx.stroke();
  }
  for(const walk of walks){
    ctx.beginPath();polyline(ctx,walk,false);ctx.lineWidth=1.65;ctx.strokeStyle='#d8c9a7';ctx.stroke();
  }
  polygon(ctx,{ring:deckRing},'#c3b69a');
  polygon(ctx,quarryCourt,'#687c69','#485f52');
  for(const pool of quarryPools)polygon(ctx,pool,'#6dabb0','#e6d8b6');
  for(const b of quarryBuildings){
    polygon(ctx,b,b.kind==='clubhouse'?'#bd8252':'#ab9375','#665c50');
  }
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 5px sans-serif';
  for(const b of quarryBuildings){
    const number=b.name.match(/\d+/)?.[0];
    if(b.kind!=='apartment'||!number)continue;
    const box=boundsOf(b.ring);
    const x=(box.minX+box.maxX)/2,z=(box.minZ+box.maxZ)/2;
    ctx.strokeStyle='#756c57';ctx.lineWidth=.95;ctx.strokeText(number,x,z);
    ctx.fillStyle='#fff0c9';ctx.fillText(number,x,z);
  }
  return plate;
}
// Keep neighboring stops separately tappable when the entire property fits on a phone.
function spaceMarkers([club,pool]) {
  const gap=Math.hypot(club.x-pool.x,club.y-pool.y);
  if(gap<=0 || gap>=32)return;
  const scale=(32-gap)/(2*gap),dx=scale*(club.x-pool.x),dy=scale*(club.y-pool.y);
  club.x+=dx;club.y+=dy;pool.x-=dx;pool.y-=dy;
}
export const quarryMap={bounds:quarryBounds,cartography,surroundings,spaceMarkers,miniSpan:180,aerialURL:'./assets/quarry-aerial.jpg'};
