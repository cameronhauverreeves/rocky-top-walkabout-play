import {facade,glazing,recessedWindow,doubleDoor} from './library-union-masonry.js';
import {buildings} from './geography.js';
import {groundHeight} from './elevation.js';
import {inRing} from './campus-surfaces.js';

const limestone='#d4c8b4',warmStone='#c5b8a4',sash='#c6c8bd';
const haslamId='w155024528',claxtonId='w155024522';
const brick='unionMasonry';
const U={x:112.71455,z:-183.17945,ux:.911,uz:-.413};
const C={x:178.46045,z:-86.67227,ux:.756,uz:-.655};
function xy(frame,u,v) {return [frame.x+u*frame.ux-v*frame.uz,frame.z+u*frame.uz+v*frame.ux];}
function uv(frame,[x,z]) {return [(x-frame.x)*frame.ux+(z-frame.z)*frame.uz,-(x-frame.x)*frame.uz+(z-frame.z)*frame.ux];}
function edge(model,frame,u,v,uu,vv) {return facade(model,xy(frame,u,v),xy(frame,uu,vv));}
function levelRoof(THREE,model,ring,y,color='#958c7d') {
  for(const [a,b,c] of THREE.ShapeUtils.triangulateShape(ring.map(p=>new THREE.Vector2(...p)),[])) {
    model.tri('roofs',...[a,c,b].map(i=>[ring[i][0],y,ring[i][1]]),color);
  }
}

export function pedBusinessMaterials(THREE) {
  const makeMap=draw=>{
    const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=96;draw(canvas.getContext('2d'));
    const t=new THREE.CanvasTexture(canvas);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;
    return new THREE.MeshStandardMaterial({map:t,transparent:true,alphaTest:.12,side:THREE.DoubleSide,roughness:.86});
  };
  function letters(label) {
    return makeMap(ctx=>{
      ctx.font='46px Georgia, serif';ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillStyle='#f0e4c8';ctx.fillText(label,513,49,995);
      ctx.fillStyle='#655d51';ctx.fillText(label,512,48,995);
    });
  }
  const width=192,height=192,pixels=new Uint8Array(width*height*4);
  for(let y=0;y<height;y++) for(let x=0;x<width;x++) {
    const row=Math.floor(y/24),tx=(x+(row%2)*16)%32,ty=y%24;
    const grain=Math.sin((Math.floor((x+(row%2)*16)/32)%6)*82.3+row*17.3)*6;
    const shadow=ty<2?-24:tx<2?-17:tx<5?9:8*Math.cos(tx/32*Math.PI*2);
    const offset=(y*width+x)*4;
    pixels[offset]=147+shadow+grain;pixels[offset+1]=75+shadow+grain;pixels[offset+2]=53+shadow+grain;pixels[offset+3]=255;
  }
  const tiles=new THREE.DataTexture(pixels,width,height,THREE.RGBAFormat);
  tiles.wrapS=tiles.wrapT=THREE.RepeatWrapping;tiles.colorSpace=THREE.SRGBColorSpace;
  tiles.magFilter=THREE.LinearFilter;tiles.minFilter=THREE.LinearMipmapLinearFilter;
  tiles.generateMipmaps=true;tiles.anisotropy=6;tiles.needsUpdate=true;
  return {pedClayRoof:new THREE.MeshStandardMaterial({map:tiles,vertexColors:true,roughness:.90,side:THREE.DoubleSide}),
    pedHaslamCollege:letters('HASLAM COLLEGE OF BUSINESS')};
}

function roofRidge(model,a,b,width,eave,peak,shade='#ffffff') {
  const f=facade(model,a,b),half=width/2;
  for(const sign of [-1,1]) {
    const p=(x,y,d)=>f.point(x,y,d*sign);
    const slope=Math.hypot(half,peak-eave);
    model.quad('walls-pedClayRoof',p(0,eave,half),p(f.length,eave,half),p(f.length,peak,0),p(0,peak,0),shade,
      [[0,0],[f.length/1.8,0],[f.length/1.8,slope/2.5],[0,slope/2.5]]);
    model.quad('structure',p(0,eave-.13,half),p(f.length,eave-.13,half),p(f.length,eave+.04,half),p(0,eave+.04,half),'#928577');
  }
  model.quad('roofs',f.point(0,peak+.025,-.10),f.point(f.length,peak+.025,-.10),f.point(f.length,peak+.025,.10),f.point(0,peak+.025,.10),'#a16149');
}

function gable(model,f,start,end,eave,peak,depth=0,step=false) {
  const mid=(start+end)/2,w=end-start;
  const profile=step?[[start,eave+.17],[start+w*.11,eave+.17],[start+w*.11,eave+.57],[start+w*.20,eave+.57],
    [mid,peak],[end-w*.20,eave+.57],[end-w*.11,eave+.57],[end-w*.11,eave+.17],[end,eave+.17]]:[[start,eave],[mid,peak],[end,eave]];
  for(let i=1;i<profile.length;i++) {
    const [a,h]=profile[i-1],[b,k]=profile[i];
    if(b>a) {
      model.quad('walls-unionMasonry',f.point(a,eave,depth),f.point(b,eave,depth),f.point(b,k,depth),f.point(a,h,depth),'#ffffff',
        [[a/2.71,eave/1.19],[b/2.71,eave/1.19],[b/2.71,k/1.19],[a/2.71,h/1.19]]);
      model.quad('structure',f.point(a,h,depth+.08),f.point(b,k,depth+.08),f.point(b,k+.12,depth+.08),f.point(a,h+.12,depth+.08),limestone);
      model.quad('structure',f.point(a,h+.12,depth+.08),f.point(b,k+.12,depth+.08),f.point(b,k+.12,depth-.27),f.point(a,h+.12,depth-.27),'#bcb4a4');
    }
  }
}

function dormer(model,f,center,width,low,height) {
  const left=center-width/2,right=center+width/2,front=-.56,back=-3.14,top=low+height;
  f.brick(brick,left,right,low,top,front);
  recessedWindow(f,left+.22,right-.22,low+.19,top-.13,{front,cols:2,rows:1,recess:.18,
    trim:'#e1d6c0',frame:sash,trimWidth:.09,sill:limestone});
  gable(model,f,left-.12,right+.12,top,top+.76,front);
  for(const side of [left,right]) {
    model.tri('roofs',f.point(side,low,front),f.point(side,top,front),f.point(side,top,back),'#84624f');
    model.quad('walls-pedClayRoof',f.point(side,top+.07,front),f.point(side,top+.07,back),
      f.point(center,top+.82,back),f.point(center,top+.82,front),'#eeeeea',[[0,0],[1.4,0],[1.4,.52],[0,.52]]);
  }
}

const windowOpt={cols:2,rows:1,recess:.28,bar:.065,frame:sash,trim:limestone,trimWidth:.112,sill:'#cabda7',reveal:'#a69078'};
function sashWindow(f,center,w,y,h,cols=2) {
  recessedWindow(f,center-w/2,center+w/2,y,y+h,{...windowOpt,cols});
}
function repetitive(f,y,h,pitch,ratio=.55,cols=2) {
  if(f.length<2.3) return;
  const n=Math.max(1,Math.round(f.length/pitch)),space=f.length/n;
  for(let j=0;j<n;j++) sashWindow(f,(j+.5)*space,Math.min(space*ratio,3.8),y,h,cols);
}

// A real open arch has a curved soffit, masonry spandrels and a door plane deeper in the reveal.
function archDoor(model,f,c,w,y,spring,rise,depth,pointed=false) {
  const lo=c-w/2,hi=c+w/2,shell=y+spring+rise,back=-depth,thickness=.23;
  f.aperture(lo,hi,y,shell,0,back,'#af9e86');
  const at=t=>pointed?Math.sqrt(Math.max(0,1-(.55+.45*Math.abs(t))**2))/Math.sqrt(1-.55**2):Math.sqrt(Math.max(0,1-t*t));
  const profile=Array.from({length:21},(_,i)=>{
    const t=i/10-1;return [c+t*w/2,y+spring+rise*at(t)];
  });
  for(let i=1;i<profile.length;i++) {
    const [a,h]=profile[i-1],[b,k]=profile[i];
    model.quad('structure',f.point(a,h),f.point(b,k),f.point(b,shell),f.point(a,shell),limestone);
    model.quad('structure',f.point(a,h,.035),f.point(b,k,.035),f.point(b,k,back),f.point(a,h,back),'#a99981');
    model.quad('structure',f.point(a,h,.10),f.point(b,k,.10),f.point(b,k+thickness,.10),f.point(a,h+thickness,.10),i%5===0?'#bfaf97':'#d9cbb3');
  }
  for(const x of [lo,hi])f.band(x-.09,x+.09,y,y+spring+.04,.11,'#d9cbb3',back);
  const recessed=facade(model,[f.point(lo,0,back)[0],f.point(lo,0,back)[2]],
    [f.point(hi,0,back)[0],f.point(hi,0,back)[2]]);
  recessed.wall(0,w,y,shell,0,'structure','#57584c');
  doubleDoor(recessed,.14,w-.14,y+.025,y+Math.min(3.02,spring+rise-.17));
  model.quad('structure',f.point(lo,y+.012),f.point(hi,y+.012),f.point(hi,y+.012,back-.46),f.point(lo,y+.012,back-.46),'#b6afa1');
}

function oriel(model,f,center,w,y,h,rows,historic=false) {
  const d=.82,en=w/2;
  const outline=[[-en,0],[-en,d*.48],[-en*.69,d],[en*.69,d],[en,d*.48],[en,0]];
  const base=outline.map(([x,dep])=>f.point(center+x,y,dep));
  model.quad('structure',base[0],base[1],base[2],base[3],warmStone);
  model.quad('structure',base[0],base[3],base[4],base[5],warmStone);
  for(let i=1;i<outline.length;i++) {
    const [a,b]=[base[i-1],base[i]],g=facade(model,[a[0],a[2]],[b[0],b[2]]);
    g.wall(0,g.length,y,y+h,0,'structure',limestone);
    const floor=h/rows;
    for(let j=0;j<rows;j++) {
      const sill=y+floor*j+.36,top=Math.min(y+h-.24,sill+floor*.65);
      if(g.length>.7)recessedWindow(g,.10,g.length-.10,sill,top,{cols:Math.max(1,Math.round(g.length/(historic?.46:1.0))),rows:historic?3:1,bar:historic?.041:.06,recess:.15,frame:historic?'#aaa99d':'#cccabc',reveal:'#8d8c7d'});
      g.band(0,g.length,sill-.16,sill+.013,.075,'#d8cdb7');
    }
    g.band(0,g.length,y+h-.14,y+h+.08,.10,limestone);
  }
}

const haslam=buildings.find(b=>b.id===haslamId),westA=haslam.ring[3],westB=haslam.ring[5];
const westCenter=[(westA[0]+westB[0])/2,(westA[1]+westB[1])/2],westLength=Math.hypot(westB[0]-westA[0],westB[1]-westA[1]);
const westDX=(westB[0]-westA[0])/westLength,westDZ=(westB[1]-westA[1])/westLength;
const southA=haslam.ring[27],southB=haslam.ring[29],southWidth=Math.hypot(southB[0]-southA[0],southB[1]-southA[1]);
const sx=(southB[0]-southA[0])/southWidth,sz=(southB[1]-southA[1])/southWidth;
function southThreshold(x,z) {
  const a=(x-southA[0])*sx+(z-southA[1])*sz,d=-(x-southA[0])*sz+(z-southA[1])*sx;
  const onApron=a>=-.04&&a<=southWidth+.04&&d>=-.03&&d<=2.11;
  const atDoors=Math.abs(a-southWidth/2)<=1.13&&d>=-.24&&d<0;
  return onApron||atDoors?36.96+.021*Math.max(0,d):undefined;
}
function oldEntryCoords(x,z) {
  const dx=x-westCenter[0],dz=z-westCenter[1];return {l:dx*westDX+dz*westDZ,d:-dx*westDZ+dz*westDX};
}
function westernRise(d) {
  if(d<=10.24) return 42.68;
  return 42.14+Math.max(0,4-Math.floor((d-10.24)/.58))*.108;
}
export function pedBusinessSurfaceHeight(x,z) {
  const south=southThreshold(x,z);
  if(south!==undefined) return south;
  const {l,d}=oldEntryCoords(x,z);
  if(x>=140&&x<=163&&z>=-121&&z<=-84&&courtPolys.some(r=>inRing(x,z,r))) return forecourtSurface(x,z);
  if(Math.abs(l)>3.50||d<=-1.42||d>17.03) return undefined;
  if(d<=13.14) return westernRise(d);
  return 42.14+(42.12-42.14)*(d-13.14)/(17.03-13.14);
}
export function pedBusinessPorchIsOpen(id,x,z) {
  if(id!==haslamId) return false;
  if(southThreshold(x,z)!==undefined) return true;
  const {l,d}=oldEntryCoords(x,z);
  return d> -1.42 && d<=.04 && Math.abs(Math.abs(l)-1.39)<.94;
}
const claxtonRing=buildings.find(b=>b.id===claxtonId).ring;
const ca=claxtonRing[15],cb=claxtonRing[16],cl=Math.hypot(cb[0]-ca[0],cb[1]-ca[1]);
const cdx=(cb[0]-ca[0])/cl,cdz=(cb[1]-ca[1])/cl;
const cp=(t,d)=>[ca[0]+cdx*(cl*.67+t)-cdz*d,ca[1]+cdz*(cl*.67+t)+cdx*d];
const vestibule=[cp(-3.15,0),cp(-3.15,.77),cp(-2.32,1.65),cp(-1.75,1.65),cp(-1.75,1.24),
  cp(1.75,1.24),cp(1.75,1.65),cp(2.32,1.65),cp(3.15,.77),cp(3.15,0)];
export const pedBusinessBlocked=(x,z)=>inRing(x,z,vestibule);
function westApproach(model,f) {
  const center=f.length/2,w=3.5,p=(x,y,d)=>f.point(center+x,y,d);
  const last=13.14;
  const positions=[0,10.24,10.82,11.40,11.98,12.56,last];
  for(let j=1;j<positions.length;j++) {
    const a=positions[j-1],b=positions[j],y=westernRise((a+b)/2);
    model.quad('structure',p(-w,y,a),p(w,y,a),p(w,y,b),p(-w,y,b),'#c9c1ad');
    const next=j===positions.length-1?groundHeight(...[p(0,0,b)[0],p(0,0,b)[2]]):westernRise(b+.01);
    model.quad('structure',p(-w,y,b),p(w,y,b),p(w,next-.025,b),p(-w,next-.025,b),'#aba18d');
    for(const s of [-1,1]) {
      const l=w*s,far=(w+.18)*s;
      model.quad('structure',p(l,y,a),p(l,y,b),p(l,y-.60,b),p(l,y-.60,a),'#a5937a');
      model.quad('structure',p(l,y+.13,a),p(far,y+.13,a),p(far,y+.13,b),p(l,y+.13,b),'#cabfa9');
    }
  }
  model.quad('concrete',p(-w,42.14,last),p(w,42.14,last),p(w,42.12,17.03),p(-w,42.12,17.03),
    '#d3cab8',[[0,0],[2.2,0],[2.2,1.2],[0,1.2]]);
  // The narrow central handrail follows the short flight on the Volunteer Boulevard path.
  for(const d of [9.75,11.48,13.0]) {
    const y=westernRise(d);model.quad('structure',p(-.026,y,d),p(.026,y,d),p(.026,y+.87,d),p(-.026,y+.87,d),'#434a43');
  }
  for(let i=1;i<3;i++) {
    const ds=[9.75,11.48,13],a=ds[i-1],b=ds[i];
    model.quad('structure',p(0,westernRise(a)+.84,a),p(0,westernRise(b)+.84,b),p(0,westernRise(b)+.89,b),p(0,westernRise(a)+.89,a),'#434a43');
  }
}

function haslamTerrace(THREE,model,r,bottom) {
  const top=42.72,arc=r.slice(14,25);
  const plate=[...r.slice(13,26),xy(U,-12.8,19.6)];
  levelRoof(THREE,model,plate,top,'#b5ae9b');
  let along=0;
  const faces=arc.slice(1).map((p,i)=>facade(model,arc[i],p));
  const total=faces.reduce((s,f)=>s+f.length,0);
  const openings=[[total*.16,.43,39.70,.36],[total*.50,1.59,39.77,.60],[total*.85,.43,39.70,.36]];
  for(const f of faces) {
    // Interpolate exact arch heights along the curved string of mapped wall segments.
    const cuts=[0,f.length];
    for(const [c,w] of openings) for(let j=0;j<=12;j++) {
      const x=c-w+2*w*j/12-along;if(x>0&&x<f.length) cuts.push(x);
    }
    cuts.sort((a,b)=>a-b);
    for(let j=1;j<cuts.length;j++) {
      const a=cuts[j-1],b=cuts[j],s=(a+b)/2+along,door=openings.find(([c,w])=>Math.abs(c-s)<w);
      if(!door) {
        f.panel(a,b,bottom,top-.1,0,'structure',limestone);
      } else {
        const [c,w,spring,rise]=door;
        const at=x=>spring+rise*Math.sqrt(Math.max(0,1-((along+x-c)/w)**2));
        const ha=at(a),hb=at(b);
        model.quad('structure',f.point(a,ha),f.point(b,hb),f.point(b,top-.1),f.point(a,top-.1),limestone);
        model.quad('structure',f.point(a,ha,.025),f.point(b,hb,.025),f.point(b,hb,-.58),f.point(a,ha,-.58),'#8d8271');
        model.quad('structure',f.point(a,ha,.025),f.point(b,hb,.025),f.point(b,hb+.20,.025),f.point(a,ha+.20,.025),'#c2b29a');
        f.panel(a,b,bottom,Math.max(ha,hb),-.62,'walls-campusWindow','#334646');
        if(Math.abs(s-c)<.15) f.band(a,a+.07,bottom,ha,-.54,'#7c817b',-.62);
      }
    }
    f.band(0,f.length,top-.15,top+.03,.10,'#bdb4a1');
    for(const y of [top+.12,top+.94]) f.band(0,f.length,y,y+.06,-.08,'#989e99',-.13);
    const count=Math.max(1,Math.round(f.length/.25));
    for(let j=0;j<count;j++) {
      const x=(j+.5)*f.length/count,w=j===0?.065:.024;
      f.band(x-w/2,x+w/2,top+.03,top+.97,-.08,'#9b9e96',-.12);
    }
    along+=f.length;
  }
  // Three pavement-level cafe shades, visible above the curved stone terrace in the campus photographs.
  for(const [u,v] of [[-9,21.5],[-6.4,23.1],[-3.4,21.6]]) {
    const [x,z]=xy(U,u,v),size=1.18;
    for(let j=0;j<8;j++) {
      const a=j*Math.PI/4,b=(j+1)*Math.PI/4;
      const rim=t=>[x+Math.cos(t)*size,top+2.05,z+Math.sin(t)*size];
      model.tri('structure',[x,top+2.43,z],rim(a),rim(b),j%2?'#b1b0a6':'#a4a7a0');
    }
    model.quad('structure',[x-.035,top,z],[x+.035,top,z],[x+.035,top+2.43,z],[x-.035,top+2.43,z],'#757974');
  }
}

function haslamLower(THREE,model,r,bottom) {
  const eave=51.55,street=36.90,westLevel=42.68;
  const west=facade(model,r[3],r[5]);
  west.brick(brick,0,west.length,bottom,eave);
  west.wall(0,west.length,westLevel,eave-4.49,.018,'structure',limestone);
  for(const c of [west.length/2-1.39,west.length/2+1.39]) archDoor(model,west,c,2.19,westLevel,2.0,1.02,1.66,true);
  west.band(0,west.length,eave-4.44,eave-4.18,.16,'#d3c5ad');
  west.panel(.2,west.length-.2,eave-5.67,eave-4.52,.04,'walls-pedHaslamCollege');
  oriel(model,west,west.length/2,3.46,eave-4.14,3.28,1,true);
  gable(model,west,-.1,west.length+.1,eave-.12,54.88,.08,true);
  west.band(west.length/2-.16,west.length/2+.16,eave+.34,eave+1.68,.12,'#79756a',.06);
  westApproach(model,west);
  const front=facade(model,r[27],r[29]),entry=36.96;
  model.quad('concrete',front.point(0,entry+.02,0),front.point(front.length,entry+.02,0),
    front.point(front.length,entry+.064,2.11),front.point(0,entry+.064,2.11),'#d1c7b4',[[0,0],[1.85,0],[1.85,.66],[0,.66]]);

  front.brick(brick,0,front.length,bottom,eave);
  front.wall(0,front.length,bottom,street+4.40,.014,'structure',warmStone);
  doubleDoor(front,front.length/2-1.35,front.length/2+1.35,entry,entry+3.33,.015);
  front.band(.25,front.length-.25,entry+3.40,entry+3.68,.41,limestone);
  front.panel(.30,front.length-.30,entry+3.72,entry+4.35,.055,'walls-pedHaslamCollege');
  oriel(model,front,front.length/2,3.5,entry+4.54,9.79,2);
  haslamTerrace(THREE,model,r,bottom);
  // The terrace's rear edge fronts a white-panelled, glazed link between the 1952 and 2008 wings.
  const link=edge(model,U,-12.8,19.25,.62,19.25);
  link.wall(0,link.length,bottom,eave,0,'structure','#deded0');
  for(let i=0;i<6;i++){
    const bay=link.length/6,mid=(i+.5)*bay;
    recessedWindow(link,mid-bay*.44,mid+bay*.44,43.0,45.50,{cols:1,recess:.14,frame:'#aaada4',reveal:'#aaa99c'});
    recessedWindow(link,mid-bay*.44,mid+bay*.44,47.02,49.93,{cols:1,recess:.13,frame:'#a4ada8',reveal:'#aaa99c'});
  }
  const lowerRoof=[...r.slice(0,14),xy(U,-12.8,19.6),...r.slice(25)];
  levelRoof(THREE,model,lowerRoof,eave+.01);
  for(let i=0;i<r.length;i++) {
    if(i===3||i===4||i>=14&&i<24||i===27||i===28) continue;
    const f=facade(model,r[i],r[(i+1)%r.length]);
    if(f.length<.10) continue;
    const westSide=i<=12||i>=48,atTerrace=i===13||i===24;
    const height=atTerrace?42.73:eave;
    f.brick(brick,0,f.length,bottom,height);
    if(!westSide||atTerrace)f.wall(0,f.length,bottom,Math.min(street+4.34,height),.014,'structure',limestone);
    f.band(0,f.length,height-.08,height+.19,.145,limestone);
    if(westSide && f.length>5) {
      const pitch=i===8||i===54?4.50:5.9;
      for(const y of [42.96,47.08]) repetitive(f,y,2.53,pitch,.70,3);
      f.band(0,f.length,46.60,46.79,.09,limestone);
    } else if(!atTerrace && f.length>4.5) {
      // The lower southern bays alternate pairs and narrow singles across two floors.
      const n=Math.max(1,Math.round(f.length/4.3)),w=f.length/n;
      for(let j=0;j<n;j++) {
        const wide=j%3!==1;
        for(const y of [42.25,46.57]) sashWindow(f,(j+.5)*w,Math.min(w*.68,wide?2.40:1.19),y,2.52,wide?2:1);
        if(i===35||i===39) sashWindow(f,(j+.5)*w,Math.min(w*.60,2.4),street+.72,2.10);
      }
      f.band(0,f.length,street+4.22,street+4.39,.10,'#bfae98');
    }
  }
  // Clay-tiled, dormered Glocker roof and two brick end gables.
  roofRidge(model,xy(U,-17.15,-29.15),xy(U,-17.15,23.0),9.35,51.47,54.75);
  for(const [y,reverse] of [[-29.39,true],[23.02,false]]) {
    const end=reverse?edge(model,U,-12.5,y,-21.8,y):edge(model,U,-21.8,y,-12.5,y);
    gable(model,end,-.08,end.length+.08,eave-.12,54.96,.075,true);
  }
  const oldWest=edge(model,U,-21.62,-28.4,-21.62,22.2);
  for(const at of [6.6,16.4,35.3,44.0]) dormer(model,oldWest,at,2.25,51.73,1.45);
}

function haslamUpper(THREE,model) {
  const floor=51.53,eave=60.28,edges=[
    edge(model,U,1.05,16.47,38.61,16.47),edge(model,U,38.61,16.47,38.61,-29.81),
    edge(model,U,38.61,-29.81,1.05,-29.81),edge(model,U,1.05,-29.81,1.05,16.47)
  ];
  const cornice='#cfc4af';
  for(let side=0;side<4;side++) {
    const f=edges[side];
    f.brick(brick,0,f.length,floor,eave);
    f.band(0,f.length,eave-.08,eave+.19,.15,cornice);
    if(side===0) {
      // A stepped central gable, faceted limestone oriel and three narrower stair piers face the walk.
      const stations=[[6.27,2.55,62.63],[14.1,8.18,65.52],[22.8,2.50,62.60],[27.9,2.45,62.56]];
      for(const [mid,w,top] of stations) {
        const l=mid-w/2,r=mid+w/2;const pp=[f.point(l,0,.69),f.point(r,0,.69)];
        const pier=facade(model,[pp[0][0],pp[0][2]],[pp[1][0],pp[1][2]]);
        f.returns(l,r,floor,top-.60,.69,0,'#9a6249');
        pier.brick(brick,0,w,floor,top-.60);
        gable(model,pier,0,w,top-.69,top+1.22,.03,true);
        pier.band(0,w,eave-.05,eave+.18,.11,cornice);
        pier.band(0,w,top-.85,top-.62,.13,cornice);
        if(w>4) {
          oriel(model,pier,w/2,4.18,floor+.20,8.72,2);
          pier.band(w/2-1.19,w/2+1.19,60.26,62.14,.22,limestone);
          pier.band(w/2-.66,w/2+.66,62.13,62.53,.15,limestone);
          for(let j=0;j<10;j++)pier.band(w/2-.31,w/2+.31,62.65+j*.12,62.72+j*.12,.047,'#797a68');
        } else {
          pier.wall(w*.30,w*.70,floor,top-.54,.016,'structure',limestone);
          for(const y of [52.45,56.70]) recessedWindow(pier,w*.31,w*.69,y,y+2.03,{...windowOpt,cols:1,recess:.14});
        }
      }
      for(const [left,right] of [[.55,4.47],[7.79,9.65],[18.55,21.19],[24.31,26.28],[29.30,f.length-.55]]) {
        for(const y of [52.49,56.82])recessedWindow(f,left,right,y,y+2.34,{...windowOpt,cols:Math.max(1,Math.round((right-left)/1.3))});
      }
    } else {
      const n=Math.max(4,Math.round(f.length/6.2)),bay=f.length/n;
      for(let j=0;j<n;j++) for(const y of [52.58,56.87])recessedWindow(f,j*bay+.35,(j+1)*bay-.35,y,y+2.35,{...windowOpt,cols:Math.max(2,Math.round(bay/1.29))});
    }
  }
  levelRoof(THREE,model,[xy(U,1.05,16.47),xy(U,38.61,16.47),xy(U,38.61,-29.81),xy(U,1.05,-29.81)],eave+.03);
  roofRidge(model,xy(U,1.06,-3.10),xy(U,38.60,-3.10),12.0,eave+.07,66.52);
  roofRidge(model,xy(U,15.15,-29.80),xy(U,15.15,16.46),9.09,eave+.09,64.85);
  for(const v of [-29.80,16.46]) {
    const f=v<0?edge(model,U,19.69,v,10.60,v):edge(model,U,10.60,v,19.69,v);
    gable(model,f,0,f.length,eave+.04,64.85,.015);
  }
  for(const u of [1.05,38.61]) {
    const f=u<2?edge(model,U,u,-9.10,u,2.90):edge(model,U,u,2.90,u,-9.10);
    gable(model,f,0,f.length,eave+.01,66.52);
  }
}

const courtLevel=37.03;
const courtPolys=[
  [cp(-12.76,-.02),cp(6.29,-.02),cp(6.29,5.35),cp(-.75,7.15),cp(-12.76,4.68)]
];
function addEntranceStrip(a,b,width) {
  const len=Math.hypot(b[0]-a[0],b[1]-a[1]),dx=(b[0]-a[0])/len,dz=(b[1]-a[1])/len;
  courtPolys.push([a,b,[b[0]-dz*width,b[1]+dx*width],[a[0]-dz*width,a[1]+dx*width]]);
}
addEntranceStrip(claxtonRing[14],claxtonRing[15],2.93);
const forecourtSurface=(x,z)=>Math.max(groundHeight(x,z)+.075,courtLevel);
function renderClaxtonCourt(THREE,model) {
  for(const ring of courtPolys) {
    const faces=THREE.ShapeUtils.triangulateShape(ring.map(p=>new THREE.Vector2(...p)),[]);
    for(const [a,b,c] of faces) {
      const corners=[a,c,b].map(i=>[ring[i][0],forecourtSurface(...ring[i]),ring[i][1]]);
      model.tri('concrete',...corners,'#d5ccbb',corners.map(pt=>[pt[0]/3.25,pt[2]/3.25]));
    }
  }
}
function claxtonStairPavilion(model,front,center,w,base,eave) {
  // The three-storey limestone bay follows the facets visible from the west courtyard.
  const half=w/2;
  const profile=[[-half,0],[-half,.77],[-half+.83,1.65],[half-.83,1.65],[half,.77],[half,0]];
  const back=front.point(center,0,0);
  for(let i=1;i<profile.length;i++) {
    const a=front.point(center+profile[i-1][0],0,profile[i-1][1]);
    const b=front.point(center+profile[i][0],0,profile[i][1]);
    const f=facade(model,[a[0],a[2]],[b[0],b[2]]);
    f.wall(0,f.length,base,eave+.03,0,'structure','#d7cfbd');
    for(const y of [base+3.80,base+7.50,eave-.30])f.band(0,f.length,y,y+.11,.068,'#b9b0a0',-.07);
    if(i===3) {
      doubleDoor(f,.57,f.length-.57,base+.035,base+3.13);
      recessedWindow(f,.24,f.length-.24,base+3.20,base+5.49,{cols:3,rows:2,room:true,frame:'#a6afa8',recess:.24,bar:.066});
      recessedWindow(f,.24,f.length-.24,base+5.88,base+7.28,{cols:3,rows:1,frame:'#ababa1',recess:.19,tint:'#7d685c'});
      recessedWindow(f,.24,f.length-.24,base+7.80,base+10.36,{cols:3,rows:1,room:true,frame:'#a6afa8',recess:.26,bar:.07});
    } else if(f.length>1) {
      for(const y of [base+.35,base+4.00,base+7.85])recessedWindow(f,.10,f.length-.10,y,y+2.19,{cols:1,frame:sash,recess:.14});
    }
    model.tri('roofs',[back[0],eave+.07,back[2]],[a[0],eave+.07,a[2]],[b[0],eave+.07,b[2]],'#938e81');
  }
}

function claxton(THREE,model,r,bottom) {
  const lowerEave=44.79,mainEave=48.57,court=courtLevel;
  renderClaxtonCourt(THREE,model);
  const wing=r.slice(6,16),main=[...r.slice(15),...r.slice(0,7)];
  levelRoof(THREE,model,wing,lowerEave-.16);
  levelRoof(THREE,model,main,mainEave-.17);
  for(let i=0;i<r.length;i++) {
    const f=facade(model,r[i],r[(i+1)%r.length]);
    const lowWing=i>=6&&i<=14,eave=lowWing?lowerEave:mainEave;
    f.brick(brick,0,f.length,bottom,eave);
    f.band(0,f.length,eave-.11,eave+.045,.125,'#a19580');
    if(i===13) {
      // The lower wing ends in a stepped gable with the triplet, sidelights and loft opening.
      const mid=f.length*.49;
      f.wall(mid-2.01,mid+2.01,court-.88,court+2.66,.02,'structure',limestone);
      sashWindow(f,mid,2.03,court+.19,2.10,3);
      sashWindow(f,mid,2.13,court+4.08,2.18,3);
      for(const x of [f.length*.20,f.length*.80]) {
        sashWindow(f,x,.71,court+.23,1.89,1);
        sashWindow(f,x,.78,court+4.13,1.97,1);
      }
      gable(model,f,0,f.length,eave-.08,49.22,.043,true);
      // The attic wall is a separate storey of brick under the clay roof.
      const attic=facade(model,r[i],r[(i+1)%r.length]);
      attic.band(mid-1.09,mid+1.09,eave+.04,eave+2.12,.12,limestone,.06);
      glazing(attic,mid-.87,mid+.87,eave+.23,eave+1.99,.14,{cols:3,rows:1,frame:'#c6c6b8',bar:.08});
      attic.band(mid-.36,mid+.36,eave+2.29,eave+3.20,.10,'#c9bda7');
      attic.panel(mid-.20,mid+.20,eave+2.41,eave+3.12,.12,'structure','#69695d');
    } else if(i===14) {
      // Low-lintel ICL entrance beneath the four brick-and-stone dormers.
      const n=4,bay=f.length/n;
      f.wall(f.length*.09,f.length*.90,court-.13,court+3.16,.021,'structure',limestone);
      for(let j=0;j<n;j++) {
        const x=(j+.53)*bay;
        sashWindow(f,x,2.63,court+4.42,2.28,3);
        if(j===1) doubleDoor(f,x-1.06,x+1.06,court+.04,court+2.73,.035);
        else recessedWindow(f,x-1.64,x+1.64,court+.12,court+2.64,{...windowOpt,cols:3,rows:2,room:true});
        dormer(model,f,x,1.85,eave+.30,1.55);
      }
    } else if(i===15) {
      const center=f.length*.67,w=6.3;
      for(const x of [f.length*.16,f.length*.34]) for(const y of [court+.32,court+4.04,court+7.85])sashWindow(f,x,1.72,y,1.95,2);
      const pavilion=facade(model,r[i],r[i+1]);
      claxtonStairPavilion(model,pavilion,center,w,court,eave-.22);
      gable(model,f,center-w*.72,center+w*.72,eave-.21,52.95,.11,true);
      gable(model,f,.20,f.length*.52,eave-.19,52.32,.07,true);
      f.band(f.length*.258-.55,f.length*.258+.55,eave+.63,eave+2.25,.10,'#c9bba3');
      f.panel(f.length*.258-.35,f.length*.258+.35,eave+.77,eave+2.09,.12,'structure','#60625c');
    } else if(f.length>3.9) {
      if(lowWing) {
        for(const y of [33.51,37.25,41.04]) repetitive(f,y,2.02,4.65,.54,2);
      } else {
        for(const y of [33.73,37.37,41.12,44.95])repetitive(f,y,1.99,4.72,.56,2);
        if(i===19) doubleDoor(f,f.length*.37,f.length*.64,36.90,39.74);
      }
    }
  }
  roofRidge(model,xy(C,2.2,-45.37),xy(C,2.2,-2.02),14.07,lowerEave-.03,49.13);
  roofRidge(model,xy(C,-15.56,-20.59),xy(C,-15.56,28.35),16.42,mainEave-.03,52.24);
  roofRidge(model,xy(C,-23.72,20.5),xy(C,19.88,20.5),15.77,mainEave-.02,51.93);
  const g=facade(model,r[21],r[0]);
  gable(model,g,g.length*.13,g.length*.74,mainEave-.06,52.03,.035,true);
}

export function renderPedBusiness(THREE,batch,building,bottom) {
  if(building.id!==haslamId&&building.id!==claxtonId)return false;
  const model={tri:batch.tri,quad:batch.quad,finishWalls:[]};
  if(building.id===haslamId) {
    haslamLower(THREE,model,building.ring,bottom);
    haslamUpper(THREE,model);
  } else claxton(THREE,model,building.ring,bottom);
  for(const finish of model.finishWalls)finish();
  return true;
}
