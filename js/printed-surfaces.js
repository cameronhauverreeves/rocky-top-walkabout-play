// Small repeatable ink plates. The canvas is drawn once; mipmaps merge the
// little marks into single areas of colour as the rider moves away.
export function inkRandom(seed) {
  return () => ((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}

export function printedTile(THREE,width,height,draw) {
  const tile=document.createElement('canvas');
  tile.width=width;tile.height=height;
  draw(tile.getContext('2d'));
  const map=new THREE.CanvasTexture(tile);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.colorSpace=THREE.SRGBColorSpace;
  map.anisotropy=4;
  return map;
}

export function flecks(ctx,random,count,palette,scale=1) {
  const {width,height}=ctx.canvas;
  for(let i=0;i<count;i++){
    const x=random()*width,y=random()*height;
    const length=(.3+random()**2*2.9)*scale,rise=(.45+random()*.75)*scale;
    ctx.fillStyle=palette[i%palette.length];
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+length,y-rise*.35);
    ctx.lineTo(x+length*.66,y+rise*.65);ctx.lineTo(x-length*.15,y+rise);
    ctx.closePath();ctx.fill();
  }
}

// Some courses have a continuous joint. Between those, only a few pieces of
// the joint catch light; a faraway wall reads as one body of ink.
export function masonryTile(T,{columns=8,rows=12,palette,joint,edge,seed=715,stone=false}) {
  const size=256,random=inkRandom(seed),w=size/columns,h=size/rows;
  return printedTile(T,size,size,ctx=>{
    ctx.fillStyle=palette[0];ctx.fillRect(0,0,size,size);
    for(let r=0;r<rows;r++)for(let c=0;c<columns;c++){
      const x=(c+(r%2)*.5)*w,y=r*h;
      const tint=palette[Math.floor(random()*palette.length)];
      const lip=random(),cut=random(),seam=(stone?.8:1.15)+random()*.6;
      // Duplicate the piece that wraps, including its little glint or gap.
      for(let off=(x+w>size?-size:0);off<=0;off+=size){
        const left=x+off;
        ctx.fillStyle=tint;ctx.fillRect(left,y,w+.2,h+.2);
        ctx.fillStyle=joint;
        ctx.fillRect(left,y,w,seam*.50);
        if(cut>.24)ctx.fillRect(left+w-.72,y+h*.08,stone?.85:1,h*(.41+cut*.49));
        if(lip>.35){
          ctx.fillStyle=edge;
          const start=left+w*(.02+.25*cut);
          ctx.beginPath();ctx.moveTo(start,y+seam*.52);
          ctx.lineTo(start+w*(.33+.39*lip),y+seam*.52);
          ctx.lineTo(start+w*(.23+.28*lip),y+seam*(stone?1.65:1.23));
          ctx.lineTo(start,y+seam*1.08);ctx.fill();
        }
        if(stone && cut>.68){
          ctx.fillStyle=edge;
          ctx.beginPath();ctx.moveTo(left+w*.24,y+h*.69);ctx.lineTo(left+w*.67,y+h*.63);
          ctx.lineTo(left+w*.48,y+h*.69);ctx.closePath();ctx.fill();
        }
      }
    }
    flecks(ctx,random,450,['rgba(255,234,177,.20)','rgba(28,48,49,.12)']);
  });
}
