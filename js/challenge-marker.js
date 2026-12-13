import { errandModels } from './errand-models.js';

// A single, camera-facing sign stays readable through turns. Invert its
// colours when Davy can grab the bag, even with motion effects disabled.
function casePin(T, ready) {
  if(typeof document==='undefined')return null;
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=128;
  const g=canvas.getContext('2d'), ink='#163c3a', paper='#fff1d2', orange='#ffa135';
  g.lineJoin='round';
  g.beginPath();
  g.moveTo(64,122);
  g.arc(64,54,47,Math.PI*.75,Math.PI*.25);
  g.closePath();
  g.fillStyle=ready?paper:ink;
  g.fill();
  g.lineWidth=10;g.strokeStyle=ink;g.stroke();
  g.lineWidth=5;g.strokeStyle=ready?paper:orange;g.stroke();
  g.fillStyle=g.strokeStyle=ready?ink:paper;
  g.lineWidth=7;
  g.strokeRect(52,30,24,16);
  g.fillRect(32,41,64,40);
  g.fillStyle=ready?paper:ink;
  g.fillRect(32,55,64,5);
  g.fillStyle=orange;
  g.fillRect(57,52,14,12);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  return map;
}

// Repaint one small canvas only when the goal changes. The checker
// motif matches the gate posts, and the notch points at the actual pickup.
function arcadeSign(T,parent) {
  if(typeof document==='undefined')return;
  const canvas=document.createElement('canvas');
  canvas.width=384;canvas.height=144;
  const ctx=canvas.getContext('2d');
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  const sign=new T.Sprite(new T.SpriteMaterial({map,depthWrite:false,toneMapped:false}));
  sign.center.set(.5,0);
  sign.renderOrder=5;
  parent.add(sign);
  let label;
  return (goal,gap,bonusGate)=>{
    sign.visible=!!goal && gap<65;
    if(!sign.visible)return;
    if(label!==goal) {
      label=goal;
      const ink='#173832',paper='#fff1d2';
      const accent=label==='FREEZE'?'#87e7f9':'#ff9d2d';
      ctx.clearRect(0,0,384,144);
      ctx.beginPath();
      for(const [x,y] of [[18,8],[366,8],[378,20],[378,93],[366,105],[226,105],[192,135],[158,105],[18,105],[6,93],[6,20]])
        ctx.lineTo(x,y);
      ctx.closePath();
      ctx.lineJoin='round';
      ctx.lineWidth=10;
      ctx.strokeStyle=ink;
      ctx.stroke();
      ctx.fillStyle=ink;
      ctx.fill();
      ctx.strokeStyle=accent;
      ctx.lineWidth=6;
      ctx.stroke();
      for(const x of [25,327])for(let j=0;j<4;j++)for(let k=0;k<2;k++){
        ctx.fillStyle=(j+k)%2?paper:accent;
        ctx.fillRect(x+16*k,25+j*16,16,16);
      }
      ctx.fillStyle=paper;
      ctx.font='900 59px system-ui, sans-serif';
      ctx.textAlign='center';
      ctx.fillText(label,192,78,246);
      map.needsUpdate=true;
    }
    const size=Math.min(8.8,Math.max(1.65,(gap+4)*.19));
    sign.scale.set(size,size*.375,1);
    sign.material.opacity=Math.min(1,(65-gap)/15);
    sign.position.y=bonusGate?3.42+.06*gap:2.16+.025*gap;
  };
}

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
  const showSign=arcadeSign(T,root);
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
  const followPin=casePin(T,false), grabPin=casePin(T,true);
  const pin=new T.Sprite(new T.SpriteMaterial({map:followPin,toneMapped:false,depthWrite:false}));
  pin.name='Briefcase pin';
  pin.center.set(.5,0);
  marker.add(pin);

  let current, item, host, shirt, handoff, snatch, pointerHeight = 0;
  const startPos=new T.Vector3(),endPos=new T.Vector3(),hostWorld=new T.Vector3();
  const startQuat=new T.Quaternion(),endQuat=new T.Quaternion();
  const heldAt=new T.Vector3(-.006,-.435,.11);
  const finalTurn=new T.Quaternion();
  const bagTurn=new T.Quaternion().setFromEuler(new T.Euler(.07,.26,-.1));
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
      figure.position.set(0,0,0);
      figure.rotation.set(0,0,0);
      host.travel=0;
      base.fade(1);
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
    }else if(kind==='briefcase'){
      item.position.set(.045,.39,.222);
      item.rotation.set(.03,0,-.14);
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

  function endSnatch() {
    if(!snatch)return;
    const {figure}=snatch.rider;
    root.add(figure);
    figure.visible=false;
    item.position.copy(endPos);
    item.quaternion.copy(endQuat);
    snatch=null;
  }

  function leaveGiver(target,time,reducedMotion) {
    endSnatch();
    if(target?.marker!=='handoff'||!host||host.existing||models.people[target.person]?.figure===host.figure)return;
    if(current.marker==='pickup')linger();
    if(current.marker!=='chase'||reducedMotion)return;
    shirt ??= scene.getObjectByName('Buckskin hunting shirt');
    if(!shirt)return;
    // Store the grab in Davy's moving frame so a boosted scooter doesn't
    // leave the briefcase behind or drag it through the camera.
    shirt.attach(item);
    startPos.copy(item.position);startQuat.copy(item.quaternion);
    scene.attach(host.figure);
    const {position,rotation}=host.figure;
    snatch={time,rider:models.people[current.person],travel:host.travel,speed:current.speed||0,
      lean:rotation.z,heading:rotation.y,origin:position.clone(),opacity:1};
    host=null;
  }

  function updateSnatch(time) {
    const t=clamp((time-snatch.time)/.38);
    if(t>=1){endSnatch();return;}
    const {rider,origin,speed,heading,lean,travel}=snatch;
    const distance=speed*.38*t*(1-.32*t);
    rider.figure.position.set(origin.x+Math.sin(heading)*distance,origin.y,origin.z+Math.cos(heading)*distance);
    rider.pose(speed,lean*(1-t),travel+distance,time,false);
    // A boosted or head-on catch can put both riders in the same spot
    // before the transfer finishes. Fade sooner as the gap closes.
    shirt.getWorldPosition(hostWorld);
    const gap=Math.hypot(hostWorld.x-rider.figure.position.x,hostWorld.z-rider.figure.position.z);
    snatch.opacity=Math.min(snatch.opacity,1-smooth(t),clamp((gap-.6)/.85));
    rider.fade(snatch.opacity);
    const arc=Math.sin(Math.PI*t);
    item.position.lerpVectors(startPos,endPos,smooth(t));
    item.position.x+=(startPos.x<0?-1:1)*.55*arc;
    item.position.y+=.42*arc;
    item.quaternion.slerpQuaternions(startQuat,endQuat,smooth(t));
  }
  function select(target) {
    clearStop();current=target;
    if(!target)return;
    const kind=target.marker;
    root.rotation.y=kind==='race'||kind==='chase' ? target.heading || 0 : 0;
    race.visible=kind==='race';marker.visible=!race.visible;
    race.scale.x=target.timeGate?target.halfWidth/1.76:1;
    camera.visible=kind==='postcard';
    pointer.visible=kind==='pickup'||kind==='handoff';
    pin.visible=kind==='chase';
    halo.visible=!pin.visible;
    for(const entry of [...lingering])if(entry.item&&entry.item===models.items[target.item])release(entry);
    item=models.items[target.item];
    if(!item)return;
    item.visible=true;
    setHost(target);
    const turn=target.item==='notebook' ? [1.3,.12,.14] : target.item==='football' ? [.15,.25,.44] : [.1,0,-.22];
    finalTurn.setFromEuler(new T.Euler(...turn));
    if(target.item==='briefcase')heldAt.set(-.016,-.431,.061);
    else heldAt.set(-.006,-.435,.11);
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
    }else{
      carry(target.item);
      if(snatch){endPos.copy(item.position);endQuat.copy(item.quaternion);}
    }
    const anchor=host ? [host.x,host.z] : target.propAnchor ?? [target.x,target.z];
    pointer.position.set(anchor[0]-target.x,0,anchor[1]-target.z);
    pointerHeight=host ? 2.08 : (target.propHeight??0)+.47;
  }

  function update(target, surfaceY, time = 0, reducedMotion = false, player) {
    if(target!==current)leaveGiver(target,time,reducedMotion);
    if(target&&Number.isFinite(surfaceY))root.position.set(target.x,surfaceY,target.z);
    if(target!==current)select(target);
    if(snatch)updateSnatch(time);
    if(target?.marker==='chase')root.rotation.y=target.heading||0;
    root.visible=Boolean(target)&&Number.isFinite(surfaceY);
    if(!root.visible)return;
    showSign?.(target.sign,player?Math.hypot(player.x-target.x,player.z-target.z):0,target.timeGate);
    if(camera.visible){
      camera.position.y=1.58+(reducedMotion?0:.09*Math.sin(time*2.1));
      camera.rotation.y=reducedMotion?.6:time*.8;
    }
    if(pointer.visible){
      pointer.position.y=pointerHeight+(reducedMotion?0:.043*Math.sin(time*2.8));
      pointer.rotation.y=reducedMotion?0:time*.63;
    }
    if(host&&!host.existing&&target.marker==='chase'){
      host.travel+=Math.hypot(target.x-host.x,target.z-host.z);
      host.x=target.x;host.z=target.z;
      models.people[target.person].pose(target.speed||0,target.lean||0,host.travel,time,reducedMotion,item,target.boost);
      const gap=player?Math.hypot(player.x-target.x,player.z-target.z):0;
      pin.visible=gap<65;
      pin.material.opacity=clamp((65-gap)/15);
      pin.material.map=target.reachable?grabPin:followPin;
      pin.scale.setScalar(Math.max(.55,(gap+4)*.063));
      pin.position.y=2.10+(reducedMotion||target.chasing?0:.04*Math.sin(2.6*time));
    }else if(host&&!host.existing&&!handoff){
      const wave=reducedMotion?0:Math.max(0,Math.sin(time*1.8));
      host.arms[1].rotation.set(-.88-.22*wave,0,.60+.22*wave);
      host.arms[0].rotation.set(target.marker==='pickup'?-1.05:-.68,0,.28);
    }
  }

  function beginHandoff(time, reducedMotion = false) {
    if(current?.marker!=='handoff'||!host||!item)return 0;
    endSnatch();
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
    if(current.item==='briefcase'){
      catchArm.rotation.z=-.22;
      finalTurn.copy(catchArm.quaternion).invert().multiply(bagTurn);
      if(item.parent===catchArm)item.quaternion.copy(finalTurn);
    }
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
