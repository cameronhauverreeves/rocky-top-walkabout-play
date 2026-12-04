import {flecks,inkRandom,masonryTile,printedTile} from './printed-surfaces.js';

export function pavingMaterial(THREE, surface) {
  const size=256,random=inkRandom(19081);
  const texture=surface==='pavers'?masonryTile(THREE,{columns:8,rows:16,
    palette:['#faf2e0','#edeada','#fff6e5','#eee7d5','#f8eddc'],
    joint:'#c3bba7',edge:'#fff7df'}):printedTile(THREE,size,size,c=>{
    const road=surface==='asphalt';
    // The surveyed walks already carry a sandstone tint in their vertex colours.
    c.fillStyle=road?'#c2d3cf':surface==='aggregate'?'#eee5d3':'#fafbfa';
    c.fillRect(0,0,size,size);
    if(surface==='tactile'){
      // The tiny dark foot and ochre crown retain the dome's direction on ramps.
      for(let y=0;y<size;y+=5)for(let x=0;x<size;x+=5){
        c.fillStyle='#999783';c.fillRect(x+1,y+1,2.7,2.8);
        c.fillStyle='#fff5d8';c.fillRect(x+.6,y+.5,1.7,1.7);
      }
    }else if(surface==='aggregate'){
      flecks(c,random,2200,['#b8b5a2','#d7c9ac','#f5ead1','#c1b699'],1.5);
    }else{
      flecks(c,random,road?1100:720,road?['#b3c2be','#d0dad1','#aebdb7']:['#c1c6bb','#d7d6c9','#e8e9dd'],road?1.15:1.42);
      if(surface==='concrete'){
        // Fleeting cuts in the stock break the large flat planes at walking scale.
        for(let i=0;i<22;i++){
          const x=random()*size,y=random()*size,w=2+random()*4;
          c.fillStyle=i%4===0?'#aeb6ae':'#c7cfc5';
          c.beginPath();c.moveTo(x,y);c.lineTo(x+w,y-.38*w);
          c.lineTo(x+w*.63,y+.22*w);c.lineTo(x-1,y+.1*w);c.fill();
        }
        // Expansion joint and its narrow paper-coloured lip, at the surveyed scale.
        c.fillStyle='#b6bcb1';c.fillRect(0,0,size,1.15);c.fillRect(0,0,1.15,size);
        c.fillStyle='#fffff6';c.fillRect(1.3,1.3,size,.95);c.fillRect(1.3,1.3,.95,size);
        c.fillStyle='#c7cab9';c.fillRect(0,112,2.1,17);c.fillRect(145,0,21,1.8);
      }
    }
  });
  return new THREE.MeshLambertMaterial({map:texture,vertexColors:true,side:THREE.DoubleSide,
    polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-1});
}
