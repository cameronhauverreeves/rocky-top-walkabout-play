// Neyland's public forecourts and home-game waterfront. Plaza monuments follow
// Tennessee Athletics' Gate 21 dedication (2021) and Champions Corner (2026).
// The two public floating docks use the OSM surveyed outlines. Dock and vessel
// layouts were checked against the Knoxville PBA dock replacement and 2025 NAIP.
// Saturday tents, parked vehicles and individual boats illustrate a home game.
import { landcover, ways } from './geography.js';
import { along, makePath, inRing, nearestOnSegment } from './campus-surfaces.js';
import { radioSpeaker } from './tailgate-radio.js';
import { planFall, fallPose, fallHead } from './pedestrian-fall.js';

const waterLevel=6.82, deckLevel=7.48;
const TAU=Math.PI*2;
function frame(x,z,y,angle=0){
  const c=Math.cos(angle),s=Math.sin(angle);
  return (u,h,v)=>[x+u*c+v*s,y+h,z-u*s+v*c];
}
function between(a,b,t){return a.map((v,i)=>v+(b[i]-v)*t);}
function length2(a,b){return Math.hypot(a[0]-b[0],a[1]-b[1]);}

// Two ink plates share one repeatable texture. Red contains the broad bands
// in the current, and green contains individual engraved glints. Drawing the
// taper into the plate keeps the lines antialiased at grazing angles.
function waterInk(T) {
  const plate=document.createElement('canvas');plate.width=512;plate.height=256;
  const ctx=plate.getContext('2d');ctx.fillStyle='black';ctx.fillRect(0,0,512,256);
  let seed=63411;
  function random(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;}
  function stroke(x,y,length,weight,drift){
    // Repeat wrapped marks on adjacent tiles so no edge cuts a stroke short.
    for(let ox=x>512-length?-512:0;ox<=0;ox+=512)
      for(let oy=y+drift+weight>256?-256:0;oy<=(y+drift-weight<0?256:0);oy+=256) {
        ctx.beginPath();ctx.moveTo(x+ox,y+oy);
        ctx.quadraticCurveTo(x+ox+length*.46,y+oy+drift-weight,x+ox+length,y+oy+drift);
        ctx.quadraticCurveTo(x+ox+length*.36,y+oy+drift+weight*.42,x+ox,y+oy);
        ctx.fill();
      }
  }
  ctx.globalCompositeOperation='lighter';
  for(let i=0;i<34;i++) {
    ctx.fillStyle='rgb('+Math.floor(95+random()*160)+',0,0)';
    stroke(random()*512,random()*256,28+random()*78,4+random()*12,(random()-.46)*7);
  }
  for(let i=0;i<87;i++) {
    const x=random()*512,y=random()*256,length=5+random()**2*34;
    ctx.fillStyle='rgb(0,'+Math.floor(100+random()*155)+',0)';
    stroke(x,y,length,1.9+random()*3.2,(random()-.5)*2.4);
    if(i%5===0)stroke(x+6,y+3,length*.47,1,1);
  }
  const tex=new T.CanvasTexture(plate);
  tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4;
  return tex;
}

export function neylandRiverMaterial(T){
  const mat=new T.MeshBasicMaterial({side:T.DoubleSide,toneMapped:false});
  mat.userData.posterInk=true;
  const clock={value:0},ink=waterInk(T),still=matchMedia('(prefers-reduced-motion: reduce)');
  mat.onBeforeRender=()=>{clock.value=still.matches?0:(performance.now()*.00012)%4096;};
  mat.onBeforeCompile=shader=>{
    shader.uniforms.riverTime=clock;
    shader.uniforms.riverPlate={value:ink};
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vRiver;')
      .replace('#include <project_vertex>','#include <project_vertex>\nvRiver=(modelMatrix*vec4(transformed,1.)).xyz;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
      varying vec3 vRiver;uniform float riverTime;uniform sampler2D riverPlate;
      float hullWake(vec2 offset,vec2 course,float len,float broken){
        float aft=-dot(offset,course)-len*.34,across=abs(dot(offset,vec2(-course.y,course.x)));
        float aa=max(fwidth(across),.06);
        if(aft<=0.||aft>3.8*len)return 0.;
        float fold=abs(across-(.57+aft*.235)),width=.24+aft*.014;
        float crest=1.-smoothstep(width,width+aa,fold);
        float churn=(1.-smoothstep(.1,.72,across))*(1.-smoothstep(0.,len*1.6,aft));
        return max(crest,churn)*(.45+.55*broken)*(1.-smoothstep(.15*len,3.8*len,aft));
      }
    `).replace('#include <color_fragment>',`#include <color_fragment>
      vec2 river=mat2(.40,.916,-.916,.40)*vRiver.xz;
      float bend=sin(river.x*.017+river.y*.009)*2.2 + sin(river.x*.047)*.45;
      vec2 plate=vec2(river.x,river.y+bend);
      vec2 fine=texture2D(riverPlate,plate/vec2(36.,17.)+vec2(riverTime*.009,0.)).rg;
      float broad=texture2D(riverPlate,plate/vec2(116.,75.)+vec2(.22,.11)).r;
      float graze=pow(1.-abs(normalize(cameraPosition-vRiver).y),2.);
      vec3 deep=vec3(.041,.145,.157),jade=vec3(.093,.234,.221);
      vec3 ink=mix(deep,jade,clamp(broad*.58+fine.r*.42+graze*.30,0.,1.));
      float wake=hullWake(vRiver.xz-vec2(787.8,-92.7),vec2(.37092,.92866),11.1,fine.r)
        +hullWake(vRiver.xz-vec2(717.9,101.2),vec2(.33349,.94275),12.2,fine.r)
        +hullWake(vRiver.xz-vec2(705.9,-13.1),vec2(.51414,.85771),7.5,fine.r);
      float fade=1.-smoothstep(65.,270.,distance(cameraPosition,vRiver));
      float glint=fine.g*(.34+.44*broad)*(.15+.85*fade);
      diffuseColor.rgb=mix(ink,vec3(.51,.62,.47),clamp(glint+wake*.72,0.,.92));
    `);
  };
  mat.customProgramCacheKey=()=>'Tennessee-River-printed-ink-v1';
  return mat;
}

export function addNeylandSurroundings(THREE,scene,batch,sticks,height,network){
  const dockStair=network.paths.find(path=>path.id==='w1441732372');
  const geometry={
    box:new THREE.BoxGeometry(1,1,1),
    oval:new THREE.SphereGeometry(.5,12,9),
    tube:new THREE.CylinderGeometry(.5,.5,1,12),
    taper:new THREE.CylinderGeometry(.40,.50,1,10)
  };
  const transforms=new Map(),props=[],docks=[],labels=[],vec=new THREE.Vector3(),direction=new THREE.Vector3();
  const up=new THREE.Vector3(0,1,0),identity=new THREE.Quaternion();
  const bronze='#604d3b',lightBronze='#786047',darkBronze='#463b32';
  let zone='Gate 21',spectatorParts;
  const tailgateTargets=[];
  scene.userData.tailgateTargets=tailgateTargets;
  function part(kind,p,scale,color,q=identity,finish='matte'){
    const key=zone+'/'+finish+'/'+kind;
    let set=transforms.get(key);
    if(!set){set={zone,finish,geometry:geometry[kind],entries:[]};transforms.set(key,set);}
    if(spectatorParts)spectatorParts.push({set,index:set.entries.length});
    set.entries.push([new THREE.Matrix4().compose(vec.set(...p),q,new THREE.Vector3(...scale)),color]);
  }
  function box(at,u,h,v,w,t,d,color,heading=0,finish='matte'){
    part('box',at(u,h,v),[w,t,d],color,new THREE.Quaternion().setFromAxisAngle(up,heading),finish);
  }
  function rod(a,b,diam,color,finish='matte',taper=false){
    const delta=direction.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]),length=delta.length();
    if(length<.001)return;
    const q=new THREE.Quaternion().setFromUnitVectors(up,delta.normalize());
    part(taper?'taper':'tube',between(a,b,.5),[diam,length,diam],color,q,finish);
  }
  function bar(a,b,r,color){sticks.push([a,b,r,color]);}
  const obstacle=(x,z,r)=>props.push([x,z,r]);
  const yAt=(x,z,lift=.23)=>height(x,z)+lift;
  // Small lettering is confined to metal plaques and the hulls of boats carry
  // no photographic textures. Group the seven inscriptions into one atlas.
  function plaque(at,y,z,w,h,name,line) {
    labels.push({corners:[at(-w/2,y-h/2,z),at(w/2,y-h/2,z),at(w/2,y+h/2,z),at(-w/2,y+h/2,z)],name,line});
  }
  function plaques(){
    const cv=document.createElement('canvas');cv.width=768;cv.height=labels.length*96;
    const c=cv.getContext('2d');
    const pos=[],uv=[],idx=[];
    for(const [i,l] of labels.entries()){
      const row=i*96;c.fillStyle='#4d4234';c.fillRect(0,row,768,96);
      c.strokeStyle='#a78c63';c.lineWidth=3;c.strokeRect(5,row+5,758,86);
      c.fillStyle='#e2c996';c.textAlign='center';c.font='bold 35px Georgia';c.fillText(l.name,384,row+44,710);
      c.font='23px Georgia';c.fillText(l.line,384,row+76,710);
      pos.push(...l.corners.flat());const top=1-i/labels.length,bot=1-(i+1)/labels.length;
      uv.push(0,bot,1,bot,1,top,0,top);const j=i*4;idx.push(j,j+1,j+2,j,j+2,j+3);
    }
    const tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
    const mesh=new THREE.Mesh(g,new THREE.MeshLambertMaterial({map:tex,side:THREE.DoubleSide}));
    mesh.name='Neyland bronze inscriptions';scene.add(mesh);
  }

  // Sculpt the silhouettes from tapered anatomy, padded uniforms, faces, and
  // bent joints. Each set lists knee, foot, elbow and hand in the figure's frame.
  const actionPoses=[
    {lean:.11,k:[[-.18,.55,.17],[.22,.91,.38]],f:[[-.23,.12,.06],[.32,.76,.66]],e:[[-.39,1.46,.13],[.47,1.51,.10]],h:[[-.20,1.68,.30],[.28,1.74,.29]],ball:[.17,1.64,.33]},
    {lean:-.01,k:[[-.28,.57,.13],[.28,.58,-.18]],f:[[-.42,.12,.22],[.41,.12,-.30]],e:[[-.44,1.63,.16],[.46,1.69,-.08]],h:[[-.62,1.70,.31],[.45,1.99,.07]],ball:[.46,2.02,.12]},
    {lean:.085,k:[[-.28,.54,.25],[.30,.56,-.11]],f:[[-.39,.12,.45],[.35,.12,-.23]],e:[[-.43,1.39,.08],[.40,1.63,.14]],h:[[-.27,1.55,.38],[.22,1.87,.27]],ball:[.19,1.77,.29]},
    {lean:.22,k:[[-.28,.55,.22],[.32,.52,-.32]],f:[[-.42,.12,.49],[.54,.12,-.72]],e:[[-.49,1.37,.31],[.49,1.38,-.10]],h:[[-.39,1.56,.47],[.69,1.53,-.24]],ball:[-.31,1.44,.44]}
  ];
  function monument(x,z,heading,name,line,index,coach=false){
    const y=yAt(x,z,.25),at=frame(x,z,y,heading),wide=coach?2.15:1.49,deep=coach?1.71:1.22;
    const base=coach?.92:.32;
    box(at,0,-.21,0,wide+.22,.49,deep+.22,'#aaa69b',heading);
    for(const [h,w,d,t,col] of [[.065,wide+.22,deep+.22,.13,'#aaa69b'],[base*.52,wide,deep,base-.09,'#c5c2b6'],[base-.035,wide+.07,deep+.07,.115,'#b7b1a1'],[base+.055,wide-.30,deep-.24,.07,darkBronze]]){
      box(at,0,h,0,w,t,d,col,heading);
    }
    plaque(at,coach?.49:.165,deep/2+.012,coach?1.48:1.08,coach?.29:.165,name,line);
    const scale=coach?1.2:1.16;
    const p=(u,h,v)=>at(u*scale,base+.10+h*scale,v*scale);
    function lump(coords,shape,col=bronze) {
      part('oval',p(...coords),shape.map(n=>n*scale),col,new THREE.Quaternion().setFromAxisAngle(up,heading),'bronze');
    }
    function limb(a,b,d,col=bronze){rod(p(...a),p(...b),d*scale,col,'bronze',true);}
    const kneel=coach&&index===1;
    const hip=kneel?.70:.99,torso=kneel?1.03:1.32,head=kneel?1.50:1.88;
    const pa=coach?{
      lean:kneel?.15:0,k:kneel?[[-.20,.46,.38],[.24,.12,-.08]]:[[-.17,.53,.05],[.18,.54,-.04]],
      f:kneel?[[-.23,.12,.49],[.23,.13,-.48]]:[[-.18,.12,.11],[.20,.12,-.01]],
      e:kneel?[[-.35,1.00,.13],[.28,1.01,.28]]:[[-.37,1.24,.14],[.38,1.25,.12]],
      h:kneel?[[-.12,.90,.39],[.02,.94,.35]]:[[-.06,1.37,.29],[.03,1.37,.30]]
    }:actionPoses[index];
    for(let side=0;side<2;side++){
      const sign=side===0?-1:1;
      const knee=pa.k[side],foot=pa.f[side],elbow=pa.e[side],hand=pa.h[side];
      limb(foot,knee,.18);lump(knee,[.20,.22,.21]);limb(knee,[sign*.15,hip,.02],.254);
      lump([foot[0],foot[1]-.042,foot[2]+.076],[.20,.15,.35],darkBronze);
      const shoulder=[sign*(coach?.253:.292),torso+.226,.018+pa.lean];
      limb(elbow,shoulder,.192);lump(shoulder,[coach?.232:.355,coach?.222:.274,.34]);
      limb(hand,elbow,.14,lightBronze);lump(hand,[.143,.18,.147],lightBronze);
    }
    lump([0,hip+.02,.014],[.51,.39,.38]);lump([0,torso,pa.lean],[coach?.61:.70,coach?.67:.66,.43]);
    lump([0,torso+.11,pa.lean+.055],[.53,.36,.36]);
    limb([0,head-.26,pa.lean],[0,head-.07,pa.lean+.02],.18);
    lump([0,head,pa.lean+.025],[.292,.371,.28],lightBronze);
    lump([0,head+.002,pa.lean+.177],[.069,.115,.083],lightBronze);
    for(const sign of [-1,1])lump([sign*.145,head-.018,pa.lean+.025],[.047,.087,.055],lightBronze);
    if(coach){
      if(index===2){lump([0,head+.117,pa.lean],[.32,.18,.31],darkBronze);lump([0,head+.095,pa.lean+.16],[.28,.037,.22],darkBronze);}
      else lump([0,head+.105,pa.lean-.019],[.30,.19,.285],darkBronze);
      limb([-.11,torso+.27,pa.lean+.19],[.02,torso+.17,pa.lean+.234],.045,lightBronze);
      limb([.14,torso+.27,pa.lean+.17],[-.02,torso+.17,pa.lean+.234],.045,lightBronze);
    }else{
      const ball=pa.ball;lump(ball,[.18,.26,.16],darkBronze);
      lump([0,head+.067,pa.lean-.018],[.33,.32,.31],darkBronze);
      for(const s of [-1,1]){
        limb([s*.127,head-.055,pa.lean+.10],[s*.15,head-.069,pa.lean+.244],.018);
        limb([s*.15,head-.069,pa.lean+.244],[s*.12,head-.139,pa.lean+.222],.018);
      }
      limb([-.12,head-.139,pa.lean+.222],[.12,head-.139,pa.lean+.222],.017);
    }
    obstacle(x,z,wide*.53);
  }
  const gateBearing=-1.92;
  const legends=[[286.7,-166.7,'LESTER McCLAIN','TENNESSEE  •  1968–70'],[291.5,-166.85,'TEE MARTIN','TENNESSEE  •  1996–99'],
    [293.2,-157.5,'CONDREDGE HOLLOWAY','TENNESSEE  •  1972–74'],[287.9,-156.1,'JACKIE WALKER','TENNESSEE  •  1969–71']];
  legends.forEach(([x,z,n,l],i)=>monument(x,z,gateBearing,n,l,i));
  zone='Champions Corner';
  // The kneeling General stands between two head coaches on pale stone bases.
  const plaza=frame(457.25,18.25,0,-.65);
  const corners=[[-10,-4.3],[10,-4.3],[10,3.2],[8.5,4.5],[-8.5,4.5],[-10,3.2]];
  const ring=corners.map(([a,b])=>{const [x,,z]=plaza(a,0,b);return[x,z]});
  const surf=(p,h)=>[p[0],yAt(...p,h),p[1]];
  for(let i=1;i<ring.length-1;i++){
    const ps=[ring[0],ring[i],ring[i+1]];batch.tri('concrete',...ps.map(p=>surf(p,.18)),'#c9bdac',ps.map(([x,z])=>[x/2,z/2]));
  }
  for(const [i,n,l] of [[0,'DOUG DICKEY','1967 NATIONAL CHAMPIONS'],[1,'ROBERT R. NEYLAND','GENERAL  •  TENNESSEE'],[2,'PHILLIP FULMER','1998 NATIONAL CHAMPIONS']]){
    const [x,,z]=plaza((i-1)*5.3,0,i===1?-1.3:-.47);
    monument(x,z,-.65,n,l,i,true);
  }
  plaques();
  zone='Vol Navy docks';
  function walkway(a,b,width,ya,yb,rails=false){
    const len=length2(a,b),ux=(b[0]-a[0])/len,uz=(b[1]-a[1])/len,nx=-uz,nz=ux;
    const at=(d,o,h)=>[a[0]+ux*d+nx*o,ya+(yb-ya)*d/len+h,a[1]+uz*d+nz*o];
    docks.push({a,ux,uz,len,half:width/2,ya,yb});
    const boards=Math.ceil(len/(rails?.36:.67));
    for(let i=0;i<boards;i++){
      const m=len*i/boards,n=len*(i+1)/boards;
      const tone=rails?(i%3===0?'#a5a9a6':'#aeb2ab'):['#aaa38d','#a49d89','#b0a993','#a8a18c','#aea791'][i%5];
      batch.quad('structure',at(m,-width/2,0),at(m,width/2,0),at(n,width/2,0),at(n,-width/2,0),tone);
      batch.quad('structure',at(n-.014,-width/2,.004),at(n-.014,width/2,.004),at(n,width/2,.004),at(n,-width/2,.004),'#746f62');
    }
    for(const side of [-1,1]){
      const edge=side*width/2;
      batch.quad('structure',at(0,edge,.002),at(len,edge,.002),at(len,edge,-.25),at(0,edge,-.25),'#827e70');
      bar(at(0,edge,-.14),at(len,edge,-.14),.043,'#404443');
      if(rails){
        const panels=Math.ceil(len/2.4);
        bar(at(0,edge,.95),at(len,edge,.95),.041,'#b3b8b3');
        bar(at(0,edge,.47),at(len,edge,.47),.032,'#969e99');
        for(let i=0;i<=panels;i++){
          bar(at(len*i/panels,edge,.95),at(len*i/panels,edge,.024),.039,'#a1aaa3');
          if(i<panels)bar(at(len*i/panels,edge,.065),at(len*(i+1)/panels,edge,.91),.024,'#959a95');
        }
      }else for(let d=2;d<len-0.8;d+=8.55){
        const p=at(d,edge-.19*side,.10);
        rod([p[0],p[1]-.1,p[2]],[p[0],p[1]+.05,p[2]],.092,'#737777');
        rod(at(d-.18,edge-.19*side,.16),at(d+.18,edge-.19*side,.16),.057,'#909491');
        if(side<0&&Math.round(d)%2===0){
          const pile=at(d,edge-.36,-.8);
          rod(pile,[pile[0],deckLevel+1.10,pile[2]],.21,'#565b53');
          part('oval',[pile[0],deckLevel+1.12,pile[2]],[.23,.17,.23],'#9d9b8d');
        }
      }
    }
  }
  const lineA=[[826.52,-265.76],[885.9,-336.05]], lineB=[[906.99,-353.12],[976.12,-403.60]];
  // Gates at the ends of each gangway lead onto common transfer plates. Each
  // physical rail ends at a mouth, leaving the path into the next run open.
  const shoreReturn=[[884.79,-347.24],[886.06,-345.8],[897.44,-355.47],[893.795,-359.882],[890.69,-363.64]];
  const accessY=p=>Math.max(deckLevel+.25,yAt(...p,.28));
  const landing=(y,guard)=>({y,guard,mouths:[],ring:[]});
  const pierA=landing(deckLevel,false),pierB=landing(deckLevel,false);
  const lower=landing(accessY(shoreReturn[0]),true),upper=landing(accessY(shoreReturn[3]),true);
  const landings=[pierA,pierB,lower,upper];
  function mouth(land,a,toward,cut,width){
    const len=length2(a,toward),dx=(toward[0]-a[0])/len,dz=(toward[1]-a[1])/len;
    const x=a[0]+cut*dx,z=a[1]+cut*dz,r=width/2;
    land.mouths.push([[x+dz*r,z-dx*r],[x-dz*r,z+dx*r]]);
    return [x,z];
  }
  const pierStartA=mouth(pierA,lineA[1],lineA[0],1.7,2.55);
  const pierStartB=mouth(pierB,lineB[0],lineB[1],1.7,2.72);
  walkway(lineA[0],pierStartA,2.55,deckLevel,deckLevel);
  walkway(pierStartB,lineB[1],2.72,deckLevel,deckLevel);
  function gangway(a,b,width,first,last,cutA,cutB){
    const start=first?mouth(first,a,b,cutA,width):a,end=last?mouth(last,b,a,cutB,width):b;
    walkway(start,end,width,first?.y??accessY(a),last?.y??accessY(b),true);
  }
  gangway(shoreReturn[0],lineA[1],1.68,lower,pierA,1.45,1.4);
  gangway(shoreReturn[1],shoreReturn[2],1.95,lower,upper,1.55,1.35);
  gangway(shoreReturn[4],shoreReturn[3],1.95,null,upper,0,.65);
  gangway(shoreReturn[3],lineB[0],1.68,upper,pierB,3.85,1.4);
  // Meet the stair where its final dry tread reaches the floating landing.
  mouth(lower,shoreReturn[0],[878.34,-354.72],2.8,2.1);
  for(const land of landings){
    const ends=land.mouths.flat();
    if(land===lower)ends.push([shoreReturn[1][0]+.30,shoreReturn[1][1]+.75]);
    if(land===upper)ends.push([shoreReturn[2][0]+.40,shoreReturn[2][1]+1.05]);
    const cx=ends.reduce((n,p)=>n+p[0],0)/ends.length,cz=ends.reduce((n,p)=>n+p[1],0)/ends.length;
    const ring=land.ring=ends.sort((a,b)=>Math.atan2(a[1]-cz,a[0]-cx)-Math.atan2(b[1]-cz,b[0]-cx));
    const at=(p,h)=>[p[0],land.y+h,p[1]];
    const outline=ring.map(p=>new THREE.Vector2(...p));
    for(const [a,b,c] of THREE.ShapeUtils.triangulateShape(outline,[])){
      batch.tri('structure',at(ring[a],0),at(ring[c],0),at(ring[b],0),'#a6a69a');
    }
    for(let i=0;i<ring.length;i++){
      const a=ring[i],b=ring[(i+1)%ring.length];
      if(land.mouths.some(pair=>pair.includes(a)&&pair.includes(b)))continue;
      batch.quad('structure',at(a,0),at(b,0),at(b,-.23),at(a,-.23),'#82877b');
      if(land.guard){
        for(const h of [.47,.95])bar(at(a,h),at(b,h),h>.5?.041:.032,'#aab1ab');
        // Long edges on the extended upper landing have an intermediate post.
        const count=Math.ceil(length2(a,b)/2.4);
        for(let j=1;j<count;j++){
          const post=[a[0]+(b[0]-a[0])*j/count,a[1]+(b[1]-a[1])*j/count];
          bar(at(post,0),at(post,.95),.039,'#a1aaa3');
        }
      }
    }
  }
  function boat(x,z,angle,L,B,kind,number){
    const at=frame(x,z,waterLevel,angle),scale=L/13,fw='#eeeae0',structure='#d8dbd1';
    const hull=['#f3efe5','#e5e4dd','#ecede7','#566972','#d6dcd7','#aebfc1','#eee9dd'][number%7];
    const band=['#344d57','#6c786d','#546b73','#283f53','#816552'][number%5];
    const freeboard=kind===2?.62:Math.min(1.18,.63+L*.025);
    const sections=[[-.5,.81],[-.425,.95],[-.17,1],[.09,.99],[.27,.87],[.40,.59],[.477,.25],[.50,.016]];
    const strips=[[-.34,.61,band],[-.12,.88,band],[.025,.93,hull],[freeboard*.57,1,hull],[freeboard*.67,1.015,band],[freeboard*.72,1.015,hull],[freeboard,1,fw]];
    for(let i=1;i<sections.length;i++){
      const [z0,w0]=sections[i-1],[z1,w1]=sections[i];
      const flare=s=>Math.max(0,s-.22)*.64;
      const p=(station,width,s,h,k)=>at(s*width*k*B/2,h+flare(station),station*L);
      for(const side of [-1,1])for(let j=1;j<strips.length;j++){
        const [h0,k0]=strips[j-1],[h1,k1,c]=strips[j];
        batch.quad('structure',p(z0,w0,side,h0,k0),p(z1,w1,side,h0,k0),p(z1,w1,side,h1,k1),p(z0,w0,side,h1,k1),c);
      }
      batch.quad('structure',p(z0,w0,-1,freeboard,1),p(z1,w1,-1,freeboard,1),p(z1,w1,1,freeboard,1),p(z0,w0,1,freeboard,1),i<4?'#cbc2a9':structure);
    }
    const [stern,sw]=sections[0];batch.quad('structure',at(-sw*B*.50,freeboard,stern*L),at(sw*B*.50,freeboard,stern*L),at(sw*B*.40,-.15,stern*L),at(-sw*B*.40,-.15,stern*L),hull);
    const b=(u,h,v,w,t,d,c)=>box(at,u*B,h,v*L,w*B,t,d*L,c,angle);
    // Wraparound cockpit glazing and sloping cruiser windshields.
    function cabin(start,end,beam,lo,hi,roofOffset,topBeam){
      for(const s of [-1,1]){
        batch.quad('structure',at(s*beam*B/2,lo,start*L),at(s*beam*B/2,lo,end*L),at(s*topBeam*B/2,hi,(end-roofOffset)*L),at(s*topBeam*B/2,hi,start*L),'#435d64');
        const spans=kind===1?5:3;
        for(let j=0;j<=spans;j++){
          const f=j/spans;
          rod(at(s*beam*B/2,lo,(start*(1-f)+end*f)*L),at(s*topBeam*B/2,hi,(start*(1-f)+(end-roofOffset)*f)*L),.047,structure);
        }
      }
      batch.quad('structure',at(-beam*B/2,lo,end*L),at(beam*B/2,lo,end*L),at(topBeam*B/2,hi,(end-roofOffset)*L),at(-topBeam*B/2,hi,(end-roofOffset)*L),'#4d6b72');
      batch.quad('structure',at(-topBeam*B/2,hi,start*L),at(topBeam*B/2,hi,start*L),at(beam*B/2,lo,start*L),at(-beam*B/2,lo,start*L),'#597077');
      b(0,hi+.064,(start+end-roofOffset)/2,topBeam+.06,.13,end-start-roofOffset+.026,fw);
    }
    if(kind===2){
      // Open bow and a fabric bimini over the rear half of the runabout.
      b(0,freeboard+.035,-.10,.72,.075,.64,'#655d50');b(0,freeboard+.16,-.29,.61,.28,.10,'#e4dfcc');
      cabin(.028,.16,.74,freeboard+.04,freeboard+.52,.052,.71);
      for(const s of [-1,1])for(const end of [-.37,-.09])rod(at(s*.38*B,freeboard,end*L),at(s*.39*B,freeboard+1.28,(end+.06)*L),.039,'#a9b3b0');
      b(0,freeboard+1.30,-.175,.83,.10,.32,number%3?'#354e59':'#c56c36');
    }else{
      b(0,freeboard+.16,-.035,.83,.34,.59,hull);
      const hi=freeboard+Math.min(2,1.20+.25*scale);
      cabin(-.303,.25,.83,freeboard+.32,hi,.074,.75);
      if(kind===1){
        const top=hi+1.05;cabin(-.25,.053,.62,hi+.12,top,.034,.58);
        b(0,top+.22,-.13,.42,.32,.075,'#e0e2db');
        rod(at(0,top+.13,-.15*L),at(0,top+.82,-.15*L),.09,'#858d87');
        rod(at(-.33*B,top+.78,-.15*L),at(.33*B,top+.78,-.15*L),.10,fw);
      }else b(0,hi+.12,-.055,.30,.13,.11,'#8d9f9e');
      for(const s of [-1,1]){
        const chain=[[-.36,.47],[.13,.485],[.29,.411],[.408,.27],[.476,.08]];
        for(let j=0;j<chain.length;j++){
          const [vv,bb]=chain[j],floor=freeboard+Math.max(0,vv-.22)*.64,base=at(s*bb*B,floor,vv*L);
          rod(base,at(s*bb*B,floor+.41,vv*L),.031,structure);
          if(j>0){const [v,w]=chain[j-1];rod(at(s*w*B,freeboard+.41+Math.max(0,v-.22)*.64,v*L),at(s*bb*B,floor+.41,vv*L),.033,fw);}
        }
      }
      for(const s of [-1,1])for(const d of [-.31,-.12,.12]){
        part('oval',at(s*.492*B,freeboard*.60,d*L),[.21,.42,.21],'#ddded2');
      }
    }
    if(number%3!==1){
      const mast=freeboard+(kind===1?3.08:1.64);
      rod(at(.27*B,freeboard,-.41*L),at(.27*B,mast,-.41*L),.045,'#aaa99a');
      batch.tri('structure',at(.27*B,mast,-.41*L),at(.27*B,mast-.45,-.41*L),at(.27*B+.15,mast-.27,-.41*L-.86),'#fd8528');
    }
  }
  // Rafted craft cluster at the real 600-foot city docks between the bridges.
  // Mixed flybridge cruisers, cabin boats and runabouts retain space at the gangways.
  let number=0;
  function raft(line,rows){
    const [a,b]=line,ln=length2(a,b),ux=(b[0]-a[0])/ln,uz=(b[1]-a[1])/ln,heading=Math.atan2(ux,uz);
    for(const [d,count] of rows){
      let out=1.36;
      for(let i=0;i<count;i++){
        const tag=++number,kind=i===0?1:i===count-1&&tag%2?2:0;
        const length=kind===2?7.4+(tag%3)*.7:kind===1?14.3+(tag%4)*.85:10.3+(tag%4)*.85;
        const beam=length/(kind===2?2.9:3.1),s=d+(i?Math.sin(tag*6.31+i*4)*1.6:0);
        const side=out+beam/2+.30;
        boat(a[0]+ux*s-uz*side,a[1]+uz*s+ux*side,heading+(i%3===2?Math.PI:0)+Math.sin(tag)*.054,length,beam,kind,tag);
        // Breast lines and springs hold the first hull to a cleat and the
        // outboard boats to one another along each raft.
        const rope=(d,n,y)=>[a[0]+ux*d-uz*n,y,a[1]+uz*d+ux*n];
        for(const end of [-1,1]){
          const start=rope(s+end*length*.29,side-beam*.44,waterLevel+(kind===2?.67:1.04));
          const finish=rope(s+end*(length*.34+1.3),out-.18,i===0?deckLevel+.13:waterLevel+.81);
          const sag=between(start,finish,.51);sag[1]-=.135;
          rod(start,sag,.028,'#968a70');rod(sag,finish,.028,'#968a70');
        }
        out+=beam+.73;
      }
    }
  }
  raft(lineA,[[10.2,4],[28.6,2],[48,4],[71.4,6]]);raft(lineB,[[12.2,5],[31.2,2],[49.5,4],[69.3,3]]);
  // The mooring lane off Basler and Second Creek is visible behind the south
  // board. An October 2025 aerial shows rafted cruisers and arriving boats here.
  for(const [x,z,angle,len,k] of [[746.7,-157.1,-.51,12,0],[750.7,-155.0,-.54,11,0],[754.5,-155.2,2.60,9.1,2],
    [766.3,-191.3,-.62,14.2,1],[771.1,-188.9,2.49,12.9,0],[775.4,-186.4,-.59,11.9,0],
    [780.0,-181.3,-.56,8.8,2],[787.8,-92.7,.38,11.1,0],[717.9,101.2,.34,12.2,0],[705.9,-13.1,.54,7.5,2]]){
    boat(x,z,angle,len,len/3.15,k,++number);
  }
  zone='Fulmer tailgates';
  const lot=landcover.find(a=>a.id==='w1324375730');
  const green=landcover.filter(a=>['grass','flowerbed','shrubbery'].includes(a.type)&&a.ring.some(([x,z])=>x>155&&x<358&&z<0&&z>-205));
  function inBay(x,z){return inRing(x,z,lot.ring)&&!(lot.holes||[]).some(h=>inRing(x,z,h))&&!green.some(a=>inRing(x,z,a.ring));}
  let seed=1967;
  function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
  function spectator(x,z,h,angle,top,index){
    spectatorParts=[];
    const parts=spectatorParts;
    // Move only this fan's instances; the rest of the crowd stays batched.
    let elapsed=Infinity,side=1,fall=null,visits=0;
    const tilt=new THREE.Object3D(),origin=new THREE.Matrix4().makeTranslation(-x,-h,-z),matrix=new THREE.Matrix4();
    const axis=new THREE.Vector3(),twist=new THREE.Quaternion();
    const ground=(px,pz)=>yAt(px,pz,.25);
    const target={kind:'person',x,y:h,z,radius:.32,carry:index%3?'papers':'pompom',head:{x,y:h,z},dazed:0,
      react(type,direction,impact){
        if(impact?.reducedMotion||fall||type==='dodge'&&elapsed<.72)return;
        elapsed=0;side=direction;
        if(type==='hit'&&(impact?.speed??8)>=2.7){
          fall=planFall(x,h,z,angle,side,impact,(index+visits++)%3,ground);
          axis.set(fall.dz,0,-fall.dx);target.down=true;target.fall=fall;
        }
      },
      animate(dt){
        if(elapsed===Infinity)return;
        elapsed+=dt;
        const done=elapsed>=(fall?.duration??.72);
        if(fall){
          const pose=fallPose(fall,elapsed),weight=1-pose.release;
          tilt.position.set(x+(pose.x-x)*weight,h+(pose.y-h)*weight,z+(pose.z-z)*weight);
          tilt.quaternion.setFromAxisAngle(axis,pose.tilt).multiply(twist.setFromAxisAngle(up,Math.atan2(Math.sin(pose.yaw-angle),Math.cos(pose.yaw-angle))*weight));
          target.dazed=pose.dazed;if(pose.dazed)fallHead(fall,pose,target.head);
        }else{
          const arc=Math.sin(Math.PI*Math.min(1,elapsed/.72));
          tilt.position.set(x,h+arc*.12,z);
          tilt.rotation.set(.13*arc,side*arc*.56,side*arc*.21);
        }
        tilt.updateMatrix();
        target.prevX=target.x;target.prevZ=target.z;
        target.x=tilt.position.x;target.y=tilt.position.y;target.z=tilt.position.z;
        for(const {set,index} of parts){
          const m=set.entries[index][0];
          set.mesh.setMatrixAt(index,done?m:matrix.multiplyMatrices(tilt.matrix,origin).multiply(m));
          set.mesh.instanceMatrix.needsUpdate=true;
        }
        if(done){elapsed=Infinity;fall=null;target.down=false;target.fall=null;target.dazed=0;target.prevX=x;target.prevZ=z;}
      }};
    tailgateTargets.push(target);
    const at=frame(x,z,h,angle),skin=['#97694d','#ce9a76','#875c45','#daa982','#bb835e'][index%5],slacks=['#595c60','#525e64','#b3a189','#666a6d'][index%4];
    const stature=.92+random()*.14,p=(u,y,v)=>at(u*stature,y*stature,v*stature);
    for(const side of [-1,1]){
      const step=side===1?.09:-.065;
      rod(p(side*.126,.102,step),p(side*.114,.83,0),.159,slacks);
      part('oval',p(side*.129,.084,step+.047),[.17,.109,.29],index%2?'#50504b':'#bdbaaa');
      rod(p(side*.213,1.35,0),p(side*.254,1.064,.035),.123,top);
      rod(p(side*.254,1.064,.035),p(side*.18,.957,.145),.092,skin);
    }
    part('oval',p(0,1.10,.013),[.45,.61,.30],top,new THREE.Quaternion().setFromAxisAngle(up,angle));
    part('oval',p(0,1.59,0),[.227,.282,.224],skin);
    part('oval',p(0,1.68,-.018),[.235,.135,.224],index%3===0?'#f58124':'#5d483b');
    spectatorParts=null;
  }
  function vehicle(x,z,angle,index){
    const h=yAt(x,z,.23),at=frame(x,z,h,angle),truck=index%6===0,suv=!truck&&index%3!==0;
    const l=truck?4.98:suv?4.37:4.12,w=truck?1.91:suv?1.86:1.77;
    tailgateTargets.push({kind:'car',x,y:h,z,yaw:angle,halfLength:l/2,halfWidth:w/2});
    const color=['#d9dcda','#8296a2','#8b3733','#55575a','#c1c6c6','#3b4856','#ad7254','#eeeae0','#757b77'][index%9];
    const b=(u,y,v,width,high,long,c)=>box(at,u,y,v,width,high,long,c,angle);
    b(0,.61,0,w,.47,l*.94,color);b(0,.70,-l*.47,w*.96,.31,.17,color);
    b(0,.70,l*.47,w*.96,.29,.18,color);b(0,.49,l*.49,w*.83,.13,.11,'#555b5a');b(0,.46,-l*.49,w*.85,.12,.13,'#565c5c');
    for(const sign of [-1,1]){
      b(sign*w*.349,.76,l*.492,.369,.111,.027,'#e3e4cd');b(sign*w*.369,.76,-l*.492,.27,.14,.038,'#9c453f');
      for(const v of [-l*.31,l*.31]){
        rod(at(sign*(w/2-.14),.342,v),at(sign*(w/2+.013),.342,v),.63,'#40403f');
        rod(at(sign*(w/2+.016),.342,v),at(sign*(w/2+.026),.342,v),.33,'#9c9c95');
      }
    }
    const back=truck?-.13:suv?-.38:-.27,front=.245,roofBack=truck?-.10:suv?-.34:-.16,roofFront=.102;
    const low=.853,high=truck?1.63:suv?1.62:1.42;
    const panel=(a,b,c,d,mat)=>batch.quad('structure',at(...a),at(...b),at(...c),at(...d),mat);
    for(const side of [-1,1]){
      panel([side*w*.485,low,back*l],[side*w*.485,low,front*l],[side*w*.418,high,roofFront*l],[side*w*.418,high,roofBack*l],'#45565a');
      const stations=[0,.48,1];for(const t of stations){
        const a=at(side*w*.487,low,(back*(1-t)+front*t)*l),b=at(side*w*.419,high,(roofBack*(1-t)+roofFront*t)*l);rod(a,b,t===.48?.049:.064,color);
      }
    }
    for(const [bottom,top] of [[front,roofFront],[back,roofBack]])panel([-w*.485,low,bottom*l],[w*.485,low,bottom*l],[w*.418,high,top*l],[-w*.418,high,top*l],'#4b6369');
    b(0,high+.024,(roofBack+roofFront)*l/2,w*.841,.071,(roofFront-roofBack)*l,color);
    if(truck)b(0,.849,-.30*l,w*.78,.047,l*.23,'#5b5b56');
    obstacle(x,z,w*.69);
  }
  function canopy(x,z,angle,index){
    const h=yAt(x,z,.23),at=frame(x,z,h,angle),r=1.49,y=2.07,col=index%4===0?'#e4dfd1':'#ed7926',shade=index%4===0?'#c9c5b9':'#cb5f23';
    const corners=[[-r,-r],[r,-r],[r,r],[-r,r]];
    for(let j=0;j<4;j++){
      const [u,v]=corners[j],[u2,v2]=corners[(j+1)%4];
      rod(at(u-.04*Math.sign(u),.01,v-.04*Math.sign(v)),at(u,y,v),.043,'#b5b7b2');
      const a=at(u,y+.20,v),b=at(u2,y+.20,v2),m=at((u+u2)*.50*.65,y+.53,(v+v2)*.50*.65);
      batch.tri('structure',a,b,m,col);batch.tri('structure',a,m,at(0,3.02,0),col);batch.tri('structure',m,b,at(0,3.02,0),j%2===0?col:shade);
      batch.quad('structure',a,b,at(u2,y-.035,v2),at(u,y-.035,v),shade);
      // Checker strip at the hem of selected pop-ups.
      if(index%3===0)for(let k=0;k<12;k++){
        const p=(t,vh)=>at(u*(1-t)+u2*t,vh,v*(1-t)+v2*t);
        const t=k/12,n=(k+1)/12;
        if(k%2===0)batch.quad('mark',p(t,y+.04),p(n,y+.04),p(n,y+.12),p(t,y+.12),'#f0e8d8');
      }
    }
    box(at,0,.72,-.68,1.72,.082,.63,'#ddd9cb',angle);
    if(Math.hypot(x-243.76,z+158.82)<.2){
      // A portable stereo faces the aisle from the folding table. Its cones
      // and the sound cue share the same world position, including elevation.
      const stereo=frame(x,z,h,angle+Math.PI);
      const u=.44,v=.63;
      const [sx,sy,sz]=stereo(u,1.02,v+.16);
      Object.assign(radioSpeaker,{x:sx,y:sy,z:sz});
      box(stereo,u,1.024,v,.77,.52,.31,'#203638',angle);
      box(stereo,u,1.034,v+.159,.71,.442,.022,'#475451',angle);
      for(const side of [-1,1]){
        const mid=u+side*.19;
        rod(stereo(mid,1.03,v+.164),stereo(mid,1.03,v+.185),.273,'#ad8d61');
        rod(stereo(mid,1.03,v+.186),stereo(mid,1.03,v+.192),.23,'#202e2d');
        rod(stereo(mid,1.03,v+.193),stereo(mid,1.03,v+.199),.096,'#586261');
        rod(stereo(u+side*.22,1.284,v),stereo(u+side*.22,1.38,v),.037,'#293838');
      }
      rod(stereo(u-.22,1.38,v),stereo(u+.22,1.38,v),.044,'#293838');
      box(stereo,u,1.19,v+.173,.11,.037,.025,'#eb9c4a',angle);
      // Orange pennant at the playing tent, visible from across the lot.
      const mast=-1.26;
      rod(stereo(mast,.03,.98),stereo(mast,3.9,.98),.041,'#8c9286');
      batch.tri('structure',stereo(mast,3.88,.98),stereo(mast,3.40,.98),stereo(mast+.87,3.65,.91),'#ef8427');
    }
    for(const u of [-.65,.65])for(const v of [-.88,-.47])rod(at(u,.03,v),at(u,.69,v),.042,'#848d89');
    box(at,.74,.22,.61,.55,.42,.37,'#a14c32',angle);box(at,.74,.442,.61,.57,.066,.39,'#e0d8c5',angle);
    for(const [u,v] of [[-.74,.51],[.13,.81]]){
      box(at,u,.43,v,.39,.056,.4,'#d68245',angle);box(at,u,.65,v-.20,.39,.39,.053,'#bc6d40',angle);
      for(const side of [-.16,.16])rod(at(u+side,.43,v-.16),at(u+side,.03,v+.19),.023,'#8e9998');
    }
  }
  const shirts=['#ec812b','#fff2d6','#d56d25','#e4dcc9','#ab603e','#cd6525'];
  for(const [row,id] of ['w687780873','w686489236','w686489237','w686489238'].entries()){
    const w=ways.find(a=>a.id===id);
    const points=row===0?w.points.slice(5,-4):row===2?w.points.slice(0,-1):row===3?w.points.slice(1,-1):w.points;
    const path=makePath({...w,points});
    for(let d=4.425;d<path.length-3.8;d+=2.85){
      const station=along(path,d),next=along(path,d+.15);
      const dx=next.x-station.x,dz=next.z-station.z,n=Math.hypot(dx,dz),nx=-dz/n,nz=dx/n;
      for(const sign of [-1,1]){
        const chance=random(),atD=5.41,dir=Math.atan2(sign*nx,sign*nz),x=station.x+nx*sign*atD,z=station.z+nz*sign*atD;
        if(chance>.46)continue;
        const at=frame(x,z,0,dir),fit=[[-1,-2.5],[1,-2.5],[-1,2.5],[1,2.5]].every(([u,v])=>{const [xx,,zz]=at(u,0,v);return inBay(xx,zz);});
        if(!fit)continue;
        const index=Math.floor(random()*1e4);
        if(chance<.085){
          canopy(x,z,dir,index);
          const [px,,pz]=at(-.61,0,.90);spectator(px,pz,yAt(px,pz,.25),dir+.63,shirts[index%shirts.length],index);
          if(index%3){const [sx,,sz]=at(.86,0,-.03);spectator(sx,sz,yAt(sx,sz,.25),dir+2.8,shirts[(index+2)%shirts.length],index+1);}
        }else vehicle(x,z,dir+(index%4===0?Math.PI:0),index);
      }
    }
  }
  const mats={
    matte:new THREE.MeshLambertMaterial({color:0xffffff}),
    bronze:new THREE.MeshStandardMaterial({color:0xffffff,metalness:.32,roughness:.60})};
  for(const set of transforms.values()){
    const {zone:name,finish,geometry:g,entries}=set;
    const mesh=new THREE.InstancedMesh(g,mats[finish],entries.length);
    entries.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,new THREE.Color(color));});
    mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;mesh.computeBoundingSphere();
    set.mesh=mesh;mesh.name='Neyland grounds · '+name;mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);
  }
  function surface(x,z){
    if(x<819||x>980||z< -408||z> -260)return undefined;
    for(const land of landings)if(inRing(x,z,land.ring))return land.y;
    for(const {a,ux,uz,len,half,ya,yb} of docks){
      const dx=x-a[0],dz=z-a[1],d=dx*ux+dz*uz,n=-dx*uz+dz*ux;
      if(d>=-.035&&d<=len+.035&&Math.abs(n)<=half-.07)return ya+(yb-ya)*Math.max(0,Math.min(1,d/len));
    }
    // The shore stair spans the mapped waterline. Continue the solid support
    // along its actual dry treads up to the greenway.
    if(dockStair){
      const hit=nearestOnSegment(dockStair.segments[0],x,z);
      if(hit.dist<=dockStair.width/2-.06)return dockStair.treadY(hit.at);
    }
    return undefined;
  }
  function blocked(x,z){
    if(x<167||x>474||z< -183||z>28)return false;
    return props.some(([px,pz,r])=>Math.abs(x-px)<r&&Math.abs(z-pz)<r&&(x-px)**2+(z-pz)**2<r*r);
  }
  return {surface,blocked};
}
