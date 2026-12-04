import {vehicleParts} from './vehicle-parts.js';

const glass='#4c6a70',windowFrame='#d9d5be',black='#303a38',chrome='#bcc3ad',orange='#ed8137';
function destinationBoard(T,parent){
  if(typeof document==='undefined')return;
  const c=document.createElement('canvas');c.width=256;c.height=40;
  const ctx=c.getContext('2d');if(!ctx)return;
  ctx.fillStyle='#232d2b';ctx.fillRect(0,0,256,40);
  ctx.font='bold 28px monospace';ctx.textAlign='center';ctx.fillStyle='#ffc366';ctx.fillText('CAMPUS LOOP',128,30);
  const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;
  const sign=new T.Mesh(new T.PlaneGeometry(2.07,.31),new T.MeshBasicMaterial({map:texture}));
  sign.position.set(0,2.58,4.613);parent.add(sign);
}
function makeCabin(T,body,color){
  // Tapered sedan glasshouse with a raked front windshield and rear window.
  const lower=[[-.87,1.01,1.10],[.87,1.01,1.10],[.87,1.01,-1.32],[-.87,1.01,-1.32]];
  const upper=[[-.69,1.54,.57],[.69,1.54,.57],[.70,1.54,-.88],[-.70,1.54,-.88]];
  const geometry=new T.BufferGeometry(),triangles=[];
  for(let i=0;i<4;i++){
    const j=(i+1)%4;triangles.push(...lower[i],...upper[j],...upper[i],...lower[i],...lower[j],...upper[j]);
    body.rod(lower[i],upper[i],.037,color);
  }
  geometry.setAttribute('position',new T.Float32BufferAttribute(triangles,3));geometry.computeVertexNormals();
  body.append(geometry,[0,0,0],[1,1,1],glass);geometry.dispose();
  for(const side of [-1,1])body.rod([side*.87,1.04,-.26],[side*.70,1.51,-.26],.036,black);
  body.box([0,1.545,-.16],[1.43,.06,1.54],color);
}
export function trafficModel(T,kit,kind,color){
  const model=new T.Group(),roll=new T.Group();model.add(roll);
  const body=kit.assembly(roll,'Coachwork'),bumper=kind==='bus'?4.6:kind==='cart'?1.53:2.2;
  const width=kind==='bus'?2.45:kind==='cart'?1.38:1.8;
  const tireRadius=kind==='bus'?.47:kind==='cart'?.27:.32;
  const truck=kind==='bus',cart=kind==='cart';
  const box=body.box;
  for(const side of [-1,1])for(const end of [-1,1]){
    const y=tireRadius,z=end*(bumper-(truck?1.5:cart?.59:.76));
    body.rod([side*(width/2-.23),y,z],[side*(width/2+.013),y,z],y,black);
    body.rod([side*(width/2+.014),y,z],[side*(width/2+.036),y,z],y*.56,chrome);
  }
  box([0,.33,0],[width*.76,.19,bumper*1.91],black);
  let door,ladder;
  if(truck){
    box([0,.48,0],[width,.20,9.2],'#e6d6ab');box([0,2.75,0],[width,.24,9.22],windowFrame);
    box([0,2.97,-.5],[1.64,.24,4.42],'#bdbdaa');
    box([0,.94,-.78],[width,1.0,7.64],orange);
    box([0,1.39,-.78],[width+.012,.12,7.64],windowFrame);
    box([.99,1.50,0],[.36,2.15,9.16],windowFrame);
    box([0,1.05,4.46],[width,1.0,.26],orange);
    box([0,1.99,4.56],[2.25,1.03,.083],glass);
    box([0,1.99,4.606],[.055,1.03,.013],black);
    box([0,2.58,4.59],[2.10,.33,.04],black);
    box([0,1.62,-4.49],[width,2.06,.24],orange);
    box([0,2.09,-4.625],[1.94,.82,.045],glass);
    for(const side of [-1,1])for(let j=0;j<(side===1?8:7);j++){
      const z=-3.98+j*1.04;
      box([side*1.205,2.10,z],[.066,.97,.97],glass);
      box([side*1.205,2.10,z+.5],[.067,1.07,.066],windowFrame);
      box([side*1.228,1.12,z],[.015,.20,.52],'#ffecd2');
      box([side*1.228,.92,z+.51],[.015,.20,.52],'#ffecd2');
    }
    // Recessed front entrance and folding glass leaves on the curb side.
    box([-.06,1.40,3.68],[.14,1.68,1.49],black);
    box([-.56,.74,3.66],[.95,.22,1.48],'#868e82');
    door=kit.assembly(roll,'Sliding front door',[-1.213,1.61,3.68]);
    door.box([0,0,0],[.06,2.00,1.09],black);
    for(const z of [-.26,.26])door.box([-.035,.20,z],[.02,1.37,.44],glass);
    door.finish();destinationBoard(T,roll);
  }else if(cart){
    box([0,.52,0],[1.36,.32,3.04],orange);
    box([0,.81,1.12],[1.34,.42,.75],orange);
    box([0,1.19,.12],[1.18,.14,.63],black);box([0,1.40,-.13],[1.12,.55,.10],black);
    for(const side of [-.61,.61]){
      body.rod([side,.84,1.0],[side,1.94,.71],.034,black);
      body.rod([side,.82,-.36],[side,1.94,-.35],.033,black);
      box([side,.93,-.96],[.09,.42,1.13],'#748277');
    }
    box([0,1.96,.21],[1.43,.09,1.43],windowFrame);box([0,.93,-1.47],[1.34,.42,.09],'#748277');
    body.ball([-.25,1.61,.04],[.13,.17,.13],'#94664a');
    box([-.25,1.32,-.01],[.36,.42,.26],orange);
    ladder=kit.assembly(roll,'Ladder on the service rack',[0,2.055,-.15]);
    for(const x of [-.22,.22])ladder.box([x,0,0],[.045,.073,2.93],chrome);
    for(let i=0;i<9;i++)ladder.box([0,0,-1.31+i*.32],[.45,.044,.045],chrome);
    ladder.finish();
  }else{
    box([0,.66,0],[width,.56,4.18],color);
    box([0,.86,1.33],[1.78,.20,1.66],color);box([0,.9,-1.73],[1.76,.21,.82],color);
    makeCabin(T,body,color);
    box([0,.73,2.099],[.85,.23,.029],black);
    for(const y of [.68,.75,.82])box([0,y,2.119],[.80,.015,.014],chrome);
    box([0,.57,2.114],[.29,.133,.018],'#d7cbb2');
    for(const x of [-.41,.35]){
      body.rod([x-.21,1.054,1.068],[x+.16,1.086,1.044],.011,black);
      body.rod([x-.03,1.029,1.102],[x,1.070,1.055],.009,black);
    }
    for(const side of [-1,1]){
      box([side*.95,1.13,.71],[.22,.12,.20],color);
      for(const z of [-.73,.25])box([side*.906,.91,z],[.023,.04,.16],chrome);
    }
  }
  box([0,truck?.55:cart?.43:.48,bumper-.03],[width*.98,.12,.12],chrome);
  box([0,truck?.55:cart?.43:.48,-bumper+.03],[width*.98,.12,.12],black);
  const lampY=truck?.92:cart?.8:.77,lampX=width*.37;
  const brakes=kit.assembly(roll,'Brake lights');
  for(const s of [-1,1]){
    box([s*lampX,lampY,bumper],[width*.19,.13,.036],'#fff1c5');
    box([s*lampX,lampY,-bumper],[width*.19,.14,.038],'#932e2b');
    brakes.box([s*lampX,lampY,-bumper-.027],[width*.18,.119,.022],'#ff6851');
  }
  brakes.finish();body.finish();
  return {model,roll,brakes:brakes.pivot,door:door?.pivot,ladder:ladder?.pivot,halfLength:bumper,halfWidth:width*.5};
}
