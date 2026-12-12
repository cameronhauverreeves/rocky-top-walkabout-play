// World x is east and z is south. Trees, buildings and sky share the same
// southwesterly October sunlight across the campus and Quarry Trail.
export const campusSun = [-180, 106, 93];
export const campusHorizon = '#c4c7b3';

// An original panoramic ink plate. Like a painted cyclorama, its clouds stay
// fixed in compass direction as the player walks or turns; mipmaps keep the
// small breaks in the ink steady on a phone.
function printSky(sky) {
  const ctx=sky.getContext('2d');
  const air=ctx.createLinearGradient(0,100,0,523);
  air.addColorStop(0,'#365f74');
  air.addColorStop(.64,'#528696');
  air.addColorStop(.88,'#90aaab');
  air.addColorStop(1,campusHorizon);
  ctx.fillStyle=air; ctx.fillRect(0,0,sky.width,sky.height);

  // Match the sun's printed position to the lamp casting the shadows.
  const [east,height,south]=campusSun;
  const bearing=Math.atan2(south,-east);
  const elevation=Math.atan2(height,Math.hypot(east,south));
  const sx=sky.width*((bearing/(2*Math.PI)+1)%1), sy=sky.height*(.5-elevation/Math.PI);
  for (const seam of [-sky.width,0,sky.width]) {
    ctx.save(); ctx.translate(sx+seam,sy); ctx.scale(1/Math.cos(elevation),1);
    const halo=ctx.createRadialGradient(0,0,7,0,0,310);
    halo.addColorStop(0,'rgba(242,182,113,.43)');
    halo.addColorStop(.26,'rgba(242,182,113,.19)');
    halo.addColorStop(1,'rgba(242,182,113,0)');
    ctx.fillStyle=halo; ctx.fillRect(-320,-320,640,640);
    ctx.fillStyle='#f2ce91';
    ctx.beginPath();ctx.arc(0,0,7.2,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#fff0c9';ctx.beginPath();ctx.arc(0,0,5.8,0,Math.PI*2);ctx.fill();
    ctx.restore();
  }

  let seed=872531;
  function random(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;}
  // Each bank has its own arrangement of billows and a narrow, wind-sheared
  // base. Their coordinates are on a 360-degree sky, with the horizon at 512.
  const contours=[
    // A cumulus head with scalloped shoulders and a low tail blowing right.
    'M0 1 L8 0 Q12 -2 15 -1.5 Q16 -4.5 19 -3.9 C19 -8 23 -11 26 -9.5 Q29 -16.4 33.8 -14.8 C35 -20 39 -23.1 42.3 -21.2 Q46.5 -23.6 49 -19.4 Q52 -20.6 54 -17.8 C57 -19 60 -16.4 60.6 -13.9 Q65 -15 67.4 -10.4 Q71 -12 73 -8.1 Q77 -8.8 79 -5.8 L82 -5.9 Q85 -4.1 85.4 -3 L94 -1.6 L90 -.8 L100 .6 L87 .9 L91 1.7 L70 .8 L55 2.0 L48 1 L29 1.4 L32 .5 L17 1.3 Z',
    // A longer bank: two unequal towers separated by a small notch.
    'M0 .9 L10 -.3 L14 -1.5 Q18 -1.5 20 -4.2 Q23 -5.8 24.7 -4.9 C25 -10 28.2 -12.9 31.2 -12 Q33 -14.5 35.1 -13.4 C36.2 -17.8 40 -19.3 42.8 -17.2 Q45.6 -18.4 47.6 -15.3 Q50 -14.6 50.5 -11.6 Q53 -12 54.4 -10.4 C56 -15.9 58.5 -17.2 61 -16.4 Q64 -17.7 66 -14.6 Q67.8 -13.4 68.7 -11.4 Q72 -12.3 74 -8.0 Q78.4 -8.7 80 -5.8 Q83 -6.1 86 -3.2 L93 -2 L89 -.8 L100 .5 L93 1.2 L78 .2 L81 1.4 L52 1.0 L39 2.1 L27 1.3 L19 1.5 L21 .7 Z',
    // A ragged leading edge feeding a broad, sunlit mass.
    'M0 .6 L9 -.9 L15 -.7 Q18 -3.9 21 -3.5 Q23 -6.8 26.3 -6.5 Q27 -9.8 29.5 -10.3 Q30.8 -13.9 34.4 -13.5 Q35 -17.2 38.1 -17.4 C39 -21.6 41.8 -23.5 45.3 -22.4 Q49 -24.5 52 -20.2 Q55.4 -20.2 56 -17.4 Q60.4 -18.4 63 -14.7 Q65.6 -14.8 67 -12.2 C70 -12.5 71.8 -10.8 73.5 -8.1 Q76.7 -9.5 79 -6.6 Q82 -6.6 84.5 -4.8 L88 -4.1 L90.7 -2 L97 -1.4 L92.2 -.5 L100 .4 L80.3 .6 L82 1.6 L66 1.2 L58 2.4 L43 1.3 L28 1.8 L32 .6 L16.1 1.0 Z'
  ].map(contour=>new Path2D(contour));
  function cloud(x,y,width,height,count,far) {
    const contour=contours[(count+Math.floor(x/82))%contours.length],flip=(Math.floor(x/67)%5===1);
    ctx.save();
    ctx.translate(x+(flip?width:0),y);
    ctx.scale((flip?-1:1)*width/100,height/25);
    ctx.fillStyle=far?'#d9d3b8':'#f2dfb5';
    ctx.fill(contour);
    if(!far){
      // Broken strokes beneath the sunlit face separate its overlapping layers.
      ctx.save();ctx.clip(contour);ctx.fillStyle='#c3c8b3';
      ctx.fill(new Path2D('M3 1 Q18 .0 21 -1.8 Q25 -1.6 29 -1.2 L42 -2.0 Q37 -.9 35 -.8 L47 -.2 L23 .7 Z M67 -.4 Q72 -2.6 75 -3 Q80 -3.6 84 -1.5 L94 -.8 L79 -.9 Z'));
      ctx.restore();
      ctx.fillStyle='#d9d3b8';
      ctx.fill(new Path2D('M73 2.7 Q78 1.9 82 2.15 L93 2.95 L87 3.0 Z M15 2 Q18.4 1.4 21 1.55 L25 1.8 L19 2.2 Z'));
    }
    ctx.restore();
  }
  // Broad areas of uninterrupted blue sit between the high cumulus and low haze.
  const banks=[
    [24,432,139,31,7],[183,375,104,22,6],[279,479,111,9,7],
    [339,397,158,27,8],[516,454,71,12,6],[647,376,143,36,7],
    [785,476,142,11,7],[903,434,106,23,7],[1025,350,132,28,8],
    [1168,473,167,15,8],[1338,413,223,38,9],[1510,467,114,12,6],
    [1657,375,140,32,8],[1770,451,184,21,7],[1960,473,71,9,5],
  ];
  for(const [x,y,w,h,n] of banks) {
    cloud(x,y+8,w,h*(y<430 ? .58 : .87),n,y>455);
  }
  // Thin, uneven streaks catch the warm light on the western side of the sky.
  for(const [x,y,width] of [[72,340,63],[201,329,92],[298,372,47],[1886,365,86],[1940,388,61]]) {
    ctx.save();ctx.translate(x,y);ctx.scale(width/100,.72);
    ctx.fillStyle='#ddc4a0';ctx.fill(new Path2D('M0 1 Q20 1 37 -1 L62 -.7 L72 -2.8 L100 -3 L88 -1.5 L64 .4 L20 2 Z'));
    ctx.restore();
  }

  // A fixed grain tile is printed over the color plates only once at load.
  const block=document.createElement('canvas');block.width=256;block.height=256;
  const brush=block.getContext('2d');
  for(let i=0;i<6500;i++){
    const light=random()>.25;
    brush.fillStyle=light?'rgba(251,229,175,.060)':'rgba(28,72,82,.048)';
    const x=random()*256,y=random()*256;
    brush.fillRect(x,y,.35+random()*.77,.35+random()*.66);
  }
  ctx.fillStyle=ctx.createPattern(block,'repeat');ctx.fillRect(0,0,sky.width,529);
}

export function createPosterSky(T) {
  const plate=document.createElement('canvas');
  plate.width=2048;plate.height=1024;
  printSky(plate);
  const ink=new T.CanvasTexture(plate);
  ink.colorSpace=T.SRGBColorSpace;
  ink.wrapS=T.RepeatWrapping;
  const material=new T.MeshBasicMaterial({map:ink,side:T.BackSide,depthWrite:false,fog:false,toneMapped:false});
  material.userData.posterInk=true;
  const sky=new T.Mesh(new T.SphereGeometry(7750,60,30),material);
  sky.name='Smokies travel poster sky';sky.renderOrder=-20;
  return sky;
}
