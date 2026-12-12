// Only allocate a crowd for the active event. The game supplies both the
// contact radius and the animated positions, including when frames are slow.
import { createCampusWalkerFactory } from './campus-person.js';
import { hazardHeight, hazardPoses, tagRadius } from './campus-sidequests.js';

function actors(group,T,id,player,heightAt,reduced,resources) {
  const steward=id==='storm-field';
  const person=createCampusWalkerFactory(T);
  const ring=new T.RingGeometry(tagRadius-.065,tagRadius,24);
  ring.rotateX(-Math.PI/2);
  const paint=new T.MeshBasicMaterial({color:steward?'#d1ef46':'#ff8e39'});
  const hit=new T.MeshBasicMaterial({color:'#fff1ac'});
  resources.add(hit);
  const initial=hazardPoses(id,0);
  const crowd=initial.map((point,i)=>{
    const who=person({name:steward?'Gate 21 steward':'Kickoff fan',role:'fan',backpack:false},i);
    const {figure,torso,limbs}=who;
    const mark=new T.Mesh(ring,paint);
    group.add(figure,mark);
    function patch(parent,color,x,y,z,w,h,d) {
      const cloth=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshLambertMaterial({color}));
      cloth.position.set(x,y,z);
      parent.add(cloth);
    }
    if (steward) {
      patch(torso,'#c2fc38',0,1.18,0,.404,.44,.276);
      patch(torso,'#fff7d7',0,1.14,0,.412,.065,.281);
      for (const k of [-1,1]) patch(torso,'#fff7d7',k*.105,1.28,0,.037,.235,.284);
    } else {
      // A raised orange foam finger with a white number one on either side.
      const hand=limbs[i%2].arm;
      patch(hand,'#f78021',0,-.49,.049,.22,.28,.105);
      patch(hand,'#f78021',-.069,-.70,.049,.082,.22,.105);
      patch(hand,'#fff2d4',0,-.49,.049,.041,.16,.113);
      patch(hand,'#fff2d4',0,-.42,.049,.105,.028,.112);
    }
    return {...who,mark};
  });
  return run=>{
    const pose=player();
    (run.hazards??initial).forEach(({x,z,yaw,stride},i)=>{
      const {figure,limbs,mark}=crowd[i];
      mark.visible=figure.visible=Math.hypot(x-pose.x,z-pose.z)<50;
      if (!figure.visible) return;
      const y=hazardHeight(id,x,z,heightAt);
      const tagged=run.tag===i && run.immuneUntil>run.motionTime;
      const swing=reduced ? 0 : Math.sin(stride);
      mark.material=tagged?hit:paint;
      mark.position.set(x,y+.07,z);
      figure.position.set(x,y+.046*Math.abs(swing),z);
      figure.rotation.y=tagged ? Math.atan2(pose.x-x,pose.z-z) : yaw;
      for (const {leg,knee,arm,side} of limbs) {
        leg.rotation.x=.38*side*swing;
        knee.rotation.x=.36*Math.max(0,side*swing);
        arm.rotation.x=steward ? (tagged?-1.4:-.35)+.32*side*swing : -.32;
        arm.rotation.z=side*(steward ? .51 : 2.07+.31*swing);
      }
    });
  };
}

function exams(group,T,player,reduced) {
  const paper=new T.MeshBasicMaterial({color:'#fff2c8'});
  const red=new T.MeshBasicMaterial({color:'#c63c20'});
  const box=new T.BoxGeometry(1,1,1);
  const swarm=Array.from({length:6},()=>{
    const page=new T.Group();
    group.add(page);
    for (const [ink,x,y,w,h] of [[paper,0,0,.24,.31],[red,-.043,.01,.026,.18],
        [red,.001,.087,.108,.027],[red,-.008,.012,.097,.026],[red,0,-.105,.15,.012]]) {
      const mark=new T.Mesh(box,ink);
      mark.scale.set(w,h,ink===paper ? .005 : .011);
      mark.position.set(x,y,0);
      page.add(mark);
    }
    return page;
  });
  return run=>{
    group.visible=!!run.curse;
    if (!group.visible) return;
    const {gap,path}=run.curse, t=reduced?0:run.motionTime;
    const pose=player();
    // Leave the swarm on the trail. Two circling papers warn the player
    // that the curse is still close, even when looking straight ahead.
    let anchor=pose, remaining=gap;
    for(let i=path.length-1;i>=0 && remaining>0;i--) {
      const p=path[i];
      const length=Math.hypot(p.x-anchor.x,p.z-anchor.z);
      if (length>=remaining) {
        const t=remaining/length,y=anchor.floorY??anchor.y;
        anchor={x:anchor.x+t*(p.x-anchor.x),y:y+t*(p.y-y),z:anchor.z+t*(p.z-anchor.z)};
        remaining=0;
        break;
      }
      remaining-=length;
      anchor=p;
    }
    swarm.forEach((page,i)=>{
      const near=i<2, center=near ? pose:anchor;
      // Don't pile the distant swarm on top of Davy at the start.
      page.visible=near || remaining<=0;
      if (!page.visible) return;
      const a=t*(near?2:4)+i*3.14+(i>3?1.57:0);
      const radius=near ? .51+.015*gap : .64;
      page.position.set(center.x+Math.cos(a)*radius,(center.floorY??center.y)+1.4+Math.sin(a*2.4)*.3,center.z+Math.sin(a)*radius);
      page.rotation.set(.31*Math.sin(a),pose.yaw+.48*Math.cos(a),Math.sin(a*2)*.48);
      page.scale.setScalar(near ? .78 : 1.28);
    });
  };
}

export function createChallengeScene(id,{three,player,scene,heightAt}) {
  const T=three(),root=new T.Group();
  root.name='Challenge · '+id;
  scene().add(root);
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const resources=new Set();
  const update=id==='seal-curse'?exams(root,T,player,reduced):actors(root,T,id,player,heightAt,reduced,resources);
  function dispose() {
    root.removeFromParent();
    root.traverse(mesh=>{
      if (mesh.isMesh) { resources.add(mesh.geometry); resources.add(mesh.material); }
    });
    for (const item of resources) item.dispose();
  }
  return {id,update,dispose};
}
