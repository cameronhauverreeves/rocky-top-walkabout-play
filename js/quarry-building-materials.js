// Repeating, original surface patterns keep mortar, clapboards and shingles legible
// at walking distance. The property photographs are references for the geometry.
export function quarryBuildingMaterials(T) {
  function map(w,h,draw,repeat=true) {
    const canvas=document.createElement('canvas'); canvas.width=w;canvas.height=h;
    const ctx=canvas.getContext('2d');draw(ctx,w,h);
    const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
    if(repeat)texture.wrapS=texture.wrapT=T.RepeatWrapping;
    texture.anisotropy=4;return texture;
  }
  function masonry(ctx) {
    ctx.fillStyle='#ceb9ae';ctx.fillRect(0,0,256,128);
    const tones=['#e8cec0','#dcb7a7','#d7ad9d','#e8c6b5','#e5bfab','#d0a899','#deb9ac'];
    for(let row=0;row<8;row++)for(let col=-1;col<=6;col++){
      const x=col*42.6667+(row%2)*21.3333;
      ctx.fillStyle=tones[(col+8+row*7+(row%3)*(col+2))%tones.length];
      ctx.fillRect(x+.9,row*16+.8,41,14.5);
    }
  }
  function siding(ctx) {
    ctx.fillStyle='#f5eedc';ctx.fillRect(0,0,32,128);
    for(let i=0;i<8;i++){
      ctx.fillStyle='#e6ddc9';ctx.fillRect(0,i*16+11,32,3);
      ctx.fillStyle='#c8bda8';ctx.fillRect(0,i*16+14,32,2);
      ctx.fillStyle='#fff7e6';ctx.fillRect(0,i*16,32,1);
    }
  }
  function shingles(ctx) {
    ctx.fillStyle='#9c9b95';ctx.fillRect(0,0,256,128);
    const shades=['#d6d0bd','#cccabc','#d3cfbf','#c4c2b6','#c5bfae','#d2cbb9'];
    for(let row=0;row<8;row++)for(let col=-1;col<=7;col++){
      ctx.fillStyle=shades[(row*3+col+7+(row%3)*(col+3))%6];
      ctx.fillRect(col*37+row%2*18.5,row*16,36,15);
    }
  }
  function window(ctx,w,h){
    ctx.fillStyle='#deded2';ctx.fillRect(0,0,w,h);
    const x=8,y=8,ww=w-16,hh=h-17;
    const g=ctx.createLinearGradient(0,y,w,h);g.addColorStop(0,'#90a9ac');g.addColorStop(.50,'#657981');g.addColorStop(1,'#40575a');
    ctx.fillStyle=g;ctx.fillRect(x,y,ww,hh);
    ctx.fillStyle='rgba(230,219,188,.33)';ctx.fillRect(x,y,ww,h*.23);
    for(let k=y+3;k<h*.25;k+=5) {ctx.fillStyle='rgba(74,75,66,.32)';ctx.fillRect(x,k,ww,1.2);}
    ctx.fillStyle='#d9dad1';ctx.fillRect(w*.5-1.7,y,3.4,hh);
    ctx.fillRect(x,h*.3,ww,2);ctx.fillRect(x,h*.53,ww,5);ctx.fillRect(x,h*.77,ww,2);
    ctx.fillStyle='#f1ecdc';ctx.fillRect(0,h-6,w,6);
  }
  const lam=(texture)=>new T.MeshLambertMaterial({map:texture||null,vertexColors:true,side:T.DoubleSide});
  return {brick:lam(map(256,128,masonry)),side:lam(map(32,128,siding)),roof:lam(map(256,128,shingles)),
    sash:lam(map(128,196,window,false)),solid:lam(),tread:lam(),metal:lam()};
}
