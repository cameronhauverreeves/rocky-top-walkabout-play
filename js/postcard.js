// Print the actual paused view, before the browser composites the HUD.
// The paper adapts to the orientation, including portrait phone cameras.
export function printPostcard(sheet,scene,place) {
  const portrait=scene.width<scene.height;
  const width=portrait?960:1520,margin=width/40;
  const height=Math.round(Math.min(1750,width*scene.height/scene.width));
  const band=portrait?198:206;
  sheet.width=width+2*margin;
  sheet.height=height+band+margin;
  const ctx=sheet.getContext('2d');
  const paper='#ffedc7',ink='#183b38',orange='#f68028';
  ctx.fillStyle=paper;
  ctx.fillRect(0,0,sheet.width,sheet.height);
  const crop=height*scene.width/width;
  ctx.drawImage(scene,0,(scene.height-crop)/2,scene.width,crop,margin,margin,width,height);
  const x=margin+15,base=height+margin;
  ctx.fillStyle=ink;
  ctx.fillRect(margin,base,width,6);
  ctx.font='bold 29px monospace';ctx.fillText('GREETINGS  FROM',x,base+55);
  ctx.font='italic bold 91px Georgia,serif';
  ctx.fillText(place,x,base+150,width-(portrait?219:515));
  const right=width+margin-10;
  if(!portrait){
    ctx.fillStyle=ink;ctx.textAlign='right';
    ctx.font='bold 37px Georgia,serif';
    ctx.fillText('Rocky Top Walkabout',right,base+77);
    ctx.font='bold 26px monospace';
    ctx.fillText('KNOXVILLE, TENNESSEE',right,base+126);
  }
  // Perforated two-ink stamp on portrait prints, a checker stripe on landscape.
  if(portrait) {
    ctx.save();
    ctx.translate(right-80,base+98);ctx.rotate(.074);
    ctx.fillStyle=orange;ctx.fillRect(-80,-75,160,150);
    ctx.strokeStyle=paper;ctx.lineWidth=4;ctx.strokeRect(-71,-66,142,132);
    ctx.fillStyle=paper;ctx.textAlign='center';
    ctx.font='bold 36px Georgia,serif';ctx.fillText('ROCKY',0,-14,123);
    ctx.font='italic bold 44px Georgia,serif';ctx.fillText('TOP',0,29);
    ctx.font='bold 16px monospace';ctx.fillText('KNOXVILLE  TN',0,52);ctx.restore();
  }else{
    ctx.fillStyle=orange;
    for(let i=0;i<20;i++)ctx.fillRect(right-19*(i+1),base+139+19*(i%2),19,19);
  }
  sheet.setAttribute('aria-label','Greetings from '+place+' in Rocky Top Walkabout');
}
