// Only allocate a crowd for the active event. The game supplies both the
// contact radius and the animated positions, including when frames are slow.
import { examPage, examLeadCap } from './seal-curse.js';
import { createCampusWalkerFactory } from './campus-person.js';
import { hazardHeight, hazardPoses, tagRadius, dodgeRadius } from './campus-sidequests.js';

// A solid warning stripe, a broken gold edge, and two leading chevrons.
// Shared geometry keeps the whole marker to one draw call per person.
function crowdMark(T,bonus) {
  const vertices=[],colors=[];
  const dark=new T.Color('#4e2522'),red=new T.Color('#ff4b32'),cream=new T.Color('#fff5cd');
  const gold=new T.Color('#ffbf1a'),shadow=new T.Color('#70401f');
  function quad(a,b,c,d,color){
    for(const [x,z] of [a,b,c,c,d,a]){
      vertices.push(x,0,z);
      colors.push(color.r,color.g,color.b);
    }
  }
  function band(r0,r1,color,gaps=false){
    const point=(r,i)=>[r*Math.sin(i*Math.PI/24),r*Math.cos(i*Math.PI/24)];
    for(let i=0;i<48;i++){
      if(gaps && i%4===3)continue;
      quad(point(r0,i),point(r1,i),point(r1,i+1),point(r0,i+1),color);
    }
  }
  band(tagRadius-.29,tagRadius-.24,dark);
  band(tagRadius-.24,tagRadius-.04,red);
  band(tagRadius-.04,tagRadius,dark);
  if(bonus){
    band(dodgeRadius-.29,dodgeRadius-.25,shadow,true);
    band(dodgeRadius-.25,dodgeRadius-.04,gold,true);
    band(dodgeRadius-.04,dodgeRadius,shadow,true);
    // Keep the motion cues clear of shoes and the red contact area.
    for(const z of [.92,1.14])for(const side of [-1,1]){
      const tip=z+.12;
      quad([0,tip],[0,tip+.11],[side*.31,z+.11],[side*.31,z],cream);
    }
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  return geometry;
}

function actors(group,T,id,player,heightAt,reduced,resources) {
  const steward=id==='storm-field';
  const person=createCampusWalkerFactory(T);
  const ring=crowdMark(T,true),spent=crowdMark(T,false);
  const paint=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  const hit=new T.MeshBasicMaterial({color:'#ff4b32',side:T.DoubleSide});
  const clear=new T.MeshBasicMaterial({color:'#5cf1c5',side:T.DoubleSide});
  for(const resource of [ring,spent,paint,hit,clear])resources.add(resource);
  const floor=(x,z)=>hazardHeight(id,x,z,heightAt);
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
    return {...who,mark,prevX:Infinity,prevZ:Infinity};
  });
  return run=>{
    const pose=player();
    (run.hazards??initial).forEach(({x,z,yaw,stride},i)=>{
      const actor=crowd[i],{figure,limbs,mark}=actor;
      mark.visible=figure.visible=Math.hypot(x-pose.x,z-pose.z)<50;
      if (!figure.visible) return;
      const y=floor(x,z);
      const tagged=run.tag===i && run.immuneUntil>run.motionTime;
      const dodged=run.dodge===i && run.motionTime-run.dodgeAt<.6;
      const cheer=dodged && !reduced ? Math.sin((run.motionTime-run.dodgeAt)*Math.PI/.6) : 0;
      const swing=reduced ? 0 : Math.sin(stride);
      mark.geometry=run.spent?.[i] ? spent:ring;
      mark.material=tagged ? hit : dodged ? clear:paint;
      // Cache the local slope so the far side of the ring stays visible
      // on the Gate 21 ramp. Ignore samples on the other side of a wall.
      if(Math.hypot(x-actor.prevX,z-actor.prevZ)>.55){
        const sample=(u,v)=>{const h=floor(u,v);return Math.abs(h-y)<.23?h:y;};
        actor.prevX=x;actor.prevZ=z;
        mark.rotation.set(-Math.atan(sample(x,z+.5)-sample(x,z-.5)),0,
          Math.atan(sample(x+.5,z)-sample(x-.5,z)),'XZY');
      }
      mark.rotation.y=yaw;
      mark.position.set(x,y+.092,z);
      mark.scale.setScalar(1+.32*cheer);
      figure.position.set(x,y+.046*Math.abs(swing)+.14*cheer,z);
      figure.rotation.y=tagged||dodged ? Math.atan2(pose.x-x,pose.z-z) : yaw;
      for (const {leg,knee,arm,side} of limbs) {
        leg.rotation.x=.38*side*swing;
        knee.rotation.x=.36*Math.max(0,side*swing);
        arm.rotation.x=steward ? (tagged?-1.4:-.35)+.32*side*swing : -.32;
        arm.rotation.z=side*(steward ? .51+1.4*cheer : 2.07+.31*swing+.72*cheer);
      }
    });
  };
}

function exams(group,T,player,reduced) {
  const sheet=examPage(T);
  const paint=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
  const swarm=Array.from({length:6},()=>{
    const page=new T.Mesh(sheet,paint);
    group.add(page);
    return page;
  });
  return run=>{
    group.visible=!!run.curse;
    if (!group.visible) return;
    const {gap,path,breakLeft,rushing,urgent}=run.curse;
    const t=reduced||breakLeft ? 0 : run.motionTime;
    const pose=player(),sin=Math.sin(pose.yaw),cos=Math.cos(pose.yaw);
    paint.color.set(breakLeft ? '#98e9ff' : urgent ? '#ff6448' : rushing ? '#ffac63' : '#fff2ce');
    // Measure the gap along the actual turns on Davy's trail.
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
    // Keep the two warning sheets off the centreline. In a rush they
    // close in on the shoulders and flap faster. The rest follow the trail,
    // shrinking away as they pass the camera on a close call.
    const behind=(anchor.x-pose.x)*sin+(anchor.z-pose.z)*cos;
    const scale=Math.min(1,Math.max(0,(3.4-behind)/1.85));
    swarm.forEach((page,i)=>{
      const near=i<2, center=near ? pose:anchor;
      page.visible=near || (remaining<=0 && scale>0);
      if (!page.visible)return;
      const sign=i%2?1:-1;
      const a=t*(near?3:4)+i*2.4;
      const flap=Math.sin(t*10+i*3);
      const span=near ? sign*(.68+.26*gap/examLeadCap+.04*Math.sin(a)) : .57*Math.cos(a);
      const depth=near ? .18+.08*Math.cos(a) : .42*Math.sin(a);
      const y=(center.floorY??center.y)+1.36+.19*Math.sin(a)+(rushing ? .09*flap : 0);
      page.position.set(center.x+span*cos+depth*sin,y,center.z-span*sin+depth*cos);
      page.rotation.set(.15*Math.sin(a),pose.yaw+.32*Math.cos(a),sign*.24+.13*Math.sin(a)+(rushing ? .14*flap : 0),'YXZ');
      page.scale.setScalar(near ? (urgent ? 1.08 : rushing ? .95 : .8) : 1.05*scale);
    });
  };
}

// Tiny paper-cut embers lift off both heels while on grass. One draw
// call, no lights, no particles at all for reduced-motion players.
function embers(group,T,player,reduced) {
  if(reduced)return ()=>{};
  const paint=new T.MeshBasicMaterial({toneMapped:false});
  const sparks=new T.InstancedMesh(new T.OctahedronGeometry(1),paint,14);
  sparks.frustumCulled=false;
  group.add(sparks);
  const chip=new T.Object3D();
  const colors=['#f65628','#ff9622','#ffdf74'].map(c=>new T.Color(c));
  for(let i=0;i<sparks.count;i++)sparks.setColorAt(i,colors[i%3]);
  return ({heat=0,burnAt=-1,motionTime=0})=>{
    const burst=Math.max(0,1-(motionTime-burnAt)*2.8);
    const amount=Math.max(burst,heat);
    sparks.visible=amount>.03;
    if(!sparks.visible)return;
    const {x,z,floorY,yaw}=player();
    group.position.set(x,floorY,z);
    group.rotation.y=yaw;
    for(let i=0;i<sparks.count;i++){
      const f=(motionTime*2.4+i*.385)%1;
      const side=(i%2?1:-1)*(.13+.12*Math.sin(i*3.9)+.24*f+.32*burst);
      chip.position.set(side,.09+f*(.32+amount*.36),.17+f*.64+.09*Math.sin(i));
      const size=(1-f)*.066*(.48+amount);
      chip.scale.set(size,size*2.5,size);
      chip.rotation.set(f*.7,0,side*-.6);
      chip.updateMatrix();
      sparks.setMatrixAt(i,chip.matrix);
    }
    sparks.instanceMatrix.needsUpdate=true;
  };
}

export function createChallengeScene(id,{three,player,scene,heightAt}) {
  const T=three(),root=new T.Group();
  root.name='Challenge · '+id;
  scene().add(root);
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const resources=new Set();
  const update=id==='floor-lava'?embers(root,T,player,reduced):
    id==='seal-curse'?exams(root,T,player,reduced):actors(root,T,id,player,heightAt,reduced,resources);
  function dispose() {
    root.removeFromParent();
    root.traverse(mesh=>{
      if (mesh.isInstancedMesh) mesh.dispose();
      if (mesh.isMesh) { resources.add(mesh.geometry); resources.add(mesh.material); }
    });
    for (const item of resources) item.dispose();
  }
  return {id,update,dispose};
}
