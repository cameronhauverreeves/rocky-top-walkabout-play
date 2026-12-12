import {walkObstacles} from './walk-obstacles.js';
import {musicEntryBridge} from './music-block-grounds.js';
// Architectural profiles for mapped teaching buildings. Photographs are reference
// material only; the window bays, portals, columns and roof details are geometry.
const classrooms = slug => 'https://classrooms.utk.edu/'+slug+'/';
const historic = 'https://torchbearer.utk.edu/2019/08/10-historic-buildings/';
const facilities = 'https://storymaps.arcgis.com/stories/e29922b1211a4f5ea46a41fdab8b8cf9';
const campusPlan = 'https://fs.utk.edu/wp-content/uploads/2024/07/2023-0310UTK_MP_Full_Report.pdf';
const earlyLearning = 'https://cehhs.utk.edu/elc/about-the-elc/locations/';
const localist = slug => 'https://calendar.utk.edu/'+slug;
const clay = '#925844', darkBrick = '#815142', buff = '#ae8167', limestone = '#d3c7ac';
const grayStone = '#b4aa96', darkGlass = '#414d55', blueGlass = '#587a86';
function profile(family,stories,wall,trim,glass,bays,windows,source,extras={}) {
  return {family,stories,wall,trim,glass,bays,windows,roof:'flat',source,...extras};
}
export const academicProfiles = {
  // The tower and adjoining classroom slab are separate mapped buildings.
  r12930066:profile('modern',3,'#97715e','#aa9d86','#3e4544',6.7,'none',classrooms('humanities'),{entry:[1,.53]}),
  w155024557:profile('tower',12,'#ab775a','#bdb098','#48515a',3,'none',classrooms('mcclung-tower'),{survey:false,height:45.5}),
  w155024516:profile('collegiate',3,'#8e563e',grayStone,'#555953',4.5,'punched',classrooms('alumni-memorial'),{entry:[5,.5]}),
  w155024521:profile('collegiate',4,clay,limestone,darkGlass,4.2,'punched',classrooms('bailey-education-complex'),{entry:[7,.49]}),
  w155024524:profile('collegiate',4,'#9b6550','#ddd2b8','#5a6768',4.75,'punched',classrooms('dougherty'),{entry:[9,.45]}),
  w155024531:profile('collegiate',3,'#8c5043',grayStone,'#516570',5.4,'vertical',localist('james_d_hoskins_library_702'),{entry:[10,.49],feature:'steps'}),
  w155024538:profile('collegiate',4,'#8c5543',limestone,darkGlass,4.15,'punched',classrooms('nielsen'),{entry:[16,.38]}),
  w155024541:profile('collegiate',3,'#94614b','#d0bca2','#677576',4.35,'punched',classrooms('perkins'),{entry:[1,.48]}),
  w155024542:profile('industry',2,'#996149','#a98d73','#504b43',8,'sparse',classrooms('biosystems-engineering'),{feature:'canopy'}),
  w155024547:profile('collegiate',3,'#994e39','#d4c4ad','#675d51',3.15,'punched',historic,{entry:[8,.25],roof:'hip',roofColor:'#68706e'}),
  w155024549:profile('collegiate',4,'#8b5649','#d5c8af','#6a7273',4.35,'punched',classrooms('law'),{entry:[57,.50],feature:'steps'}),
  w155024551:profile('civic',3,'#bd9c66','#e2d8c1','#5b5f58',3.4,'punched','https://alumni.utk.edu/tyson-alumni-center/',{entry:[13,.5],roof:'hip',roofColor:'#98644f'}),
  w155024552:profile('modern',4,'#beb7a1','#ccc5b4','#6f8990',6.2,'ribbon',classrooms('art-and-architecture'),{entry:[11,.97],material:'concrete'}),
  w155024555:profile('modern',3,'#a06548','#ccbea6','#587481',5.2,'ribbon',classrooms('brehm'),{entry:[3,.53]}),
  // Only the eastern end of Morgan Hall lies inside this simulator's map extent.
  w155024561:profile('collegiate',3,'#92503d','#cabca1','#677065',3.25,'punched',classrooms('morgan-hall')),
  w155024567:profile('collegiate',3,'#855341','#cfc3ac','#596760',4.0,'punched',classrooms('jessie-harris'),{entry:[27,.53],feature:'steps'}),
  w155024568:profile('modern',4,'#8e674d','#bbae91','#393e3a',4.8,'sparse',classrooms('communications'),{material:'concrete'}),
  w155024571:profile('collegiate',3,'#905b49','#c9bfa8','#576363',4.0,'punched',classrooms('ferris'),{entry:[14,.46]}),
  w155024575:profile('theatre',2,'#995d49','#a99885','#5d6768',7.4,'sparse',localist('clarence_brown_theatre_984'),{entry:[0,.48]}),
  w155024581:profile('cottage',2,'#8f6f53','#e3ddd0','#687c76',3.7,'punched',earlyLearning,{roof:'gable',feature:'porch'}),
  w155024582:profile('industry',2,'#a7674d','#aaa9a2','#50676c',5.8,'ribbon','https://utrf.tennessee.edu/business-incubator/',{entry:[8,.55]}),
  w155024612:profile('industry',1,'#ae9b85','#aca89e','#677578',6.6,'sparse',campusPlan,{referenceType:'plan',material:'brick'}),
  w155024622:profile('collegiate',4,'#905b47','#c8bfa8','#57616a',4.2,'punched',localist('dabney_hall'),{entry:[31,.61]}),
  w155024623:profile('modern',2,'#965a46','#b7ab96','#536363',5.8,'sparse',localist('frieson_black_cultural_center_999'),{entry:[3,.73]}),
  w155024625:profile('lodge',2,'#9d6b51','#c3b6a1','#626d65',4.35,'punched','https://international.utk.edu/wp-content/uploads/sites/86/2021/04/International-Pre-arrival-Handbook-PDF-April-2021.pdf#page=19',{roof:'hip',feature:'porch'}),
  w155024630:profile('civic',3,'#8e5646','#d6c9b4','#477085',4.5,'punched',classrooms('howard-baker-school'),{entry:[30,.5]}),
  w155024632:profile('modern',4,'#a36954','#c8c6ba','#44565e',4.65,'ribbon',classrooms('plant-biotech'),{feature:'canopy'}),
  w155024634:profile('tower',8,'#ab9779','#beaf96','#25394b',2.5,'none',classrooms('stokely'),{survey:false,height:31.9,material:'concrete'}),
  w155024635:profile('modern',3,'#aa695b','#c0b1a1','#535658',5.3,'sparse',classrooms('blount-hall'),{entry:[55,.58]}),
  w263688357:profile('industry',1,'#a16956','#af9076','#4e564f',7,'sparse',facilities),
  w263691678:profile('modern',2,'#ad816a','#d4d0c3','#556665',5.5,'sparse',facilities,{name:'Fibers and Composites Manufacturing Facility and Engineering Annex',entry:[0,.12],blankFaces:[0,3]}),
  w263691680:profile('industry',2,'#9c7a62','#b9a993','#52605c',4.65,'sparse',campusPlan,{roof:'gable',referenceType:'plan'}),
  w264168213:profile('collegiate',5,'#a56649','#d0c4ab','#526e7e',4.9,'punched',classrooms('min-h-kao'),{entry:[13,.46],roofColor:'#7b8587'}),
  w369292454:profile('curtain',4,'#9ca39c','#b6c0bb','#4d7c85',4.1,'ribbon',classrooms('haslam-music'),{entry:[14,.71]}),
  w489602914:profile('modern',5,'#a36650','#b9b9a8','#4d7183',4.05,'punched',classrooms('tickle'),{entry:[30,.72]}),
  w515682138:profile('collegiate',8,'#a3614f','#ccc3af','#628595',4.4,'punched',classrooms('strong'),{entry:[1,.52]}),
  w736301092:profile('collegiate',3,'#ac6d54','#d9ccaf','#557885',4.2,'punched',classrooms('mossman'),{entry:[15,.5],survey:false,height:14.08}),
  w916518112:profile('collegiate',5,'#9a6455','#ccbea9','#57758a',4.35,'vertical',classrooms('zec'),{entry:[26,.49],survey:false,height:20.8}),
  w962532617:profile('cottage',2,'#bdae93','#a69475','#5b6560',3.4,'punched',historic,{roof:'gable',roofColor:'#867f6e',feature:'porch'}),
  w962532618:profile('cottage',2,'#a5826b','#d2c4ac','#5b655c',3.2,'punched',campusPlan,{roof:'hip',feature:'porch',referenceType:'plan'}),
  w962546891:profile('cottage',2,'#98745a','#d7ccad','#5f6e68',3.6,'punched',earlyLearning,{roof:'gable',feature:'porch',referenceType:'plan'}),
  w962546904:profile('cottage',1,'#a27e63','#c6b89f','#6c7d72',4.65,'punched',earlyLearning,{referenceType:'plan'}),
  w962900055:profile('industry',2,'#a29079','#827c6f','#5b625c',4.1,'sparse',historic,{entry:[4,.53]}),
  w963578273:profile('cottage',2,'#9a8271','#e3ded2','#5e6a6b',3.0,'punched',historic,{roof:'hip',roofColor:'#817d70',feature:'porch'}),
  w1187508627:profile('industry',1,'#b2aa92','#a39a86','#677876',5.2,'ribbon','https://art.utk.edu/about/facilities/ceramics-facilities/',{entry:[4,.55],referenceType:'plan'}),
  w1329395659:profile('modern',4,'#c3c6c0','#b4bab5','#627c83',4.3,'vertical',classrooms('anr'),{entry:[4,.5],survey:false,height:18.4}),
  w1432368561:profile('industry',5,'#a49e91','#a7a69c','#717576',7,'none','https://haslam.utk.edu/news/ut-celebrates-new-business-building-naming-topping-off-ceremony/',{name:'Randy Boyd Hall (under construction)',survey:false,height:21.6,construction:true}),
  w1560212862:profile('theatre',2,'#936047','#66594a','#5b6564',6.8,'sparse','https://sanderspace.com/project/university-of-tennessee-carousel-theatre/',{entry:[0,.60],survey:false,height:9.5}),
};

const metal='#a4aaa2', sash='#555b59', concrete='#b9b29f';
// Silhouette details meet the outer eave, which is often well below a rooftop penthouse.
function eave(ctx,index,t=.5) {
  const row=ctx.envelope?.eaves[index];
  if(!row?.length)return ctx.top;
  const u=Math.max(0,Math.min(1,t))*(row.length-1),i=Math.floor(u);
  return row[i]+(row[Math.min(i+1,row.length-1)]-row[i])*(u-i);
}
function glazing(f,l,r,lo,hi,front,tint,spacing=1.62,rows=1) {
  if(r-l<.2||hi-lo<.2)return;
  f.panel(l,r,lo,hi,front,'walls-campusWindow',tint);
  const n=Math.max(1,Math.round((r-l)/spacing));
  for(let i=0;i<=n;i++){
    const s=l+(r-l)*i/n;
    f.panel(s-.036,s+.036,lo,hi,front+.026,'structure',sash);
  }
  for(let i=1;i<rows;i++){
    const y=lo+(hi-lo)*i/rows;
    f.panel(l,r,y-.042,y+.042,front+.033,'structure',metal);
  }
}
function cap(ctx,ring,y,color) {
  const pts=ring.map(([x,z])=>new ctx.THREE.Vector2(x,z));
  for(const [a,b,c] of ctx.THREE.ShapeUtils.triangulateShape(pts,[])){
    const p=i=>[ring[i][0],y,ring[i][1]];
    ctx.batch.tri('structure',p(a),p(c),p(b),color);
  }
}
function ringAround(x,z,radius,count=16) {
  return Array.from({length:count},(_,i)=>[x+radius*Math.cos(i*2*Math.PI/count),z+radius*Math.sin(i*2*Math.PI/count)]);
}
function drum(ctx,x,z,r,lo,hi,color,taper=1,segments=16,material='structure') {
  const bottom=ringAround(x,z,r,segments),top=ringAround(x,z,r*taper,segments);
  for(let i=0;i<segments;i++){
    const j=(i+1)%segments;
    ctx.batch.quad(material,[bottom[i][0],lo,bottom[i][1]],[bottom[j][0],lo,bottom[j][1]],[top[j][0],hi,top[j][1]],[top[i][0],hi,top[i][1]],color);
  }
  if(taper>0)cap(ctx,top,hi,color);
}
function column(ctx,f,s,d,lo,hi,r,color) {
  const [x,,z]=f.point(s,lo,d);
  drum(ctx,x,z,r*1.38,lo,lo+.23,color,1,8);
  drum(ctx,x,z,r,lo+.23,hi-.28,color,.85,8);
  drum(ctx,x,z,r*1.37,hi-.28,hi,color,1,8);
}
function gable(ctx,f,c,w,lo,rise,d,color,back=0) {
  const p=(u,y,o)=>f.point(c+u,lo+y,o);
  ctx.batch.tri('structure',p(-w/2,0,d),p(w/2,0,d),p(0,rise,d),color);
  for(const dir of [-1,1])ctx.batch.quad('roofs',p(w/2*dir,0,d),p(0,rise,d),p(0,rise,back),p(w/2*dir,0,back),color);
}
function arch(ctx,f,c,y,w,h,stone,pointed=true,faceDepth=.42) {
  const r=w/2, spring=h-r*(pointed?Math.SQRT2:1),jamb=Math.min(.44,w*.094),dark='#41433f';
  const head=(t,grow=0)=>{
    const x=t*(r+grow);
    // Two circular arcs meet at a point in the Gothic variant.
    const dy=pointed ? Math.sqrt(Math.max(0,(r+grow)**2*2.25-(Math.abs(x)+(r+grow)*.5)**2)) : Math.sqrt(Math.max(0,(r+grow)**2-x*x));
    return f.point(c+x,y+spring+dy,faceDepth);
  };
  f.panel(c-r,c+r,y,y+spring,.28,'walls-campusWindow',dark);
  for(const side of [-1,1]){
    const x=c+side*(r+jamb/2);
    f.band(x-jamb/2,x+jamb/2,y,y+spring,faceDepth+.12,stone,.09);
  }
  for(let i=0;i<12;i++){
    const a=-1+i/6,b=a+1/6,pa=head(a),pb=head(b);
    ctx.batch.tri('walls-campusWindow',f.point(c,y+spring,faceDepth-.035),pa,pb,dark);
    ctx.batch.quad('structure',pa,pb,head(b,jamb),head(a,jamb),stone);
  }
  const bar=Math.min(2.2,spring*.76);
  f.band(c-.05,c+.05,y,y+spring,faceDepth+.01,metal,.27);
  f.band(c-r,c+r,y+bar-.045,y+bar+.045,faceDepth+.01,metal,.27);
  for(const x of [c-.15,c+.15])f.band(x-.032,x+.032,y+.82,y+1.20,faceDepth+.13,'#bca684',.27);
}
function entryStone(ctx,width,height,archTop=false) {
  const f=ctx.entry.face, c=ctx.entry.fraction*f.length, y=ctx.entry.ground+ctx.entryRise;
  const r=Math.min(f.length*.45,width/2);
  if(r<1)return;
  for(const side of [-1,1]){
    const s=c+side*r;
    f.band(s-.37,s+.37,y-.15,y+height,.55,ctx.profile.trim,.03);
    f.band(s-.44,s+.44,y+.05,y+.52,.68,ctx.profile.trim,.03);
  }
  f.band(c-r-.46,c+r+.46,y+height-.42,y+height+.12,.53,ctx.profile.trim,.02);
  if(archTop)arch(ctx,f,c,y+.05,r*1.57,height-.46,ctx.profile.trim);
  else glazing(f,c-r+.40,c+r-.4,y+.10,y+height-.48,.24,ctx.profile.glass,1.33,2);
}
function humanities(ctx) {
  const {base,profile}=ctx;
  for(const [i,f] of ctx.faces.entries()){
    const top=eave(ctx,i);
    if(!f||f.length<3)continue;
    const n=Math.max(2,Math.round(f.length/6.65)), bay=f.length/n;
    f.band(0,f.length,top-.75,top+.10,.29,profile.trim);
    for(let k=0;k<n;k++){
      const c=(k+.5)*bay;
      for(const side of [-1,1]){
        const x=c+side*.54;
        glazing(f,x-.45,x+.45,base+.74,top-.78,.085,profile.glass,2,3);
      }
      f.band(c-.10,c+.10,base+.32,top-.74,.34,profile.trim);
    }
    f.band(0,f.length,base+.10,base+.68,.16,'#958d78');
  }
  // The short glazed connector runs from the northeast long wall to the tower.
  const a=[78.05,6.9],b=[82.95,.40],dx=b[0]-a[0],dz=b[1]-a[1];
  const l=Math.hypot(dx,dz),ang=-Math.atan2(dz,dx),x=(a[0]+b[0])/2,z=(a[1]+b[1])/2;
  ctx.box(x,base+6.68,z,l+2,3.85,4.65,ang,'#5e6970');
  for(const level of [4.74,8.66])ctx.box(x,base+level,z,l+2.25,.27,4.86,ang,concrete);
  for(let i=0;i<=5;i++)ctx.box(a[0]+dx*i/5,base+6.68,a[1]+dz*i/5,.115,3.8,4.73,ang,metal);
}
export const towerRoof={};
function mcclung(ctx) {
  const {base,top,profile:p}=ctx;
  for(const i of [0,5,10,15]){
    const f=ctx.faces[i],l=1.36,r=f.length-1.36;
    for(let k=0;k<12;k++){
      const y=base+.18+(top-base-.76)*k/12,story=(top-base-.76)/12;
      glazing(f,l,r,y+.26,y+story-1.05,.11,p.glass,1.83,2);
      f.band(l-.15,r+.15,y+story-1.08,y+story+.08,.33,k%3===0?'#c4b69e':'#b7aa91');
    }
    for(const c of [l-.23,r+.23])f.band(c-.25,c+.25,base+.12,top+.12,.55,p.trim);
    f.band(l-.76,r+.76,top-.44,top+.20,.68,p.trim);
  }
  const {x,z,ux,uz}=ctx.frame;
  Object.assign(towerRoof,{x,y:top+2,z});
  ctx.box(x,top+.91,z,11.54,1.80,12.1,-Math.atan2(uz,ux),'#a9987e');
  ctx.box(x,top+1.86,z,12.2,.28,12.7,-Math.atan2(uz,ux),'#c0b29b');
}
function stokely(ctx) {
  const {base,top}=ctx;
  for(const f of ctx.faces){
    if(!f||f.length<.06)continue;
    for(let row=0;row<8;row++){
      const pitch=(top-base)/8,y=base+row*pitch;
      glazing(f,0,f.length,y+.25,y+pitch-.99,.12,'#26344a',1.55);
      f.panel(0,f.length,y+pitch-1.02,y+pitch-.92,.17,'structure','#6c6558');
      f.panel(0,f.length,y+pitch-.92,y+pitch+.17,.16,'structure','#ad997b');
    }
  }
}
function arts(ctx) {
  const {base,faces}=ctx;
  for(const i of [6,7,8,11,16,17,20,21]){
    const f=faces[i],top=eave(ctx,i);
    for(let row=1;row<=4;row++){
      const y=base+(top-base)*row/4;
      f.band(0,f.length,y-.48,y+.08,row===4?.77:.60,'#c0baa6');
    }
  }
  const top=eave(ctx,11),f=faces[11], [x,,z]=f.point(f.length*.12,base,-.36), r=3.01;
  drum(ctx,x,z,r,base,top-.40,'#66838a',1,20,'walls-campusWindow');
  for(let i=0;i<20;i++){
    const a=i*2*Math.PI/20;
    ctx.box(x+Math.cos(a)*r,(base+top)/2,z+Math.sin(a)*r,.085,top-base,.09,0,'#d3d3c6');
  }
  for(let i=1;i<=8;i++){
    const y=base+(top-base-.30)*i/8;
    drum(ctx,x,z,r+.075,y-.10,y+.02,'#c0c6b9',1,20);
  }
}
function communications(ctx) {
  const {faces}=ctx;
  for(const [i,f] of faces.entries()){
    if(!f||f.length<.27)continue;
    const top=eave(ctx,i),lo=top-3.23;
    f.panel(0,f.length,lo,top-.27,.11,'walls-campusWindow','#414440');
    f.band(0,f.length,lo-.46,lo+.02,.77,concrete);
    f.band(0,f.length,top-.43,top+.13,.81,'#c4b99d');
    const n=Math.max(1,Math.round(f.length/.98));
    for(let k=0;k<n;k++){
      const s=(k+.5)*f.length/n;
      f.band(s-.11,s+.11,lo+.02,top-.43,.70,'#b7ad92',.12);
    }
  }
}
function baker(ctx) {
  const {faces,base}=ctx;
  for(let i=26;i<=33;i++){
    const f=faces[i],top=eave(ctx,i);
    glazing(f,0,f.length,base+.37,top-1.2,.20,'#4d7787',2.4,3);
    f.band(0,f.length,base+3.66,base+3.98,.76,limestone);
    f.band(0,f.length,top-1.18,top-.65,.69,limestone);
    f.band(0,f.length,top-.24,top+.13,.80,limestone);
    if(i%2===0)column(ctx,f,0,.79,base+.20,top-1.06,.31,'#d5cbb8');
  }
}
function southCollege(ctx) {
  const f=ctx.faces[8];
  for(const fraction of [.24,.75]){
    const c=f.length*fraction,[x,,z]=f.point(c,0,1), y=ctx.groundHeight(x,z)+.07,roofY=y+3.47;
    f.band(c-2.39,c+2.39,roofY-.27,roofY,2.72,'#decfb1',-.08);
    gable(ctx,f,c,5.06,roofY,.91,2.84,'#777b71',-.22);
    for(const s of [c-1.93,c+1.93])column(ctx,f,s,2.19,y,roofY-.27,.17,'#dfd2b7');
  }
  for(const [i,face] of ctx.faces.entries()){
    if(!face||face.length<6)continue;
    const top=eave(ctx,i);
    face.band(0,face.length,top-.16,top+.08,.35,'#bfa37a');
    const n=Math.round(face.length/1.74);
    for(let j=0;j<n;j++){
      const c=(j+.5)*face.length/n;
      face.band(c-.105,c+.105,top-.48,top-.13,.27,'#b99a70');
    }
  }
}
function tyson(ctx) {
  const f=ctx.faces[13],c=f.length*.50,w=11.1,lo=ctx.entry.ground+.04,y=lo+7.84;
  for(const t of [-.42,-.24,.24,.42])column(ctx,f,c+w*t,2.86,lo,y-.54,.38,'#e5decb');
  f.band(c-w*.51,c+w*.51,y-.60,y,3.56,'#dfd7c4',-.10);
  gable(ctx,f,c,w*1.08,y,2.05,3.72,'#eee7d7',-.37);
  gable(ctx,f,c,w*.88,y+.20,1.45,3.75,'#c7baa2',3.72);
}
function alumni(ctx) {
  const f=ctx.faces[5],w=f.length,lo=ctx.entry.ground;
  // Five independently framed entrances below the leaded, three-light hall windows.
  f.panel(.08,w-.08,lo-.20,lo+6.34,.202,'walls-unionMasonry','#b7977b');
  for(let j=0;j<5;j++){
    const c=(j+.5)*w/5;
    arch(ctx,f,c,lo+.025,2.47,4.07,'#bead8d');
    f.band(c-1.57,c+1.57,lo+7.50,lo+10.23,.29,'#c5b99e');
    for(let k=-1;k<=1;k++){
      const x=c+k*.91;
      glazing(f,x-.37,x+.37,lo+7.63,lo+9.59,.35,'#464c4c',1,2);
      arch(ctx,f,x,lo+9.44,.73,.72,'#bdae94',true,.38);
    }
    f.band(c-1.71,c+1.71,lo+7.36,lo+7.56,.5,grayStone);
  }
  for(const s of [.32,w-.32]){
    f.band(s-.34,s+.34,lo-.10,ctx.top+.47,.76,grayStone);
    f.band(s-.43,s+.43,ctx.top+.45,ctx.top+.66,.89,limestone);
  }
}
function hoskins(ctx) {
  const f=ctx.faces[10],w=f.length,c=w*.5,y=ctx.entry.ground+ctx.entryRise,top=eave(ctx,10);
  arch(ctx,f,c,y+.06,3.00,4.95,limestone);
  for(const t of [-1,0,1]){
    const x=c+1.26*t;
    glazing(f,x-.46,x+.46,y+5.56,y+9.17,.37,'#53626a',1,3);
    arch(ctx,f,x,y+9.14,.94,.98,limestone);
  }
  for(const t of [-1,1]){
    const s=c+t*w*.44;
    f.band(s-.36,s+.36,y,top+.59,.93,'#a69479');
    f.band(s-.22,s+.22,top+.58,top+1.16,.82,'#beae92');
  }
  f.band(0,w,top-.28,top+.18,.54,limestone);
  gable(ctx,f,c,w*.84,top+.10,1.01,.44,'#b5a48a',-.16);
}
function music(ctx) {
  const {base}=ctx;
  for(const i of [2,11,14,34,39]){
    const f=ctx.faces[i],top=eave(ctx,i);
    for(let k=1;k<4;k++){
      const y=base+(top-base)*k/4;
      f.band(0,f.length,y-.33,y+.08,.75,'#7c958b');
    }
    f.band(0,f.length,top-.58,top+.10,.88,'#7f9387');
  }
  const f=ctx.faces[14],c=ctx.entry.fraction*f.length,y=ctx.entry.ground;
  f.band(c-5.55,c+5.55,y+3.39,y+3.99,3.13,'#739287',-.2);
  ctx.sign?.(f,c,10.28,y+3.43,.50,3.15,'NATALIE L. HASLAM MUSIC CENTER');
  for(const offset of [-4.71,4.71]){
    const [x,,z]=f.point(c+offset,y,2.29);
    ctx.box(x,y+1.69,z,.83,3.43,.83,-Math.atan2(f.dz,f.dx),'#ad8067');
  }
  // Faces 14 and 15 share the jamb at the parking footbridge. Set each
  // glazed leaf and transom at deck level above the loading drive.
  for(const [face,left,right] of [[f,f.length-1.64,f.length],[ctx.faces[15],0,1.64]]){
    const floor=musicEntryBridge.floor;
    glazing(face,left,right,floor+.03,floor+2.82,.83,'#405e68',1.65,1);
    for(const jamb of [left+.045,right-.045])
      face.panel(jamb-.045,jamb+.045,floor+.03,floor+2.82,.87,'structure','#b6c3bc');
    face.panel(left,right,floor+2.17,floor+2.23,.87,'structure','#b6c3bc');
    const handle=face===f?right-.17:left+.17;
    face.panel(handle-.028,handle+.028,floor+.82,floor+1.27,.92,'structure','#ced1be');
    face.panel(left,right,floor+.03,floor+.22,.87,'structure','#879994');
    face.band(left,right,floor+2.82,floor+2.99,1.22,'#849995',.70);
  }
}
function minKao(ctx) {
  const {base}=ctx,top=eave(ctx,13),f=ctx.faces[13],c=f.length*.46;
  glazing(f,c-4.75,c+4.75,base+.35,top-1.39,.23,'#446372',1.52,5);
  for(let i=1;i<5;i++){
    const y=base+(top-base)*i/5;
    f.band(c-5.02,c+5.02,y-.22,y+.10,.46,'#a9b4b2');
  }
  for(const side of [-1,1])f.band(c+side*5-.18,c+side*5+.18,base+.05,top+.40,.50,'#b8bcac');
  gable(ctx,f,c,11,top-.14,2.54,.34,ctx.profile.wall,-1.16);
  const q=ctx.faces[19], [x,,z]=q.point(q.length*.55,base,-1.86);
  drum(ctx,x,z,2.92,base,top+.59,'#a4aaaa',1,16);
  for(let i=1;i<=5;i++){
    const y=base+(top-base)*i/5;
    drum(ctx,x,z,2.96,y-1.13,y-.58,'#637781',1,16);
  }
}
function tickle(ctx) {
  const f=ctx.faces[30],c=f.length*.72,y=ctx.entry.ground,h=Math.max(8,eave(ctx,30,.72)-y-.76);
  glazing(f,c-4.92,c+4.92,y+.11,y+h,.23,'#547380',1.48,5);
  for(let i=0;i<9;i++){
    const y0=y+h-2.35+i*.26;
    f.band(c-5.02,c+5.02,y0,y0+.075,.58,'#a1a9a2',.24);
  }
  f.band(c-5.46,c+5.46,y+3.51,y+4.35,.89,'#424a4b',.12);
  ctx.sign?.(f,c,5.27,y+3.94,.34,.91,'JOHN D. TICKLE');
  ctx.sign?.(f,c,8.28,y+3.55,.36,.91,'ENGINEERING BUILDING');
  for(const t of [-1,1]){
    const s=c+t*4.84;
    f.band(s-.36,s+.36,y+.02,y+3.56,.88,'#a36c54',.19);
    f.band(s-.49,s+.49,y+3.31,y+3.57,1.01,limestone,.15);
  }
}
function checker(f,c,width,y,size,stone,brick) {
  const n=Math.max(4,Math.round(width/size)),unit=width/n;
  for(let row=0;row<2;row++)for(let k=0;k<n;k++){
    const a=c-width/2+k*unit;
    f.panel(a,a+unit,y+row*unit,y+(row+1)*unit,.69,'structure',(k+row)%2?brick:stone);
  }
}
function zeanah(ctx) {
  const f=ctx.faces[26],c=f.length*.49,y=ctx.entry.ground,h=ctx.top-y;
  const stone='#d3c7ae',w=9.08;
  for(const s of [-1,1])f.band(c+s*w/2-.48,c+s*w/2+.48,y+.01,ctx.top+.13,.57,stone);
  glazing(f,c-w*.41,c+w*.41,y+5.4,ctx.top-.58,.31,'#6893a4',1.62,3);
  arch(ctx,f,c,y+.005,6.14,4.84,stone,false,.59);
  checker(f,c,7.92,y+4.82,.40,stone,'#98634f');
  f.band(c-w*.56,c+w*.56,ctx.top-.32,ctx.top+.18,.67,stone);
  for(const k of [1,2])f.band(c-w*.42,c+w*.42,y+5.36+(h-5.68)*k/3,y+5.65+(h-5.68)*k/3,.46,stone);
}
function innerFaces(ctx,ring) {
  const area=ring.reduce((sum,p,i)=>{const q=ring[(i+1)%ring.length];return sum+p[0]*q[1]-q[0]*p[1];},0);
  return ring.map((a,i)=>{
    const b=ring[(i+1)%ring.length],dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz)||1;
    const nx=(area<0?-dz:dz)/length,nz=(area<0?dx:-dx)/length;
    const point=(s,y,d=0)=>[a[0]+dx*s/length+nx*d,y,a[1]+dz*s/length+nz*d];
    const panel=(l,r,lo,hi,d,key,color)=>ctx.batch.quad(key,point(l,lo,d),point(r,lo,d),point(r,hi,d),point(l,hi,d),color);
    return {length,point,panel};
  });
}
function mossman(ctx) {
  const {base,top,frame,building}=ctx;
  const scale=(su,sv)=>building.ring.map(([x,z])=>{
    const u=((x-frame.x)*frame.ux+(z-frame.z)*frame.uz)*su;
    const v=(-(x-frame.x)*frame.uz+(z-frame.z)*frame.ux)*sv;
    return [frame.x+u*frame.ux-v*frame.uz,frame.z+u*frame.uz+v*frame.ux];
  });
  for(const [su,sv,y,h,rows] of [[.86,.88,top,7.14,2],[.68,.67,top+7.14,4.68,1]]){
    const ring=scale(su,sv);
    for(const f of innerFaces(ctx,ring)){
      f.panel(0,f.length,y-.02,y+h,0,'structure',ctx.profile.wall);
      f.panel(0,f.length,y+h-.33,y+h+.03,.05,'structure',limestone);
      if(f.length<3.1)continue;
      const n=Math.max(1,Math.round(f.length/4.3)),bay=f.length/n;
      for(let i=0;i<n;i++)for(let row=0;row<rows;row++){
        const c=(i+.5)*bay,yl=y+row*h/rows;
        glazing(f,c-bay*.33,c+bay*.33,yl+.63,yl+h/rows-.49,.07,'#627d85',1.37);
      }
    }
    cap(ctx,ring,y+h,'#8d8b80');
  }
  // White limestone arch and checkerboard face on the Cumberland entrance pavilion.
  const f=ctx.faces[15],w=f.length,c=w/2,y=ctx.groundHeight(...ctx.building.ring[15]);
  f.panel(0,w,y-.03,top+7.77,.17,'structure','#d1c9b4');
  for(const side of [-1,1])f.band(c+side*w*.445-.26,c+side*w*.445+.26,y-.03,top+7.85,.61,'#d5cbb4');
  arch(ctx,f,c,y+.08,5.74,7.78,'#d9ceb6',false,.47);
  glazing(f,c-2.54,c+2.54,y+.11,y+4.88,.55,'#587784',1.28,2);
  glazing(f,c-2.75,c+2.75,y+8.05,top-.29,.33,'#688691',1.32,2);
  for(const side of [-1,1]){
    const s=c+side*w*.5;
    ctx.batch.quad('walls-exteriorBrick',f.point(s,top,.15),f.point(s,top,-7.66),f.point(s,top+7.73,-7.66),f.point(s,top+7.73,.15),ctx.profile.wall,[[0,0],[3,0],[3,5],[0,5]]);
    f.band(c+side*w*.40-.07,c+side*w*.40+.07,y+.12,top+7.66,.73,'#b6ae99');
  }
  checker(f,c,w-.70,top+3.90,.77,'#d8cbb2','#ad7b61');
  glazing(f,c-2.92,c+2.92,top-.18,top+3.79,.33,'#657f8b',1.38,2);
  gable(ctx,f,c,w+.43,top+7.71,3.60,.62,ctx.profile.wall,-6.50);
  f.band(c-.28,c+.28,top+8.63,top+9.79,.72,limestone);
}
function strong(ctx) {
  const f=ctx.faces[1],c=f.length*.52,y=ctx.entry.ground;
  const w=Math.min(8.3,f.length*.80);
  for(const s of [-1,1])f.band(c+s*w*.43-.31,c+s*w*.43+.31,y,y+6.47,.76,'#c8bdab');
  arch(ctx,f,c,y+.05,w*.53,4.82,'#cbbda8',true,.69);
  gable(ctx,f,c,w, y+4.50,2.81,.79,'#cdbda7',-.53);
  // The glazed exterior bays rise above the preserved stone entry at Cumberland.
  for(const [i,face] of ctx.faces.entries()){
    if(!face||face.length<19)continue;
    const s=face.length*.51;
    glazing(face,s-1.42,s+1.42,Math.max(ctx.base+7,y+7.47),eave(ctx,i)-.50,.21,'#74a0a7',1.42,5);
  }
}
function bayWindow(ctx,f,c,y,w,h) {
  const d=.84;
  f.band(c-w*.55,c+w*.55,y,y+.37,.93,limestone);
  f.band(c-w*.49,c+w*.49,y+.37,y+h-.26,d,limestone,.03);
  glazing(f,c-w*.41,c+w*.41,y+.55,y+h-.51,d+.035,'#657878',1.03,2);
  f.band(c-w*.56,c+w*.56,y+h-.29,y+h,.99,limestone);
}
function taylorLaw(ctx) {
  const f=ctx.faces[57],c=f.length*.5,y=ctx.entry.ground+ctx.entryRise;
  arch(ctx,f,c,y+.05,2.77,3.81,limestone);
  bayWindow(ctx,f,c,y+4.45,3.43,4.12);
  for(const i of [64,69,71]){
    const q=ctx.faces[i];
    for(const yl of [y+4.10,y+7.85]){
      q.band(0,q.length,yl,yl+2.54,.19,limestone);
      glazing(q,.37,q.length-.37,yl+.18,yl+2.38,.23,'#5e7272',1.34,2);
    }
  }
}
function rawSlab(ctx,ring,y,thickness,color) {
  cap(ctx,ring,y,color);
  for(const f of innerFaces(ctx,ring))f.panel(0,f.length,y-thickness,y,.01,'structure',color);
}
export function replaceAcademicShell(ctx) {
  if(ctx.building.id!=='w1432368561')return false;
  const {ring}=ctx.building;
  const {top,base}=ctx,levels=5,pitch=(top-base)/levels;
  const floors=[base+.16,...Array.from({length:levels},(_,i)=>base+(i+1)*pitch)],columns=walkObstacles();
  floors.forEach((y,i)=>rawSlab(ctx,ring,y,i ? .41 : .34,i?'#a59d8b':'#928d80'));
  // Columns are positioned on the observed footprint rather than a rectangle spanning the cutout.
  for(const f of ctx.faces){
    if(!f||f.length<.4)continue;
    const n=Math.max(1,Math.ceil(f.length/7.31));
    for(let k=0;k<n;k++){
      const [x,,z]=f.point((k+.17)*f.length/n,base,-.70);
      ctx.box(x,(base+top)/2,z,.64,top-base,.66,-Math.atan2(f.dz,f.dx),'#928d83');
      const corners=[[-.39,-.40],[.39,-.40],[.39,.40],[-.39,.40]].map(([u,v])=>[x+u*f.dx-v*f.dz,z+u*f.dz+v*f.dx]);
      columns.solid(corners,base,top);
    }
    for(let k=1;k<=levels;k++){
      const y=base+k*pitch;
      f.panel(0,f.length,y+.36,y+.43,.012,'structure','#b48055');
    }
  }
  ctx.access.addFrame(ctx.building,floors,columns,ctx.groundHeight);
  return true;
}
function theatre(ctx,jenny) {
  const f=ctx.entry.face,c=ctx.entry.fraction*f.length,y=ctx.entry.ground,w=Math.min(17,f.length*.82);
  glazing(f,c-.48*w,c+.48*w,y+.12,y+3.35,.27,jenny?'#566d68':'#515a59',1.52,2);
  f.band(c-w*.56,c+w*.56,y+3.29,y+3.76,jenny?2.23:2.86,jenny?'#777a71':'#a9947d');
  if(jenny){
    const {x,z,ux,uz,w,d}=ctx.frame, yaw=-Math.atan2(uz,ux);
    ctx.box(x-ux*w*.10,ctx.top+1.8,z-uz*w*.10,w*.48,3.60,d*.63,yaw,'#926953');
    ctx.box(x-ux*w*.10,ctx.top+3.65,z-uz*w*.10,w*.48+.35,.19,d*.63+.35,yaw,'#77776b');
    const q=ctx.faces[6];
    glazing(q,2.0,q.length-2,ctx.top-2.15,ctx.top-.53,.21,'#546b69',2.15);
    q.band(0,q.length,ctx.top-.48,ctx.top-.27,.39,'#858779');
  } else {
    for(const s of [c-w*.49,c+w*.49]){
      f.band(s-.24,s+.24,y-.05,y+3.40,2.49,'#ac9784',2.03);
    }
    f.band(c-w*.44,c-w*.25,y+.48,y+2.67,.44,'#433e38');
    // The main entrance faces Humanities plaza. A horizontal marquee sits above the glazed foyer.
    f.band(c-4.68,c+4.68,y+4.76,y+7.24,.31,'#e0d8c4',-.14);
    for(const [i,color] of ['#6e565c','#8a7950','#61716d','#7b5650'].entries()){
      f.panel(c-4.51+i*2.26,c-2.27+i*2.26,y+4.88,y+6.57,.34,'structure',color);
    }
    f.panel(c-4.54,c+4.54,y+6.62,y+7.12,.36,'structure','#4e4a47');
    ctx.sign?.(f,c,8.25,y+6.65,.42,.38,'CLARENCE BROWN THEATRE');
    const x=-17.7,z=48.9,y0=ctx.groundHeight(x,z)+.04;
    drum(ctx,x,z,4.16,y0-.18,y0+.16,'#ada99c',1,28);
    drum(ctx,x,z,3.94,y0+.17,y0+.185,'#668b94',1,28);
    drum(ctx,x,z,2.19,y0+.17,y0+.74,'#545e5d',1,24);
    drum(ctx,x,z,2.28,y0+.74,y0+.83,'#bebba8',1,24);
    drum(ctx,x,z,2.09,y0+.83,y0+.84,'#758b8b',1,24);
  }
}
function agCenter(ctx) {
  const f=ctx.faces[4],c=f.length*.53,y=ctx.entry.ground;
  glazing(f,c-8.10,c+8.10,y+.08,ctx.top-.92,.26,'#798e96',1.79,5);
  f.band(c-8.48,c+8.48,y+3.17,y+3.67,2.73,'#727872');
  for(const side of [-1,1]){
    const s=c+side*7.89;
    f.band(s-.24,s+.24,y-.07,y+3.27,2.26,'#807e72',1.75);
  }
}
function frieson(ctx) {
  const f=ctx.entry.face,c=f.length*ctx.entry.fraction,y=ctx.entry.ground,h=3.62,w=8.55,d=2.99;
  for(let i=0;i<12;i++){
    const a=-1+i/6,b=a+1/6;
    const p=(t,z)=>f.point(c+t*w*.5,y+h+(1-t*t)*.91,z);
    ctx.batch.quad('structure',p(a,.01),p(b,.01),p(b,d),p(a,d),'#acb5b1');
    f.panel(c+a*w*.5,c+b*w*.5,y+h+(1-a*a)*.91-.10,y+h+(1-a*a)*.91,d,'structure','#868f8d');
  }
  for(const offset of [-w*.41,w*.41])column(ctx,f,c+offset,d-.33,y,y+h+.35,.15,metal);
}
function engineeringAnnex(ctx) {
  // Facing the White Avenue corner, the glass-block strips and twin gables turn onto the side street.
  for(const i of [0,3]){
    const f=ctx.faces[i],at=i===0?3.02:f.length-3.02,dir=i===0?1:-1,y=ctx.entry.ground,top=eave(ctx,i);
    f.band(0,f.length,y+3.33,y+3.78,.17,'#d2cdc1');
    for(const [c,w] of [[at,5.45],[at+dir*10.08,5.27],[at+dir*17.12,5.09]]){
      if(c-w/2<0||c+w/2>f.length)continue;
      for(const level of [0,1]){
        if(c===at&&level===0)continue;
        const lo=y+1.17+level*4.61;
        glazing(f,c-w/2,c+w/2,lo,lo+1.93,.17,'#4b625e',.73,4);
      }
    }
    const half=2.86;
    f.band(at-half,at+half,y+.04,y+3.34,.13,'#544f46');
    for(const t of [-1,1])f.band(at+t*half-.22,at+t*half+.22,y+.08,y+3.85,.60,'#d4d1c7');
    f.band(at-half-.28,at+half+.28,y+3.31,y+3.63,.67,'#d8d4ca');
    gable(ctx,f,at,6.15,y+3.6,2.02,.66,'#ddd8cd',-.05);
    gable(ctx,f,at,6.29,top-.16,2.39,.26,ctx.profile.wall,-1.13);
  }
}
const DETAILS={
  r12930066:humanities,w155024557:mcclung,w263691678:engineeringAnnex,w155024516:alumni,w155024531:hoskins,w155024547:southCollege,w155024549:taylorLaw,w155024551:tyson,w155024552:arts,w155024568:communications,w155024575:c=>theatre(c,false),w155024623:frieson,w155024630:baker,w155024634:stokely,w264168213:minKao,w369292454:music,w489602914:tickle,w515682138:strong,w736301092:mossman,w916518112:zeanah,w1329395659:agCenter,w1560212862:c=>theatre(c,true),
  w155024521:c=>{entryStone(c,6.25,6.03);const f=c.entry.face;c.sign?.(f,c.entry.fraction*f.length,5.84,c.entry.ground+5.65,.36,.56,'COLLEGE OF EDUCATION');},w155024524:c=>entryStone(c,4.70,4.74,true),w155024538:c=>entryStone(c,4.38,4.03,true),w155024541:c=>entryStone(c,6.39,5.00,true),w155024555:c=>entryStone(c,6.94,6.49),w155024567:c=>entryStone(c,5.45,5.71,true),w155024571:c=>{entryStone(c,4.18,3.57);bayWindow(c,c.entry.face,c.entry.fraction*c.entry.face.length,c.entry.ground+3.73,3.89,3.73);},w155024622:c=>entryStone(c,4.45,5.03,true),w155024582:c=>entryStone(c,5.60,4.79),
};
export function addAcademicDetails(ctx) {
  DETAILS[ctx.building.id]?.(ctx);
}
