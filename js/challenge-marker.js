import { errandModels } from './errand-models.js';

// The marker, its item, and the person at the stop use the same physical
// location as the interaction prompt. Only the active stop is drawn.
export function createChallengeMarker(T, scene) {
  const root = new T.Group();
  root.name = 'Campus activity destination';
  root.visible = false;
  scene.add(root);
  const models = errandModels(T, root);
  const materials = new Map();
  function paint(color) {
    if (!materials.has(color)) materials.set(color, new T.MeshBasicMaterial({color}));
    return materials.get(color);
  }
  const cream = '#ffefcb', orange = '#ff902f', green = '#174846';
  const boxGeometry = new T.BoxGeometry(1, 1, 1);
  function part(parent, geometry, material, x, y, z) {
    const mesh = new T.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }
  function box(parent, color, x, y, z, width, height, depth) {
    const mesh = part(parent, boxGeometry, paint(color), x, y, z);
    mesh.scale.set(width, height, depth);
    return mesh;
  }
  function flag(parent, x, height) {
    box(parent, green, x, height / 2, 0, .064, height, .064);
    const direction = Math.sign(x) || 1;
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
      box(parent, (i + j) % 2 ? orange : cream, x + direction * (.09 + i * .18), height - .10 - j * .18,
        0, .181, .181, .045);
    }
  }
  const race = new T.Group(), marker = new T.Group();
  root.add(race,marker);
  flag(race, -1.76, 1.75);
  flag(race, 1.76, 1.75);
  const halo = part(marker, new T.RingGeometry(.69, .76, 32), paint(orange), 0, .108, 0);
  halo.rotation.x = -Math.PI / 2;

  const camera = new T.Group();
  box(camera, orange, 0, .02, 0, .75, .45, .26);
  box(camera, green, 0, .03, .15, .73, .23, .045);
  box(camera, green, -.17, .265, 0, .27, .10, .19);
  const lens = new T.CylinderGeometry(.18, .18, .13, 12);
  part(camera, lens, paint(cream), .045, .035, .22).rotation.x = Math.PI / 2;
  const glass = new T.CylinderGeometry(.125, .125, .04, 12);
  part(camera, glass, paint(green), .045, .035, .30).rotation.x = Math.PI / 2;
  const pointer = new T.Group();
  // A small down-chevron over the actual object, visible above a dorm desk
  // without pushing the target through the ceiling.
  for (const angle of [0,Math.PI/2]) {
    const face = new T.Group();face.rotation.y=angle;pointer.add(face);
    for (const side of [-1,1]) {
      box(face,cream,side*.071,.036,0,.20,.054,.054).rotation.z=side*.56;
      box(face,orange,side*.071,-.014,0,.20,.058,.058).rotation.z=side*.56;
    }
  }
  marker.add(camera,pointer);

  let current, item, host, shirt, handoff, pointerHeight = 0;
  const startPos=new T.Vector3(),endPos=new T.Vector3(),hostWorld=new T.Vector3();
  const startQuat=new T.Quaternion(),endQuat=new T.Quaternion();
  const heldAt=new T.Vector3(-.006,-.435,.11);
  const finalTurn=new T.Quaternion();
  const smooth=t=>t*t*(3-2*t);
  const clamp=value=>Math.max(0,Math.min(1,value));

  function clearStop() {
    if(item){item.visible=false;root.add(item);}
    if(host?.existing){
      host.figure.rotation.y=host.originalYaw;
      host.arms.forEach((arm,i)=>arm.rotation.copy(host.originalArms[i]));
    }else if(host)host.figure.visible=false;
    item=host=handoff=null;
  }

  // People Davy has met (the giver after a pickup, the recipient after a
  // handoff) stay where they stand while the marker moves on, and go back to
  // their day once he is well away.
  const lingering=[];
  function linger(heldItem=null) {
    if(!host||host.existing)return false;
    lingering.push({figure:host.figure,item:heldItem,parent:host.figure.parent});
    scene.attach(host.figure);
    if(!heldItem)host.arms.forEach((arm,i)=>arm.rotation.set(-.065,0,(i?1:-1)*.035));
    host=null;
    return true;
  }
  function keepRecipient() {
    if(!handoff||!linger(item))return false;
    item=handoff=null;
    return true;
  }
  function release(entry) {
    lingering.splice(lingering.indexOf(entry),1);
    const {figure,item:held,parent}=entry;
    parent.add(figure);figure.visible=false;
    if(held){held.visible=false;root.add(held);}
  }
  function dropRecipient() {
    while(lingering.length)release(lingering[0]);
  }
  function dropFar(x,z,distance) {
    for(const entry of [...lingering]){
      entry.figure.getWorldPosition(hostWorld);
      if(Math.hypot(hostWorld.x-x,hostWorld.z-z)>distance)release(entry);
    }
  }

  function setHost(target) {
    const base=models.people[target.person];
    if(!base)return;
    for(const entry of lingering)if(entry.figure===base.figure)release(entry);
    const existing=target.existingActor && scene.getObjectByName(target.existingActor);
    const figure=existing || base.figure;
    const arms=existing ? figure.children.filter(node=>node.name==='Sleeve and hand') : base.limbs.map(limb=>limb.arm);
    const route=target.route;
    const approach=route?.at(-2) ?? [target.x,target.z-1];
    const dx=target.x-approach[0], dz=target.z-approach[1], length=Math.hypot(dx,dz)||1;
    const [x,z]=target.actorAt ?? [target.x+dx/length,target.z+dz/length];
    host={figure, arms, existing, x, z, originalYaw:figure.rotation.y, originalArms:arms.map(arm=>arm.rotation.clone())};
    if(!existing&&target.marker==='chase'){
      // Riding: stood on his deck at the moving stop; the root turns to his heading.
      host.x=target.x;host.z=target.z;
      figure.visible=true;
      figure.position.set(0,base.scooterDeckY??0,0);
      figure.rotation.set(0,0,0);
    }else if(!existing){
      figure.visible=true;
      figure.position.set(x-target.x,target.actorY === undefined ? 0 : target.actorY-root.position.y,z-target.z);
      figure.rotation.set(0,Math.atan2(approach[0]-x,approach[1]-z),0);
    }
  }

  function carry(kind) {
    shirt ??= scene.getObjectByName('Buckskin hunting shirt');
    if(!shirt){item.visible=false;return;}
    shirt.add(item);
    if(kind==='football'){
      item.position.set(.185,.15,.089);
      item.rotation.set(-.34,.71,.96);
    }else if(kind==='notebook'){
      item.position.set(.148,.13,.119);
      item.rotation.set(1.49,.06,-.32);
    }else{
      item.position.set(.174,.14,.11);
      item.rotation.set(.41,.30,-.28);
    }
  }

  function propInHand() {
    const arm=host?.arms[0];
    if(!arm)return;
    arm.add(item);
    item.position.copy(heldAt);
    item.quaternion.copy(finalTurn);
  }

  // The giver of a pickup (or a caught prankster) stays put; Davy now carries
  // what they handed over. Leave them before the marker moves on.
  function leaveGiver(target) {
    if((current?.marker==='pickup'||current?.marker==='chase')&&target?.marker==='handoff'&&host&&!host.existing&&
      models.people[target.person]?.figure!==host.figure)linger();
  }
  function select(target) {
    leaveGiver(target);
    clearStop();current=target;
    if(!target)return;
    const kind=target.marker;
    root.rotation.y=kind==='race'||kind==='chase' ? target.heading || 0 : 0;
    race.visible=kind==='race';marker.visible=!race.visible;
    camera.visible=kind==='postcard';
    halo.visible=true;
    pointer.visible=kind==='pickup'||kind==='handoff'||kind==='chase';
    if(kind==='chase')halo.visible=false;
    for(const entry of [...lingering])if(entry.item&&entry.item===models.items[target.item])release(entry);
    item=models.items[target.item];
    if(!item)return;
    item.visible=true;
    setHost(target);
    const turn=target.item==='notebook' ? [1.3,.12,.14] : target.item==='football' ? [.15,.25,.44] : [.1,0,-.22];
    finalTurn.setFromEuler(new T.Euler(...turn));
    if(kind==='pickup'||kind==='chase'){
      if(host && !target.propAnchor){
        host.arms[0].rotation.set(-1.05,0,.28);
        propInHand();
      }else{
        const [x,z]=target.propAnchor ?? [target.x,target.z];
        const thickness=target.item==='football' ? .108 : target.item==='notebook' ? .034 : .159;
        item.position.set(x-target.x,(target.propHeight??0)+thickness,z-target.z);
        item.rotation.set(0,target.propYaw??.46,0);
      }
    }else carry(target.item);
    const anchor=host ? [host.x,host.z] : target.propAnchor ?? [target.x,target.z];
    pointer.position.set(anchor[0]-target.x,0,anchor[1]-target.z);
    pointerHeight=host ? 2.08 : (target.propHeight??0)+.47;
  }

  function update(target, surfaceY, time = 0, reducedMotion = false) {
    if(target!==current)leaveGiver(target);
    if(target&&Number.isFinite(surfaceY))root.position.set(target.x,surfaceY,target.z);
    if(target!==current)select(target);
    if(target?.marker==='chase')root.rotation.y=target.heading||0;
    root.visible=Boolean(target)&&Number.isFinite(surfaceY);
    if(!root.visible)return;
    if(camera.visible){
      camera.position.y=1.58+(reducedMotion?0:.09*Math.sin(time*2.1));
      camera.rotation.y=reducedMotion?.6:time*.8;
    }
    if(pointer.visible){
      pointer.position.y=pointerHeight+(reducedMotion?0:.043*Math.sin(time*2.8));
      pointer.rotation.y=reducedMotion?0:time*.63;
    }
    if(host&&!host.existing&&target.marker==='chase'){
      // Briefcase in one hand, the other on the bar, one foot kicking now and then.
      host.arms[0].rotation.set(-1.05,0,.28);
      host.arms[1].rotation.set(-1.15,0,-.12);
      const kick=reducedMotion?0:Math.max(0,Math.sin(time*4.2));
      const legs=models.people[target.person]?.limbs;
      if(legs){legs[0].leg.rotation.x=.45*kick;legs[1].leg.rotation.x=-.08;}
    }else if(host&&!host.existing&&!handoff){
      const wave=reducedMotion?0:Math.max(0,Math.sin(time*1.8));
      host.arms[1].rotation.set(-.88-.22*wave,0,.60+.22*wave);
      host.arms[0].rotation.set(target.marker==='pickup'?-1.05:-.68,0,.28);
    }
  }

  function beginHandoff(time, reducedMotion = false) {
    if(current?.marker!=='handoff'||!host||!item)return 0;
    const duration=reducedMotion?.55:1.55;
    item.getWorldPosition(startPos);item.getWorldQuaternion(startQuat);
    host.figure.getWorldPosition(hostWorld);
    // Turn the recipient toward Davy, even if the player arrived via a shortcut.
    const yaw=Math.atan2(startPos.x-hostWorld.x,startPos.z-hostWorld.z);
    scene.attach(item);
    handoff={time,duration,yaw,reducedMotion};
    pointer.visible=halo.visible=false;
    updateHandoff(time);
    return duration;
  }

  function updateHandoff(time) {
    if(!handoff)return;
    const p=clamp((time-handoff.time)/handoff.duration);
    const flight=handoff.reducedMotion?1:smooth(clamp(p/.42));
    const lift=handoff.reducedMotion ? .45 : smooth(clamp((p-.4)/.37));
    const settle=handoff.reducedMotion ? 0 : smooth(clamp((p-.82)/.18));
    const [catchArm,freeArm]=host.arms;
    host.figure.rotation.y=handoff.yaw;
    catchArm.rotation.set(-1.12-(current.item==='football'?1.40:.40)*lift+.17*settle,0,.49-.26*lift);
    freeArm.rotation.set(-.49-(current.item==='shuttles'?1.60:1.94)*lift,0,.40+lift*.49-settle*.22);
    if(flight<1){
      catchArm.localToWorld(endPos.copy(heldAt));
      catchArm.getWorldQuaternion(endQuat).multiply(finalTurn);
      item.position.lerpVectors(startPos,endPos,flight);
      item.position.y+=(current.item==='football'?.22:.09)*Math.sin(Math.PI*flight);
      item.quaternion.slerpQuaternions(startQuat,endQuat,flight);
    }else if(item.parent!==catchArm)propInHand();
  }
  return { update, beginHandoff, updateHandoff, keepRecipient, dropRecipient, dropFar,
    get lingering(){return lingering.length;},
    get recipientPosition(){return host ? host.figure.getWorldPosition(hostWorld) : null;} };
}
