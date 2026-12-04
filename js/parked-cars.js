// Dimensions include the bumpers and wheels. Local +Z is the hood.
const styles=[
  {name:'sedan',width:1.82,length:4.42,shoulder:.93,roof:1.46,cabin:[-1.45,-.91,.38,1.20]},
  {name:'hatch',width:1.68,length:3.72,shoulder:.94,roof:1.48,cabin:[-1.54,-1.30,.32,1.06]},
  {name:'wagon',width:1.88,length:4.55,shoulder:1.01,roof:1.66,cabin:[-1.95,-1.68,.43,1.25]},
  {name:'pickup',width:1.90,length:4.65,shoulder:1.02,roof:1.73,cabin:[-.65,-.55,.58,1.18]},
];
const paints=['#dedbd0','#a8afb0','#414c50','#e1dfd6','#5c6c71','#345472','#a04940','#849398',
  '#778677','#d1c6ae','#314044','#b4b9b3','#446e77','#984c49','#7b8488','#cd7739'];
const fleets=new WeakMap();
const cell=(x,z,size)=>Math.floor(x/size)+','+Math.floor(z/size);
function variation(x,z){
  let h=Math.imul(Math.round(x*10),73856093)^Math.imul(Math.round(z*10),19349663);
  h=Math.imul(h^(h>>>16),0x45d9f3b);
  return (h^(h>>>16))>>>0;
}

function carGeometry(T,style){
  const pos=[],colors=[],normals=[],indices=[],color=new T.Color();
  const a=new T.Vector3(),b=new T.Vector3(),normal=new T.Vector3();
  const paint='#ffffff',glass='#4a6873',trim='#273537',steel='#a7afab';
  // Outward direction also handles mirrored panels on the two sides.
  function face(points,tint,out){
    a.set(...points[1]).sub(b.set(...points[0]));
    b.set(...points[2]).sub(normal.set(...points[0]));
    normal.crossVectors(a,b).normalize();
    if(normal.x*out[0]+normal.y*out[1]+normal.z*out[2]<0){points.reverse();normal.negate();}
    const offset=pos.length/3;color.set(tint);
    for(const p of points){pos.push(...p);colors.push(color.r,color.g,color.b);normals.push(normal.x,normal.y,normal.z);}
    for(let i=1;i<points.length-1;i++)indices.push(offset,offset+i,offset+i+1);
  }
  const w=style.width/2,L=style.length/2,h=style.shoulder,H=style.roof;
  const [rear,backRoof,frontRoof,windshield]=style.cabin;
  // The hood, trunk and fenders taper toward both bumpers.
  const stations=[[-L,w*.90,h-.16],[-L+.23,w-.035,h-.03],[rear,w-.03,h],
    [windshield,w-.03,h],[L-.24,w-.035,h-.075],[L,w*.88,h-.18]];
  for(let i=1;i<stations.length;i++){
    const [z1,x1,y1]=stations[i-1],[z2,x2,y2]=stations[i];
    face([[-x1,y1,z1],[x1,y1,z1],[x2,y2,z2],[-x2,y2,z2]],paint,[0,1,0]);
    for(const s of [-1,1])face([[s*x1,y1,z1],[s*x2,y2,z2],[s*(x2-.035),.35,z2],[s*(x1-.035),.35,z1]],paint,[s,0,0]);
  }
  for(const s of [-1,1]){
    const [z,x,y]=stations[s>0?stations.length-1:0],end=z+s*.009;
    const panel=(x1,x2,y1,y2,tint,depth=end)=>face([[x1,y1,depth],[x2,y1,depth],[x2,y2,depth],[x1,y2,depth]],tint,[0,0,s]);
    panel(-x,x,.35,y,paint,z);panel(-x*.95,x*.95,.36,.42,trim);
    panel(-x*.42,x*.42,.45,.60,s>0?trim:paint);
    panel(-.16,.16,.46,.555,'#dfd8be',end+s*.008);
    for(const side of [-1,1])panel(side*x*.57,side*x*.97,y-.155,y-.042,s>0?'#efe5c4':'#9a3636');
  }
  const sill=w-.045,crown=w-.20;
  face([[-crown,H,backRoof],[crown,H,backRoof],[crown,H,frontRoof],[-crown,H,frontRoof]],paint,[0,1,0]);
  for(const [lo,hi,s] of [[windshield,frontRoof,1],[rear,backRoof,-1]]){
    face([[-sill,h,lo],[sill,h,lo],[crown,H,hi],[-crown,H,hi]],glass,[0,0,s]);
  }
  for(const s of [-1,1]){
    const side=(p,t)=>face(p,t,[s,0,0]);
    side([[s*sill,h,rear],[s*sill,h,windshield],[s*crown,H,frontRoof],[s*crown,H,backRoof]],glass);
    const post=(low,high,width,tint)=>side([[s*(sill+.006),h,low],[s*(sill+.006),h,low+width],
      [s*(crown+.006),H,high+width],[s*(crown+.006),H,high]],tint);
    post(rear,backRoof,style.name==='wagon'?.19:.11,paint);
    post(windshield-.07,frontRoof-.07,.07,paint);
    post((rear+windshield)*.5,(backRoof+frontRoof)*.5,.065,trim);
    const mirrorZ=windshield-.24;
    const mirror=[[s*(w-.10),h+.13,mirrorZ-.09],[s*w,h+.13,mirrorZ-.065],
      [s*w,h+.13,mirrorZ+.052],[s*(w-.10),h+.13,mirrorZ+.095]];
    face(mirror.map(([x,y,z])=>[x,y+.055,z]),paint,[0,1,0]);
    for(let j=0;j<3;j++){
      const p=mirror[j],q=mirror[j+1];
      face([p,q,[q[0],q[1]+.055,q[2]],[p[0],p[1]+.055,p[2]]],
        j===0?steel:paint,[s,j===1?0:.01,j-1]);
    }
    const belt=s*(w-.025);
    for(const z of [frontRoof-.24,...(style.name==='pickup'?[]:[backRoof+.15])]){
      side([[belt,h-.12,z],[belt,h-.12,z+.16],[belt,h-.085,z+.16],[belt,h-.085,z]],steel);
    }
    if(style.name==='wagon'){
      const rail=s*(crown-.13);
      side([[rail,H+.018,backRoof+.08],[rail,H+.018,frontRoof-.08],
        [rail,H+.075,frontRoof-.19],[rail,H+.075,backRoof+.19]],trim);
    }
  }
  if(style.name==='pickup'){
    const width=w-.15;
    face([[-width,h+.002,-L+.28],[width,h+.002,-L+.28],[width,h+.004,rear-.06],[-width,h+.004,rear-.06]],'#394448',[0,1,0]);
  }
  const r=style.name==='pickup'?.35:.31;
  for(const s of [-1,1])for(const z of [-L+.72,L-.73]){
    const disk=[],hub=[];
    for(let i=0;i<10;i++){
      const p=i*Math.PI/5,q=(i+1)*Math.PI/5;
      const rim=(x,t,rad)=>[s*x,r+rad*Math.sin(t),z+rad*Math.cos(t)];
      disk.push(rim(w,p,r));hub.push(rim(w+.003,p,r*.55));
      face([rim(w,p,r),rim(w,q,r),rim(w-.19,q,r),rim(w-.19,p,r)],trim,
        [0,Math.sin((p+q)/2),Math.cos((p+q)/2)]);
    }
    face(disk,trim,[s,0,0]);face(hub,steel,[s,0,0]);
    // Dark cutouts in the alloy rims stay legible beside a ground-level rider.
    for(let i=0;i<5;i++){
      const angle=i*2*Math.PI/5;
      const inset=(radius,delta)=>[s*(w+.006),r+radius*Math.sin(angle+delta),z+radius*Math.cos(angle+delta)];
      face([inset(r*.20,-.14),inset(r*.44,-.32),inset(r*.44,.31),inset(r*.20,.14)],trim,[s,0,0]);
    }
  }
  const geometry=new T.BufferGeometry();
  for(const [name,data] of [['position',pos],['color',colors],['normal',normals]])
    geometry.setAttribute(name,new T.Float32BufferAttribute(data,3));
  geometry.setIndex(indices);geometry.computeBoundingSphere();return geometry;
}

export function addParkedCars(T,scene,spaces,height){
  let fleet=fleets.get(scene);
  if(!fleet){
    const material=new T.MeshLambertMaterial({vertexColors:true});
    // Instance paint tints the white body panels; glass, lamps and tires keep their own inks.
    material.onBeforeCompile=shader=>{
      shader.vertexShader=shader.vertexShader.replace('#include <color_vertex>',
        '#include <color_vertex>\n#ifdef USE_INSTANCING_COLOR\nif (color.r < .999) vColor.rgb = color.rgb;\n#endif');
    };
    fleet={material,geometry:styles.map(style=>carGeometry(T,style)),cells:new Map()};
    fleets.set(scene,fleet);
  }
  const groups=new Map(),targets=[];
  for(const spot of spaces){
    const {x,z,yaw}=spot,hash=variation(x,z),i=spot.compact?1:[0,1,0,2,3,2,0,1][hash%8];
    const style=styles[i],halfLength=style.length/2,halfWidth=style.width/2;
    const dx=Math.sin(yaw),dz=Math.cos(yaw);
    let y=spot.y,pitch=spot.pitch??0,roll=spot.roll??0;
    if(y==null){
      const axle=halfLength-.73,track=halfWidth-.10;
      const ground=(side,end)=>height(x+dx*end+dz*side,z+dz*end-dx*side);
      const fl=ground(-track,axle),fr=ground(track,axle),bl=ground(-track,-axle),br=ground(track,-axle);
      y=(fl+fr+bl+br)/4;
      pitch=-Math.atan2(fl+fr-bl-br,4*axle);
      roll=Math.atan2(fr+br-fl-bl,4*track);
    }
    const key=cell(x,z,180)+'/'+i;
    if(!groups.has(key))groups.set(key,{style:i,cars:[]});
    groups.get(key).cars.push({x,y,z,pitch,yaw,roll,paint:paints[(hash>>>8)%paints.length]});
    const target={kind:'car',x,y,z,yaw,halfWidth,halfLength,height:style.roof,bodyStyle:style.name,lot:spot.lot};
    targets.push(target);
    const location=cell(x,z,32);
    if(!fleet.cells.has(location))fleet.cells.set(location,[]);
    fleet.cells.get(location).push(target);
  }
  const pose=new T.Object3D(),color=new T.Color();
  for(const {style,cars} of groups.values()){
    const mesh=new T.InstancedMesh(fleet.geometry[style],fleet.material,cars.length);
    mesh.name='Parked cars';mesh.castShadow=true;mesh.receiveShadow=true;
    for(const [index,car] of cars.entries()){
      pose.position.set(car.x,car.y+.018,car.z);pose.rotation.set(car.pitch,car.yaw,car.roll,'YXZ');pose.updateMatrix();
      mesh.setMatrixAt(index,pose.matrix);mesh.setColorAt(index,color.set(car.paint));
    }
    mesh.computeBoundingSphere();scene.add(mesh);
  }
  return targets;
}

export function nearbyParkedCars(scene,x,z){
  const cells=fleets.get(scene)?.cells,nearby=[];
  if(!cells)return nearby;
  for(let col=Math.floor((x-8)/32);col<=Math.floor((x+8)/32);col++)
    for(let row=Math.floor((z-8)/32);row<=Math.floor((z+8)/32);row++){
      for(const target of cells.get(col+','+row)??[])
        if(Math.abs(target.x-x)<=8&&Math.abs(target.z-z)<=8)nearby.push(target);
    }
  return nearby;
}

export function parkedCarBlocks(scene,x,z,y){
  const cells=fleets.get(scene)?.cells;
  if(!cells)return false;
  // Query adjacent cells at their edges: a bumper can extend past its centre's cell.
  for(let col=Math.floor((x-3)/32);col<=Math.floor((x+3)/32);col++)
    for(let row=Math.floor((z-3)/32);row<=Math.floor((z+3)/32);row++){
      for(const car of cells.get(col+','+row)??[]){
        const dx=x-car.x,dz=z-car.z;
        if(Math.abs(dx)>3||Math.abs(dz)>3||y>car.y+car.height||y+1.45<car.y)continue;
        const sin=Math.sin(car.yaw),cos=Math.cos(car.yaw);
        if(Math.abs(dx*cos-dz*sin)<car.halfWidth+.10 && Math.abs(dx*sin+dz*cos)<car.halfLength+.10)return true;
      }
    }
  return false;
}
