import { parkedCarBlocks } from './parked-cars.js';
import { parkedRideMesh } from './parked-ride-model.js';
import { sharedRideSites } from './shared-ride-sites.js';
import { studentRideSites } from './student-ride-routes.js';

const storageKey = 'rocky-top-walkabout:shared-rides:v1';
const pickupRadius = 3.2;
const movingPickupRadius = 4;
const sites = [...sharedRideSites,...studentRideSites];
const siteById = new Map(sites.map(site => [site.id,site]));
const studentIds = new Set(studentRideSites.map(site=>site.id));
const validLocation = spot => spot && ['campus','quarry'].includes(spot.district) &&
  [spot.x,spot.z,spot.y,spot.yaw].every(Number.isFinite);

export function createSharedRides(T,scene,campus,{district='campus',storage}={}) {
  let saved;
  try { saved=JSON.parse(storage?.getItem(storageKey)); } catch {}
  const moved = new Map(Object.entries(saved?.moved ?? {}).filter(([id,spot])=>siteById.has(id) && validLocation(spot)));
  let heldId = siteById.has(saved?.held) && (!studentIds.has(saved.held) || moved.has(saved.held)) ? saved.held : null;
  const meshes = Object.fromEntries(['bike','scooter'].map(kind=>[kind,parkedRideMesh(T,scene,kind,sites.length)]));
  const pose = new T.Object3D();
  let focus=null;
  let available=[];
  function record(id) {
    const site = siteById.get(id);
    if (!site) return null;
    const spot = moved.get(id) ?? site;
    const y = spot.district===district ? campus.surfaceHeight(spot.x,spot.z,spot.y) : spot.y;
    return {...site,x:spot.x,z:spot.z,y,yaw:spot.yaw,district:spot.district};
  }
  function redraw() {
    // A student's vehicle joins the parked fleet after its first handover.
    available=sites.filter(site=>site.id!==heldId && (!studentIds.has(site.id) || moved.has(site.id)))
      .map(site=>record(site.id)).filter(ride=>ride.district===district);
    drawNearby();
  }
  function drawNearby() {
    for(const mesh of Object.values(meshes)) mesh.count=0;
    for(const ride of available) {
      if(focus && Math.hypot(focus.x-ride.x,focus.z-ride.z)>190)continue;
      const mesh=meshes[ride.kind], dx=.51*Math.sin(ride.yaw), dz=.51*Math.cos(ride.yaw);
      const front=campus.surfaceHeight(ride.x-dx,ride.z-dz,ride.y), back=campus.surfaceHeight(ride.x+dx,ride.z+dz,ride.y);
      const pitch=Math.atan2(front-back,1.02);
      pose.rotation.set(pitch,ride.yaw,-.072,'YXZ');
      pose.position.set(ride.x,(front+back)*.5+.013,ride.z);
      pose.updateMatrix();
      mesh.setMatrixAt(mesh.count++,pose.matrix);
    }
    for(const mesh of Object.values(meshes)) { mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere(); }
  }
  function setFocus(x,z) {
    if(!Number.isFinite(x) || !Number.isFinite(z) || focus && Math.hypot(x-focus.x,z-focus.z)<30)return;
    focus={x,z};
    drawNearby();
  }
  function persist() {
    try { storage?.setItem(storageKey,JSON.stringify({held:heldId,moved:Object.fromEntries(moved)})); } catch {}
  }
  function reachable(player,ride,distance) {
    if(!Number.isFinite(player.floorY) || !Number.isFinite(ride.y) || Math.abs(player.floorY-ride.y)>1.15)return false;
    const steps=Math.max(1,Math.ceil(distance/.32));
    for(let i=1;i<=steps;i++) {
      const t=i/steps, x=player.x+(ride.x-player.x)*t, z=player.z+(ride.z-player.z)*t;
      const expected=player.floorY+(ride.y-player.floorY)*t;
      const y=campus.surfaceHeight(x,z,expected);
      if(!Number.isFinite(y) || Math.abs(y-expected)>.55 || !campus.canStand(x,z,y) || parkedCarBlocks(scene,x,z,y))return false;
    }
    return true;
  }
  function nearest(player,kind,radius=pickupRadius,exclude) {
    let nearest=null, min=radius;
    for(const ride of available) {
      if((kind && ride.kind!==kind)||exclude?.includes(ride.id))continue;
      const distance=Math.hypot(player.x-ride.x,player.z-ride.z);
      if(distance<=min && (radius===Infinity || reachable(player,ride,distance))) {nearest=ride;min=distance;}
    }
    return nearest;
  }
  function hold(ride) {
    const id=ride.id;
    heldId=id;
    moved.set(id,{district,x:ride.x,z:ride.z,y:ride.y,yaw:ride.yaw});
    redraw();persist();
    return ride;
  }
  function restore(id,pose){
    const site=siteById.get(id);
    if(heldId || !site || site.kind!==pose.mode || !Number.isFinite(pose.floorY))return;
    hold({...site,x:pose.x,z:pose.z,y:pose.floorY,yaw:pose.heading});
  }
  function mount(id,player) {
    const ride=available.find(item=>item.id===id);
    if(heldId || !ride)return null;
    const distance=Math.hypot(player.x-ride.x,player.z-ride.z);
    return distance<=pickupRadius && reachable(player,ride,distance) ? hold(ride) : null;
  }
  function isClaimed(id) {
    return studentIds.has(id) && moved.has(id);
  }
  function canClaimOccupied(ride,player) {
    if(heldId || !studentIds.has(ride?.id) || isClaimed(ride.id)) return false;
    const site=siteById.get(ride.id);
    if(site.district!==district || site.kind!==ride.kind || !Number.isFinite(ride.yaw)) return false;
    const distance=Math.hypot(player.x-ride.x,player.z-ride.z);
    return distance<=movingPickupRadius && reachable(player,ride,distance);
  }
  function claimOccupied(ride,player) {
    return canClaimOccupied(ride,player) ? hold(ride) : null;
  }
  function parkingSpot(player) {
    const yaw=player.yaw,cos=Math.cos(yaw),sin=Math.sin(yaw);
    for(const [side,back] of [[.94,0],[-.94,0],[0,1.12],[0,-1.12],[0,0]]) {
      const x=player.x+side*cos+back*sin, z=player.z-side*sin+back*cos;
      const y=campus.surfaceHeight(x,z,player.floorY);
      if(!Number.isFinite(y) || !Number.isFinite(yaw) || Math.abs(y-player.floorY)>.72)continue;
      if(!reachable(player,{x,z,y},Math.hypot(side,back)))continue;
      const clear=[-.78,0,.78].every(d=>{
        const px=x+d*sin,pz=z+d*cos;
        return campus.canStand(px,pz,y) && Math.abs(campus.surfaceHeight(px,pz,y)-y)<.45 && !parkedCarBlocks(scene,px,pz,y);
      });
      if(clear && !available.some(ride => Math.abs(ride.y-y)<1.2 && Math.hypot(ride.x-x,ride.z-z)<.82))return {x,z,y,yaw,district};
    }
    return null;
  }
  function remember(player) {
    if(!heldId) return;
    const spot=parkingSpot(player);
    if(spot) {moved.set(heldId,spot);persist();}
  }
  function releaseHeld() {
    const id=heldId;
    if(!id) return null;
    heldId=null;redraw();persist();return record(id);
  }
  function park(player) {
    if(!heldId)return null;
    const spot=parkingSpot(player);
    if(!spot)return null;
    moved.set(heldId,spot);return releaseHeld();
  }
  redraw();
  return {nearest,mount,restore,park,isClaimed,canClaimOccupied,claimOccupied,remember,releaseHeld,setFocus,
    parked:()=>available,get held(){return record(heldId);}};
}
