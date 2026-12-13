// Gym dimensions use the same metre frame as the HPER shell. Court length runs along u.
import {hperPoint,hperLocal,hperAngle} from './hper.js';
import {addRallies,badmintonCourts as courts} from './hper-rallies.js';

const width=34.68, depth=52.7, centerU=-17.66, centerV=2.3;
const benches=[[-7,-21.9],[-16,-21.9],[-24,26.6],[-13.5,26.6]];
const carts=[[-23.6,-22.2],[-20.4,26.7]];

function maple(T) {
  const canvas=document.createElement('canvas');
  canvas.width=512;canvas.height=512;
  const ctx=canvas.getContext('2d');
  let seed=32761;
  function random(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;}
  for(let row=0;row<32;row++){
    const y=row*16;
    let x=-Math.floor(random()*146);
    while(x<512){
      const len=Math.round(68+random()*120),tone=Math.round(random()*23);
      ctx.fillStyle='rgb('+(185+tone)+','+(138+tone)+','+(83+tone)+')';
      ctx.fillRect(x,y,len,16);
      for(let i=0;i<12;i++){
        const grainY=y+2+random()*12;
        ctx.strokeStyle=i%4===0?'rgba(91,48,12,.15)':'rgba(255,228,168,.26)';
        ctx.lineWidth=.6;ctx.beginPath();
        const sx=x+random()*len*.65,ex=Math.min(x+len,sx+len*(.18+random()*.4));
        ctx.moveTo(sx,grainY);ctx.quadraticCurveTo((sx+ex)*.5,grainY+random()*2-1,ex,grainY);ctx.stroke();
      }
      ctx.fillStyle='rgba(84,54,30,.25)';ctx.fillRect(x,y,1,15);
      x+=len;
    }
    ctx.fillStyle='rgba(94,56,28,.26)';ctx.fillRect(0,y,512,1);
  }
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;
  // UVs are in metres and align across all the painted sections.
  map.repeat.set(1/7,1/3.8);map.anisotropy=4;
  return map;
}

function netTexture(T) {
  const canvas=document.createElement('canvas');canvas.width=128;canvas.height=128;
  const ctx=canvas.getContext('2d');
  ctx.strokeStyle='rgba(39,48,48,.94)';ctx.lineWidth=2.5;
  for(let i=0;i<=128;i+=16){
    ctx.beginPath();ctx.moveTo(i,0);ctx.lineTo(i,128);ctx.moveTo(0,i);ctx.lineTo(128,i);ctx.stroke();
  }
  const map=new T.CanvasTexture(canvas);map.wrapS=map.wrapT=T.RepeatWrapping;
  map.repeat.set(21,2.7);map.anisotropy=4;map.colorSpace=T.SRGBColorSpace;
  return map;
}

export function addHperBadminton(T,scene,floorY) {
  const group=new T.Group();group.name='HPER badminton gym';
  const [ox,oz]=hperPoint(0,0);
  group.position.set(ox,floorY,oz);group.rotation.y=hperAngle;scene.add(group);
  const mapleMap=maple(T);
  const hardwood=new T.MeshLambertMaterial({map:mapleMap,emissive:0x39291b,emissiveIntensity:.34});
  const mats=new T.MeshLambertMaterial({color:0x578a86,emissive:0x243d3b,emissiveIntensity:.42});
  const linePaint=new T.MeshLambertMaterial({color:0xffeccc,emissive:0x4b483a,emissiveIntensity:.34});
  const solid=new T.MeshLambertMaterial({vertexColors:false});
  const boxes=[],lines=[],floorPos=[],floorUV=[],matPos=[],diffusers=[];
  function top(points,x,z,w,d,y) {
    points.push(x-w/2,y,z-d/2,x-w/2,y,z+d/2,x+w/2,y,z+d/2,
      x-w/2,y,z-d/2,x+w/2,y,z+d/2,x+w/2,y,z-d/2);
  }
  function flat(name,positions,material,uv){
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    if(uv)geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals();
    const mesh=new T.Mesh(geo,material);mesh.name=name;group.add(mesh);return mesh;
  }
  function box(x,y,z,w,h,d,color){boxes.push([x,y,z,w,h,d,color]);}
  top(floorPos,centerU,centerV,width,depth,.019);
  for(let i=0;i<floorPos.length;i+=3)floorUV.push(floorPos[i],floorPos[i+2]);
  const floor=flat('HPER gym floor',floorPos,hardwood,floorUV);floor.receiveShadow=true;
  // Regulation doubles lines: 13.40 × 6.10 m, 1.98 m short service line, 0.76 m long service alley.
  const netMap=netTexture(T);
  const netMat=new T.MeshBasicMaterial({map:netMap,transparent:true,opacity:.88,depthWrite:false,side:T.DoubleSide});
  const netPos=[],netUV=[];
  for(const {u,v} of courts){
    top(matPos,u,v,14.35,7.04,.025);
    for(const x of [-6.68,-5.94,-1.98,1.98,5.94,6.68])top(lines,u+x,v,.045,6.10,.032);
    for(const z of [-3.03,-2.59,2.59,3.03])top(lines,u,v+z,13.4,.045,.032);
    for(const s of [-1,1])top(lines,u+s*(1.98+6.7)/2,v,6.7-1.98,.045,.032);
    for(const s of [-1,1]){
      box(u,.126,v+s*3.12,.38,.18,.29,'#3a4549');
      box(u,.825,v+s*3.065,.054,1.51,.054,'#545f5f');
      box(u,1.55,v+s*3.065,.07,.052,.07,'#f3e8ce');
    }
    const tapeY=f=>1.524+.026*(2*f-1)**2;
    for(let i=0;i<8;i++){
      const f=i/8,g=(i+1)/8,a=v-3.05+6.1*f,b=v-3.05+6.1*g,ha=tapeY(f),hb=tapeY(g);
      netPos.push(u,ha-.76,a,u,hb-.76,b,u,hb,b,u,ha-.76,a,u,hb,b,u,ha,a);
      netUV.push(f,0,g,0,g,1,f,0,g,1,f,1);
      box(u,(ha+hb)/2,(a+b)/2,.024,.045,b-a+.005,'#f4ebd8');
    }
  }
  flat('HPER painted badminton courts',matPos,mats);
  flat('HPER service and boundary lines',lines,linePaint);
  flat('HPER woven badminton nets',netPos,netMat,netUV);
  for(const [u,v] of benches){
    for(const z of [-.19,0,.19])box(u,.49,v+z,4.6,.095,.16,'#ad7850');
    for(const x of [-1.65,1.65]){
      box(u+x,.25,v,.10,.46,.49,'#49585a');box(u+x,.075,v,.32,.075,.57,'#566363');
    }
    box(u+1.75,.65,v,.086,.24,.086,'#8eaa9c');box(u+1.75,.78,v,.057,.04,.057,'#df9769');
    box(u-.96,.59,v,.42,.14,.27,'#594c44');box(u-.93,.66,v+.035,.23,.05,.25,'#bc8052');
  }
  for(const [u,v] of carts){
    for(const x of [-.55,.55])for(const z of [-.26,.26]){
      box(u+x,.52,v+z,.046,.86,.046,'#656f6a');box(u+x,.10,v+z,.11,.14,.10,'#323a3d');
    }
    for(const y of [.29,.91])for(const z of [-.26,.26])box(u,y,v+z,1.15,.045,.045,'#35494a');
    box(u,.44,v,1.08,.24,.51,'#34544e');
    for(let i=0;i<7;i++)box(u-.43+i*.138,.65,v-.25,.027,.42,.03,'#6a7774');
    for(let i=0;i<3;i++)box(u-.35+i*.33,.62,v,.105,.47,.105,i%2?'#edc49a':'#dcd5c0');
  }
  // Rows of diffusers give the indoor hall a readable scale from its doorway.
  for(const u of [-27,-11])for(const v of [-18,-8,2,12,22]){
    box(u,10.89,v,2.5,.12,.46,'#687570');
    top(diffusers,u,v,2.36,.36,10.816);
  }
  flat('HPER ceiling diffusers',diffusers,new T.MeshBasicMaterial({color:0xfff1d6,side:T.DoubleSide}));
  // Continue the existing sideline stripe around the back wall.
  box(-34.59,2.55,centerV,.042,.14,52.12,'#b97741');
  box(-34.59,6.93,courts[0].v,.075,.09,2.56,'#5a5950');
  const inst=new T.InstancedMesh(new T.BoxGeometry(1,1,1),solid,boxes.length);
  inst.name='HPER court equipment';const obj=new T.Object3D(),ink=new T.Color();
  boxes.forEach(([x,y,z,w,h,d,color],i)=>{
    obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.updateMatrix();inst.setMatrixAt(i,obj.matrix);inst.setColorAt(i,ink.set(color));
  });inst.computeBoundingSphere();group.add(inst);
  function wallGraphic(c,width,height,v,y,name){
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    const m=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map,alphaTest:.2}));
    m.position.set(-34.52,y,v);m.rotation.y=Math.PI/2;m.name=name;group.add(m);
    return map;
  }
  const sign=document.createElement('canvas');sign.width=768;sign.height=240;
  const lettering=sign.getContext('2d');
  lettering.fillStyle='#244b48';lettering.fillRect(0,0,768,240);
  lettering.fillStyle='#dc8747';lettering.fillRect(0,0,768,12);lettering.fillRect(0,219,768,8);
  lettering.fillStyle='#f7e2bd';lettering.font='bold 32px system-ui';lettering.textAlign='center';
  lettering.fillText('TENNESSEE   /   HPER',384,79);
  lettering.font='bold 88px system-ui';lettering.fillText('BADMINTON',384,180);
  wallGraphic(sign,6.1,1.9,courts[2].v,5.12,'HPER badminton wall sign');
  const flag=document.createElement('canvas');flag.width=160;flag.height=256;
  const cloth=flag.getContext('2d');
  cloth.beginPath();cloth.moveTo(0,0);cloth.lineTo(160,0);cloth.lineTo(160,211);cloth.lineTo(80,255);
  cloth.lineTo(0,211);cloth.closePath();cloth.fillStyle='#cf7438';cloth.fill();cloth.clip();
  cloth.strokeStyle='#f7deb4';cloth.lineWidth=9;cloth.strokeRect(9,10,142,232);
  cloth.fillStyle='#fff0d4';cloth.fillRect(30,72,100,26);cloth.fillRect(68,92,24,74);
  wallGraphic(flag,2.34,3.76,courts[0].v,5.04,'Tennessee gym pennant');
  const clock=document.createElement('canvas');clock.width=clock.height=192;
  const dial=clock.getContext('2d');
  const faceMap=wallGraphic(clock,1.7,1.7,courts[4].v,4.83,'HPER gym wall clock');
  function clockHands() {
    const now=new Date();
    dial.clearRect(0,0,192,192);dial.save();dial.translate(96,96);
    for(const [r,col] of [[95,'#263c3c'],[85,'#e9dfc7']]){
      dial.beginPath();dial.arc(0,0,r,0,2*Math.PI);dial.fillStyle=col;dial.fill();
    }
    dial.fillStyle='#293f3e';
    for(let i=0;i<12;i++){dial.fillRect(-2,-79,4,i%3===0?12:7);dial.rotate(Math.PI/6);}
    for(const [n,w,len] of [[(now.getHours()%12+now.getMinutes()/60)/12,6,46],[now.getMinutes()/60,4,64]]){
      dial.save();dial.rotate(2*Math.PI*n);dial.fillRect(-w/2,-len,w,len+6);dial.restore();
    }
    dial.restore();faceMap.needsUpdate=true;
  }
  clockHands();
  let nextClockRefresh=0;
  const animate=addRallies(T,group);
  group.visible=false;
  function setDetail(x,z,eyeY){
    const [u,v]=hperLocal(x,z);
    group.visible=u>-50&&u<27&&v>-37&&v<42&&eyeY<floorY+17;
  }
  function update(time){
    if(!group.visible)return;
    animate(time);
    if(time>=nextClockRefresh){clockHands();nextClockRefresh=time+30;}
  }
  function blocked(x,z,feet=-Infinity){
    if(Math.abs(x-ox)>62||Math.abs(z-oz)>62)return false;
    const [u,v]=hperLocal(x,z);
    if(u>-.3||u< -35||v< -24||v>28.65)return false;
    if(courts.some(c=>Math.abs(u-c.u)<.24&&Math.abs(v-c.v)<3.27))return true;
    return feet<floorY+.538&&benches.some(([bu,bv])=>Math.abs(u-bu)<2.43&&Math.abs(v-bv)<.42)||
      feet<floorY+.95&&carts.some(([cu,cv])=>Math.abs(u-cu)<.73&&Math.abs(v-cv)<.42);
  }
  animate(0);
  return {setDetail,update,blocked};
}
