import {printPostcard} from './postcard.js';

// Souvenirs stay tied to a short, human-readable hint, even between districts.
export const treasures=[
  ['Commons boost strip',-790.9,407.8],
  ['Robinson courtyard',-494.2,254.1],
  ['Andy Holt near TRECS',-364.3,278.3],
  ['Inside HPER',-253.3,231.2],
  ['Outside Hodges',28,-62],
  ['University Seal',80.35,-104.68],
  ['Student Union plaza',119.59,-272.65],
  ['Pedestrian bridge',251.39,-275.28,36.78],
  ['The Hill steps',334.75,-486.39],
  ['Gate 21',305.12,-163.95],
  ['Neyland sideline',400.78,-128.62],
  ['Circle Park',243.3,78.91],
  ['River overlook',862.5,-308.32],
  ['The Strip',-360,-212.29],
  ['Agriculture campus',-895.44,258.98],
  ['Quarry clubhouse',23,-12,null,true],
  ['Building 1 breezeway',43.61,34,null,true],
  ['Cherokee Trail entrance',-32,-242,null,true],
];
const key='rocky-top-walkabout:student:v1';
const outfits=[
  ['Buckskin',0,['#b77c42','#cc985a','#c48c4e','#666849','#496261']],
  ['Big Orange',300,['#ff7109','#ff9125','#fff6df','#fff1d2','#fff4cd']],
  ['Smokey Gray',1600,['#29373c','#46525a','#ff9228','#2d3940','#ff9b29']],
  ['River club',3500,['#197c86','#4db1ab','#f5eacd','#203d4b','#ff8721']],
  ['Honor roll',7000,['#f7eabc','#ffbd51','#774127','#1d3537','#673a2a']],
];
const paints=[
  ['Tennessee',0,['#ff8827','#ffb55a']],
  ['Glacier',1,['#52c6f0','#ebfdf8']],
  ['Cherry',5,['#ff3548','#fda598']],
  ['Night ride',10,['#af83ff','#75ffbd']],
  ['Solid gold',18,['#ffc619','#fff7b0']],
];
const badges={hound:'Hound whisperer',bus:'Transit scholar',cornhole:'Tailgate regular',uprights:'Through the uprights',
  rooftop:'McClung skyline',lounge:'After hours',chain:'Boost collector',drift:'Sideways honors',wheelie:'One wheel wonder',stairs:'Stair specialist'};
const numeric=['points','distance','speed','air','crashes','combo'];
export function readStudent(storage){
  let raw;
  try{raw=JSON.parse(storage?.getItem(key));}catch{}
  const data={};
  for(const field of numeric)data[field]=Number.isFinite(raw?.[field])?Math.max(0,raw[field]):0;
  data.tokens=treasures.map((_,i)=>i).filter(i=>Array.isArray(raw?.tokens)&&raw.tokens.includes(i));
  data.badges=Object.keys(badges).filter(k=>Array.isArray(raw?.badges)&&raw.badges.includes(k));
  data.outfit=Number.isInteger(raw?.outfit)&&outfits[raw.outfit]?.[1]<=data.points?Number(raw.outfit):0;
  data.paint=Number.isInteger(raw?.paint)&&paints[raw.paint]?.[1]<=data.tokens.length?Number(raw.paint):0;
  return data;
}
function recolor(T,model,defaults) {
  const colors=defaults.map(c=>new T.Color(c)), parts=[];
  model.traverse(mesh=>{
    const attr=mesh.geometry?.attributes?.color;
    if(!attr)return;
    const keys=new Int8Array(attr.count).fill(-1);
    const c=new T.Color();
    for(let i=0;i<attr.count;i++){
      c.fromBufferAttribute(attr,i);
      keys[i]=colors.findIndex(p=>Math.abs(p.r-c.r)+Math.abs(p.g-c.g)+Math.abs(p.b-c.b)<.001);
    }
    parts.push({attr,keys});
  });
  return shades=>{
    const next=shades.map(c=>new T.Color(c));
    for(const {attr,keys} of parts) {
      for(let i=0;i<keys.length;i++)if(keys[i]>=0) {
        const {r,g,b}=next[keys[i]];attr.setXYZ(i,r,g,b);
      }
      attr.needsUpdate=true;
    }
  };
}

// Bevelled varsity letter with a floating ring and a contact shadow.
function addLetters(T,scene,campus,quarry,found){
  const shape=new T.Shape();
  for(const [i,[x,y]] of [[-.38,.33],[.38,.33],[.38,.105],[.29,.105],[.255,.18],[.103,.18],
    [.103,-.25],[.19,-.28],[.19,-.36],[-.19,-.36],[-.19,-.28],[-.103,-.25],[-.103,.18],[-.255,.18],[-.29,.105],[-.38,.105]].entries()){
    if(i===0)shape.moveTo(x,y);else shape.lineTo(x,y);
  }
  const letter=new T.ExtrudeGeometry(shape,{depth:.064,bevelThickness:.026,bevelSize:.022,bevelSegments:2});
  const face=new T.MeshBasicMaterial({color:0xffdc62,toneMapped:false});
  const edge=new T.MeshLambertMaterial({color:0xe57c18});
  const hoop=new T.TorusGeometry(.56,.016,5,42);
  const shadow=new T.CircleGeometry(.34,20);
  const shade=new T.MeshBasicMaterial({color:0x322713,transparent:true,opacity:.28,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
  const letters=[];
  for(const [id,[label,x,z,y,offCampus]] of treasures.entries()){
    if(!!offCampus!==quarry||found.includes(id))continue;
    const floor=campus.surfaceHeight(x,z,y??undefined);
    const root=new T.Group(),coin=new T.Group(),drop=new T.Mesh(shadow,shade);
    root.name='Golden T · '+label;root.position.set(x,floor+.063,z);
    drop.rotation.x=-Math.PI/2;coin.add(new T.Mesh(letter,[face,edge]),new T.Mesh(hoop,face));
    root.add(coin,drop);root.visible=false;scene.add(root);
    letters.push({id,root,coin,x,z,floor});
  }
  return letters;
}
const fmt=n=>Math.round(n).toLocaleString('en-US');
export function createStudentCard(T,scene,campus,traveler,{atQuarry,storage,game,challenges,announce,award,showPanel,renderFrame}){
  const data=readStudent(storage),letters=addLetters(T,scene,campus,atQuarry,data.tokens);
  const dress=recolor(T,traveler.avatar,outfits[0][2]),spray=recolor(T,traveler.scooterModel,paints[0][2]);
  const get=id=>document.getElementById(id),dialog=get('student-card');
  let time=0,lastSave=0,dirty=false;
  const persist=()=>{if(!dirty)return;try{storage?.setItem(key,JSON.stringify(data));dirty=false;}catch{}};
  const count=()=>get('score-total').textContent=data.points<10000?fmt(data.points):(data.points/1000).toFixed(1)+'k';
  count(); dress(outfits[data.outfit][2]);spray(paints[data.paint][2]);
  function score(e){
    const old=data.points;
    data.points+=e.points;
    data.combo=Math.max(data.combo,e.combo||0);
    data.air=Math.max(data.air,e.airTime||0);
    if(badges[e.kind]&&!data.badges.includes(e.kind))data.badges.push(e.kind);
    dirty=true;count();persist();
    const gear=outfits.find(([,need])=>old<need&&need<=data.points);
    if(gear)announce('New outfit · '+gear[0]+' · Open ★');
  }
  function update(dt,viewer,before,enabled,still){
    time+=dt;
    if(enabled){
      const step=Math.hypot(viewer.x-before.x,viewer.z-before.z,viewer.y-before.y);
      if(step>0 && step<9 && step<=dt*100+.45){
        data.distance+=step;dirty=true;
        data.speed=Math.max(data.speed,Math.abs(viewer.speed)*2.23694);
      }
      if(time-lastSave>8){persist();lastSave=time;}
    }
    for(const item of letters){
      if(item.done)continue;
      const {x,z,floor,root,coin,id}=item;
      const d=(x-viewer.x)**2+(z-viewer.z)**2;
      root.visible=d<105**2;
      if(!root.visible)continue;
      coin.position.y=1.02+(still?0:.11*Math.sin(time*3+id));
      coin.rotation.y=still?viewer.yaw:time*1.8+id;
      if(enabled&&d<2.25**2&&Math.abs(viewer.y-floor)<2.6){
        item.done=true;root.visible=false;
        data.tokens.push(id);
        const n=data.tokens.length;
        award({id:'token',label:'Golden T  '+n+'/'+treasures.length,points:150});
        const paint=paints.find(p=>p[1]===n);
        if(paint)announce('Scooter paint unlocked · '+paint[0]+' · Open ★');
      }
    }
  }
  function refreshLocker(){
    const locker=get('locker');locker.replaceChildren();
    for(const [name,options,value,id,unit,apply] of [
      ['Outfits',outfits,data.points,'outfit','pts',dress],
      ['Scooter paint',paints,data.tokens.length,'paint','golden Ts',spray]]){
      const title=document.createElement('h3');title.textContent=name;
      const row=document.createElement('div');row.className='gear';
      for(const [i,[label,need,colors]] of options.entries()){
        const b=document.createElement('button');b.type='button';b.disabled=value<need;
        b.setAttribute('aria-pressed',String(data[id]===i));
        const c=document.createElement('i'),text=document.createElement('b'),detail=document.createElement('small');
        c.style.background='linear-gradient(145deg,'+colors[0]+' 52%,'+colors[1]+' 52% 74%,'+colors.at(-1)+' 74%)';
        text.textContent=label;
        detail.textContent=b.disabled?fmt(need)+' '+(need===1?'golden T':unit):i===data[id]?'Equipped ✓':'Equip';
        text.append(detail);b.append(c,text);
        b.onclick=()=>{data[id]=i;apply(colors);dirty=true;persist();refreshLocker();locker.querySelectorAll('.gear')[id==='outfit'?0:1].children[i].focus();};
        row.append(b);
      }
      locker.append(title,row);
    }
  }
  const clues={hound:'Pet Pepper on Ped Walkway',bus:'Ride the campus shuttle for 75 m',
    cornhole:'Score at the tailgate',uprights:'Fly between the goalposts',rooftop:'Step outside at McClung',
    lounge:'Look for a lift at McClung',chain:'Link three boost strips',drift:'Hold Drift through a turn',
    wheelie:'Hold Hop while riding',stairs:'Land a jump on the steps'};
  function souvenirs(){
    const area=get('souvenirs');area.replaceChildren();
    for(const [title,items,found,icon] of [
      ['Golden Ts',treasures.map(([label],i)=>[i,label]),data.tokens,'T'],
      ['Campus badges',Object.entries(badges),data.badges,'★']]){
      const heading=document.createElement('h3');heading.textContent=title+' · '+found.length+' / '+items.length;
      const list=document.createElement('ul');
      for(const [k,name] of items){
        const li=document.createElement('li'),b=document.createElement('b');b.textContent=icon;
        if(found.includes(k))li.className='earned';
        const label=document.createElement('span');
        label.textContent=name;
        if(icon==='★' && !found.includes(k)){
          const hint=document.createElement('small');
          hint.textContent=clues[k];
          label.append(hint);
        }
        b.setAttribute('aria-label',found.includes(k)?'Collected':'Missing');li.append(b,label);list.append(li);
      }
      area.append(heading,list);
    }
  }
  function report(){
    const sheet=get('report'),ctx=sheet.getContext('2d');
    const ink='#173835',orange='#ff9127',paper='#fff0cd';
    const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
    const label=(str,x,y,size,color,font='Georgia',align='left')=>{
      ctx.textAlign=align;ctx.fillStyle=color;ctx.font='bold '+size+'px '+font;ctx.fillText(str,x,y);
    };
    rect(0,0,1000,760,paper);
    for(let i=0;i<50;i++)rect(20*i,20*(i%2),20,20,orange);
    label('ROCKY TOP WALKABOUT    /    KNOXVILLE, TN',50,99,26,ink,'monospace');
    label('Davy Crockett',46,194,88,ink);
    label(fmt(data.points)+' PTS',948,189,40,'#ab4717','monospace','right');
    const rows=[
      ['Campus mileage',(data.distance/1609.344).toFixed(2)+' mi'],
      ['Speed reading',fmt(data.speed)+' mph'],
      ['Airtime studies',data.air.toFixed(2)+' s'],
      ['Unscheduled dismounts',fmt(data.crashes)],
      ['Best combo',fmt(data.combo)],
      ['Golden Ts',data.tokens.length+' / '+treasures.length],
      ['Challenges',game.completedCount+' / '+challenges.length],
    ];
    for(const [i,[name,value]] of rows.entries()){
      const y=224+i*58;
      rect(50,y,900,2,'#c9c2a5');label(name,50,y+41,33,ink);label(value,950,y+41,31,ink,'monospace','right');
    }
    const note=data.crashes>=5?'Please stop parking in the shrubs.':data.air>1?'Spends too much time in the air.':
      data.distance>1500?'Knows campus. Still late to class.':'Promising start. Questionable hat.';
    rect(0,650,1000,110,ink);label('RA',48,718,36,orange,'monospace');label(note,126,719,37,paper);
    sheet.setAttribute('aria-label','Davy Crockett, '+data.points+' points. '+rows.map(a=>a.join(' ')).join(', ')+'. '+note);
  }
  function tab(name){
    for(const button of dialog.querySelectorAll('[data-page]')){
      const chosen=button.dataset.page===name;
      get(button.dataset.page).hidden=!chosen;
      button.setAttribute('aria-pressed',String(chosen));
    }
    if(name==='records')report();
    if(name==='postcard'){
      renderFrame();
      printPostcard(get('postcard-print'),get('scene'),get('place-name').textContent);
    }
    if(name==='locker')refreshLocker();
    if(name==='souvenirs')souvenirs();
    dialog.scrollTop=0;
  }
  for(const b of dialog.querySelectorAll('[data-page]'))b.onclick=()=>tab(b.dataset.page);
  get('record-button').onclick=()=>{tab('records');showPanel(dialog);};
  function savePrint(id,name) {
    const a=document.createElement('a');
    a.download='Rocky-Top-'+name+'.png';a.href=get(id).toDataURL();a.click();
  }
  get('share-report').onclick=()=>savePrint('report','report-card');
  get('save-postcard').onclick=()=>savePrint('postcard-print','postcard');
  get('copy-report').onclick=async e=>{
    const b=e.currentTarget,url=document.querySelector('link[rel=canonical]').href;
    const text='I scored '+fmt(data.points)+' points and found '+data.tokens.length+' golden Ts in Rocky Top Walkabout. Beat my score! '+url;
    try{await navigator.clipboard.writeText(text);b.textContent='Copied ✓';setTimeout(()=>b.textContent='Copy score & link',2000);}
    catch{window.prompt('Copy your score',text);}
  };
  return {update,score,persist,crash(){data.crashes++;dirty=true;}};
}
