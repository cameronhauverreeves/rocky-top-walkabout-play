import { buildings } from './geography.js';

export const ROBINSON_ID = 'w515682143';
export const ROBINSON_ENTRY_EDGE = 6;
export const ROBINSON_REAR_EDGE = 24;
export const ROBINSON_REAR_FRACTION = .25;
export const ROBINSON_LOBBY = Object.freeze({
  width: 7.04, depth: 8, height: 3.45, doorWidth: 2.2, doorHeight: 2.36
});

// The checkerboard gable projects into the southeast courtyard. Work in metres
// along its face (u) and into the lobby (v), with the paired doors at the origin.
const ring = buildings.find(building => building.id === ROBINSON_ID).ring;
const a = ring[ROBINSON_ENTRY_EDGE], b = ring[ROBINSON_ENTRY_EDGE + 1];
const span = Math.hypot(b[0] - a[0], b[1] - a[1]);
const ux = (b[0] - a[0]) / span, uz = (b[1] - a[1]) / span;
const x0 = (a[0] + b[0]) / 2, z0 = (a[1] + b[1]) / 2;

export function robinsonPoint(u, v) {
  return [x0 + ux*u + uz*v, z0 + uz*u - ux*v];
}
export function robinsonLocal(x, z) {
  return [(x-x0)*ux + (z-z0)*uz, (x-x0)*uz - (z-z0)*ux];
}

const ra=ring[ROBINSON_REAR_EDGE], rb=ring[ROBINSON_REAR_EDGE+1];
const rspan=Math.hypot(rb[0]-ra[0],rb[1]-ra[1]);
const rx=(rb[0]-ra[0])/rspan, rz=(rb[1]-ra[1])/rspan;
const rx0=ra[0]+rx*rspan*ROBINSON_REAR_FRACTION, rz0=ra[1]+rz*rspan*ROBINSON_REAR_FRACTION;
// Rear (s,d) axes run along the rear facade and *out* toward Geier Court.
export function robinsonRearPoint(s,d) {
  return [rx0+rx*s-rz*d,rz0+rz*s+rx*d];
}
function rearLocal(x,z) {
  return [(x-rx0)*rx+(z-rz0)*rz,-(x-rx0)*rz+(z-rz0)*rx];
}
export const rearStair={landing:1.25, run:.36, count:9, rise:.157, apron:1.75};
const stairEnd=rearStair.landing+rearStair.run*rearStair.count;
export function rearFloor(groundAt) {
  const highEdge=Math.max(...[-2,0,2].map(s=>groundAt(...robinsonRearPoint(s,stairEnd))));
  return highEdge+.10+rearStair.count*rearStair.rise;
}
export function rearStairHeight(floor,d) {
  const n=Math.max(0,Math.min(rearStair.count,Math.ceil((d-rearStair.landing)/rearStair.run)));
  return floor-n*rearStair.rise;
}
export function rearFootHeight(groundAt,floor,s,d) {
  const t=Math.max(0,Math.min(1,(d-stairEnd)/rearStair.apron));
  const base=rearStairHeight(floor,stairEnd), finish=groundAt(...robinsonRearPoint(s,stairEnd+rearStair.apron))+.12;
  return base+(finish-base)*t;
}
export const rearHalfWidth=d=>1.38+.64*Math.min(1,Math.max(0,(d-rearStair.landing)/(stairEnd-rearStair.landing)))**2;

const passageEnd=s=>robinsonLocal(...robinsonRearPoint(s,0));
export const ROBINSON_PASSAGE={
  polygon:[[-3.30,8],[-1.40,8],[-1.40,10.6],[-6.28,14.82],
    passageEnd(-1.1),passageEnd(1.1),[-8.40,13.9],[-3.30,9.50]],
  openEdges:[0,4],gradeBreaks:[9.45,15],height:2.84
};

export function robinsonFloor(groundAt) {
  // The sampled earth rises a little in front of the bay. Clear both the
  // threshold and the existing courtyard walk where our apron meets it.
  return Math.max(...[-2,0,2].map(u => groundAt(...robinsonPoint(u,-1.35)))) + .17;
}

function corridorY(front,rear,v) {
  const [start,end]=ROBINSON_PASSAGE.gradeBreaks;
  const t=Math.max(0,Math.min(1,(v-start)/(end-start)));
  return front+(rear-front)*t;
}
export function robinsonPassageFloor(groundAt,u,v) {
  return corridorY(robinsonFloor(groundAt),rearFloor(groundAt),v);
}

function passageAt(u,v,padding=0) {
  const {polygon,openEdges}=ROBINSON_PASSAGE;
  let inside=false;
  for(let i=0;i<polygon.length;i++){
    const a=polygon[i],b=polygon[(i+1)%polygon.length],du=b[0]-a[0],dv=b[1]-a[1];
    if((a[1]>v)!==(b[1]>v) && u < a[0]+du*(v-a[1])/dv) inside=!inside;
    if(padding && !openEdges.includes(i)){
      const t=Math.max(0,Math.min(1,((u-a[0])*du+(v-a[1])*dv)/(du*du+dv*dv)));
      if(Math.hypot(u-a[0]-t*du,v-a[1]-t*dv)<padding) return false;
    }
  }
  return inside;
}

export const apron = { halfWidth: 2.13, levelDepth: 1.32, end: 3.72 };
export function apronHeight(groundAt, floor, u, depth) {
  if (depth <= apron.levelDepth) return floor;
  const t = Math.min(1,(depth - apron.levelDepth)/(apron.end - apron.levelDepth));
  const pavement = groundAt(...robinsonPoint(u,-apron.end)) + .11;
  return floor + (pavement - floor)*t;
}

export function createRobinsonAccess(groundAt) {
  const floor = robinsonFloor(groundAt), rear=rearFloor(groundAt);
  const {width, depth, height, doorHeight, doorWidth} = ROBINSON_LOBBY;
  // These clearances account for Davy’s shoulders at frames and partitions.
  const jamb = doorWidth/2 - .20, wall = width/2 - .23;
  function near(x,z) {
    return x>x0-23 && x<x0+8 && z>z0-16 && z<z0+8;
  }
  function canStand(x,z) {
    if (!near(x,z)) return;
    const [u,v] = robinsonLocal(x,z);
    const [s,d]=rearLocal(x,z);
    if (d>=-.2 && d<=stairEnd+.15 && Math.abs(s)<rearHalfWidth(d)+.24) {
      if (d<.2) return Math.abs(s)<jamb;
      if (Math.abs(s)>rearHalfWidth(d)-.16) return false;
      return d<rearStair.landing-.05 || d>stairEnd-.10 || Math.abs(s)>.15;
    }
    if (d<0 && d>-1.10 && Math.abs(Math.abs(s)-doorWidth/2)<.19) return false;
    if (v>=depth-.25 && v<=depth+.25 && u>-3.30+.20 && u<-1.40-.20) return true;
    if (passageAt(u,v)) return passageAt(u,v,.20);
    if (v >= -.19 && v <= .24 && Math.abs(u) < width/2 + .12) return Math.abs(u) < jamb;
    if (v < 0 || v > depth+.2 || Math.abs(u) > width/2+.2) return;
    if (v <= 1.12 && Math.abs(Math.abs(u) - doorWidth/2) < .19) return false;
    return Math.abs(u) < wall && v < depth-.22;
  }
  function inLobby(x,z) {
    if (!near(x,z)) return false;
    const [u,v] = robinsonLocal(x,z);
    return v >= 0 && v <= depth && Math.abs(u) <= width/2;
  }
  return {
    canStand, inLobby,
    surface(x,z) {
      if (!near(x,z)) return;
      const [u,v] = robinsonLocal(x,z);
      const [s,d]=rearLocal(x,z);
      if (d>=-.04 && d<=stairEnd+rearStair.apron && Math.abs(s)<=rearHalfWidth(d)) {
        return d<=stairEnd ? rearStairHeight(rear,d) : rearFootHeight(groundAt,rear,s,d);
      }
      if (passageAt(u,v)) return corridorY(floor,rear,v);
      if (v >= 0 && v <= depth && Math.abs(u) <= width/2) return floor;
      if (v < 0 && -v <= apron.end && Math.abs(u) <= apron.halfWidth) return apronHeight(groundAt,floor,u,-v);
    },
    ceiling(x,z) {
      if (!near(x,z)) return;
      const [u,v] = robinsonLocal(x,z);
      const [s,d]=rearLocal(x,z);
      if (Math.abs(s)<=doorWidth/2 && d>=-.18 && d<=.16) return rear+doorHeight;
      if (v>=depth-.1 && v<=depth+.1 && u>=-3.30 && u<=-1.40) return floor+2.52;
      if (passageAt(u,v)) return corridorY(floor,rear,v)+ROBINSON_PASSAGE.height;
      if (Math.abs(u) <= doorWidth/2 && v >= -.16 && v <= .18) return floor+doorHeight;
      if (v > 0 && v <= depth && Math.abs(u) <= width/2) return floor+height;
    }
  };
}
