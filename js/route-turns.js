import {along} from './campus-surfaces.js';

// Map coordinates run east and south. Looking north (-Z), a turn east
// therefore has a positive cross product and reads as a right turn.
function bend(path,at,span) {
  const a=along(path,at-span),p=along(path,at),b=along(path,at+span);
  const ix=p.x-a.x, iz=p.z-a.z, ox=b.x-p.x, oz=b.z-p.z;
  const before=Math.hypot(ix,iz),after=Math.hypot(ox,oz);
  if(Math.min(before,after)<4)return null;
  const angle=Math.atan2(ix*oz-iz*ox,ix*ox+iz*oz);
  return {at,x:p.x,z:p.z,ix:ix/before,iz:iz/before,ox:ox/after,oz:oz/after,angle};
}

// Look on both sides of each joint. A row of surveyed points rounding a
// single intersection should produce one sign. A jog around a curb, none.
export function routeTurns(path,from=0) {
  const candidates=[];
  for(const segment of path.segments){
    const at=segment.start;
    if(at<from+5 || path.length-at<5)continue;
    const turn=bend(path,at,12);
    if(!turn || Math.abs(turn.angle)<.65)continue;
    const broad=bend(path,at,21);
    if(!broad || Math.sign(turn.angle)*broad.angle<.49)continue;
    // A divided street can turn 180° in two joints one median apart.
    // Look through the crossing to label the whole manoeuvre.
    candidates.push(Math.abs(broad.angle)>2.55 ? broad : turn);
  }
  const chosen=[];
  for(const turn of candidates.sort((a,b)=>Math.abs(b.angle)-Math.abs(a.angle))){
    if(!chosen.some(c=>Math.abs(c.at-turn.at)<(c.angle*turn.angle>0?17:10)))chosen.push(turn);
  }
  return chosen.sort((a,b)=>a.at-b.at);
}

export function nextTurn(turns,progress,pose,speed=0,riding=false,previous=null) {
  if(!progress || progress.dist>(riding?13:8))return null;
  const preview=riding?Math.min(96,Math.max(52,Math.abs(speed)*4.7)):28;
  for(const turn of turns){
    const ahead=turn.at-progress.at;
    if(ahead< -1.2)continue;
    // Keep a sign in view while braking, even when the speed-based
    // preview shrinks faster than the remaining distance.
    const reach=previous?.turn===turn ? Math.max(previous.reach,preview) : preview;
    if(ahead>reach)return null;
    const dx=turn.x-pose.x,dz=turn.z-pose.z;
    // Projection can stick at a corner when a rider overshoots the junction.
    if(dx*turn.ix+dz*turn.iz< -5 && ahead<=0)continue;
    if(Number.isFinite(pose.yaw) && -Math.sin(pose.yaw)*turn.ix-Math.cos(pose.yaw)*turn.iz<-.15)return null;
    return {turn,distance:Math.max(0,ahead),reach};
  }
  return null;
}

export function turnInstruction({turn,distance},speed) {
  const direction=turn.angle<0?'left':'right';
  const angle=Math.abs(turn.angle);
  const action=angle>2.55?'U-turn':'Turn '+direction;
  if(distance<=Math.max(4,speed*.6))return action+' now';
  const metres=distance<20?Math.round(distance):Math.round(distance/5)*5;
  // Allow for reaction time and braking down to cornering speed. This
  // is just a hint: no automatic steering or change to the ride physics.
  const slow=angle>1.08 && speed>11 && distance<(speed*speed-64)/(2*6.7)+speed*.8;
  const label=slow?'Slow · '+(angle>2.55?'U-turn':direction):action;
  return label+' in '+metres+' m';
}

// A bank of three floating chevrons. Ink edge, cream keyline and orange
// faces share a single draw call. No sprites, external textures or lights.
export function createTurnSigns(T,scene,heightAt) {
  const positions=[],colors=[],indices=[],faces=[];
  const ink=new T.Color('#10312e'),cream=new T.Color('#fff0c4');
  const orange=new T.Color('#ff7410'),highlight=new T.Color('#ffda6f'),tint=new T.Color();
  function quad(a,b,c,d){indices.push(a,b,c,a,c,d);}
  for(let i=0;i<3;i++){
    const offset=(i-1)*1.46;
    function layer(inset,color){
      const first=positions.length/3, h=1.32-inset;
      const left=-.96+1.9*inset,right=.1-.54*inset;
      for(const [x,y] of [[left,h],[right,h],[1-1.21*inset,0],[right,-h],[left,-h],[-.06+1.21*inset,0]]){
        positions.push(offset+x,y,-.21*offset*offset);
        colors.push(color.r,color.g,color.b);
      }
      return first;
    }
    const outer=layer(0,ink),rim=layer(.125,cream),face=layer(.21,orange);
    for(const [a,b] of [[outer,rim],[rim,face]])for(let j=0;j<6;j++){
      const k=(j+1)%6;
      quad(a+j,a+k,b+k,b+j);
    }
    quad(face,face+1,face+2,face+5);quad(face+5,face+2,face+3,face+4);
    faces.push(face);
  }
  const geometry=new T.BufferGeometry();
  const paint=new T.Float32BufferAttribute(colors,3);
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',paint);
  geometry.setIndex(indices);
  const material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false,
    transparent:true,depthWrite:false,forceSinglePass:true});
  const mesh=new T.Mesh(geometry,material);
  mesh.name='Challenge turn chevrons';mesh.visible=false;
  scene.add(mesh);
  let previous,wasStill=false;
  function update(cue,pose,time,riding,reducedMotion){
    mesh.visible=false;
    if(!cue){previous=null;return;}
    const {turn,distance,reach}=cue;
    const side=Math.sign(turn.angle);
    const scale=riding?1:.68;
    if(previous!==turn || mesh.scale.y!==scale){
      const y=heightAt(turn.x,turn.z,pose.floorY);
      if(!Number.isFinite(y))return;
      // Place the signs across the far side of the junction, out of the
      // rider's line, and angle the faces slightly toward the exit.
      mesh.position.set(turn.x+scale*(turn.ix*3.2-turn.ox*1.45),y+1.3+scale*1.98,
        turn.z+scale*(turn.iz*3.2-turn.oz*1.45));
      mesh.rotation.y=Math.atan2(-turn.ix,-turn.iz)+side*.26;
      mesh.scale.set(scale*side,scale,scale);
      previous=turn;
    }
    material.opacity=Math.min(1,(reach-distance)/5,(distance+1.2)/3);
    mesh.visible=material.opacity>0;
    if(!reducedMotion || !wasStill){
      for(let i=0;i<3;i++){
        const wave=reducedMotion?0:Math.max(0,Math.cos(time*5.5-i*1.62))**3;
        tint.copy(orange).lerp(highlight,wave);
        for(let j=0;j<6;j++)paint.setXYZ(faces[i]+j,tint.r,tint.g,tint.b);
      }
      paint.needsUpdate=true;
    }
    wasStill=reducedMotion;
  }
  return {mesh,update};
}
