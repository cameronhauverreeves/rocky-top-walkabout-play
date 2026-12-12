import {campusWays} from './campus-ways.js';
import {points} from './geography.js';
import {makePath,along,nearestOnSegment} from './campus-surfaces.js';

// Ordered runs of the same OSM carriageways used by the street renderer. A
// tuple selects part of a way or follows a two-way street in reverse.
const circuits={
  union:[
    1430899222,686489223,[826542444,3,0],19527973,256623207,1243174975,1243174974,826542445,
    19527975,1311492332,1311492331,1311492330,1311492329,[1028729953,2,0],19523782
  ],
  athletics:[
    [1312011829,8,0],1362619339,1362619337,[19542360,0,3],[1430899218,5,25]
  ],
  cumberland:[
    1073661104,[827216456,3,0],[1256973143,5,0],[827216458,16,6],[830696984,7,48],829539266,1252752838
  ]
};
const waysById=new Map(campusWays.map(w=>[w.id,w]));
// Two-way streets with no loop of their own. Cars drive to the end, turn
// round and come back on the other side of the road.
export const sideStreets=[
  'Neyland Drive','Cumberland Avenue','Clinch Avenue','Melrose Avenue','Lake Avenue','20th Street',
  'South 17th Street','Todd Helton Drive','Fraternity Park Drive Southwest','Joe Johnson Drive',
  'University Commons Way','Middle Drive','Laurel Avenue','White Avenue','Caledonia Avenue',
  'Phillip Fulmer Way','Peyton Manning Pass','Chamique Holdsclaw Drive','James Agee Street',
];
const near=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1])<1;
const wayLength=w=>w.points.reduce((sum,p,i)=>i?sum+Math.hypot(p[0]-w.points[i-1][0],p[1]-w.points[i-1][1]):0,0);
// The longest run of connected two-way carriageway under one street name.
export function streetRuns(name,used,rendered){
  const pool=campusWays.filter(w=>w.name===name&&w.type!=='service'&&w.tags?.oneway!=='yes'&&!w.bridge&&
    !(w.layer>0)&&w.tags?.tunnel!=='yes'&&!used.has(w.id)&&(!rendered||rendered.has(w.id))&&w.points.length>1);
  let best=[],bestLength=0;
  const left=new Set(pool);
  while(left.size){
    const seed=[...left].sort((a,b)=>wayLength(b)-wayLength(a))[0];left.delete(seed);
    const chain=[[seed,0,seed.points.length-1]];
    for(const atEnd of [true,false]){
      for(let grown=true;grown;){
        grown=false;
        const [way,first,last]=atEnd?chain.at(-1):chain[0];
        const tip=way.points[atEnd?last:first];
        for(const next of left){
          const a=next.points[0],b=next.points.at(-1),end=next.points.length-1;
          let run=null;
          if(atEnd)run=near(a,tip)?[next,0,end]:near(b,tip)?[next,end,0]:null;
          else run=near(b,tip)?[next,0,end]:near(a,tip)?[next,end,0]:null;
          if(!run)continue;
          left.delete(next);atEnd?chain.push(run):chain.unshift(run);grown=true;break;
        }
      }
    }
    const length=chain.reduce((sum,[w])=>sum+wayLength(w),0);
    if(length>bestLength){best=chain;bestLength=length;}
  }
  if(bestLength<180)return null;
  const forward=best.map(([w,first,last])=>[+w.id.slice(1),first,last]);
  return {length:bestLength,runs:[...forward,...forward.slice().reverse().map(([id,first,last])=>[id,last,first])]};
}
const mod=(n,m)=>(n%m+m)%m;
// Align the model and hitbox to the chord between the axles. A single
// map segment can be shorter than the wheelbase at a rounded junction.
const onLoop=(route,d)=>along(route,mod(d,route.length));
export function routePose(route,station){
  const a=onLoop(route,station-1.15),b=onLoop(route,station+1.15);
  return {...onLoop(route,station),yaw:Math.atan2(b.x-a.x,b.z-a.z)};
}

// Sample curvature once, then propagate speed limits backwards by braking
// distance, including across the loop seam. The runtime lookup is O(1).
function bendLimits(route){
  const n=Math.ceil(route.length*2),step=route.length/n;
  const limits=new Float32Array(n);
  for(let i=0;i<n;i++){
    const d=i*step,a=onLoop(route,d-1.5),b=onLoop(route,d+1.5);
    const turn=Math.acos(Math.max(-1,Math.min(1,a.nx*b.nx+a.nz*b.nz)));
    limits[i]=Math.min(100,3*3.8/Math.max(.001,turn));
  }
  for(let i=2*n-1;i>=0;i--){
    const j=i%n;
    limits[j]=Math.min(limits[j],limits[(j+1)%n]+2*3.2*step);
  }
  for(let i=0;i<n;i++)limits[i]=Math.sqrt(limits[i]);
  return limits;
}
export function nearestStation(route,x,z){
  let best={dist:Infinity,station:0};
  for(const seg of route.segments){
    const p=nearestOnSegment(seg,x,z);
    if(p.dist<best.dist)best={dist:p.dist,station:p.at};
  }
  return best;
}
export function trafficRoutes({rendered}={}){
  const result={},all={...circuits};
  const used=new Set(Object.values(circuits).flat().map(run=>'w'+(Array.isArray(run)?run[0]:run)));
  for(const street of sideStreets){
    const found=streetRuns(street,used,rendered);
    if(!found)continue;
    for(const [id] of found.runs)used.add('w'+id);
    all[street]=found.runs;
  }
  for(const [name,runs] of Object.entries(all)){
    const coords=[];
    for(const run of runs){
      const [id,first=0,last]=Array.isArray(run)?run:[run];
      const way=waysById.get('w'+id),end=last??(way.points.length-1),step=Math.sign(end-first);
      // Positive offset is on the driver's right in east/south coordinates.
      const lane=way.tags?.oneway==='yes' ? (way.width>5&&way.name!=='Andy Holt Avenue'?1.25:0)
        : way.width>=12?4.15:Math.min(1.65,way.width*.25);
      for(let i=first;i!==end;i+=step){
        const [x,z]=way.points[i],next=way.points[i+step],dx=next[0]-x,dz=next[1]-z,len=Math.hypot(dx,dz);
        if(len>.05)coords.push({x,z,dx:dx/len,dz:dz/len,width:lane});
      }
    }
    if(!circuits[name]){
      // Leave the intersection clear. Trim along the survey, since the
      // last few metres of some streets include a bend or a width change.
      for(let end=0;end<2;end++){
        const half=coords.length/2;
        coords.push(...coords.splice(0,half));
        let trim=7.5+coords[0].width;
        while(trim>0){
          const [a,b]=coords,length=Math.hypot(b.x-a.x,b.z-a.z);
          if(length>=trim+1){
            a.x+=a.dx*trim;a.z+=a.dz*trim;
            break;
          }
          // Discard the segment on both approaches, keeping the reverse
          // lane tangent to the new turning circle.
          trim-=length;
          coords.shift();coords.pop();
        }
      }
    }
    const vertices=coords.map((v,i)=>{
      const p=coords[(i+coords.length-1)%coords.length],miter=Math.max(1.0,1+p.dx*v.dx+p.dz*v.dz);
      return [v.x-(p.dz*p.width+v.dz*v.width)/miter,v.z+(p.dx*p.width+v.dx*v.width)/miter];
    });
    // Round junctions inside the carriageway; cars turn through a short arc.
    const corners=[];
    for(const [i,b] of vertices.entries()){
      const prev=mod(i-1,vertices.length),next=(i+1)%vertices.length;
      // Out-and-back streets reverse at a shared centreline point. The
      // offset normals cancel there, pinching both lanes together for up
      // to a block. Keep the lanes apart through a half-circle instead.
      const v=coords[i],p=coords[prev];
      const terminal=j=>!circuits[name]&&(j===0||j===coords.length/2);
      if(terminal(i)){
        const r=v.width;
        for(let j=0;j<=12;j++){
          const angle=Math.PI*j/12,side=r*Math.cos(angle),back=-r*Math.sin(angle);
          corners.push([v.x+v.dx*back+v.dz*side,v.z+v.dz*back-v.dx*side]);
        }
        continue;
      }
      const inset=(p)=>{const dx=p[0]-b[0],dz=p[1]-b[1],d=Math.hypot(dx,dz),f=Math.min(.36,3/Math.max(.01,d));return [b[0]+f*dx,b[1]+f*dz];};
      // Use the actual ends of the arc, not the cancelled centreline
      // miter. Otherwise the adjacent corner intrudes into oncoming traffic.
      const laneEnd=(j,tangent)=>terminal(j)
        ? [coords[j].x-tangent.dz*tangent.width,coords[j].z+tangent.dx*tangent.width]
        : vertices[j];
      const s=inset(laneEnd(prev,p)),e=inset(laneEnd(next,v));
      for(const t of [0,.5,1]){
        const u=1-t;corners.push([u*u*s[0]+2*t*u*b[0]+t*t*e[0],u*u*s[1]+2*t*u*b[1]+t*t*e[1]]);
      }
    }
    corners.push(corners[0]);
    const route=makePath({name,points:corners});
    route.street=!circuits[name];
    route.bendLimits=bendLimits(route);
    route.crossings=[];
    for(const w of campusWays){
      if(w.tags?.footway!=='crossing'||w.bridge)continue;
      // Intersect the paint's centreline with this traffic lane, so nearby
      // parallel crossings across the median cannot stop the wrong traffic.
      for(let i=1;i<w.points.length;i++){
        const [x,z]=w.points[i-1],dx=w.points[i][0]-x,dz=w.points[i][1]-z;
        for(const seg of route.segments){
          if(Math.max(x,x+dx)<Math.min(seg.ax,seg.bx)||Math.min(x,x+dx)>Math.max(seg.ax,seg.bx)||
             Math.max(z,z+dz)<Math.min(seg.az,seg.bz)||Math.min(z,z+dz)>Math.max(seg.az,seg.bz))continue;
          const cross=seg.ux*dz-seg.uz*dx;
          if(Math.abs(cross)<.001)continue;
          const sx=x-seg.ax,sz=z-seg.az,d=(sx*dz-sz*dx)/cross,t=(sx*seg.uz-sz*seg.ux)/cross;
          if(d>=0&&d<=seg.length&&t>=0&&t<=1)route.crossings.push(seg.start+d);
        }
      }
    }
    result[name]=route;
  }
  const marker=points.find(p=>p.name==='Volunteer Blvd.@Middle Dr. Nb');
  result.union.stop=nearestStation(result.union,marker.x,marker.z).station-3;
  return result;
}
