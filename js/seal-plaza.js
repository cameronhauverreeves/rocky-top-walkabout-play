// Johnson–Ward Mall at the Hodges end, looking southwest from Volunteer Blvd.
// UT's Traditions & History photograph records the pots, tree walk and paver field.
// The gray cut-stone engraving was reconstructed from the February 2024 UT
// trustees' ERS meeting book, page 33. Its relief and granite are separate plates.
import { inkRandom } from './printed-surfaces.js';

export const sealCenter = [76.55, -101.30];
const [centerX, centerZ] = sealCenter;
const forwardX=-.7443,forwardZ=.66785;
const radius=2.12,collar=2.44,edge=7.18;
const position=(across,along)=>[
  centerX+forwardX*along-forwardZ*across,
  centerZ+forwardZ*along+forwardX*across,
];
const angle=i=>i*2*Math.PI/96;

function plazaMaterials(T) {
  const loader=new T.TextureLoader();
  const stone=loader.load('./assets/ut-seal-stone.webp');
  const carving=loader.load('./assets/ut-seal-carving.png');
  stone.colorSpace=T.SRGBColorSpace;
  stone.anisotropy=carving.anisotropy=8;
  const sealStone=new T.MeshStandardMaterial({
    map:stone,bumpMap:carving,bumpScale:.0035,roughness:.83,vertexColors:true,
  });
  const canvas=document.createElement('canvas');
  canvas.width=256;canvas.height=512;
  const c=canvas.getContext('2d');
  c.fillStyle='#ac4e21';c.fillRect(0,0,128,512);
  c.fillStyle='#27484c';c.fillRect(128,0,128,512);
  for(const x of [0,128]){
    c.fillStyle=x?'#60807b':'#c76a2c';c.fillRect(x+7,10,4,492);
    c.fillStyle='#fff2cf';c.textAlign='center';c.font='bold 60px Georgia';c.fillText('T',x+65,86);
    c.fillRect(x+30,111,68,3);
    c.save();c.translate(x+68,300);c.rotate(-Math.PI/2);c.font='bold 36px Georgia';
    c.fillText('TENNESSEE',0,12);c.restore();
  }
  const banner=new T.CanvasTexture(canvas);banner.colorSpace=T.SRGBColorSpace;banner.anisotropy=4;
  const sealBanner=new T.MeshLambertMaterial({map:banner,side:T.DoubleSide,vertexColors:true});
  return {sealStone,sealBanner};
}

export function addSealPlaza(T,batch,sticks,terrain,ground,sidewalkHeight,pavement) {
  const random=inkRandom(1794), floors=[], obstacles=[];
  const grade=(x,z)=>Math.max(terrain(x,z)+.15,sidewalkHeight(x,z)??-Infinity,pavement.height(x,z)??-Infinity);
  function point(u,v,lift=0) {
    const distance=Math.hypot(u,v);
    let [x,z]=position(u,v);
    if(lift>0 && distance>edge){
      // Surveyed loop w1352359031 is slightly off-center around the engraving.
      const rim=Math.min(1,(distance-edge)/(10.58-edge));
      x-=.057*rim;z+=.39*rim;
      const merge=Math.max(0,Math.min(1,(distance-9.65)/.93));
      const exterior=Math.max(ground(x,z)??terrain(x,z),sidewalkHeight(x,z)??-Infinity,pavement.height(x,z)??-Infinity);
      return [x,grade(x,z)*(1-merge)+exterior*merge+lift,z];
    }
    return [x,grade(x,z)+lift,z];
  }
  const polar=(r,a)=>[r*Math.cos(a),r*Math.sin(a)];
  const bandColors=['#a4a199','#969991','#aaa9a1','#a2a297'];
  const rimColors=['#ddd4be','#d4ceba','#e1d7c0','#dbd1bb'];
  // The center shares vertices with the cream coping and gray-sett field. Use
  // the actual paved grade for every vertex and register the same triangles for riding.
  function face(points,key,color,uv) {
    const verts=points.map(([u,v])=>point(u,v,.022));
    if(verts.length===3)batch.tri(key,...verts,color,uv);
    else batch.quad(key,...verts,color,uv);
    floors.push([verts[0],verts[1],verts[2]]);
    if(verts.length===4)floors.push([verts[0],verts[2],verts[3]]);
  }
  const radii=[0,.55,1.08,1.62,radius,radius+.024,collar,collar+.035,
    3.05,3.65,4.25,4.85,5.45,6.05,6.65,6.93,edge,7.75,8.4,9,9.65,10.12,10.58];
  for(let i=0;i<96;i++)for(let j=1;j<radii.length;j++){
    const outer=radii[j],inner=radii[j-1],a=angle(i),b=angle(i+1);
    const ring=inner?[polar(inner,a),polar(outer,a),polar(outer,b),polar(inner,b)]:
      [[0,0],polar(outer,a),polar(outer,b)];
    if(outer<=radius){
      face(ring,'walls-sealStone','#ffffff',ring.map(([u,v])=>[.5+u/(2*radius),.5+v/(2*radius)]));
    }else if(outer<=collar+.035){
      const collarFace=outer===collar, color=collarFace?rimColors[Math.floor(i/8)%4]:'#74756d';
      face(ring,'aggregate',color,ring.map(([u,v])=>[u,v]));
      if(collarFace&&i%8===0){
        const seam=[polar(inner,a),polar(outer,a),polar(outer,a+.003),polar(inner,a+.003)];
        batch.quad('trim',...seam.map(([u,v])=>point(u,v,.025)), '#958f82');
      }
    }else if(outer===edge){
      face(ring,'structure',bandColors[(i*7+Math.floor(i/5))%4]);
      const joint=[polar(inner,a),polar(outer,a),polar(outer,a+.002),polar(inner,a+.002)];
      batch.quad('trim',...joint.map(([u,v])=>point(u,v,.025)),'#777a73');
    }else if(outer>edge){
      face(ring,'concrete','#c4c3b9',ring.map(([u,v])=>[u/2.8,v/2.8]));
    }else{
      face(ring,'pavers','#8a9190',ring.map(([u,v])=>[u/1.92,v/2.32]));
    }
  }
  // Profile of the shallow aggregate tubs across the mall entrance. Keep the
  // wide center-side aisle and the two mapped approaches free for the cyclist.
  function turned(x,z,y,profile,n) {
    for(let i=0;i<n;i++){
      const a=i*Math.PI*2/n,b=(i+1)*Math.PI*2/n;
      const p=(r,h,t)=>[x+r*Math.cos(t),y+h,z+r*Math.sin(t)];
      for(let j=1;j<profile.length;j++){
        const [r0,h0]=profile[j-1],[r1,h1,color]=profile[j];
        batch.quad('structure',p(r0,h0,a),p(r1,h1,a),p(r1,h1,b),p(r0,h0,b),color);
      }
    }
  }
  for(const across of [-4.65,-2.25,.3,5.55]){
    const [x,y,z]=point(across,13.35);
    turned(x,z,y,[[.43,-.06],[.43,.055,'#7c7667'],[.57,.12,'#b3a78f'],
      [.59,.59,'#c0b397'],[.59,.63,'#cec3ab'],[.52,.63,'#e0d3b5'],
      [.52,.55,'#a29982'],[0,.55,'#5c4d3f']],24);
    obstacles.push([x,z,.59,y+.63]);
    for(let i=0;i<80;i++){
      const k=i*2.39996,r=.46*Math.sqrt((i+.5)/80),dx=Math.cos(k),dz=Math.sin(k);
      const px=x+r*dx,pz=z+r*dz,h=.12+random()*.16;
      const dir=k+random()*1.2-.6,ux=Math.cos(dir),uz=Math.sin(dir);
      const a=[px-.026*uz,y+.56,pz+.026*ux],b=[px+.026*uz,y+.56,pz-.026*ux];
      const fold=[px+ux*.085,y+.56+h*.72,pz+uz*.085];
      const tip=[px+ux*.18,y+.56+h,pz+uz*.18];
      batch.tri('structure',a,fold,tip,'#7c884f');batch.tri('structure',fold,b,tip,'#5d6b3e');
      if(i%7===0){
        const blossom=[fold[0],tip[1]+.025,fold[2]];
        for(let j=0;j<5;j++){
          const phi=j*2*Math.PI/5,k2=phi+.8;
          batch.tri('structure',blossom,[blossom[0]+.056*Math.cos(phi),blossom[1]+.021,blossom[2]+.056*Math.sin(phi)],
            [blossom[0]+.045*Math.cos(k2),blossom[1]+.015,blossom[2]+.045*Math.sin(k2)],i%3?'#d8ab44':'#bc752d');
        }
      }
    }
  }
  // Paired lanterns and UT banners frame the long view, keeping stonework and
  // the space around it clear. Posts stand in the margins outside the paved lanes.
  for(const [across,along,orange] of [[-6.8,17,true],[7.1,22,false],[-6.6,43,false],[7.5,49,true]]){
    const [x,y,z]=point(across,along);
    turned(x,z,y,[[.22,-.09],[.22,.11,'#343d39'],[.16,.16,'#55605a'],[.115,.64,'#3a4542'],
      [.077,.75,'#515955'],[.069,4.37,'#353f40'],[.17,4.43,'#59615b'],[.135,4.54,'#3a403d'],
      [.22,4.82,'#ebe1c1'],[.15,5.02,'#f1e8cc'],[.075,5.06,'#49504c'],[0,5.18,'#3d4442']],14);
    obstacles.push([x,z,.16,y+5.18]);
    const toward=across<0?1:-1;
    for(const h of [2.30,3.91]){
      const [px,pz]=position(across+.84*toward,along);
      sticks.push([[x,y+h,z],[px,y+h,pz],.027,'#515955']);
    }
    const bottom=(d,h)=>{const [px,pz]=position(across+d*toward,along);return [px,y+h,pz];};
    const left=across<0?.13:.81,right=across<0?.81:.13,half=orange?0:.5;
    batch.quad('walls-sealBanner',bottom(left,2.31),bottom(right,2.31),bottom(right,3.9),bottom(left,3.9),'#ffffff',
      [[half+.005,.005],[half+.495,.005],[half+.495,.995],[half+.005,.995]]);
  }
  // Register after geometry creation, so grade queries never read a triangle
  // of the very overlay they are sampling.
  for(const tri of floors)pavement.add(...tri);
  return {
    materials:plazaMaterials(T),
    blocked(x,z,feet=-Infinity){
      if(x<25||x>80||z< -109||z> -52)return false;
      return obstacles.some(([px,pz,r,top])=>feet<top&&(x-px)**2+(z-pz)**2<(r+.1)**2&&
        (!Number.isFinite(feet)||Math.abs(terrain(px,pz)-feet)<2.2));
    },
  };
}
