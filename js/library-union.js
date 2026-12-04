import {hodgesTerraces} from './hodges-terraces.js';

import {architectureMaterials, facade, recessedWindow, glazing, doubleDoor} from './library-union-masonry.js';
import {buildings} from './geography.js';
import {inRing} from './campus-surfaces.js';

export function libraryUnionMaterials(THREE) {
  const materials=architectureMaterials(THREE);
  const face = document.createElement('canvas');
  face.width = 1024;
  face.height = 80;
  const ctx = face.getContext('2d');
  ctx.fillStyle = '#d1baa9';
  ctx.font = '47px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('John C. Hodges Library', 512, 58);
  const lettering = new THREE.CanvasTexture(face);
  lettering.colorSpace = THREE.SRGBColorSpace;
  materials.hodgesLetters = new THREE.MeshStandardMaterial({
    map: lettering, transparent: true, alphaTest: .1, roughness: .85, side: THREE.DoubleSide
  });
  const bridgeSign = document.createElement('canvas');
  bridgeSign.width = 1536;
  bridgeSign.height = 72;
  const sign = bridgeSign.getContext('2d');
  sign.fillStyle = '#69747d';
  sign.fillRect(0,0,1536,72);
  sign.textAlign = 'center';
  sign.font = 'small-caps 57px Georgia, serif';
  sign.fillStyle = '#312d28';
  sign.fillText('The University of Tennessee',770,59);
  sign.fillStyle = '#e9ddbe';
  sign.fillText('The University of Tennessee',768,57);
  const fascia = new THREE.CanvasTexture(bridgeSign);
  fascia.colorSpace = THREE.SRGBColorSpace;
  materials.unionBridge = new THREE.MeshStandardMaterial({map:fascia, roughness:.84, side:THREE.DoubleSide});
  return materials;
}

function clockwise(ring) {
  let area = 0;
  for (let i = 0; i < ring.length; i++) {
    const [x,z] = ring[i], [nextX,nextZ] = ring[(i+1)%ring.length];
    area += x*nextZ - nextX*z;
  }
  return area < 0;
}

function cylinder(batch, x, z, low, high, radius) {
  for (let i=0;i<16;i++) {
    const a=i*Math.PI/8, b=(i+1)*Math.PI/8;
    const point=(angle,y,r=radius)=>[x+Math.cos(angle)*r,y,z+Math.sin(angle)*r];
    batch.quad('structure',point(a,low),point(b,low),point(b,high),point(a,high),'#d3bd97');
    for(let y=low+.84;y<high;y+=.84) {
      batch.quad('structure',point(a,y-.025,radius+.008),point(b,y-.025,radius+.008),
        point(b,y+.025,radius+.008),point(a,y+.025,radius+.008),'#8a7b67');
    }
  }
}

// The southeast porch follows two surveyed edges around the cantilevered corner.
const libraryRing=buildings.find(b=>b.id==='w155024530').ring;
const porchGround=42.06, porchDepth=2.75, porchEastSpan=7.75;
const [porchA,porchCorner,porchEnd]=[libraryRing[30],libraryRing[32],libraryRing[33]];
function porchAxis(a,b) {
  const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
  const dx=(b[0]-a[0])/length,dz=(b[1]-a[1])/length;
  return {dx,dz,length,at:(x,d)=>[a[0]+dx*x-dz*d,a[1]+dz*x+dx*d]};
}
const porchFront=porchAxis(porchA,porchCorner), porchEast=porchAxis(porchCorner,porchEnd);
const cross=(a,b)=>a[0]*b[1]-a[1]*b[0];
const frontInside=porchFront.at(0,-porchDepth), eastInside=porchEast.at(0,-porchDepth);
const difference=[eastInside[0]-frontInside[0],eastInside[1]-frontInside[1]];
const frontT=[porchFront.dx,porchFront.dz],eastT=[porchEast.dx,porchEast.dz];
const backFrontEnd=cross(difference,eastT)/cross(frontT,eastT);
const backEastStart=cross(difference,frontT)/cross(frontT,eastT);
const porchColumn=porchFront.at(porchFront.length-1.20,-.91);
const porchPlan=[porchA,porchCorner,porchEast.at(porchEastSpan,0),porchEast.at(porchEastSpan,-porchDepth),
  porchFront.at(backFrontEnd,-porchDepth),frontInside];
function segmentDistance(x,z,a,b) {
  const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz)));
  return Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz);
}
export function hodgesPorchIsOpen(x,z) {
  if(!inRing(x,z,porchPlan)||Math.hypot(x-porchColumn[0],z-porchColumn[1])<.93) return false;
  for(let i=2;i<porchPlan.length;i++) if(segmentDistance(x,z,porchPlan[i],porchPlan[(i+1)%porchPlan.length])<.20) return false;
  return true;
}
function solidRoof(THREE,batch,ring,y,color) {
  const outline=ring.map(([x,z])=>new THREE.Vector2(x,z));
  for(const [a,b,c] of THREE.ShapeUtils.triangulateShape(outline,[])) {
    batch.tri('roofs',...[a,c,b].map(i=>[ring[i][0],y,ring[i][1]]),color);
  }
}
const hodgesStone='#c8b48e';
const squareSash={cols:1,rows:1,recess:.30,frame:'#554e43',bar:.09,reveal:'#a18c71',trim:hodgesStone,trimWidth:.105,sill:'#c0ae91',tint:'#405156'};
function hodgesPorch(THREE,batch,low,high) {
  const front=facade(batch,porchA,porchCorner),east=facade(batch,porchCorner,porchEnd);
  const cornice=47.15;
  for(const [face,length] of [[front,front.length],[east,porchEastSpan]]) {
    face.brick('hodgesMasonry',0,length,cornice,high);
    face.band(0,length,cornice-.23,cornice,.14,'#c9b697');
    face.band(0,length,high-.17,high+.15,.14,'#cdc5b2');
  }
  solidRoof(THREE,batch,porchPlan,cornice-.22,'#c4b598');
  solidRoof(THREE,batch,porchPlan,porchGround,'#bbb2a3');
  for(const i of [2,5]) {
    const f=facade(batch,porchPlan[i],porchPlan[(i+1)%porchPlan.length]);
    f.brick('hodgesMasonry',0,f.length,low,cornice-.20);
  }
  const entries=[[front,0,backFrontEnd],[east,backEastStart,porchEastSpan]];
  for(const [f,from,to] of entries) {
    const doorW=Math.min(2.4,to-from-1.15), doorsill=porchGround+.015;
    const backFace=facade(batch,[f.point(from,0,-porchDepth)[0],f.point(from,0,-porchDepth)[2]],
      [f.point(to,0,-porchDepth)[0],f.point(to,0,-porchDepth)[2]]);
    const start=(to-from-doorW)/2,end=start+doorW;
    backFace.wall(0,backFace.length,doorsill,cornice-.20,0,'structure','#48483f');
    doubleDoor(backFace,start,end,doorsill,doorsill+2.9);
    for(const [left,right] of [[.09,start-.10],[end+.10,backFace.length-.09]]) {
      if(right-left>.24) recessedWindow(backFace,left,right,doorsill+.18,doorsill+2.9,
        {cols:1,rows:1,recess:.14,tint:'#405356',frame:'#646a65',reveal:'#716c60'});
    }
    recessedWindow(backFace,.1,backFace.length-.1,doorsill+3.01,cornice-.36,
      {cols:Math.max(2,Math.round((to-from)/1.2)),recess:.17,tint:'#495c5b',frame:'#766f62'});
  }
  cylinder(batch,porchColumn[0],porchColumn[1],porchGround,cornice-.18,.72);
  for(const mid of [2.18,4.52]) recessedWindow(east,mid-.82,mid+.82,cornice+1.17,cornice+3.20,squareSash);
  recessedWindow(front,front.length*.44-1,front.length*.44+1,cornice+1.28,cornice+3.0,squareSash);
  east.brick('hodgesMasonry',porchEastSpan,east.length,low,high);
  east.band(porchEastSpan,east.length,high-.2,high+.10,.12,'#c9c1b1');
}

function renderHodges(THREE,batch,ring,bottom) {
  const outline = [[52.3,ring],...hodgesTerraces];
  let low=bottom;
  for (let layer=0;layer<outline.length;layer++) {
    const [high,wall]=outline[layer], cw=clockwise(wall);
    for (let i=0;i<wall.length;i++) {
      if (layer===0 && (i===30 || i===31 || i===32)) continue;
      const face=facade(batch,wall[i],wall[(i+1)%wall.length],cw);
      if (face.length<.06) continue;
      face.brick('hodgesMasonry',0,face.length,low,high);
      face.band(0,face.length,high-.13,high+.15,.13,'#c8bfab');
      if(layer>0) {
        // Projecting coping, interior upstand and a weathered metal flashing on each terrace.
        face.band(0,face.length,high+.06,high+.27,-.13,'#a79781',-.36);
        face.band(0,face.length,high+.25,high+.31,.065,'#c2b8a8',-.39);
      }
      const east=face.nx*.906-face.nz*.424, south=face.nx*.424+face.nz*.906;
      if(layer===0) {
        if(i===34) {
          face.panel(.45,face.length-.48,high-1.15,high-.31,.05,'walls-hodgesLetters');
          recessedWindow(face,.68,face.length-.70,low+2.1,high-2.0,{
            cols:Math.max(3,Math.round(face.length/.39)),rows:Math.round((high-low-4.1)/.39),
            recess:.33,frame:'#53645d',bar:.038,reveal:'#aa9280',palette:['#516962','#70867a','#87988b','#677c75','#798c83'],sill:'#ae9d88'
          });
        }
        continue;
      }
      if (layer===6) {
        if (face.length>9) {
          const count=Math.floor((face.length-1.45)/.57);
          const spacing=(face.length-1.45)/count;
          for(let n=0;n<count;n++) {
            const x=.73+(n+.5)*spacing;
            for(let r=0;r<3;r++) {
              const y=low+1.15+r*.94;
              face.aperture(x-.12,x+.12,y,y+.71,0,-.30,'#744d3d');
            }
          }
        }
        continue;
      }
      // Dark, square punched windows mainly face the ends of the terraces.
      if ((east>.65 || east<-.65 || south<-.78) && face.length>3.7) {
        const count=Math.max(1,Math.floor(face.length/3.05));
        const spacing=face.length/count, sill=Math.min(high-2.7,low+1.05);
        for(let n=0;n<count;n++) {
          const x=(n+.5)*spacing, w=Math.min(1.56,spacing*.54);
          recessedWindow(face,x-w/2,x+w/2,sill,sill+1.83,squareSash);
        }
      }
    }
    solidRoof(THREE,batch,wall,high+.025,layer===6?'#79766f':'#8a8478');
    low=high;
  }
  hodgesPorch(THREE,batch,bottom,52.3);
}

const unionStone='#dccdbc';

function unionCurtain(face,start,end,low,top,wide=false,slender=false) {
  if(end-start<.65||top-low<1.35) return;
  recessedWindow(face,start,end,low,top,{
    cols:wide?Math.max(2,Math.round((end-start)/1.7)):2,
    rows:wide||slender?Math.max(2,Math.round((top-low)/2.3)):1,
    room:wide||slender,recess:wide?.42:.25,bar:wide?.09:.064,frame:'#a5ada8',reveal:'#998474',
    trim:unionStone,trimWidth:wide?.19:.114,sill:'#d3c2aa'
  });
}

function unionGable(batch, face, start,end,eave,peak,depth) {
  const mid=(start+end)/2;
  const tiles=(end-start)/2.71;
  batch.tri('walls-unionMasonry',face.point(start,eave,depth),face.point(end,eave,depth),face.point(mid,peak,depth),
    '#f2e4d8',[[0,0],[tiles,0],[tiles/2,(peak-eave)/1.19]]);
  const p=(x,y)=>face.point(x,y,depth+.07);
  batch.quad('structure',p(start,eave-.05),p(mid,peak-.05),p(mid,peak+.22),p(start,eave+.22),unionStone);
  batch.quad('structure',p(mid,peak-.05),p(end,eave-.05),p(end,eave+.22),p(mid,peak+.22),unionStone);
}

function gabledRoof(batch, start,end,width,eave,rise) {
  const axis = facade(batch,start,end), w=width/2;
  const p=(x,y,d)=>axis.point(x,y,d);
  for(const s of [-1,1]) {
    batch.quad('roofs',p(0,eave,s*w),p(axis.length,eave,s*w),p(axis.length,eave+rise,0),p(0,eave+rise,0),'#60514c');
    batch.quad('structure',p(0,eave-.17,s*w),p(axis.length,eave-.17,s*w),p(axis.length,eave+.15,s*w),p(0,eave+.15,s*w),'#c7bdb0');
  }
  for(const x of [0,axis.length]) {
    const left=p(x,0,-w),right=p(x,0,w);
    unionGable(batch,facade(batch,[left[0],left[2]],[right[0],right[2]]),0,width,eave,eave+rise,0);
  }
}

function unionTower(batch,center,axis,base,roof=base) {
  const [x,z]=center,[u,v]=axis,p=(s,t)=>[x+u*s-v*t,z+v*s+u*t];
  const ring=[p(-4,-3),p(4,-3),p(4,3),p(-4,3)];
  for(let i=0;i<4;i++) {
    const f=facade(batch,ring[i],ring[(i+1)%4],false);
    if(roof<base) f.brick('unionMasonry',0,f.length,roof,base);
    const wing=.16*f.length,top=base+5.68;
    f.brick('unionMasonry',0,wing,base,base+5.14);
    f.brick('unionMasonry',f.length-wing,f.length,base,base+5.14);
    f.brick('unionMasonry',wing,f.length-wing,base,base+.30);
    f.wall(wing,f.length-wing,base+.30,top,0,'structure',unionStone);
    f.band(0,wing,base+5.01,base+5.22,.08,'#c4bba9',-.29);
    f.band(f.length-wing,f.length,base+5.01,base+5.22,.08,'#c4bba9',-.29);
    const count=3,step=(f.length-2*wing)/count;
    for(let j=0;j<count;j++) {
      const mid=wing+(j+.5)*step,width=step*.54;
      f.aperture(mid-width/2,mid+width/2,base+.8,top-1.23,0,-.49,'#a59a88');
      f.aperture(mid-width/2,mid+width/2,top-1.03,top-.48,0,-.48,'#ac9f8b');
    }
    for(const mid of [wing*.60,f.length-wing*.60]) f.aperture(mid-.16,mid+.16,base+1.36,base+3.93,0,-.42,'#795b4a');
    f.band(wing-.08,f.length-wing+.08,top-.13,top+.09,.085,'#d4cbb5',-.51);
    f.band(0,.31,base+.15,base+5.1,.12,unionStone,-.3);
  }
  batch.quad('roofs',...ring.map(([a,b])=>[a,base+.12,b]),'#6d675d');
}

function circleDriveEntry(batch) {
  const ux=.906,uz=-.424,center=[113,-365.8],plane=10.25,width=21;
  const corner=(u,v)=>[center[0]+u*ux-v*uz,center[1]+u*uz+v*ux];
  const face=facade(batch,corner(plane,width/2),corner(plane,-width/2));
  const base=32.2,eave=51.1,sill=35.52,middle=width/2;
  face.brick('unionMasonry',0,width,base,eave);
  face.wall(0,width,base,base+.98,.012,'structure',unionStone);
  face.band(0,width,eave-.22,eave+.12,.15,unionStone);
  for(const x of [width*.15,width*.85]) {
    unionCurtain(face,x-1.20,x+1.20,base+1.13,eave-2.62,false,true);
    face.band(x-1.5,x+1.5,base+.94,base+1.14,.28,unionStone);
  }
  // Indiana limestone pilasters wrap the entrance and its mullioned stair windows.
  for(const x of [middle-3.23,middle+2.57]) {
    face.band(x,x+.66,base,base+18.5,.43,'#d5c5af',-.12);
    face.band(x-.14,x+.78,base+.76,base+1.01,.53,'#c5b49c',.17);
  }
  doubleDoor(face,middle-2.35,middle+2.35,sill,sill+2.84);
  unionCurtain(face,middle-2.45,middle+2.45,sill+3.34,base+15.04,true);
  face.band(middle-3.00,middle+3.00,sill+2.83,sill+3.32,.85,unionStone,-.20);
  face.band(middle-3.09,middle+3.09,base+15.02,base+16.02,.49,unionStone,-.08);
  face.brick('unionMasonry',middle-2.68,middle+2.68,base+16.02,eave+1.04,.08);
  unionGable(batch,face,middle-3.64,middle+3.64,eave-.15,eave+4.72,.12);
  // A vertical grille of louvres projects through the limestone gable above the atrium.
  face.band(middle-.70,middle+.70,base+16.16,eave+2.98,.17,'#594e45');
  for(let y=base+16.35;y<eave+2.9;y+=.34) face.band(middle-.64,middle+.64,y,y+.09,.34,'#a9967b',.17);
  for(const v of [width/2,-width/2]) {
    const side=facade(batch,corner(plane,v),corner(4.5,v));
    side.brick('unionMasonry',0,side.length,base,eave);
  }
}

const unionRing=buildings.find(b=>b.id==='w681635821').ring;
const linkCorners=[4,10,105,107].map(i=>unionRing[i]);
const linkDeck=37.35;
// The mapped edge bows slightly outside the straight line of the glazing.
// Use every footprint vertex so walkers can enter beneath it from Fulmer.
const galleryPassage=[...unionRing.slice(4,11),...unionRing.slice(105,108)];
export function underUnionGallery(x,z,floor){return floor+1.74<linkDeck && inRing(x,z,galleryPassage);}

function unionLink(batch,eave) {
  // Both glazed gallery walls span the narrow neck in the mapped footprint.
  // At street level a clear opening remains between the grades of the two wings.
  const deck=linkDeck, top=46.03;
  const corners=linkCorners;
  const xyz=(index,y)=>[corners[index][0],y,corners[index][1]];
  batch.quad('roofs',xyz(0,top),xyz(1,top),xyz(2,top),xyz(3,top),'#aaa5a0');
  batch.quad('structure',xyz(0,deck),xyz(1,deck),xyz(2,deck),xyz(3,deck),'#aca499');
  for(const [a,b] of [[0,1],[2,3]]) {
    const f=facade(batch,corners[a],corners[b]);
    const count=Math.round(f.length/1.5);
    glazing(f,0,f.length,deck+.36,top-.25,-.075,{cols:count,rows:4,clear:true,bar:.081,frame:'#879395',tint:'#708d91'});
    f.band(0,f.length,deck,deck+.40,.16,'#76675d',-.27);
    f.band(0,f.length,top-.26,top+.06,.15,'#cec1ac',-.32);
    f.band(0,f.length,deck+4.03,deck+4.43,.12,'#9e9a8d',-.23);
  }
  batch.quad('structure',xyz(0,deck+4.20),xyz(1,deck+4.20),xyz(2,deck+4.20),xyz(3,deck+4.20),'#978d7d');
  for(const [a,b] of [[1,2],[3,0]]) {
    const f=facade(batch,corners[a],corners[b]);
    f.brick('unionMasonry',0,f.length,30,eave);
    f.band(0,f.length,eave-.25,eave+.08,.12,unionStone);
  }
}

function unionPedestrianBridge(batch) {
  // Raised lettering faces the downhill road on the southeast girder of the Johnson–Ward walkway.
  const from=[197.67,-212.03],to=[233.52,-254.49],axis=facade(batch,from,to);
  const p=(x,y) => axis.point(x,y,5.49);
  const a=1.7,b=32.5;
  const level=x=>37.065-.0051*x;
  batch.quad('walls-unionBridge',p(a,level(a)-1.1),p(b,level(b)-1.1),p(b,level(b)-.05),p(a,level(a)-.05),'#ffffff');

}

function renderUnion(THREE,batch,ring,bottom) {
  const cw=clockwise(ring), eave=50.8, lower=36.9;
  // The original aerial predates phase two. Build the roof and its two ridges independently.
  const northWing=ring.slice(10,106), southWing=[...ring.slice(107),...ring.slice(0,5)];
  for(const wing of [northWing,southWing]) {
    const contour=wing.map(v=>new THREE.Vector2(...v));
    for(const [a,b,c] of THREE.ShapeUtils.triangulateShape(contour,[])) {
      batch.tri('roofs',...[a,c,b].map(i=>[wing[i][0],eave-.02,wing[i][1]]),'#ada8a2');
    }
  }
  unionLink(batch,eave);
  unionPedestrianBridge(batch);
  for(let i=0;i<ring.length;i++) {
    if(i>=4 && i<10 || i===105 || i===106) continue;
    let a=ring[i],b=ring[(i+1)%ring.length];
    if(i>=18&&i<=35) {
      // Replace the original wall behind the projecting stair pavilion so the glass reveals its interior.
      const side=([x,z])=>(x-113)*.424+(z+365.8)*.906;
      const va=side(a),vb=side(b),half=10.5;
      if(Math.abs(va)<=half&&Math.abs(vb)<=half) continue;
      if(Math.abs(va)<=half||Math.abs(vb)<=half) {
        const at=(Math.sign(Math.abs(va)>half?va:vb)*half-va)/(vb-va);
        const cut=[a[0]+(b[0]-a[0])*at,a[1]+(b[1]-a[1])*at];
        if(Math.abs(va)<=half) a=cut;
        else b=cut;
      }
    }
    const face=facade(batch,a,b,cw);
    if(face.length<.12) continue;
    face.brick('unionMasonry',0,face.length,bottom,eave);
    face.wall(0,face.length,bottom,lower+.3,.013,'structure',unionStone);
    face.band(0,face.length,lower+.24,lower+.56,.15,'#c9baa9');
    face.band(0,face.length,eave-.28,eave+.10,.16,unionStone);
    const longWing=i===2 || i===110;
    const grand=i===2 || i===58 || i===59 || i===91 || i===93;
    if (face.length<3.4) continue;
    const count=Math.max(1,Math.round(face.length/(grand?7.5:5.3))), spacing=face.length/count;
    for(let bay=0;bay<count;bay++) {
      const x=(bay+.5)*spacing;
      if(grand) {
        const w=spacing*.65;
        if(i===2) {
          // Tall below-grade dining glass, a brick spandrel, then the narrower clerestory beneath dormers.
          const start=x-w/2,end=x+w/2;
          recessedWindow(face,start,end,lower-6.55,lower+3.18,{room:true,cols:3,rows:4,recess:.44,frame:'#838f8d',bar:.08,
            trim:unionStone,trimWidth:.17,reveal:'#ab8f76',sill:'#c8baa1'});
          recessedWindow(face,start,end,lower+5.4,eave-1.65,{room:true,cols:3,rows:2,recess:.35,bar:.075,frame:'#8e9690',
            trim:unionStone,trimWidth:.13,reveal:'#aa8771',sill:'#cebea4'});
          face.band(x-spacing*.50,x-spacing*.50+.68,lower-6.6,eave-.18,.58,'#ac775e');
        } else {
          unionCurtain(face,x-w/2,x+w/2,lower+.85,eave-1.65,true);
          face.band(x-spacing*.49,x-spacing*.49+.34,lower+.62,eave+.09,.24,unionStone);
        }
      } else {
        for (let floor=0;floor<3;floor++) {
          const y=lower+1+floor*4.16, w=Math.min(2.0,spacing*.55);
          unionCurtain(face,x-w/2,x+w/2,y,y+2.5);
        }
        if (longWing && bay%3===1) {
          face.band(x-spacing*.48,x-spacing*.48+.51,lower+.59,eave-.18,.39,'#b78c73');
        }
      }
      // The road beneath the pedestrian bridge exposes one more storey of the wing.
      if(i===18 || i===88 || i===93) {
        const w=spacing*.65;
        unionCurtain(face,x-w/2,x+w/2,lower-6.55,lower-.55,true);
      }
    }
  }
  // East dining wing follows Phillip Fulmer Way. Its gabled end faces the pedestrian bridge.
  const left=ring[113], right=ring[118], tip=facade(batch,left,right,cw);
  const project=(point,d)=>[point[0]+tip.nx*d,point[1]+tip.nz*d];
  const south=facade(batch,project(left,1.03),project(right,1.03),cw);
  const gableStart=[(left[0]+right[0])/2,(left[1]+right[1])/2];
  gabledRoof(batch,gableStart,[154.1,-280.9],south.length-.6,eave+.05,5.7);
  const roadFace=facade(batch,ring[2],ring[3],cw);
  for(const fraction of [.20,.48,.77]) {
    const x=roadFace.length*fraction, half=2.85;
    glazing(roadFace,x-half,x+half,eave+.16,eave+2.16,-1.27,{cols:3,bar:.11,frame:'#8e8475',tint:'#4b5354'});
    roadFace.band(x-half-.12,x+half+.12,eave+2.16,eave+2.40,-1.04,'#837469',-1.55);
    for(const side of [-1,1]){
      const end=x+side*half;
      batch.tri('roofs',roadFace.point(end,eave+.12,-1.2),roadFace.point(end,eave+2.29,-1.2),roadFace.point(end,eave+2.28,-4.7),'#76675f');
    }
    batch.quad('roofs',roadFace.point(x-half,eave+2.35,-1.04),roadFace.point(x+half,eave+2.35,-1.04),
      roadFace.point(x+half,eave+2.34,-4.7),roadFace.point(x-half,eave+2.34,-4.7),'#776a62');
  }
  // Brick and limestone stair pavilion at the south entrance above the street.
  const end=south.length;
  south.brick('unionMasonry',0,end,lower+.08,eave);
  south.wall(0,end,lower+.08,lower+4.16,.03,'structure',unionStone);
  // Setback behind a pair of real stone jambs, with a projecting lintel and door pulls.
  for(const x of [end*.36,end*.65]) south.band(x-.13,x+.13,lower+.16,lower+4.10,.33,unionStone,-.06);
  doubleDoor(south,end*.37,end*.64,lower+.19,lower+3.74,.035);
  south.band(end*.32,end*.70,lower+3.78,lower+4.13,.95,unionStone,-.08);
  for(const x of [end*.16,end*.43,end*.7]) {
    unionCurtain(south,x,x+end*.12,lower+5.1,lower+7.64);
    unionCurtain(south,x,x+end*.12,lower+9.0,lower+11.7);
  }
  unionGable(batch,south,end*.35,end*.70,eave-.6,eave+2.95,.12);
  // The second-phase main stage roof and the slot-window stair towers cap the northern block.
  gabledRoof(batch,[55.4,-314.7],[115.1,-342.0],24.3,eave+.1,4.15);
  circleDriveEntry(batch);
  unionTower(batch,[113.0,-365.8],[.905,-.425],55.65,eave-.02);
  unionTower(batch,[132.0,-314.0],[.905,-.425],eave+.03);
}

export function renderLibraryUnion(THREE,batch,building,bottom) {
  if(building.id!=='w155024530'&&building.id!=='w681635821') return false;
  const model={quad:batch.quad,tri:batch.tri,finishWalls:[]};
  if(building.id==='w155024530') renderHodges(THREE,model,building.ring,bottom);
  else renderUnion(THREE,model,building.ring,bottom);
  for(const finish of model.finishWalls) finish();
  return true;
}
