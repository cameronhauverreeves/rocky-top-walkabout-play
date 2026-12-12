// Small encounters share the pedestrians' outfits, ground samples and collision
// targets. Only scenes within walking distance of the viewer update their rigs.
import {attachReaction} from './campus-person.js';
import {prepareActivity,sampleActivity} from './campus-activity.js';

const tau=Math.PI*2;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const smooth=x=>{const t=clamp(x);return t*t*(3-2*t);};
const mix=(a,b,t)=>a+(b-a)*t;
const yaw=(x,z,tx,tz)=>Math.atan2(tx-x,tz-z);

export function createNeighborhoodScenes(T,scene,makePerson,floor,quarry,canStand){
  const materials=new Map(),cube=new T.BoxGeometry(1,1,1),sphere=new T.SphereGeometry(1,8,6);
  function material(ink){
    if(!materials.has(ink))materials.set(ink,new T.MeshLambertMaterial({color:ink,flatShading:true}));
    return materials.get(ink);
  }
  function part(parent,geom,x,y,z,sx,sy,sz,ink){
    const mesh=new T.Mesh(geom,material(ink));
    mesh.position.set(x,y,z);mesh.scale.set(sx,sy,sz);parent.add(mesh);return mesh;
  }
  const box=(g,...args)=>part(g,cube,...args),oval=(g,...args)=>part(g,sphere,...args);
  const routines=[];
  function spot(name,x,z){
    const group=new T.Group();group.name=name;group.visible=false;scene.add(group);
    const place={group,x,z,people:[]};routines.push(place);return place;
  }
  let id=40;
  function person(place,name,options={}){
    const rig=makePerson({name,...options},++id);
    rig.reaction=attachReaction(rig,id,floor,canStand);place.people.push(rig);place.group.add(rig.figure);
    return rig;
  }
  function pose(a,x,y,z,heading,stride=0){
    a.figure.position.set(x,y,z);a.figure.rotation.set(0,heading,0);
    for(const {arm,leg,side} of a.limbs){
      leg.rotation.set(stride*side*.4,0,0);
      arm.rotation.set(-stride*side*.32-.08,0,side*.035);
    }
    if(a.drink){a.drink.position.y=-.42;a.drink.rotation.set(0,0,0);}
  }

  if(!quarry){
    const place=spot('Ped Walkway · the seal superstition',76.55,-101.30);
    // Local axes along and across the diagonal of the library mall. Both
    // friends circle the carving and meet again on the far side.
    const pt=(a,b)=>[76.55+.668*a-.744*b,-101.3+.744*a+.668*b];
    const poses=[],actors=[];
    for(const side of [-1,1,0]){
      const points=side?[[side*.48,-9.2],[side*.55,-4.2],[side*2.35,-2.65],[side*3.15,0],[side*2.35,2.65],[side*.55,4.2],[side*.48,9.3]]:
        [[-.2,-8.3],[-.2,-3],[-.2,0],[-.2,4],[-.2,8.8]];
      const guest=!side;
      const route=prepareActivity({points:points.map(p=>pt(...p)),speed:guest?1.02:1.24,offset:guest?0:12,
        halfPeriod:36,waits:guest?{2:3}:{}},floor);
      poses.push(route);actors.push(person(place,guest?'Tour visitor on the seal':'Students skirting the carved seal',{coffee:side===1}));
    }
    const guide=person(place,'Guide watching the tour visitor',{role:'fan'});
    const pole=guide.limbs[1].arm;
    box(pole,.014,-.22,.09,.021,.55,.021,'#62472e');
    box(pole,.14,.007,.09,.24,.13,.018,'#e5752e');
    const [gx,gz]=pt(-4.75,2),gy=floor(gx,gz);
    let headTurn=.2;
    place.update=(time,dt)=>{
      for(const [i,route] of poses.entries()){
        const p=sampleActivity(route,time,{});
        pose(actors[i],p.x,p.y,p.z,p.heading,p.moving?Math.sin(time*7+i):0);
      }
      const v=actors[2].figure.position;
      const onSeal=Math.hypot(v.x-place.x,v.z-place.z)<2.7;
      const desired=onSeal?yaw(gx,gz,v.x,v.z):yaw(gx,gz,...pt(-5,8));
      headTurn+=Math.atan2(Math.sin(desired-headTurn),Math.cos(desired-headTurn))*(1-Math.exp(-dt*2.4));
      pose(guide,gx,gy,gz,headTurn);
      guide.limbs[1].arm.rotation.x=-.6;
      guide.limbs[0].arm.rotation.x=onSeal?-.66:-.1;
    };
    const tree=spot('Hodges · squirrel in the shade tree',61.26,-95.77);
    const animal=new T.Group();animal.name='Campus fox squirrel';tree.group.add(animal);
    oval(animal,0,.15,0,.11,.14,.19,'#87674b');
    oval(animal,0,.25,.13,.095,.097,.10,'#98785b');
    for(const s of [-1,1]){
      oval(animal,s*.06,.327,.107,.032,.066,.03,'#73533d');
      oval(animal,s*.082,.264,.16,.017,.018,.016,'#272a25');
      oval(animal,s*.078,.046,.032,.041,.037,.105,'#755740');
    }
    const tail=oval(animal,0,.28,-.19,.11,.25,.10,'#ae9376');
    tail.rotation.x=-.65;
    const tx=tree.x,tz=tree.z,ty=floor(tx,tz),sx=tx+3.1,sz=tz-2,sy=floor(sx,sz);
    let alarm=0;
    tree.update=(time,dt,viewer)=>{
      const close=viewer && Math.hypot(viewer.x-sx,viewer.z-sz)<5.8 && Math.abs((viewer.floorY??sy)-sy)<3;
      if(close||alarm>0)alarm=Math.min(9,alarm+dt);
      if(close)alarm=Math.min(alarm,7.35);
      else if(alarm>=9)alarm=0;
      const t=alarm<1.15?smooth(alarm/1.15):alarm<7.4?1:smooth((9-alarm)/1.6);
      const climb=smooth((alarm-1.12)/.75)*smooth((8.6-alarm)/1.05);
      animal.position.set(mix(sx,tx+.24,t),mix(sy,ty,t)+climb*2.65+Math.abs(Math.sin(t*15))*.15,mix(sz,tz-.12,t));
      animal.rotation.set(-climb*1.1,yaw(sx,sz,tx,tz)+(alarm>7.75?Math.PI:0),0);
      tail.rotation.x=-.65+.10*Math.sin(time*5);
    };
    buildCornhole();
    playCatch();
  }else if(scene.userData.groceryDoor?.car){
    buildGroceries(scene.userData.groceryDoor);
  }

  function playCatch(){
    const lawn=spot('Hodges lawn · a game of catch',45,-51);
    const players=[[36,-41],[54,-57]].map(([x,z])=>({
      x,z,y:floor(x,z),actor:person(lawn,'Receiver on the lawn',{role:'fan',backpack:false})
    }));
    const ball=new T.Group();ball.name='Football spiral';lawn.group.add(ball);
    oval(ball,0,0,0,.10,.10,.18,'#8b4723');
    for(const z of [-.109,.109])oval(ball,0,0,z,.081,.081,.015,'#fff1cb');
    for(let i=-2;i<=2;i++)box(ball,0,.098,i*.018,.04,.006,.007,'#ffeabb');
    const from=new T.Vector3(),to=new T.Vector3();
    lawn.update=time=>{
      const turn=Math.floor(time/2.72),elapsed=time-turn*2.72,pass=turn%2;
      const t=clamp((elapsed-.85)/1.53);
      for(let i=0;i<2;i++){
        const {actor,x,z,y}=players[i],other=players[1-i];
        pose(actor,x,y,z,yaw(x,z,other.x,other.z));
        const arm=actor.limbs[1].arm;
        // Wind up, extend the forearm and follow through. A pass starts
        // and ends exactly at the hand, even on an uneven stretch of lawn.
        arm.rotation.x=i===pass?-1.5-1.65*smooth(elapsed/.6)+2.86*smooth((elapsed-.62)/.64):
          -.3-1.2*smooth((elapsed-1.5)/.82);
        actor.limbs[0].arm.rotation.x=i===pass?-.4:-.22-1.22*smooth((elapsed-1.45)/.85);
        arm.updateWorldMatrix(true,false);
        (i===pass?from:to).set(.018,-.47,.078).applyMatrix4(arm.matrixWorld);
      }
      ball.position.lerpVectors(from,to,t);
      ball.position.y+=12.4*t*(1-t);
      ball.rotation.set((t-.5)*.93,yaw(from.x,from.z,to.x,to.z),t*10*tau,'YXZ');
    };
  }

  function buildCornhole(){
    // The two boards follow the open aisle immediately beside the radio tent.
    const place=spot('Fulmer Way · tailgate cornhole',239.15,-155.20);
    const dx=.641,dz=.768;
    const coords=(u,v)=>[place.x+u*dz+v*dx,place.z-u*dx+v*dz];
    const boardY=[];
    const wood=new T.Shape();
    wood.moveTo(-.34,-.62);wood.lineTo(.34,-.62);wood.lineTo(.34,.62);wood.lineTo(-.34,.62);wood.closePath();
    const hole=new T.Path();hole.absarc(0,.30,.092,0,tau,true);wood.holes.push(hole);
    const plank=new T.ExtrudeGeometry(wood,{depth:.05,bevelEnabled:false,curveSegments:12});
    for(const side of [-1,1]){
      const [x,z]=coords(0,side*3.55),y=floor(x,z);boardY.push(y);
      const stand=new T.Group();place.group.add(stand);stand.position.set(x,y,z);stand.rotation.y=yaw(0,0,dx*side,dz*side);
      const top=part(stand,plank,0,.19,0,1,1,1,'#e8983d');top.rotation.x=Math.PI/2-.15;
      for(const u of [-.29,.29]){
        box(stand,u,.117,.45,.06,.24,.08,'#996a39');
        const stripe=box(stand,u,.15,0,.033,.012,1.18,'#fff0ce');stripe.rotation.x=-.15;stripe.position.y=.198;
      }
    }
    const stations=[-1,1].map(side=>{
      const [x,z]=coords(side*.70,side*3.6),[bx,bz]=coords(-side*.29,side*3.32);
      return {x,z,y:floor(x,z),spare:[bx,floor(bx,bz)+.24,bz]};
    });
    const players=[person(place,'Tailgater winding up a toss',{role:'fan'}),person(place,'Tailgater by the far board',{role:'fan'})];
    const scorer=person(place,'Fan keeping score from a folding chair',{role:'fan'});
    const [cx,cz]=coords(-1.42,-1.9),cy=floor(cx,cz);
    const chair=new T.Group();place.group.add(chair);chair.position.set(cx,cy,cz);chair.rotation.y=yaw(cx,cz,place.x,place.z);
    box(chair,0,.48,0,.55,.07,.50,'#d27842');box(chair,0,.77,-.26,.55,.55,.05,'#a95932');
    for(const s of [-1,1])for(const f of [-1,1])box(chair,s*.24,.25,f*.13,.034,.53,.034,'#626e6f').rotation.x=f*.48;
    const score=box(scorer.limbs[0].arm,0,-.43,.09,.21,.027,.18,'#c8b17e');
    const bag=box(place.group,0,0,0,.18,.075,.18,'#e59559');
    bag.name='Cornhole bag in play';
    const lane=scene.userData.tailgateLane={x:place.x,z:place.z,group:place.group,bag,dx,dz,
      targets:[-1,1].map((side,i)=>{
        const [x,z]=coords(0,3.85*side);
        return {x,z,y:boardY[i]+.27};
      })};
    const spare=box(place.group,0,0,0,.17,.069,.17,'#d9e0cd');
    let turn=0,clock=1,carry=0,waiting=false,fromX=0,fromY=0,fromZ=0,endX=0,endY=0,endZ=0;
    place.update=(time,dt,viewer)=>{
      const side=turn%2?1:-1,thrower=turn%2;
      const vx=viewer?viewer.x-place.x:1000,vz=viewer?viewer.z-place.z:1000;
      const along=vx*dx+vz*dz,cross=vx*dz-vz*dx;
      const inLane=Math.abs(along)<3.5&&Math.abs(cross)<1.05&&Math.abs((viewer?.floorY??0)-boardY[0])<2;
      // A thrower holds at the top of the wind-up until the aisle clears.
      waiting=clock>=1.55&&clock<1.72&&inLane;
      if(!waiting&&!lane.joined)clock+=dt;
      for(const [i,actor] of players.entries()){
        const {x,y,z}=stations[i];
        pose(actor,x,y,z,yaw(x,z,place.x,place.z));
        const arm=actor.limbs[1].arm;
        if(lane.joined)arm.rotation.x=-2.3+.36*Math.sin(time*4.2);
        else if(i===thrower)arm.rotation.x=clock<1.72?.50*smooth(clock/1.4):-1.1*(1-smooth((clock-1.72)/1.1));
        else arm.rotation.x=-.15-.25*Math.max(0,Math.sin(time*1.4));
      }
      pose(scorer,cx,cy-.46,cz,chair.rotation.y);
      for(const {leg,arm} of scorer.limbs){leg.rotation.x=-.87;leg.scale.y=.70;arm.rotation.x=-.78;}
      score.rotation.z=.23;
      const hand=players[thrower].limbs[1].arm;
      hand.updateWorldMatrix(true,false);
      if(clock<1.72 || fromY===0){
        bag.position.set(.016,-.44,.10).applyMatrix4(hand.matrixWorld);
        fromX=bag.position.x;fromY=bag.position.y;fromZ=bag.position.z;
        [endX,endZ]=coords(0,-side*(turn%3===0?3.85:3.36));endY=boardY[1-thrower]+.26;
      }
      if(clock>=1.72){
        const t=clamp((clock-1.72)/1.17),y=mix(fromY,endY,t)+1.85*4*t*(1-t);
        bag.position.set(mix(fromX,endX,t),y,mix(fromZ,endZ,t));
        bag.rotation.set(t*5.9,turn*.72+t*2,0);
        if(!carry && t>0&&t<1 && viewer?.travelMode==='scooter' && Math.abs(y-viewer.floorY)<2.0 &&
          Math.hypot(viewer.x-bag.position.x,viewer.z-bag.position.z)<.80)carry=time+2;
      }
      if(carry>time && viewer?.travelMode==='scooter'){
        bag.position.set(viewer.x,viewer.floorY+.22,viewer.z);bag.rotation.x=0;
      }
      spare.position.set(...stations[thrower].spare);
      if(clock>4.25){clock=0;fromY=0;turn++;carry=0;}
    };
  }
  function buildGroceries(door){
    const car=door.car,[cx,cz]=car.stand;
    const place=spot('Building 1 · bringing in groceries',cx,cz);
    const neighbor=person(place,'Neighbor holding the apartment door'),resident=person(place,'Unloading the grocery bags');
    const groceries=new T.Group();resident.limbs[1].arm.add(groceries);
    groceries.position.set(.02,-.53,.06);
    box(groceries,0,-.04,0,.25,.29,.18,'#bf9262');
    oval(groceries,-.049,.103,-.02,.055,.086,.05,'#788947');
    oval(groceries,.043,.18,.02,.041,.146,.042,'#c59152').rotation.z=-.16;
    const pivot=new T.Group();place.group.add(pivot);
    pivot.position.set(door.hinge[0],door.floor,door.hinge[1]);
    const closedYaw=yaw(...door.hinge,...door.latch)-Math.PI/2;
    box(pivot,.433,1.052,0,.867,2.04,.057,'#53625b');
    for(const h of [.59,1.54])box(pivot,.433,h,.034,.66,.49,.015,'#68756b');
    box(pivot,.73,.95,.065,.095,.035,.075,'#bfad89');
    const boot=new T.Group();place.group.add(boot);boot.position.set(car.x+car.backX*.92,car.y+.91,car.z+car.backZ*.92);boot.rotation.y=car.angle;
    const lid=new T.Group();boot.add(lid);
    box(lid,0,0,-.51,car.width*.91,.075,.99,'#69807c');
    box(lid,0,0,-.34,car.width*.80,.080,.59,'#47595a');lid.rotation.x=1.08;
    const route=prepareActivity({points:[car.stand,door.approach,door.gallery,door.drop],speed:1.18,
      waits:{0:2.8,3:3.2}},floor);
    place.update=time=>{
      const p=sampleActivity(route,time,{}),back=(time%(route.half*2))>route.half;
      const atTrunk=Math.hypot(p.x-cx,p.z-cz)<.45,atDoor=Math.hypot(p.x-door.drop[0],p.z-door.drop[1]);
      pose(resident,p.x,p.y,p.z,atTrunk?yaw(p.x,p.z,car.x,car.z):p.heading,p.moving?Math.sin(time*6.5):0);
      resident.limbs[1].arm.rotation.x=atTrunk?-.62:-.18;
      resident.figure.rotation.x=atTrunk?.17*Math.max(0,Math.sin(time*2)) : 0;
      groceries.visible=!back;
      const open=.12+1.18*(1-smooth((atDoor-.7)/4.2));
      pivot.rotation.y=closedYaw+open;
      pose(neighbor,door.stand[0],door.floor,door.stand[1],yaw(...door.stand,...door.hinge));
      neighbor.limbs[0].arm.rotation.x=-.45-.70*open;
    };
  }
  let last=0;
  return function update(time,viewer,targets){
    const dt=clamp(time-last,0,.15);last=time;
    const parked=quarry?scene.userData.parkedCars:scene.userData.tailgateTargets;
    for(const target of parked??[]){
      target.animate?.(dt);
      if(!viewer||(Math.abs(target.x-viewer.x)<55 && Math.abs(target.z-viewer.z)<55))targets.push(target);
    }
    for(const place of routines){
      place.group.visible=!viewer||Math.hypot(viewer.x-place.x,viewer.z-place.z)<100;
      if(!place.group.visible)continue;
      place.update(time,dt,viewer);
      for(const person of place.people){
        person.reaction.update(time);targets.push(person.reaction.target);
      }
    }
  };
}
