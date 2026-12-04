import {flecks,inkRandom,masonryTile,printedTile} from './printed-surfaces.js';

// Neutral plates preserve each building's original brick, siding and trim colours.
export function exteriorMaterials(THREE) {
  const brick=masonryTile(THREE,{columns:10,rows:16,palette:['#faf1e2','#f1e7d7','#eee3ce','#fff7e8','#eee3d5'],
    joint:'#d9cbb7',edge:'#fff8e4'});
  const stone=masonryTile(THREE,{columns:4,rows:6,stone:true,palette:['#fcf3de','#f1e8d4','#f7edd8','#e8dfcd'],
    joint:'#c7c4b7',edge:'#fff8e8'});
  const maps={Brick:brick,Stone:stone};
  for(const kind of ['Metal','Siding','Concrete']){
    const random=inkRandom(23091);
    maps[kind]=printedTile(THREE,256,128,ctx=>{
      ctx.fillStyle=kind==='Metal'?'#eaf0ec':'#f8f1dd';ctx.fillRect(0,0,256,128);
      if(kind==='Metal'){
        for(let x=0;x<256;x+=16){
          ctx.fillStyle='#c8d1c9';ctx.fillRect(x,0,1.3,128);
          ctx.fillStyle='#f6f3df';ctx.fillRect(x+1.7,0,1.5,128);
        }
      }else if(kind==='Siding'){
        for(let y=0;y<128;y+=16){
          ctx.fillStyle='#d0ccbc';ctx.fillRect(0,y,256,1.4);
          ctx.fillStyle='#fff7e5';ctx.fillRect(0,y+2,256,1.4);
        }
      }
      flecks(ctx,random,180,['rgba(109,104,77,.16)','rgba(255,250,227,.27)']);
    });
  }
  return Object.fromEntries(Object.entries(maps).map(([kind,map])=>['exterior'+kind,
    new THREE.MeshLambertMaterial({map,side:THREE.DoubleSide,vertexColors:true})]));
}

// One transparent lettering atlas serves the signs on many different streets.
export function makeExteriorSigns(THREE,batch) {
  const canvas=document.createElement('canvas');
  canvas.width=2048;canvas.height=1024;
  const ctx=canvas.getContext('2d'),labels=new Map();
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
  texture.anisotropy=4;
  const material=new THREE.MeshLambertMaterial({map:texture,alphaTest:.32,side:THREE.DoubleSide,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
  function add(f,center,width,y,height,depth,text){
    if(!text||!f||width<=0||height<=0)return;
    if(!labels.has(text)){
      const i=labels.size;if(i>=128)return;
      const x=(i%8)*256,y0=Math.floor(i/8)*64;
      ctx.fillStyle='#fff9e8';ctx.font='bold 44px Arial, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillText(text,x+128,y0+32,244);
      labels.set(text,[[x/2048,1-(y0+64)/1024],[(x+256)/2048,1-y0/1024]]);
      texture.needsUpdate=true;
    }
    const [[u0,v0],[u1,v1]]=labels.get(text),forward=f.dx*f.nz-f.dz*f.nx>0;
    const l=forward?u0:u1,r=forward?u1:u0;
    batch.quad('walls-exteriorLettering',f.point(center-width/2,y,depth),f.point(center+width/2,y,depth),
      f.point(center+width/2,y+height,depth),f.point(center-width/2,y+height,depth),'#ffffff',[[l,v0],[r,v0],[r,v1],[l,v1]]);
  }
  return {add,materials:{exteriorLettering:material}};
}
