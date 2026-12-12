// Field-centred metres. Positive X is the north end, positive Z the east sideline.
// UT's grounds crew describes four rows of five-foot checks and a 27-foot Power T.
// https://utsports.com/news/2003/9/10/There_s_More_to_the_Checkboards_Than_Orange_amp_White_Paint
const orange='#ff8200', chalk='#f2f2e9', yard=.9144;
const halfFieldLength=60*yard,halfFieldWidth=80*.3048;
const halfApronLength=63.4,halfApronWidth=34.6;
const northX=-.593684625,northZ=-.804697811;
export function neylandLocal(x,z){
  const dx=x-451.205,dz=z+109.995;
  return [northX*dx+northZ*dz,-northZ*dx+northX*dz];
}
export function fieldSurface(x,z){
  if(Math.abs(x-451)>89||Math.abs(z+110)>91)return;
  const [n,e]=neylandLocal(x,z);
  if(n<=-63.4&&n>=-104&&Math.abs(e)<=3.18)return 22.10+.39*(-n-63.4)/40.6;
  if(Math.abs(n)<=halfApronLength&&Math.abs(e)<=halfApronWidth)return 22.10;
}

function powerT(ctx,x,y,w,color){
  // Flared outside shoulders, inward curves and the splayed foot of the Tennessee mark.
  ctx.save();ctx.translate(x,y);ctx.scale(w/100,w/100);ctx.fillStyle=color;
  ctx.beginPath();ctx.moveTo(-50,-43);ctx.lineTo(50,-43);ctx.lineTo(50,-17);
  ctx.lineTo(44,-17);ctx.bezierCurveTo(42,-30,36,-31,13,-31);
  ctx.lineTo(13,25);ctx.bezierCurveTo(13,35,18,37,25,37);ctx.lineTo(25,43);
  ctx.lineTo(-25,43);ctx.lineTo(-25,37);ctx.bezierCurveTo(-18,37,-13,35,-13,25);
  ctx.lineTo(-13,-31);ctx.bezierCurveTo(-36,-31,-42,-30,-44,-17);ctx.lineTo(-50,-17);ctx.closePath();ctx.fill();ctx.restore();
}
function fieldMap(THREE,mobile){
  // Lines and lettering use field coordinates. Scale pixel-sized stains as well
  // so the smaller phone texture keeps the same pattern without a 5 MP readback.
  const scale=mobile ? 2/3 : 1;
  const canvas=document.createElement('canvas');canvas.width=3072*scale;canvas.height=1680*scale;
  const g=canvas.getContext('2d'),sx=canvas.width/(2*halfApronLength),sy=canvas.height/(2*halfApronWidth);
  const X=n=>(halfApronLength-n)*sx,Y=e=>(halfApronWidth-e)*sy;
  const fill=(x1,e1,x2,e2,color)=>{
    g.fillStyle=color;g.fillRect(X(Math.max(x1,x2)),Y(Math.max(e1,e2)),Math.abs(x2-x1)*sx,Math.abs(e2-e1)*sy);
  };
  function lettering(t,x,e,size,width,flip,color=chalk,weight=800){
    g.save();g.translate(X(x),Y(e));if(flip)g.rotate(Math.PI);
    g.fillStyle=color;g.textAlign='center';g.textBaseline='middle';g.font=weight+' '+Math.round(size*sy)+'px Arial';
    g.fillText(t,0,0,width*sx);g.restore();
  }
  g.fillStyle='#395c42';g.fillRect(0,0,canvas.width,canvas.height);
  for(let t=-60;t<60;t+=5)fill(t*yard,-halfFieldWidth,(t+5)*yard,halfFieldWidth, t%10===0?'#407347':'#487e4e');
  // Organic variation at two scales keeps the mow pattern visible at flight height.
  let seed=30011;const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  for(let i=0;i<390;i++){
    const x=rand()*canvas.width,y=rand()*canvas.height,r=(45+rand()*135)*scale;
    const stain=g.createRadialGradient(x,y,0,x,y,r);const c=i%3===0?'224,206,119':'27,61,39';
    stain.addColorStop(0,'rgba('+c+',.065)');stain.addColorStop(1,'rgba('+c+',0)');
    g.fillStyle=stain;g.fillRect(x-r,y-r,2*r,2*r);
  }
  for(const side of [-1,1]){
    fill(-28.2,side*26.8,28.2,side*34.6,'#d27228');
    for(const mid of [-42.5,42.5])fill(mid-14.2,side*26.8,mid+14.2,side*34.6,'#506359');
    fill(-halfFieldLength,side*halfFieldWidth,halfFieldLength,side*(halfFieldWidth+.72),chalk);
    fill(side*halfFieldLength,-halfFieldWidth-.72,side*(halfFieldLength+.72),halfFieldWidth+.72,chalk);
    const check=1.524;
    for(let u=0;u<4;u++)for(let v=0;v<30;v++){
      const x=50*yard+check*(1+u),e=(v-15)*check;
      fill(side*x,e,side*(x+check),e+check,(u+v)%2?orange:chalk);
    }
    // Team boxes and the restricted buffer along each sideline.
    fill(-27.45,side*28.98,27.45,side*29.09,chalk);
    for(let x=-53;x<54;x+=2)fill(x,side*26.46,x+1.02,side*26.57,chalk);
    for(const edge of [-27.45,27.45])fill(edge,side*29.0,edge+.10,side*33.7,chalk);
  }
  for(let y=-50;y<=50;y++){
    const n=y*yard;
    if(y%5===0)fill(n-.055,-halfFieldWidth,n+.055,halfFieldWidth,chalk);
    else for(const dir of [-1,1])for(const e of [6.096,23.64])fill(n-.051,dir*(e-.30),n+.051,dir*(e+.30),chalk);
    if(y%10!==0||Math.abs(y)===50)continue;
    const number=50-Math.abs(y);
    for(const side of [-1,1]){
      const e=side*16.45;
      // Yard digits straddle their line, with an arrow pointing toward the nearer goal.
      const s=side>0?-1:1;
      lettering(String(number)[0],n+s*.77,e,2.45,1.28,side>0);
      lettering('0',n-s*.77,e,2.45,1.28,side>0);
      if(y===0)continue;
      const x=n+Math.sign(y)*2.18;
      g.fillStyle=chalk;g.beginPath();g.moveTo(X(x+Math.sign(y)*.49),Y(e));
      g.lineTo(X(x),Y(e+.25));g.lineTo(X(x),Y(e-.25));g.closePath();g.fill();
    }
  }
  powerT(g,X(0),Y(0),8.23*sx,orange);
  for(const s of [-1,1]){
    const x=s*22.86,e=s*10.75;
    g.save();g.translate(X(x),Y(e));if(s>0)g.rotate(Math.PI);
    g.strokeStyle=chalk;g.lineWidth=.18*sx;g.beginPath();g.ellipse(0,0,2.25*sx,2.25*sy,0,0,Math.PI*2);g.stroke();
    g.font='italic 900 '+Math.round(2.45*sy)+'px Georgia';g.fillStyle=chalk;g.textBaseline='middle';g.textAlign='center';g.fillText('SEC',0,.1*sy,4.04*sx);g.restore();
    lettering('Pilot',-x,e,2.3,5.45,s>0,chalk,800);
  }
  const pixels=g.getImageData(0,0,canvas.width,canvas.height),d=pixels.data;
  for(let i=0;i<d.length;i+=4){const k=.92+rand()*.15;d[i]*=k;d[i+1]*=k;d[i+2]*=k;}
  g.putImageData(pixels,0,0);return texture(THREE,canvas);
}
function texture(T,c){
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;return tex;
}
function fieldMesh(T,root,mobile){
  const g=new T.PlaneGeometry(2*halfApronLength,2*halfApronWidth);
  // Plane +Y (texture top) points east. Texture left is the north end zone.
  const mesh=new T.Mesh(g,new T.MeshLambertMaterial({map:fieldMap(T,mobile)}));
  mesh.rotation.set(-Math.PI/2,0,Math.PI);mesh.position.y=.10;mesh.receiveShadow=true;
  mesh.name='Shields–Watkins Field';root.add(mesh);
}

// Shared instances keep game-day people, equipment and scoreboard steel inexpensive.
function hardware(T,root){
  const boxGeometry=new T.BoxGeometry(),ellipsoid=new T.SphereGeometry(1,7,5),round=new T.CylinderGeometry(1,1,1,8);
  const groups=new Map(),item=new T.Object3D(),axis=new T.Vector3(0,1,0);
  function part(geometry,p,size,color,rotation=null){
    if(!groups.has(geometry))groups.set(geometry,[]);
    item.position.fromArray(p);item.scale.fromArray(size);item.rotation.set(0,0,0);
    if(rotation)item.quaternion.copy(rotation);
    item.updateMatrix();groups.get(geometry).push([item.matrix.clone(),color]);
  }
  function rod(a,b,r,color,square=false){
    const d=new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]),l=d.length();if(l<.001)return;
    const mid=a.map((v,i)=>(v+b[i])*.5),q=new T.Quaternion().setFromUnitVectors(axis,d.divideScalar(l));
    part(square?boxGeometry:round,mid,[square?2*r:r,l,square?2*r:r],color,q);
  }
  return {
    box:(p,s,c)=>part(boxGeometry,p,s,c),
    oval:(p,s,c)=>part(ellipsoid,p,s,c),rod,
    finish(){
      for(const [geom,rows] of groups){
        const mesh=new T.InstancedMesh(geom,new T.MeshLambertMaterial(),rows.length);
        rows.forEach(([m,color],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,new T.Color(color));});
        mesh.name='Neyland field equipment and structures';mesh.castShadow=true;mesh.receiveShadow=true;mesh.computeBoundingSphere();root.add(mesh);
      }
    }
  };
}
function dressField(hw){
  const {rod,box,oval}=hw, line='#eff0e6',pad='#db700f',steel='#969d99';
  for(const end of [-1,1]){
    const x=end*halfFieldLength,behind=x+end*2.2,goal='#edc42c';
    rod([behind,.11,0],[behind,1.82,0],.14,goal);rod([behind,1.82,0],[behind-end*.52,2.82,0],.115,goal);
    rod([behind-end*.52,2.82,0],[x,3.17,0],.104,goal);
    rod([x,3.17,-2.819],[x,3.17,2.819],.078,goal);
    for(const z of [-2.819,2.819])rod([x,3.17,z],[x,9.28,z],.054,goal);
    rod([behind,.12,0],[behind,1.89,0],.27,pad);
    for(const z of [-halfFieldWidth,halfFieldWidth])for(const xx of [x,end*50*yard])box([xx,.305,z],[.12,.41,.12],'#ff620f');
  }
  let state=165;const rand=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
  const skin=['#824e35','#ba886a','#68432f','#d1a584','#935f41'];
  function person(x,z,jersey,pants,helmet,heading,action=0){
    const size=.92+rand()*.12,cos=Math.cos(heading),sin=Math.sin(heading);
    const draw=(front,y,right)=>[x+cos*front-sin*right,.1+y*size,z+sin*front+cos*right];
    const face=skin[Math.floor(rand()*skin.length)];
    for(const side of [-1,1]){
      const shift=action*side;
      rod(draw(0,.85,side*.117),draw(.105+shift*.22,.47,side*.125),.106,pants);
      rod(draw(.105+shift*.22,.47,side*.125),draw(-.055+shift*.48,.135,side*.14),.072,line);
      oval(draw(.015+shift*.48,.075,side*.14),[.14,.071,.087],'#303636');
      rod(draw(.07,1.35,side*.22),draw(.09-shift*.30,1.01,side*.29),.079,jersey);
      rod(draw(.09-shift*.30,1.01,side*.29),draw(.19-shift*.34,.90,side*.24),.059,face);
    }
    oval(draw(.055,1.11,0),[.224*size,.32*size,.244*size],jersey);
    oval(draw(.075,1.34,0),[.195*size,.155*size,.281*size],jersey);
    oval(draw(.10,1.62,0),[.13*size,.161*size,.13*size],face);
    if(helmet){
      oval(draw(.073,1.667,0),[.173*size,.173*size,.158*size],helmet);
      rod(draw(.205,1.60,-.105),draw(.205,1.60,.105),.014,'#737874');
    }
  }
  for(const side of [-1,1]){
    const shirt=side<0?'#e77815':'#e9e8df',pants=side<0?'#f7f4e9':'#6d4440',helmet=side<0?'#f5f3e9':'#702e36',yaw=side<0?Math.PI/2:-Math.PI/2;
    for(let j=0;j<37;j++){
      const row=j%3,x=-26.1+(j%13)*4.14+(rand()-.5)*1.5,z=side*(28.4+row*.8+rand()*.9);
      // Leave both sides of the west tunnel clear for people entering midfield.
      const standingX=side<0&&Math.abs(x)<3?x-28:x;
      person(standingX,z,j%7===0?'#575c58':shirt,pants,j%7?helmet:null,yaw+(rand()-.5)*.75,0);
    }
    for(const x of [-20,-11,side<0?-5.1:-2,7,16]){
      box([x,.60,side*32.2],[5.3,.115,.6],steel);box([x,.96,side*32.48],[5.3,.56,.10],'#9da5a2');
      for(const s of [-1.64,1.64])box([x+s,.34,side*32.2],[.13,.5,.55],'#575d5b');
    }
    for(const x of [-26.7,23.6]){
      box([x,.84,side*33.0],[2.1,.17,.85],'#b2b8b2');
      for(const j of [-.58,.58]){rod([x+j,.93,side*33],[x+j,1.47,side*33],.25,'#eb6a23');rod([x+j,1.47,side*33],[x+j,1.52,side*33],.27,line);}
    }
    for(let j=0;j<11;j++){
      const x=side<0?13.73+(j===5?1.44:-.7*rand()):j<5?6.2:-(j-4)*5.2;
      person(x,side<0?-20.5+j*4.03:(j%5-2)*7.6+(rand()-.5)*2.8,shirt,pants,helmet,side<0?Math.PI:0,.27);
    }
  }
  box([13.716,.145,0],[.22,.09,.15],'#a6511d');
  oval([13.716,.295,0],[.092,.15,.088],'#783e22');
  // Chain crew and the down box are on the visiting sideline.
  for(const x of [-9.14,0,4.1]){
    rod([x,.15,26.4],[x,2.42,26.4],.04,'#e47717');oval([x,2.48,26.4],[.22,.22,.06],pad);
    person(x+.56,26.9,'#ec973d','#504e48',null,-Math.PI/2);
  }
  for(const [x,z] of [[15,3],[3,-16],[-22,19],[-32,-13]])person(x,z,'#bcbfbc','#292e2f',null,0,.12);
}

function screenArtwork(T,kind){
  const c=document.createElement('canvas');c.width=1280;c.height=400;
  const g=c.getContext('2d'),w=c.width,h=c.height;
  function textLine(t,x,y,px,color,max,face='Arial'){
    g.font='900 '+px+'px '+face;g.textAlign='center';g.textBaseline='middle';g.fillStyle=color;g.fillText(t,x,y,max);
  }
  if(kind==='south-title'||kind==='north-title'||kind==='south-footer'){
    g.fillStyle=kind==='south-footer'?'#242a2b':'#343a39';g.fillRect(0,0,w,h);
    if(kind==='south-footer')textLine('HOME OF THE VOLS',w/2,h/2,315,'#f4f0e2',w*.83);
    else if(kind==='north-title')textLine('NEYLAND STADIUM',w/2,h/2,315,'#f1e9d8',w*.91);
    else {textLine('NEYLAND',w*.239,201,312,'#f5ab54',w*.442);powerT(g,w*.501,200,144,orange);textLine('STADIUM',w*.767,201,312,'#f5ab54',w*.425);}
  }else if(kind.length===1){
    g.fillStyle='#fb730d';g.fillRect(0,0,w,h);g.strokeStyle='#e7aa70';g.lineWidth=8;g.strokeRect(8,8,w-16,h-16);
    textLine(kind,w*.5,h*.522,385,'#fff8ec',w*.74,'Georgia');
  }else{
    const fill=g.createLinearGradient(0,0,w,h);fill.addColorStop(0,'#492a1d');fill.addColorStop(.34,'#c8580c');fill.addColorStop(.63,'#f98a16');fill.addColorStop(1,'#352a21');
    g.fillStyle=fill;g.fillRect(0,0,w,h);
    for(let i=-2;i<12;i++){g.fillStyle=i%2?'#ba571954':'#ffc58d38';g.beginPath();g.moveTo(i*131,0);g.lineTo(i*131+60,0);g.lineTo(i*131-85,h);g.lineTo(i*131-145,h);g.closePath();g.fill();}
    if(kind==='south-rear'){
      // Riverview face is a framed triptych; model original football graphics for each panel.
      for(const sign of [-1,1]){
        g.save();g.translate(sign<0?223:1055,0);g.scale(sign,1);
        const panel=g.createLinearGradient(0,0,-80,400);panel.addColorStop(0,'#555e5a');panel.addColorStop(1,'#143138');
        g.fillStyle=panel;g.fillRect(-211,0,420,400);
        const cloth=g.createLinearGradient(-150,255,170,391);cloth.addColorStop(0,'#8f3e0d');cloth.addColorStop(.42,'#ff931d');cloth.addColorStop(1,'#ba4c10');
        g.fillStyle=cloth;g.beginPath();g.moveTo(-187,410);g.lineTo(-162,286);g.quadraticCurveTo(-126,245,-62,237);g.lineTo(-30,221);g.lineTo(45,222);g.lineTo(65,242);g.quadraticCurveTo(122,250,159,275);g.lineTo(192,410);g.fill();
        g.fillStyle='#f2debb';g.beginPath();g.moveTo(-50,242);g.lineTo(-5,279);g.lineTo(44,238);g.lineTo(23,234);g.lineTo(-4,255);g.lineTo(-37,233);g.fill();
        g.fillStyle='#643823';g.beginPath();g.moveTo(-32,225);g.lineTo(31,224);g.lineTo(0,253);g.fill();
        g.strokeStyle='#ffcb88';g.lineWidth=4;g.beginPath();g.moveTo(-140,271);g.lineTo(-82,257);g.moveTo(132,271);g.lineTo(84,255);g.stroke();
        g.save();g.scale(sign,1);textLine(sign<0?'16':'1',0,343,114,'#f0e7d4',146);g.restore();
        g.fillStyle='#775345';g.beginPath();g.ellipse(3,189,49,55,0,0,7);g.fill();g.fillStyle='#f0ebe0';
        g.beginPath();g.arc(-2,164,69,Math.PI*.93,Math.PI*1.99);g.lineTo(60,174);g.lineTo(23,171);g.lineTo(14,202);g.lineTo(-37,205);g.closePath();g.fill();
        g.strokeStyle='#394344';g.lineWidth=7;g.beginPath();g.moveTo(28,163);g.lineTo(67,178);g.lineTo(71,202);g.lineTo(34,208);g.stroke();
        g.fillStyle=orange;g.beginPath();g.moveTo(-34,102);g.quadraticCurveTo(10,76,38,117);g.lineTo(31,117);g.quadraticCurveTo(2,96,-34,108);g.fill();
        g.fillStyle='#252d2e';g.fillRect(24,166,23,8);g.strokeStyle='#4a5352';g.lineWidth=4;
        g.beginPath();g.moveTo(19,173);g.lineTo(67,187);g.moveTo(38,172);g.lineTo(50,204);g.stroke();
        g.fillStyle='#9fa8a5';g.beginPath();g.arc(-1,185,10,0,7);g.fill();
        powerT(g,-28,149,39,orange);g.restore();
      }
      textLine('TENNESSEE',w*.5,53,41,'#fff2d0',358);powerT(g,w*.5,209,245,'#f9f2e5');textLine('VOLUNTEERS',w*.5,362,38,'#fff2d0',350);
    }else{
      powerT(g,224,202,296,'#fff6e8');
      textLine('TENNESSEE',844,145,129,'#fff5e7',716);
      textLine('VOLUNTEERS',841,277,81,'#282f30',677);
      for(let i=0;i<64;i++){g.fillStyle=i%2?'#f5ece0':'#e57713';g.fillRect(i*20,374,20,13);g.fillStyle=i%2?'#e57713':'#f5ece0';g.fillRect(i*20,387,20,13);}
    }
    // LED louvers only show up nearby; the mip chain integrates them at flight scale.
    g.fillStyle='rgba(21,20,17,.12)';for(let y=2;y<h;y+=4)g.fillRect(0,y,w,1);
  }
  return texture(T,c);
}
function dressBoards(T,root,hw){
  const {box,rod}=hw,maps=new Map();
  function face(kind,x,y,z,nx,nz,w,h){
    if(!maps.has(kind))maps.set(kind,screenArtwork(T,kind));
    const mat=new T.MeshBasicMaterial({map:maps.get(kind),toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
    const mesh=new T.Mesh(new T.PlaneGeometry(w,h),mat);
    mesh.rotation.y=Math.atan2(nx,nz);mesh.position.set(x,y,z);mesh.name='Neyland sign · '+kind;root.add(mesh);
  }
  for(const end of [-1,1]){
    const south=end<0,x=south?-125.0:103.5,width=south?35.8:35.1,height=south?10.3:10.0;
    const bottom=south?47.8:29.45,cy=bottom+height/2;
    // The two LED faces fill an open rectangular frame. A solid box behind
    // the screens can occlude the artwork on lower-precision depth buffers.
    for(const side of [-1,1]){
      box([x,cy,side*(width/2+.12)],[1.24,height+.5,.24],'#363c3b');
      box([x,cy+side*(height/2+.12),0],[1.24,.24,width+.48],'#363c3b');
    }
    // Cantilevered scoreboard head, full rear catwalk and structural uprights.
    const legs=south?4:3;
    for(let j=0;j<legs;j++){
      const z=width*.86*(j/(legs-1)-.5),toe=south?5.0:20.0;
      for(const d of [-.73,1.13])rod([x+end*d,toe,z],[x+end*d,bottom+.14,z],.30,'#adb3ab',true);
      for(let y=toe+1.0;y<bottom-3;y+=4.2)rod([x-end*.73,y,z],[x+end*1.13,y+3.7,z],.088,'#909a93');
      if(j<legs-1){
        const z2=width*.86*((j+1)/(legs-1)-.5);
        for(let y=toe+.4;y<bottom-4.4;y+=6.1){
          rod([x+end*.92,y,z],[x+end*.92,y+5.8,z2],.105,'#a4aaa3');
          rod([x+end*.92,y+5.8,z],[x+end*.92,y,z2],.088,'#9fa6a1');
        }
      }
    }
    box([x+end*.78,bottom-.51,0],[2.63,.25,width+1.6],'#89918b');
    for(const dy of [.42,.84])rod([x+end*2.0,bottom+dy,-width/2],[x+end*2.0,bottom+dy,width/2],.038,'#afb7b0');
    for(let z=-width/2;z<=width/2;z+=1.8)rod([x+end*2.0,bottom-.37,z],[x+end*2.0,bottom+.86,z],.035,'#9ca59e');
    face('inward',x-end*.72,cy,0,-end,0,width,height);
    face(south?'south-rear':'inward',x+end*.72,cy,0,end,0,width,height);
    const ty=bottom+height+1.11;box([x,ty,0],[1.14,1.67,width*.95],'#373d3b');
    for(const dir of [-1,1])face(south?'south-title':'north-title',x+dir*.68,ty,0,dir,0,width*.95,1.65);
    if(south){
      box([x,bottom-1.18,0],[1.42,1.3,width*.94],'#343838');
      for(const dir of [-1,1])face('south-footer',x+dir*.83,bottom-1.18,0,dir,0,width*.94,1.3);
    }
  }
  // Installed in 2022 as matching sets flanking the board. Each letter has its own light box.
  // https://utsports.com/sports/2022/9/7/history-of-the-v-o-ls-letters
  for(const s of [-1,1]){
    const panels=[];
    for(let j=0;j<4;j++){
      const z=s*(31.5+j*5.55),x=-122.7+.0036*z*z,y=45.7;
      let nx=-1,nz=.0072*z;const len=Math.hypot(nx,nz);nx/=len;nz/=len;
      const letter='VOLS'[s<0?j:3-j];
      const frame=new T.Mesh(new T.BoxGeometry(3.43,3.20,.37),new T.MeshLambertMaterial({color:'#4e5049'}));
      frame.rotation.y=Math.atan2(nx,nz);frame.position.set(x,y,z);root.add(frame);
      const nameForOutside='VOLS'[s<0?3-j:j];
      face(nameForOutside,x+nx*.25,y,z+nz*.25,nx,nz,3.28,3.05);
      face(letter,x-nx*.25,y,z-nz*.25,-nx,-nz,3.28,3.05);
      for(const offset of [-1.11,1.11]){
        const p=[x+nz*offset,y-1.63,z-nx*offset],a=[p[0],38.9,p[2]];
        rod(a,p,.088,'#b1b4aa',true);rod([a[0]+nx*.85,a[1],a[2]+nz*.85],p,.054,'#828a81');
      }
      panels.push([x,y-2.06,z]);
    }
    for(let i=1;i<panels.length;i++)rod(panels[i-1],panels[i],.08,'#9da397');
  }
}
export function addNeylandGameDay(T,root,mobile=false){
  fieldMesh(T,root,mobile);const fixtures=hardware(T,root);dressField(fixtures);dressBoards(T,root,fixtures);fixtures.finish();
}
