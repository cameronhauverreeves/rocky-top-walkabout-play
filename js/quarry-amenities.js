// The three water outlines are OSM survey polygons checked against the 2025 USDA orthophoto.
// The northern and southern pools share the sinuous deck of the larger middle pool.
export const quarryPools=[
  {name:'North pool',ring:[[-18.5,-15.3],[-13.6,-17.1],[-15.2,-21.3],[-16.1,-22.6],[-17.7,-23],[-19.1,-22.7],[-20.2,-21.6],[-20.5,-20.2]]},
  {name:'Main pool',ring:[[-21.6,.1],[-18.1,.9],[-16.6,-2],[-14.5,-.6],[-12.7,1.3],[-11.8,3.5],[-11.4,5.9],[-12.2,8.9],[-15.4,7.8],[-16.9,10.6],[-18.7,9.3],[-20.3,7.8],[-21.1,6.3],[-21.7,4.1],[-21.8,1.6]]},
  {name:'South pool',ring:[[-7.3,17.2],[-4.7,16.3],[-3.4,19.7],[-3.6,20.8],[-4.4,21.2],[-5.7,20.9]]}];
export const deckRing=[[-25.4,-23],[-24.6,-25.9],[-22.1,-28.2],[-18.6,-29.1],[-15,-28.6],[-12.2,-27.2],[-10,-24.1],[-8.1,-20],[-7.8,-17.4],[-12,-14.5],[-11,-10],[-8.4,-4.5],[-2.5,9],[-.5,15.3],[-.4,20.8],[-1.6,23.6],[-4.9,24.4],[-7.1,23.9],[-9.5,21.9],[-12.2,16.3],[-14.2,12.8],[-19,12.8],[-22.5,10.2],[-25.2,3.5],[-27,-2.1],[-29,-8.6],[-30,-13.1],[-25.4,-14.9]];
export const quarryCourt={name:'Recreation courtyard',ring:[[-23.9,-78.3],[-11.6,-76.9],[-14.3,-54.1],[-26.6,-55.5]]};
// Local axes run along Cherokee Trail and down the entrance drive, respectively.
const gatePt=(u,v)=>[-21.7+.751*u-.66*v,-249.4+.66*u+.751*v];
export const gateApron=[[-10,1],[-7.3,4.2],[-5.9,7],[-5.5,13],[-5.7,20],[5.7,20],[5.5,13],[5.9,7],[7.4,4.1],[10,1]].map(p=>gatePt(...p));
export const gateIsland=[[-.78,7.1],[-1.28,7.8],[-1.25,10.9],[-.88,13.3],[0,14.6],[.88,13.3],[1.25,10.9],[1.28,7.8],[.78,7.1]].map(p=>gatePt(...p));
export const islandHeight=.145;

export function drawQuarryEntrance(T,scene,{prop,bar,obstacle,fenceObstacle},height){
  const angle=-Math.atan2(.66,.751),postInk='#e3dfcf';
  function place(u,v,h){const [x,z]=gatePt(u,v);return [x,height(x,z)+h,z];}
  function post(u,v,w,h,cap=false){
    const [x,y,z]=place(u,v,h/2);
    prop('box',x,y,z,w,h,w,postInk,angle);
    if(cap){prop('box',x,y+h/2-.065,z,w+.085,.12,w+.085,'#b9bbac',angle);prop('box',x,y+h/2+.025,z,w+.14,.074,w+.14,postInk,angle);}
    obstacle(x,z,w*.62,y+h/2);
  }
  function rail(u,v,uu,vv){
    const length=Math.hypot(uu-u,vv-v),n=Math.ceil(length/2.6);
    for(let i=0;i<=n;i++){const t=i/n,s=u+(uu-u)*t,q=v+(vv-v)*t;post(s,q,.14,1.02);
      if(i===n)continue;
      for(const h of [.28,.56,.84])bar(place(s,q,h),place(s+(uu-u)/n,q+(vv-v)/n,h),.098,postInk);
      fenceObstacle(place(s,q,.98),place(s+(uu-u)/n,q+(vv-v)/n,.98),.29);
    }
  }
  rail(6.6,7.45,24.9,7.1);rail(-7.4,7.7,-26,7.2);
  const u=9.95,v=7.5,signBase=place(u,v,0)[1],signColor='#343e46';
  for(const side of [-1,1]){post(u+side*1.69,v,.30,1.98,true);const pt=place(u+side*1.7,v,.22);prop('box',...pt,.40,.44,.40,postInk,angle);}
  const [x,,z]=place(u,v,0);
  prop('box',x,signBase+1.24,z,3.15,1.16,.145,signColor,angle);
  const atlas=document.createElement('canvas');atlas.width=512;atlas.height=192;
  const ctx=atlas.getContext('2d');ctx.fillStyle=signColor;ctx.fillRect(0,0,512,192);
  ctx.strokeStyle='#9eafa8';ctx.lineWidth=2;ctx.strokeRect(5,5,502,182);
  ctx.strokeStyle='#e5e2d6';ctx.lineWidth=4;
  for(const [xx,yy,r] of [[243,45,13],[263,36,15],[279,47,10]]){
    ctx.beginPath();ctx.arc(xx,yy,r,.28,Math.PI*1.86);ctx.stroke();
  }
  ctx.fillStyle='#ede8d8';ctx.textAlign='center';ctx.font='38px Georgia, serif';ctx.fillText('QUARRY TRAIL',256,111,449);
  ctx.strokeStyle='#aeb0a2';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(207,136);ctx.lineTo(305,136);ctx.stroke();
  const texture=new T.CanvasTexture(atlas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
  const mat=new T.MeshBasicMaterial({map:texture});mat.userData.posterInk=true;
  const board=new T.Mesh(new T.PlaneGeometry(3.10,1.14),mat);
  const [px,pz]=gatePt(u,v-.077);board.position.set(px,signBase+1.24,pz);board.rotation.y=angle+Math.PI;board.name='Quarry Trail entrance monument';scene.add(board);
  for(const [s,q,w] of [[6.5,7.0,1.1],[14.5,7.7,1.34],[-6.8,8.3,1.1],[-8.4,8.2,.92],[-10.1,7.3,1.38]]){
    const [sx,y,sz]=place(s,q,w*.35);
    prop('shrub',sx,y,sz,w,w*.82,w*.87,'#7d884d',s);
  }
  // The central island has a cast yellow curb and a tapered, rounded nose.
  const tri=T.ShapeUtils.triangulateShape(gateIsland.map(p=>new T.Vector2(...p)),[]);
  const pos=gateIsland.flatMap(([ix,iz])=>[ix,height(ix,iz)+islandHeight,iz]);
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(tri.flatMap(([a,b,c])=>[a,c,b]));geo.computeVertexNormals();
  const top=new T.Mesh(geo,new T.MeshLambertMaterial({color:'#bdb59e',side:T.DoubleSide}));top.name='Slate Run Way median';top.receiveShadow=true;scene.add(top);
  for(let i=0;i<gateIsland.length;i++){
    const [ax,az]=gateIsland[i],[bx,bz]=gateIsland[(i+1)%gateIsland.length];
    bar([ax,height(ax,az)+.072,az],[bx,height(bx,bz)+.072,bz],.147,'#d2a639');
  }
}
// Pedestrian routes follow paving visible at the clubhouse and between the apartment wings.
export const walks=[
  [[18,-27],[14,-26.2],[8,-26.8],[-6.5,-26.7],[-13,-28]],
  [[18,-27],[14.1,-22.9],[16.4,-15.7],[18.4,-12.6],[20.8,-4.2],[22,1.4]],
  [[-13,-28],[-16,-30.4],[-14.7,-38],[-12.2,-47.7],[-10.5,-54.6],[-8.2,-75]],
  [[-23,-29.6],[-24.1,-37],[-29.4,-40.3],[-52,-42.7]],
  [[-24.1,-37],[-26.5,-48],[-29.8,-55.4],[-27.2,-76.8],[-25.9,-87.8]],
  [[-10.3,26.2],[-1.8,26.8],[6.2,25.7]],
  [[-5.7,28.1],[2.6,37.7],[14.4,49.2],[21.2,57.2],[32,70.5]],
  [[-2.1,39],[2.6,37.7],[7.1,34.8]],[[11.1,53.6],[14.4,49.2],[18.4,46.2]],
  [[-138,-125],[-135.5,-116],[-133.5,-110.2],[-126.4,-105.7],[-120.5,-104.5]],
  [[-39,-239],[-47.7,-230],[-57,-217.2],[-63,-204.9]],
  [[-62.2,-146],[-65.8,-140.4],[-63.1,-131.4],[-61.4,-127.4]],
];

export function drawQuarryAmenities(T,scene,props,deckY,height) {
  const {prop,bar,obstacle,boxObstacle,fenceObstacle}=props;
  const texturedWater=document.createElement('canvas'); texturedWater.width=128;texturedWater.height=128;
  const ctx=texturedWater.getContext('2d');ctx.fillStyle='#298f94';ctx.fillRect(0,0,128,128);
  for(let k=0;k<3;k++)for(let j=-2;j<14;j++){
    ctx.strokeStyle=['#76c3bd','#43a6a4','#287e89'][k];ctx.lineWidth=k===0?1.35:.9;ctx.beginPath();
    for(let x=0;x<=128;x+=2){const y=j*12+k*3.1+2.4*Math.sin(x*Math.PI/32+j*.8)+1.3*Math.sin(x*Math.PI/8+j);if(!x)ctx.moveTo(x,y);else ctx.lineTo(x,y);}
    ctx.stroke();
  }
  const waterMap=new T.CanvasTexture(texturedWater);waterMap.wrapS=waterMap.wrapT=T.RepeatWrapping;waterMap.colorSpace=T.SRGBColorSpace;
  const water=new T.MeshLambertMaterial({map:waterMap,side:T.DoubleSide});
  // Preserve the turquoise water ink through the poster grade. Real shadows
  // still cross the pool in the same direction as the adjacent buildings.
  water.userData.posterInk=true;
  for(const pool of quarryPools){
    const ring=pool.ring,y=deckY+.049;
    const triang=T.ShapeUtils.triangulateShape(ring.map(p=>new T.Vector2(...p)),[]);
    const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(ring.flatMap(([x,z])=>[x,y,z]),3));
    geom.setAttribute('uv',new T.Float32BufferAttribute(ring.flatMap(([x,z])=>[x/4,z/4]),2));
    geom.setIndex(triang.flatMap(([a,b,c])=>[a,c,b]));geom.computeVertexNormals();
    const mesh=new T.Mesh(geom,water);mesh.name='Quarry Trail '+pool.name;mesh.receiveShadow=true;scene.add(mesh);
    ring.forEach(([x,z],i)=>{const [xx,zz]=ring[(i+1)%ring.length];const yaw=Math.atan2(xx-x,zz-z);
      prop('box',(x+xx)/2,y+.012,(z+zz)/2,.20,.06,Math.hypot(xx-x,zz-z)+.08,'#efe4ca',yaw);
    });
  }
  const pt=(x,z,a,u,h,v)=>[x+u*Math.cos(a)+v*Math.sin(a),deckY+h,z-u*Math.sin(a)+v*Math.cos(a)];
  const steel='#b8c1b6', iron='#394545';
  function ladder(x,z,a){
    for(const side of [-.29,.29]){
      const coords=[[side,.04,0],[side,.64,.04],[side,.79,.17],[side,.80,.36],[side,.67,.50],[side,.05,.76]].map(([u,h,v])=>pt(x,z,a,u,h,v));
      for(let i=1;i<coords.length;i++)bar(coords[i-1],coords[i],.054,steel,true);
    }
  }
  ladder(-15.5,-16.6,1.92);ladder(-16.5,-1.4,-2.69);ladder(-5.1,16.9,-2.7);
  function lounge(x,z,a){
    const box=(u,h,v,w,b,d,c,r=0)=>prop('box',...pt(x,z,a,u,h,v),w,b,d,c,a,r);
    for(const side of [-.34,.34]){
      box(side,.21,0,.048,.09,1.68,iron);for(const end of [-.63,.53])box(side,.14,end,.055,.27,.07,iron);
      bar(pt(x,z,a,side,.25,-.14),pt(x,z,a,side,.76,-.85),.05,steel);
    }
    for(let i=0;i<6;i++)box(0,.25,.01+i*.13,.67,.057,.11,'#c8c7ae');
    for(let i=0;i<6;i++)box(0,.30+i*.087,-.19-i*.116,.68,.05,.13,'#a7b4af',.63);
    boxObstacle(x,z,.78,1.75,a,deckY+.79);
  }
  // Chaise rows follow the arc around each basin; narrower stretches stay open for walking.
  for(const [cx,cz,r,from,to,n] of [[-17.8,-20.4,6.4,-2,1.48,9],[-16.9,4.3,7.6,.82,2.22,8],[-5.4,19.9,3.55,1.3,4,5]]){
    for(let i=0;i<n;i++){const a=from+(to-from)*i/(n-1);lounge(cx+r*Math.sin(a),cz-r*Math.cos(a),-a);}
  }
  // Black steel pergolas with narrow warm timber battens, festoon lights and cafe tables.
  function pergola(x,z,a,w,d){
    for(const u of [-w/2,w/2])for(const v of [-d/2,d/2]){prop('box',...pt(x,z,a,u,1.42,v),.13,2.84,.13,iron,a);const [px,py,pz]=pt(x,z,a,u,2.85,v);obstacle(px,pz,.22,py);}
    for(const u of [-w/2,w/2])prop('box',...pt(x,z,a,u,2.83,0),.13,.19,d+.2,iron,a);
    for(const v of [-d/2,d/2])prop('box',...pt(x,z,a,0,2.83,v),w,.19,.13,iron,a);
    const n=Math.floor(w/.23);for(let i=1;i<n;i++)prop('box',...pt(x,z,a,-w/2+w*i/n,2.80,0),.095,.087,d,'#c39a66',a);
    for(const u of [-w*.3,w*.3]){
      for(let i=0;i<6;i++){const v=-d*.47+d*.94*i/5;
        prop('round',...pt(x,z,a,u,2.61-.09*Math.sin(i*Math.PI/5),v),.065,.083,.065,'#ffdf91');}
    }
    for(const u of [-w*.25,w*.25]){
      prop('round',...pt(x,z,a,u,.78,0),.90,.075,.90,'#737673');prop('round',...pt(x,z,a,u,.39,0),.11,.78,.11,iron);
      for(const v of [-.75,.75]){
        prop('box',...pt(x,z,a,u,.43,v),.43,.09,.44,'#4c9592',a);prop('box',...pt(x,z,a,u,.61,v+Math.sign(v)*.18),.43,.35,.05,'#497e79',a);
        for(const su of [-.15,.15])for(const sv of [-.14,.14])prop('box',...pt(x,z,a,u+su,.21,v+sv),.035,.41,.035,iron,a);
      }
      const [px,py,pz]=pt(x,z,a,u,.8,0); obstacle(px,pz,.56,py);
    }
  }
  pergola(-23.8,-9.1,.36,3.5,4.95);
  prop('box',-23.15,deckY+.30,-5.35,1.5,.59,1.14,'#b8ad94',.36);
  prop('box',-23.15,deckY+.601,-5.35,1.18,.035,.78,'#4a4640',.36);obstacle(-23.15,-5.35,.74,deckY+.65);
  for(let i=0;i<14;i++)prop('rock',-23.52+(i%4)*.22,deckY+.625,-5.54+Math.floor(i/4)*.14,.19,.08,.13,'#47443d',i);

  function fence(ring,yAt,openings,color,railHeight){
    for(let j=0;j<ring.length;j++){
      if(openings.has(j))continue;
      const a=ring[j],b=ring[(j+1)%ring.length],len=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.ceil(len/2.3));
      for(let i=0;i<n;i++){
        const p=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
        const [x,z]=p(i/n),[xx,zz]=p((i+1)/n);const y=yAt(x,z),yy=yAt(xx,zz);
        prop('box',x,y+railHeight/2,z,.064,railHeight,.064,color);
        for(const h of [.14,railHeight-.04])bar([x,y+h,z],[xx,yy+h,zz],.043,color);
        for(let k=1;k<8;k++){const t=k/8;prop('box',x+(xx-x)*t,y+(yy-y)*t+railHeight/2,z+(zz-z)*t,.021,railHeight-.08,.021,color);}
        fenceObstacle([x,y+railHeight,z],[xx,yy+railHeight,zz],.26);
      }
    }
  }
  // Split the west railing at the Building 3 breezeway and terminate each side at a gatepost.
  const gateNorth=[-26.68,-1.14],gateSouth=[-25.81,1.60];
  const poolFence=[...deckRing.slice(0,24),gateSouth,gateNorth,...deckRing.slice(24)];
  fence(poolFence,()=>deckY,new Set([5,6,7,8,9,10,11,12,13,14,15,16,20,24]),'#414d49',1.10);
  for(const [x,z] of [gateSouth,gateNorth])prop('box',x,deckY+.57,z,.094,1.14,.094,'#414d49');
  fence(quarryCourt.ring,height,new Set([2]),'#394944',1.14);
  const [x,z]=quarryCourt.ring[1];
  for(const [dx,dz] of [[-6,7],[-3,13]]){const xx=x+dx,zz=z+dz,y=height(xx,zz);prop('round',xx,y+.28,zz,.45,.55,.45,'#418d76');}
}
