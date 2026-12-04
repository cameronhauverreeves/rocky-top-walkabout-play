import { buildings } from './geography.js';
import { inRing } from './campus-surfaces.js';
import { facade as makeFacade, glazing } from './library-union-masonry.js';

// Exterior studies of Cumberland Avenue, Fort Sanders, the medical district,
// University Commons and the waterfront. Sources are modeling references only.
const strip='https://insideofknoxville.com/2026/01/cumberland-avenue-then-now-part-i-the-old-guard/';
const mixedUse='https://insideofknoxville.com/2026/01/cumberland-avenue-then-now-part-ii-whats-new/';
const church='https://www.hartmancox.com/church-street-umc';
const hospital='https://www.barbermcmurry.com/portfolio/childrens-south-tower';
const market='https://pohwarchitects.com/Projects/university-commons';
const dark='#393e40', limestone='#d5c8af', warmBrick='#a26650', redBrick='#934e3c', earth='#b8a085';
const gray='#8a9396', cream='#ddcfb8', ivory='#e5e2d7', glass='#526b75';
const wing=(start,end)=>Array.from({length:end-start+1},(_,i)=>start+i);

function study(family,stories,wall,trim,bays,entry,source,detail={}) {
  return {family,stories,wall,trim,bays,entry,glass,roof:'flat',...(source?{source}:{}),...detail};
}

// Entrances are on original footprint edges. Several modern properties occupy
// older survey sites, so those use current elevations and floor counts.
export const neighborhoodProfiles={
  w962546906:study('cottage',2,'#bcac84','#e2ddcc',3.2,[0,.49],'https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=35.953537,-83.937457&heading=352',{name:'Former Pediatric Language Clinic',customPortal:true,blankFaces:[0,7],survey:false,height:6.24,roof:'hip',roofRise:1.65,roofColor:'#6d6c63',windows:'punched'}),
  w263683755:study('retail',1,'#b8afa1','#d9cbb4',3.4,[1,.54],'https://www.wvlt.tv/2026/03/19/guss-good-times-deli-celebrates-45-years-feeding-ut-students/',{name:"Gus's Good Times Deli",roof:'flat',blankFaces:[1],material:'concrete'}),
  w263688797:study('retail',1,'#b8a88f','#a7876a',3.15,3,'https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=35.959573,-83.929168&heading=244',{name:'Chaiyos Thai & Sushi'}),
  w1314690929:study('retail',1,'#b29b7a','#81745f',3.45,0,strip,{material:'stone',name:'The Half Barrel',roofColor:'#6d6759'}),
  w1314690930:study('retail',1,'#a29a85','#484849',3.05,3,'https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=35.955666,-83.934836&heading=335',{name:'D.P. Dough',feature:'canopy'}),
  w1314690970:study('retail',2,'#a26b50','#c8b9a1',3.15,0,'https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=35.956705,-83.932061&heading=336',{name:'UT Volshop'}),
  w1473481098:study('retail',1,'#7b7b74','#464748',4.15,2,strip,{material:'concrete',name:'Fort Sanders Yacht Club'}),
  w1473481099:study('retail',1,'#b9b5a3','#938774',3.15,0,'https://www.aladdingrillpizza.com/',{name:'Aladdin Pizza & Grill',evidence:'directory'}),
  r13312634:study('apartment',6,'#a29b92',ivory,4.15,[52,.96],mixedUse,{feature:'canopy',survey:false,windows:'punched'}),
  r14265758:study('church',3,'#a49a81','#d1c7ac',5.6,10,church,{material:'stone',windows:'sparse',view:[900.1,-616.3,848.2,-607.3,.31]}),
  r14429806:study('apartment',9,'#b9a996','#d5c6a9',3.75,[53,.68],'https://www.thestandardatknoxville.com/photo-gallery/',{feature:'canopy',survey:false}),
  w80675037:study('industry',1,'#c3b9a6','#695e52',7.4,1,'https://calendar.utk.edu/auxiliary_services_building_5',{windows:'sparse',evidence:'directory'}),
  w80675040:study('industry',1,'#b8b3a5','#726b5d',5.8,0,'https://calendar.utk.edu/ut_warehouse_728',{windows:'none',evidence:'directory'}),
  w80675043:study('industry',1,'#b5b8b1','#777a74',6.3,1,'https://calendar.utk.edu/ut_warehouse_728',{windows:'none',evidence:'directory'}),
  w155024566:study('utility',1,'#995e4a','#c7bb9e',5.15,11,'https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=35.948488,-83.93467&heading=226',{material:'brick',windows:'sparse',roof:'gable',roofRise:1.4,roofColor:'#786e61'}),
  w155024578:study('industry',1,'#b1a06d','#8a805f',6.9,1,'https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=35.948841,-83.935089&heading=226',{material:'metal',height:8.05,survey:false,customPortal:true,windows:'sparse',blankFaces:[1]}),
  w155024633:study('civic',3,'#cac5b8','#b9b2a3',7.5,[1,.54],'https://www.knoxvillescottishrite.org/meetings-and-location',{material:'stone',windows:'sparse',blankFaces:[0,1,2,8,13],feature:'canopy'}),
  w263574581:study('retail',1,'#a69a84','#574e40',3.4,4,strip,{roof:'hip',roofRise:1.05,roofColor:'#645c4b'}),
  w263584705:study('retail',2,'#745842','#494647',3.05,5,'https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=35.954937,-83.935869&heading=66',{windows:'punched'}),
  w263584708:study('retail',1,'#777d7b','#cac8b9',3.0,[11,.53],'https://doingmoretoday.com/sustainable-growth-in-knoxville-regions-bank-unveils-reimagined-environmentally-friendly-branch/',{roof:'flat',height:4.9,survey:false,feature:'canopy'}),
  w263585091:study('retail',1,'#95694f','#ddd4c1',5.15,7,'https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=35.956014,-83.933895&heading=22',{windows:'sparse',blankFaces:[3,5,6,7]}),
  w263588255:study('retail',1,'#a78e77','#e1cda5',3.5,[0,.57],'https://www.starbuckseverywhere.net/bigimages/29/DSCN29307.htm',{feature:'canopy'}),
  w263590818:study('retail',1,'#a79479','#5e4c3f',4.0,12,'https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=35.954508,-83.937697&heading=155',{material:'stone',roof:'flat',feature:'canopy'}),
  w263674015:study('retail',1,'#b89252','#423f37',3.35,[4,.45],strip,{windows:'ribbon',feature:'canopy'}),
  w263674760:study('retail',1,'#ad9379','#bb6a46',3.5,2,'https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=35.953789,-83.939679&heading=147',{windows:'ribbon'}),
  w263675155:study('apartment',3,'#c9bdab','#89694e',3.8,1,'https://www.zillow.com/homedetails/2201-Lake-Ave-Knoxville-TN-37916/2057928913_zpid/',{roof:'hip',roofRise:1.6,roofColor:'#737465'}),
  w263683754:study('apartment',3,'#b7aa94',ivory,4.1,0,'https://www.zillow.com/homedetails/1801-Lake-Ave-APT-209-Knoxville-TN-37916/70973654_zpid/',{roof:'hip',roofColor:'#617065',roofRise:1.7}),
  w263683756:study('tower',7,'#aa795e','#ded0b8',3.5,8,'https://alumni.utk.edu/hotel-home-sweet-home/',{feature:'canopy',windows:'punched'}),
  w263683757:study('retail',1,'#ac7d67','#bbae98',3,1,'https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=35.956335,-83.932881&heading=155',{material:'metal',windows:'ribbon'}),
  w263685833:study('civic',2,'#aa7964','#b7a791',4.45,4,'https://archive.knoxplanning.org/pefa/assessments.pdf#page=50',{feature:'canopy',windows:'ribbon'}),
  w263686471:study('civic',2,'#995e4c','#cdc2a9',4.45,2,'https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=35.955981,-83.94015&heading=247',{material:'brick',roof:'gable',roofColor:'#73695b',roofRise:2.2,windows:'punched'}),
  w263687300:study('retail',1,'#b58e6d','#9c5340',3.3,0,'https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=35.954141,-83.938833&heading=334',{material:'stone',blankFaces:[0]}),
  w263688100:study('retail',1,'#989782','#33534a',4.2,[6,.54],strip,{windows:'ribbon',blankFaces:[3],roofColor:'#65645d'}),
  w263688796:study('apartment',3,'#c7baa2','#867459',3.3,0,'https://www.apartments.com/1501-clinch-ave-knoxville-tn/564ljrp/',{material:'concrete',feature:'canopy'}),
  w263694630:study('apartment',4,'#96705b','#c0ac95',3.45,[4,.66],'https://www.apartments.com/barclay-house-apartments-knoxville-tn/g9sm4gz/',{feature:'canopy'}),
  w263695685:study('modern',6,'#a57c68','#d1c2a8',4.5,31,hospital,{windows:'ribbon',view:[-637,-204.1,-681,-195,.25],survey:false,parts:[
    {indices:[...wing(23,45),0],stories:7,height:24.7,entry:6},
    {indices:[...wing(3,9)],height:13.9,stories:4,entry:3},
    {indices:wing(10,21),height:15.5,stories:4,entry:1}
  ]}),
  w263701396:study('retail',1,'#b39077','#967754',3.3,10,'https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=35.954592,-83.935676&heading=66',{material:'metal'}),
  w263701397:study('retail',1,'#aa9577','#584f44',3.8,0,strip,{roof:'gable',roofColor:'#797669',roofRise:1.4,feature:'porch'}),
  w263701575:study('tower',9,'#a69a84','#cdbb9c',3.95,15,'https://cdnsm5-hosted.civiclive.com/UserFiles/Servers/Server_109478/File/Redevelopment/SupremeCourtSite/RFP_Dover_Development.pdf#page=52',{feature:'canopy'}),
  w294992857:{family:'civic',retired:true,skip:true,name:'Former Christian Student Fellowship site',source:'https://www.ext.glb.mytn.gov/content/dam/tn/statearchitect/agenda-minutes/OctESC25.pdf#page=15',evidence:'directory'},
  w520658967:study('apartment',3,'#bbad9a','#dcd0b6',4.4,[1,.49],'https://www.maplehurstparkapts.com/photogallery',{windows:'punched'}),
  w533840115:study('modern',6,'#cfb999','#ece2c9',3.7,1,hospital,{feature:'glassAtrium',view:[-637,-204.1,-674,-179,.23],windows:'vertical'}),
  w621318783:study('cottage',2,'#986447',ivory,4.25,11,'https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=35.958872,-83.931659&heading=156',{roof:'gable',roofColor:'#746d61',feature:'porch'}),
  w686489243:study('church',2,'#9c6b57','#cabda8',4.25,18,'https://commons.wikimedia.org/wiki/File:Saint_John_XXIII_University_Parish_(Knoxville,_Tennessee)_-_exterior_2.jpg',{material:'brick',roof:'gable',roofRise:2.6,roofColor:'#5c5d52',windows:'sparse'}),
  w729748724:study('apartment',6,'#b6ab97','#605f55',4.3,16,'https://www.denark.com/project/cityview-at-riverwalk-condominiums/',{roof:'hip',roofColor:'#5d5c4d',roofRise:2.0,feature:'canopy'}),
  w734022492:study('industry',1,'#b1ac98','#8a8274',7.5,3,'https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=35.949093,-83.920715&heading=355',{windows:'ribbon'}),
  w734022493:study('industry',1,'#9fa29c','#667078',8.15,4,'https://www.openstreetmap.org/way/734022493',{windows:'sparse',evidence:'survey'}),
  w734022494:study('church',2,'#b2a78b','#d9c7ac',4.15,1,'https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=35.946864,-83.920235&heading=267',{material:'stone',roof:'gable',roofRise:2.4,roofColor:'#5e605a'}),
  w734022495:study('industry',1,'#848482','#c3c4b9',5.9,6,'https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=35.952556,-83.918343&heading=230',{material:'concrete',roof:'gable',roofRise:1.23,roofColor:'#7a7c75',windows:'sparse'}),
  w822994392:study('apartment',5,'#a57860','#d1cbc1',3.7,2,'https://www.knoxvilletn.gov/government/city_departments_offices/urban_design_and_development/strategic_projects/south_waterfront/other_materials/projects/303_flats',{survey:false}),
  w833709117:study('retail',2,'#9e6049',limestone,6.25,21,market,{customPortal:true,windows:'sparse'}),
  w838288787:study('retail',1,'#97968c','#d1c5ad',3.6,11,'https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=35.95612,-83.93345&heading=154',{feature:'canopy'}),
  w863207522:study('cottage',2,'#a5644e','#e7e2ce',3.4,8,'https://www.ukirkutk.org/who-we-are/',{material:'brick',roof:'hip',roofColor:'#64655b',feature:'portico'}),
  w875648946:study('tower',6,'#8a624e','#ae9a82',3.05,[2,.57],'https://www.realtor.com/realestateandhomes-detail/1700-Clinch-Ave-Apt-218_Knoxville_TN_37916_M81003-17892',{feature:'canopy',windows:'punched'}),
  w958506964:study('apartment',6,'#cbcccc','#a9a294',3.4,1,mixedUse,{survey:false,feature:'glassAtrium'}),
  w963578285:study('collegiate',3,'#a36752','#dbcaaf',3.8,5,'https://utkwesleyfoundation.org/our-story',{roof:'hip',roofColor:'#77776c',feature:'arcade'}),
  w963578286:study('civic',2,'#99765f','#baa990',4.4,2,'https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=35.954062,-83.932978&heading=148',{material:'brick',feature:'canopy'}),
  w963578287:study('cottage',2,'#a56c53','#d2c2a9',3.6,2,'https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=35.95377,-83.933553&heading=148',{material:'brick',roof:'gable',roofColor:'#767369',feature:'porch'}),
  w995660430:study('apartment',6,'#989486','#635e57',4.0,1,'https://slateat901.com/photos/',{material:'concrete',feature:'steps'}),
  w995660432:study('apartment',7,'#b8b3aa','#e6e3d8',3.8,5,mixedUse,{feature:'canopy',survey:false}),
  w1065362174:study('church',2,'#9b5a45','#d8cbb6',4.8,16,'https://www.laureltheater.org/laurel-history',{material:'brick',roof:'gable',roofColor:'#676962',roofRise:3.1,windows:'vertical'}),
  w1158268148:study('church',2,'#d6d7cf','#897963',4.7,0,'https://michaelgraves.com/project/redeemer-church-of-knoxville/',{material:'stone',roof:'gable',roofRise:1.65,windows:'punched'}),
  w1158268986:study('retail',2,'#777b7f','#454852',3.1,0,strip,{material:'brick',height:8.2,feature:'canopy',survey:false}),
  w1187508623:study('cottage',2,'#aa654f',ivory,3.5,1,'https://tysonhouse.org/',{material:'brick',roof:'gable',roofColor:'#787973',roofRise:2.65}),
  w1187511690:study('civic',1,'#aa7559','#dacaaf',3.05,1,'https://threeriversrambler.squarespace.com/3rr-depot',{roof:'gable',roofColor:'#5b5b50',roofRise:1.35}),
  w1310715605:study('apartment',6,'#adaba2','#e4e0d4',3.7,64,'https://www.techterraceunit.org/uploads/1/1/4/2/114267223/pinecrest_company_overview_2025.pdf#page=9',{feature:'canopy'}),
  w1433410251:study('apartment',10,'#53616a','#cfbe9e',3.65,[3,.53],mixedUse,{survey:false,feature:'glassAtrium'}),
  w1433480533:study('retail',1,'#a36f59','#d2c3af',3.8,0,'https://dining.utk.edu/opening-celebration-of-landmark-co-branded-chick-fil-a-cumberland/',{feature:'canopy',survey:false}),
  w1471986709:study('apartment',7,'#b77858','#bbb9aa',3.6,6,mixedUse,{feature:'canopy',survey:false}),
  w1472064549:study('apartment',10,'#a18b71','#d1c3a9',3.8,0,'https://hubknoxville.com/gallery/',{feature:'canopy',survey:false})
};


// The state approved this site for campus parking in October 2025. Aerial
// imagery still shows the previous house, while street views show gravel.
export function replaceNeighborhoodShell(ctx) {
  if(ctx.building.id!=='w294992857')return false;
  const ring=ctx.building.ring,points=ring.map(p=>new ctx.THREE.Vector2(...p));
  const triangles=ctx.THREE.ShapeUtils.triangulateShape(points,[]),palette=['#9b9890','#9d9a93','#9c9991'];
  function patch(a,b,c) {
    const sides=[[a,b,c],[b,c,a],[c,a,b]],lens=sides.map(([u,v])=>Math.hypot(u[0]-v[0],u[1]-v[1]));
    const i=lens.indexOf(Math.max(...lens));
    if(lens[i]>2.1){
      const [u,v,w]=sides[i],mid=[(u[0]+v[0])/2,(u[1]+v[1])/2];
      patch(u,mid,w);patch(mid,v,w);return;
    }
    const p=v=>[v[0],ctx.groundHeight(...v)+.105,v[1]],tone=Math.abs(Math.round(a[0]+b[1]*3))%palette.length;
    ctx.batch.tri('structure',p(a),p(b),p(c),palette[tone]);
  }
  for(const t of triangles)patch(ring[t[0]],ring[t[1]],ring[t[2]]);
  return true;
}

const hospitalRing = buildings.find(b=>b.id==='w263695685').ring;
const hospitalSolids = neighborhoodProfiles.w263695685.parts.map(part=>part.indices.map(i=>hospitalRing[i]));

export function neighborhoodPassage(id,x,z) {
  return id==='w263695685' && inRing(x,z,hospitalRing) && !hospitalSolids.some(part=>inRing(x,z,part));
}

// Dimensions are local to each mapped facade. The depth of a projection is
// positive toward the street, even on the opposite side of a block.
function bar(ctx,face,s,d,y,width,depth,height,color) {
  const [x,,z]=face.point(s,y,d);
  ctx.box(x,y,z,width,height,depth,-Math.atan2(face.dz,face.dx),color);
}

function pitched(ctx,face,mid,width,depth,eave,rise,front,wall,metal) {
  const x1=mid-width/2,x2=mid+width/2,back=front-depth;
  const p=(s,y,d)=>face.point(s,y,d);
  for(const d of [front,back]) ctx.batch.tri('structure',p(x1,eave,d),p(x2,eave,d),p(mid,eave+rise,d),wall);
  ctx.batch.quad('roofs',p(x1,eave,front),p(mid,eave+rise,front),p(mid,eave+rise,back),p(x1,eave,back),metal);
  ctx.batch.quad('roofs',p(mid,eave+rise,front),p(x2,eave,front),p(x2,eave,back),p(mid,eave+rise,back),metal);
}

function glazingBay(face,s1,s2,low,high,cols,rows,frame,tint,depth=.18) {
  glazing(face,s1,s2,low,high,depth,{cols,rows,frame,tint,bar:.075});
}

function portico(ctx,face,mid,width,depth,floor,height,color,fascia) {
  const underside=floor+height, columns=Math.max(2,Math.round(width/5)+1);
  bar(ctx,face,mid,depth/2,underside+.14,width+.55,depth+.2,.28,fascia);
  for(let i=0;i<columns;i++) {
    const s=mid+(i/(columns-1)-.5)*(width-.40);
    bar(ctx,face,s,depth-.2,floor+height/2,.23,.25,height,color);
  }
}

function gothicWindow(ctx,face,s,low,high,width,tint,trim,depth=.17) {
  for(const [pad,color,d] of [[.14,trim,depth],[0,tint,depth+.025]]) {
    const side=width/2+pad,neck=high-width*.65;
    face.panel(s-side,s+side,low-pad,neck,d,'structure',color);
    ctx.batch.tri('structure',face.point(s-side,neck,d),face.point(s+side,neck,d),face.point(s,high+pad,d),color);
  }
  face.band(s-.048,s+.048,low+.12,high-.18,depth+.06,trim,depth+.04);
}

function churchStreet(ctx) {
  const {faces,base,box,batch}=ctx, front=faces[10], tower=[848.2,-610.2];
  const yaw=-Math.atan2(front.dz,front.dx), slate='#555b58', stone='#ad9f83', ashlar='#d3c5a7';
  const towerWidth=8.9, crown=72.35, low=base+.10;
  box(tower[0],(low+crown)/2,tower[1],towerWidth,crown-low,towerWidth,yaw,stone);
  const corner=(u,v)=>[tower[0]+front.dx*u+front.nx*v,tower[1]+front.dz*u+front.nz*v];
  const half=towerWidth/2, square=[corner(-half,half),corner(half,half),corner(half,-half),corner(-half,-half)];
  const cw=(square[1][0]-square[0][0])*(square[2][1]-square[1][1])-(square[1][1]-square[0][1])*(square[2][0]-square[1][0])<0;
  for(let i=0;i<4;i++) {
    const face=makeFacade(batch,square[i],square[(i+1)%4],cw),m=face.length/2;
    face.band(0,face.length,crown-.15,crown+.20,.22,ashlar);
    face.band(0,face.length,crown-6.9,crown-6.65,.23,ashlar);
    for(const s of [m-1.45,m+1.45]) {
      gothicWindow(ctx,face,s,crown-5.9,crown-1.6,1.95,'#403f3a',ashlar);
      for(let y=crown-5.5;y<crown-3.1;y+=.35)face.band(s-.81,s+.81,y,y+.08,.26,'#767063',.20);
    }
    for(const s of [m-2.3,m-1.5,m,m+1.5,m+2.3])face.band(s-.10,s+.10,crown-18,crown-7.0,.16,'#b6a98d');
    for(let y=crown-22;y<crown-.7;y+=.59)face.panel(.28,face.length-.28,y,y+.033,.1,'structure','#948970');
    for(let j=0;j<4;j++)bar(ctx,face,(j+.45)*face.length/4,0,crown+.48,.91,.48,.62,stone);
    const [x,z]=square[i];
    for(const [w,b,h] of [[1.32,low,crown-6.8],[1.03,crown-6.8,crown+.72],[.66,crown+.72,crown+1.78]])box(x,(b+h)/2,z,w,h-b,w,yaw,stone);
    const peak=i===0?crown+7.38:crown+2.77;
    if(i===0){for(const [u,v] of [[-.27,-.27],[.27,-.27],[-.27,.27],[.27,.27]])box(x+u,crown+3.47,z+v,.14,3.48,.14,yaw,ashlar);box(x,crown+5.24,z,.82,.23,.82,yaw,stone);}
    const p=.42;
    for(let j=0;j<4;j++) {
      const a=j*Math.PI/2+Math.PI/4-yaw,b=a+Math.PI/2;
      batch.tri('structure',[x+p*Math.cos(a),i===0?crown+5.32:crown+1.78,z+p*Math.sin(a)],[x+p*Math.cos(b),i===0?crown+5.32:crown+1.78,z+p*Math.sin(b)],[x,peak,z],ashlar);
    }
  }
  const nave=makeFacade(batch,[846.5,-616.3],[853.15,-602.54],false);
  pitched(ctx,nave,nave.length/2,15.25,40.2,Math.max(53.3,Math.min(ctx.top+1,55.45)),7.45,-.8,stone,slate);
  for(const i of [31,35,41,54,64,66,72]) {
    const f=faces[i],n=Math.floor(f.length/4.7),sill=Math.max(base+2.3,ctx.top-6.2);
    for(let j=0;j<n;j++)gothicWindow(ctx,f,(j+.5)*f.length/n,sill,sill+4.45,Math.min(2.3,f.length/n*.51),'#526065',ashlar);
  }
  // On Henley the sill is raised above both the church median and the curb.
  // Heights along this slope tie the two flights back into the modeled terrain.
  const mid=front.length/2,local=d=>{const p=front.point(mid,0,d);return ctx.groundHeight?ctx.groundHeight(p[0],p[2]):base+2.5;};
  const sill=local(0)+.48,foot=local(15)+.08,halfLanding=(foot+sill)/2;
  const heights=d=>d<1.52?sill:d<7.35?sill-(sill-halfLanding)*Math.ceil((d-1.52)/.53)/11:d<9.15?halfLanding:d<15.02?halfLanding-(halfLanding-foot)*Math.ceil((d-9.15)/.534)/11:foot;
  const ends=[0,1.52,...Array.from({length:11},(_,i)=>1.52+(i+1)*.53),9.15,...Array.from({length:11},(_,i)=>9.15+(i+1)*.534),15.65];
  for(let i=0;i<ends.length-1;i++){
    const a=ends[i],b=ends[i+1],y=heights((a+b)/2);
    bar(ctx,front,mid,(a+b)/2,y-.10,6.6,b-a+.012,.20,'#b9ae99');
    for(const side of [-1,1])bar(ctx,front,mid+side*3.38,(a+b)/2,y+.10,.23,b-a+.014,.37,'#9f947f');
  }
  ctx.access?.add(front,mid,3.3,15.65,d=>heights(Math.max(0,d)));
  function arch(face,s,bottom,width,body,peak,depth,core){
    const half=width/2,shoulder=bottom+body;
    function tip(i,w,h){const t=1-Math.abs(i/8-1);return [s+(i/8-1)*w,shoulder+h*Math.sqrt(Math.max(0,1-(1-t*.5)**2))/.8660254];}
    face.band(s-half-.21,s+half+.21,bottom,shoulder,depth,ashlar,depth-.14);
    face.panel(s-half,s+half,bottom,shoulder,depth+.008,'structure',core);
    for(let i=0;i<16;i++){
      const a=tip(i,half,peak),b=tip(i+1,half,peak),aa=tip(i,half+.21,peak+.23),bb=tip(i+1,half+.21,peak+.23);
      batch.quad('structure',face.point(a[0],shoulder,depth+.008),face.point(b[0],shoulder,depth+.008),face.point(b[0],b[1],depth+.008),face.point(a[0],a[1],depth+.008),core);
      batch.quad('structure',face.point(...a,depth+.04),face.point(...b,depth+.04),face.point(...bb,depth+.045),face.point(...aa,depth+.045),ashlar);
    }
  }
  front.band(mid-2.75,mid+2.75,sill,sill+6.4,.68,'#cec2aa',.28);
  arch(front,mid,sill,3.13,2.67,1.88,.79,'#604a3b');
  for(let i=0;i<10;i++)front.panel(mid-1.52+i*.31,mid-1.47+i*.31,sill+.12,sill+2.52,.83,'structure','#786149');
  front.band(mid-.045,mid+.045,sill+.12,sill+3.40,.87,'#4e4134',.80);
  front.band(mid-1.47,mid+1.47,sill+2.36,sill+2.52,.86,'#4f4032',.80);
  for(const i of [4,14]){
    const fo=faces[i],tall=5.15,bottom=sill-.07,n=i===4?5:3;
    fo.band(0,fo.length,bottom,bottom+tall,.33,'#a69c84');
    for(let j=0;j<n;j++)arch(fo,(j+.5)*fo.length/n,bottom+.13,Math.min(3.0,fo.length/n-.33),2.42,1.58,.36,i===4?'#534f44':'#615347');
    fo.band(-.1,fo.length+.10,bottom+tall-.05,bottom+tall+.2,.48,ashlar);
  }
}

function bridge(ctx,a,b,width,floor,height,color,frame) {
  const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz),nx=-dz/len*width/2,nz=dx/len*width/2;
  const ring=[[a[0]+nx,a[1]+nz],[b[0]+nx,b[1]+nz],[b[0]-nx,b[1]-nz],[a[0]-nx,a[1]-nz]];
  const boxCenter=[(a[0]+b[0])/2,(a[1]+b[1])/2],angle=-Math.atan2(dz,dx);
  ctx.box(boxCenter[0],floor+.15,boxCenter[1],len,.30,width,angle,'#b2afa6');
  ctx.box(boxCenter[0],floor+height-.17,boxCenter[1],len,.34,width+.2,angle,frame);
  for(const edge of [0,2]){
    const f=makeFacade(ctx.batch,ring[edge],ring[(edge+1)%4],true);
    f.panel(0,len,floor+.3,floor+height-.31,0,'structure',color);
    glazingBay(f,.05,len-.05,floor+1.0,floor+height-.48,Math.max(3,Math.round(len/1.6)),1,frame,'#738890',.02);
  }
}

function hospitalMain(ctx) {
  const r=hospitalRing,mid=(i,j)=>[(r[i][0]+r[j][0])/2,(r[i][1]+r[j][1])/2];
  bridge(ctx,mid(0,23),mid(2,21),4.65,40.6,4.05,'#c8c1ae','#c3bba9');
  bridge(ctx,mid(3,9),mid(2,10),3.63,40.7,3.95,'#c8c1ae','#c3bba9');
  bridge(ctx,mid(2,10),mid(2,21),3.74,40.7,3.95,'#c8c1ae','#c3bba9');
}

function hospitalSouth(ctx) {
  const {faces,base,top}=ctx,f=faces[2],floor=Math.max(44,Math.min(46.9,base+9));
  bridge(ctx,[-712,-166.4],[-721,-184.6],11.2,floor,7.84,'#c3baa5','#dcd7c6');
  bridge(ctx,[-664.4,-187.8],[-673,-206.4],6.7,floor,7.84,'#ede9dc','#e1e3d6');
  const street=faces[1],m=street.length*.46,w=10.3,y=top-2.7;
  glazingBay(street,m-w/2,m+w/2,base+1.4,y,10,5,'#94a9a7','#6293a1',.26);
  street.band(m+w/2,m+w/2+5.8,base+.4,top+.55,.49,'#43677a');
  for(let j=0;j<5;j++)street.band(m+w/2+1.6,m+w/2+3.9,base+2+(y-base)/5*j,base+2.82+(y-base)/5*j,.52,j%2?'#dc9c45':'#efd16a',.48);
  // The architect's garden terrace has an open steel pergola above glazing.
  for(let i=0;i<8;i++)bar(ctx,f,f.length*.33+i*2.15,-4.5,top+1.45,.14,8.5,.24,'#d5d6c6');
  for(const d of [-8.35,-.7]) {
    bar(ctx,f,f.length*.33+7.5,d,top+1.31,15.3,.2,.22,'#c6c7b9');
    for(const j of [0,3.5,7])bar(ctx,f,f.length*.33+j*2.15,d,top+.67,.16,.16,1.3,'#b5b8a9');
  }
}

function sign(ctx,f,s,w,y,h,d,text) {
  if(ctx.sign)ctx.sign(f,s,w,y,h,d,text);
}

function commons(ctx) {
  const {faces}=ctx;
  for(const [edge,name] of [[21,'Publix'],[32,'Walmart']]) {
    const f=faces[edge],w=f.length,m=w/2,pt=f.point(m,0,.2),platform=ctx.groundHeight?ctx.groundHeight(pt[0],pt[2])+.08:16.35,eave=edge===21?35.6:36.3;
    bar(ctx,f,m,-6.65,(platform+eave)/2,w,13.6,eave-platform,'#9d5940');
    pitched(ctx,f,m,w+.5,13.9,eave,3.65,.32,'#a35d43','#675e51');
    f.band(0,w,platform+.05,platform+.38,.37,limestone);
    for(let i=0;i<3;i++) {
      const s=(i+.5)*w/3,b=w/3-1.05;
      glazingBay(f,s-b/2,s+b/2,platform+.6,eave-1.65,4,3,'#596363','#687f83',.38);
      for(const y of [platform+3.78,platform+7.88])f.band(s-b/2,s+b/2,y,y+.58,.50,'#9aa7a4',.42);
      f.band(s-b/2-.20,s-b/2+.035,platform+.55,eave-1.48,.49,cream,.38);
      f.band(s+b/2-.035,s+b/2+.20,platform+.55,eave-1.48,.49,cream,.38);
    }
    f.band(-.04,w+.04,eave-1.52,eave-1.08,.57,cream,.35);
    sign(ctx,f,m,w*.49,eave-.40,2.2,.60,name);
  }
  const f=faces[26],grade=16.42,deck=22.27;
  for(let j=0;j<8;j++) {
    const w=f.length/8,s=(j+.5)*w;
    f.panel(s-w*.42,s+w*.42,grade+.32,deck-.42,.11,'structure','#4c4d48');
    f.band(s-w*.46,s-w*.36,grade+.10,deck-.15,.32,'#b4a18c');
  }
  portico(ctx,f,f.length/2,f.length,2.6,deck,3.48,'#39474a','#424746');
  f.band(0,f.length,deck-.14,deck+.15,.53,'#c6b8a2');
  const stair=faces[20],width=1.92,first=.32,count=31,tread=.345,at=s=>Math.max(0,Math.min(count,Math.floor((s-first)/tread)+1));
  const p=stair.point(first,0,1.06),foot=ctx.groundHeight?ctx.groundHeight(p[0],p[2])+.1:grade;
  const h=s=>foot+(deck-foot)*at(s)/count;
  for(let j=0;j<count;j++){
    const a=first+j*tread,b=a+tread,y=h((a+b)/2);bar(ctx,stair,(a+b)/2,1.06,y-.07,tread+.009,width,.14,'#767d75');
    if(j%3===0)bar(ctx,stair,a,2.01,y+.51,.075,.06,1.02,'#43514f');
    ctx.batch.quad('structure',stair.point(a,y+1.02,2.01),stair.point(b,y+1.02+(deck-foot)/count,2.01),stair.point(b,y+1.09+(deck-foot)/count,2.01),stair.point(a,y+1.09,2.01),'#42534e');
  }
  const mid=first+count*tread/2;ctx.access?.add(stair,mid,count*tread/2,width+.15,(d,u)=>h(mid+u));
  bar(ctx,stair,first+count*tread+.72,1.06,deck-.08,1.44,width,.16,'#757d73');
  ctx.access?.add(stair,first+count*tread+.72,.72,width+.15,()=>deck);

}

function rambler(ctx) {
  const {faces,top,base}=ctx;
  for(const i of [1,3]){
    const f=faces[i],y=Math.max(base+3.15,Math.min(top,base+4.1));
    portico(ctx,f,f.length/2,f.length+.85,2.05,base,y-base,'#d5c9ab','#555747');
    for(const s of [4.5,14.3,23]) {
      for(const yy of [.46,.82])bar(ctx,f,s,1,base+yy,2.25,yy<.5?.43:.10,.12,'#94483a');
      for(const d of [s-.75,s+.75])bar(ctx,f,d,1,base+.25,.09,.38,.43,'#5b5b4d');
    }
  }
}

function temple(ctx) {
  const {faces,base,top}=ctx,masonry='#c9c4b7',joint='#a69e91';
  for(const i of [0,1,2,8,13]) {
    const f=faces[i];
    for(let y=base+3.5;y<top-.3;y+=1.82)f.panel(0,f.length,y,y+.035,.18,'structure',joint);
    f.band(0,f.length,top-.4,top-.17,.31,'#c0bbad');
  }
  const f=faces[1],w=15.3,m=f.length*.52;
  f.panel(m-w/2,m+w/2,base+.1,base+3.1,.23,'structure','#484944');
  portico(ctx,f,m,w,1.8,base,3.14,masonry,masonry);
  sign(ctx,f,m,9.9,base+7.6,.65,.35,'SCOTTISH RITE TEMPLE');
}

function shadeUmbrella(ctx,f,s) {
  const [x,,z]=f.point(s,0,2.08),y=ctx.base;
  ctx.box(x,y+1.22,z,.055,2.44,.055,0,'#564d3a');
  const radius=1.48,side=7;
  for(let j=0;j<side;j++) {
    const a=j/side*2*Math.PI,b=(j+1)/side*2*Math.PI;
    ctx.batch.tri('structure',[x,y+2.82,z],[x+Math.cos(a)*radius,y+2.38,z+Math.sin(a)*radius],[x+Math.cos(b)*radius,y+2.38,z+Math.sin(b)*radius],j%2?'#edb337':'#ffce50');
  }
}

function sunspot(ctx) {
  const f=ctx.faces[4],y=ctx.base,w=f.length;
  f.band(0,w,y+3.55,y+5.1,.33,'#be914f');
  glazingBay(f,.25,w-.25,y+1.10,y+3.42,7,2,'#414540','#526c73',.20);
  for(let s=1.8;s<w-1;s+=4.2)shadeUmbrella(ctx,f,s);
  for(const h of [.45,.81,1.07])bar(ctx,f,w/2,3.49,y+h,w-.6,.06,.08,'#a34e37');
  for(let s=.36;s<w;s+=2.6)bar(ctx,f,s,3.49,y+.54,.065,.07,1.09,'#824530');
  sign(ctx,f,w*.5,8.1,y+3.87,.74,.40,'sunspot');
}

function mellow(ctx) {
  const {faces,base,top}=ctx,center=[-709.72,-71.55],radius=3.92,drumH=Math.max(base+5.4,top)+1.85;
  const n=22,p=(i,y,r)=>[center[0]+Math.cos(2*Math.PI*i/n)*r,y,center[1]+Math.sin(2*Math.PI*i/n)*r];
  for(let i=0;i<n;i++) {
    for(const [lo,hi,rad,col] of [[base+2.85,base+3.45,radius+.42,'#345552'],[base+3.45,drumH-1.75,radius,'#476965'],[drumH-1.75,drumH-.43,radius,i%2?'#536f74':'#a3b4aa'],[drumH-.43,drumH,radius+.27,'#31595b']]) {
      ctx.batch.quad('structure',p(i,lo,rad),p(i+1,lo,rad),p(i+1,hi,rad),p(i,hi,rad),col);
    }
    ctx.batch.tri('roofs',[center[0],drumH,center[1]],p(i,drumH,radius+.27),p(i+1,drumH,radius+.27),'#5e6860');
  }
  const f=faces[6],w=f.length;
  portico(ctx,f,w/2,w,1.80,base,3.2,'#456164','#4c645f');
  sign(ctx,f,w*.47,Math.min(w*.86,11.8),base+3.45,.77,1.94,'Mellow Mushroom');
}

function balconies(ctx,edge,start,end,num,first,last,floorHeight,railColor='#5f6360') {
  const f=ctx.faces[edge],w=Math.min(4.8,(end-start)/num*.76);
  for(let j=first;j<=last;j++)for(let i=0;i<num;i++){
    const s=start+(i+.5)*(end-start)/num,y=ctx.base+j*floorHeight;
    if(y>ctx.top-1.7)continue;
    bar(ctx,f,s,.59,y,w,1.30,.16,'#c2b9a6');
    for(const d of [-1,1]){bar(ctx,f,s+d*(w/2-.04),1.19,y+.58,.075,.075,1.0,railColor);bar(ctx,f,s+d*(w/2-.04),.59,y+1.04,.055,1.18,.055,railColor);}
    bar(ctx,f,s,1.19,y+1.04,w,.065,.065,railColor);
    const pickets=Math.ceil(w/.43);
    for(let k=0;k<pickets;k++){const x=s-w/2+(k+.5)*w/pickets;f.panel(x-.022,x+.022,y+.08,y+1.02,1.19,'structure',railColor);}
  }
}

function solarBank(ctx) {
  const f=ctx.faces[11],m=f.length*.54,y=ctx.base,w=4.25;
  glazingBay(f,m-w/2,m+w/2,y+.12,y+3.61,3,2,'#7e898a','#638794',.24);
  for(const s of [m-w/2-.28,m+w/2+.28])f.band(s-.32,s+.32,y+.04,y+4.60,.88,'#646e71',.25);
  f.band(m-w/2-.62,m+w/2+.62,y+3.8,y+4.6,.89,'#636d6f',.25);
  sign(ctx,f,m,w*.91,y+3.93,.47,.95,'REGIONS');
  for(const i of [0,5,11]){
    const face=ctx.faces[i],bay=face.length/Math.max(1,Math.round(face.length/1.45));
    for(let s=0;s<face.length-.15;s+=bay){
      if(i===11&&Math.abs(s+bay/2-m)<2.85)continue;
      ctx.batch.quad('structure',face.point(s+.04,y+2.8,.40),face.point(s+bay-.04,y+2.8,.40),face.point(s+bay-.04,y+4.15,-.65),face.point(s+.04,y+4.15,-.65),'#43596a');
    }
  }
}

function frontage(ctx,edge,text,color,style) {
  const f=ctx.faces[edge],m=f.length/2,w=Math.min(f.length-.12,14),y=ctx.base;
  if(style==='gable'){
    pitched(ctx,f,m,w,3.15,y+3.27,2.05,1.66,color,'#646461');
    portico(ctx,f,m,w,1.6,y,3.20,'#c8bdaa',color);
    sign(ctx,f,m,w*.69,y+3.38,.88,1.72,text);
  }else{
    f.band(m-w/2,m+w/2,y+3.08,y+3.98,.77,color);
    if(text)sign(ctx,f,m,w*.83,y+3.25,.52,.82,text);
  }
}

function lowerShops(ctx,indices,wall,trim){
  const {base,faces}=ctx;
  for(const i of indices) {
    const f=faces[i],n=Math.max(1,Math.round(f.length/6.3));
    for(let j=0;j<n;j++){
      const s=f.length*j/n+.22,e=f.length*(j+1)/n-.22;
      if(e-s>.75)glazingBay(f,s,e,base+.34,base+3.57,Math.max(1,Math.round((e-s)/1.9)),2,wall,'#576d74',.31);
    }
    f.band(0,f.length,base+3.66,base+4.04,.44,trim);
  }
}

export function addNeighborhoodDetails(ctx) {
  const {faces,base,top}=ctx;
  switch(ctx.building.id) {
    case 'w962546906': {
      const front=faces[0],door=front.length*.49,width=1.62;
      const ground=d=>{const p=front.point(door,0,d);return ctx.groundHeight?ctx.groundHeight(p[0],p[2]):base-3*d/16;};
      const upper=Math.max(ground(0)+.50,ground(5)+.14),middle=ground(9)+.18,street=ground(15.1)+.065;
      function tread(d) {
        if(d<5)return upper;
        if(d<8.6)return upper+(middle-upper)*Math.floor((d-5)/.45+1)/8;
        if(d<9.2)return middle;
        if(d<15.1)return middle+(street-middle)*Math.floor((d-9.2)/(.369)+1)/16;
        return street;
      }
      const cuts=[0,5,...Array.from({length:8},(_,i)=>5+(i+1)*.45),9.2,...Array.from({length:16},(_,i)=>9.2+(i+1)*.369),15.8];
      const stepLevels=cuts.slice(1).map((b,i)=>{
        const a=cuts[i],height=tread((a+b)/2);
        if(!ctx.groundHeight)return height;
        const corners=[-.85,.85].flatMap(u=>[a,b].map(d=>{const q=front.point(door+u,0,d);return ctx.groundHeight(q[0],q[2])+.065;}));
        return Math.max(height,...corners);
      });
      for(let i=stepLevels.length-2;i>=0;i--)stepLevels[i]=Math.max(stepLevels[i],stepLevels[i+1]);
      for(let i=0;i<cuts.length-1;i++){
        const a=cuts[i],b=cuts[i+1],y=stepLevels[i];bar(ctx,front,door,(a+b)/2,y-.095,width,b-a+.007,.19,'#b9ada0');
        for(const side of [-1,1])bar(ctx,front,door+side*(width/2+.06),(a+b)/2,y+.085,.12,b-a+.01,.32,'#a6998c');
      }
      ctx.access?.add(front,door,width/2,15.8,d=>{const end=cuts.findIndex(x=>x>d);return stepLevels[end<0?stepLevels.length-1:Math.max(0,end-1)];});
      const threshold=stepLevels[0];
      for(const fraction of [.21,.77])for(const h of [.57,3.27]){
        const s=front.length*fraction;front.band(s-1.18,s+1.18,threshold+h-.1,threshold+h+1.48,.18,'#e3dfce');
        glazingBay(front,s-1.07,s+1.07,threshold+h,threshold+h+1.37,4,2,'#ceccbc','#687b7a',.22);
        if(h<1)front.band(s-1.29,s+1.29,threshold+h+1.40,threshold+h+1.58,.62,'#55564a');
      }
      front.band(door-1.14,door+1.14,threshold,threshold+2.34,.19,'#e0dccb');
      front.band(door-.61,door+.61,threshold+.03,threshold+2.24,.24,'#454842');
      portico(ctx,front,door,2.7,1.43,threshold,2.45,'#b1a17c','#595c50');
      const ss=door-3.42,dd=12.75,pt=front.point(ss,0,dd),hh=ctx.groundHeight?ctx.groundHeight(pt[0],pt[2]):street;
      bar(ctx,front,ss,dd,hh+1.0,2.5,.16,.82,'#454647');bar(ctx,front,ss,dd,hh+1.46,2.52,.17,.10,'#c17e4a');
      for(const x of [-.85,.85])bar(ctx,front,ss+x,dd,hh+.35,.13,.13,.7,'#786e57');
      sign(ctx,front,ss,2.23,hh+.91,.24,dd+.09,'Pediatric Language Clinic');
      const rear=faces[7],side=faces[6],floor=base+.44;
      for(let y=base+.28;y<top-.2;y+=.23)rear.panel(0,rear.length,y,y+.025,.115,'structure','#a69776');
      const m=side.length*.38,n=16,step=.26,rise=.195,head=floor+n*rise;
      for(let i=0;i<n;i++)bar(ctx,side,m+i*step,1.18,floor+i*rise,step+.01,1.05,.085,'#454746');
      bar(ctx,side,m+n*step+.48,1.18,head,.95,1.13,.13,'#474846');
      for(const d of [.61,1.74])for(let i=0;i<n;i++){
        const s=m+i*step,y=floor+i*rise;
        if(i%4===0)bar(ctx,side,s,d,y+.49,.045,.045,.97,'#454746');
        ctx.batch.quad('structure',side.point(s,y+.95,d),side.point(s+step,y+rise+.95,d),side.point(s+step,y+rise+1.02,d),side.point(s,y+1.02,d),'#414342');
      }
      return;
    }
    case 'w155024578': {
      const f=faces[1],s=f.length*.51;
      for(let j=.16;j<f.length;j+=.35)f.panel(j,j+.037,base+.22,top-.2,.12,'structure','#94855f');
      const pt=f.point(s,0,.32),sill=(ctx.groundHeight?ctx.groundHeight(pt[0],pt[2]):base)+.32,h=3.15;
      f.band(s-1.42,s+1.42,sill,sill+h,.18,'#636666');
      for(let y=sill+.06;y<sill+h-.1;y+=.17)f.panel(s-1.34,s+1.34,y,y+.11,.20,'structure','#a7aaa6');
      for(const d of [-8,-4.8,5.0,9,12.6])glazingBay(f,s+d-.64,s+d+.64,sill+1.1,sill+2.16,2,2,'#ddd6bc','#546061');
      ctx.batch.quad('structure',f.point(s-1.56,sill,0),f.point(s+1.56,sill,0),f.point(s+1.85,sill-.32,4.2),f.point(s-1.85,sill-.32,4.2),'#a59f91');
      return;
    }
    case 'w155024566': {
      const f=faces[11],s=f.length*.52;
      f.band(s-1.69,s+1.69,base+.35,base+3.46,.18,'#b7b4a9');
      for(let y=base+.5;y<base+3.45;y+=.25)f.panel(s-1.64,s+1.64,y,y+.038,.20,'structure','#8e8d86');
      f.band(s-.61,s+.61,base+3.84,base+4.60,.20,'#66665d');
      return;
    }
    case 'w263585091': {
      const f=faces[6];
      glazingBay(f,.32,f.length-.32,base+1.4,base+2.68,9,1,'#4f524c','#526869');
      for(const i of [5,6,7])faces[i].band(-.09,faces[i].length+.09,base+2.72,top+.09,.89,'#d9d0bb');
      sign(ctx,f,f.length*.50,9.3,base+3.44,1.15,.95,'Walgreens');
      return;
    }
    case 'w263590818': {
      const f=faces[12];
      portico(ctx,f,f.length/2,f.length+2.0,2.45,base,2.75,'#554642','#504640');
      f.band(-.60,f.length+.60,base+3.4,base+4.7,.28,'#ad987f');
      sign(ctx,f,f.length/2,4.25,base+3.67,.69,.36,"ZAXBY'S");
      return;
    }
    case 'w263687300': {
      const f=faces[0],m=f.length/2;
      for(const s of [m-4.0,m-.2]){glazingBay(f,s-1.38,s+1.38,base+.46,base+2.35,3,2,'#bdb3a0','#65736d');f.band(s-1.47,s+1.47,base+2.40,base+2.75,.71,'#a27356');}
      for(let j=0;j<15;j++){
        const s=m-6.25+j*.58;
        f.band(s,s+.58,base+.16,base+.49,.30,j%2?'#ece0ce':'#bb724d');
        f.band(s,s+.58,base+.49,base+.82,.30,j%2?'#bb724d':'#ece0ce');
      }
      sign(ctx,f,m-2.2,7.5,base+3.01,.62,.34,'COOK OUT');return;
    }
    case 'w263685833': {
      const f=faces[4],w=f.length*.57,s=f.length*.57;
      glazingBay(f,s-w/2,s+w/2,base+1.05,Math.max(base+4.75,top-.34),9,3,'#aaa99e','#a7b0a8');
      sign(ctx,f,f.length*.125,f.length*.21,base+3.41,.58,.25,'FORT SANDERS');return;
    }
    case 'w263584705': {
      const f=faces[8];glazingBay(f,.42,f.length-.24,base+2.8,base+4.65,7,2,'#4c443d','#655f54');return;
    }
    case 'w263701396': return frontage(ctx,10,"PAPA JOHNS",'#bcac94');
    case 'w734022494': {
      const f=faces[1],m=f.length*.47;
      pitched(ctx,f,m,3.0,1.64,base+2.75,.88,1.39,'#b6ac91','#777263');
      portico(ctx,f,m,2.86,1.34,base,2.72,'#b5aa8c','#c7bdab');
      return;
    }
    case 'w838288787': {
      const f=faces[11],m=f.length*.54;
      f.band(.24,f.length-.14,base+2.36,base+2.87,.89,'#d9a23b');
      sign(ctx,f,m,8.1,base+3.41,.60,.29,"McDonald's");return;
    }
    case 'w263683755': {
      const f=faces[1],m=f.length*.55,y=ctx.base;
      for(const [center,w] of [[m,6.8],[m-10.4,5.3]]){
        glazingBay(f,center-w/2,center+w/2,y+.22,y+2.57,4,2,'#465048','#536b70');
        for(let j=0;j<6;j++){
          const a=j*Math.PI/12,b=(j+1)*Math.PI/12;
          const pt=(x,t)=>f.point(x,y+2.53+Math.cos(t)*.68,.12+Math.sin(t)*.86);
          ctx.batch.quad('structure',pt(center-w/2,a),pt(center+w/2,a),pt(center+w/2,b),pt(center-w/2,b),'#c87c48');
        }
      }
      sign(ctx,f,m,6.0,y+3.26,.60,.23,'GUS’S GOOD TIMES DELI');return;
    }
    case 'w263674760': {
      const f=faces[2],m=f.length*.54;for(const a of [m-2.65,m+2.65])f.band(a-.40,a+.40,base+.15,base+4.92,.39,'#965f4b');
      f.band(m-2.3,m+2.3,base+2.69,base+2.98,.78,'#465158');sign(ctx,f,m,3.6,base+3.48,.67,.31,'Casey’s');return;
    }
    case 'w1314690930': return frontage(ctx,3,'D.P. Dough','#444547');
    case 'w1473481098': {
      const f=faces[2];f.band(.14,f.length-.14,base+2.81,base+3.48,.55,'#4b5050');
      f.band(.76,2.1,base+.12,base+2.76,.33,'#a6463d');sign(ctx,f,f.length*.47,7.3,base+2.92,.43,.60,'YACHT CLUB');return;
    }
    case 'w1314690929': {
      const f=faces[0],m=f.length/2;
      pitched(ctx,f,m,f.length-.12,2.5,base+2.70,1.0,.86,'#b6a68e','#707269');
      f.band(m-1.3,m+1.3,base+.1,base+2.34,.25,'#876448');sign(ctx,f,m,5.95,base+3.67,.63,.41,'HALF BARREL');return;
    }
    case 'w263688797': {
      const f=faces[1],m=f.length/2;f.band(.20,f.length-.22,base+2.72,base+3.13,.66,'#4a4e56');
      for(const h of [.58,1.04])bar(ctx,f,m,1.92,base+h,f.length-.25,.055,.055,'#b5a782');
      for(let j=.4;j<f.length;j+=2.3)bar(ctx,f,j,1.92,base+.57,.05,.05,.97,'#b5a782');return;
    }
    case 'r14265758': return churchStreet(ctx);
    case 'w263695685': return hospitalMain(ctx);
    case 'w533840115': return hospitalSouth(ctx);
    case 'w833709117': return commons(ctx);
    case 'w1187511690': return rambler(ctx);
    case 'w155024633': return temple(ctx);
    case 'w263674015': return sunspot(ctx);
    case 'w263688100': return mellow(ctx);
    case 'w263584708': return solarBank(ctx);
    case 'w263574581': return frontage(ctx,4,"MOE'S",'#414443','gable');
    case 'w263701397': return frontage(ctx,0,'Cool Beans','#c0ac89','gable');
    case 'w1158268986': {
      lowerShops(ctx,[0,1],'#45484d','#685783');
      for(const f of [faces[0],faces[1],faces[3]])f.band(0,f.length,base+3.72,base+4.04,.70,'#bc76c3');
      return;
    }
    case 'w263683756': {
      const f=faces[4],m=f.length*.48,w=12.7;
      portico(ctx,f,m,w,2.28,base,3.1,'#b29975','#876d52');
      for(let i=0;i<17;i++)f.panel(m-w/2,m+w/2,base+2.2+i*.133,base+2.313+i*.133,.28,'structure',i%3?'#947456':'#85664a');
      sign(ctx,f,m,w*.77,base+3.48,.65,.37,'SALOON 16');
      return;
    }
    case 'w686489243': {
      const f=faces[18],m=f.length*.55,y=base+5.1;
      f.band(m-.13,m+.13,y-1.45,y+1.60,.28,'#aa493e');
      f.band(m-1.02,m+1.02,y+.31,y+.54,.30,'#aa493e');
      return;
    }
    case 'w1158268148': {
      const f=faces[5],w=f.length-.46,m=f.length/2;
      glazingBay(f,.20,w,base+.25,base+5.25,7,2,'#666863','#64828a',.15);
      portico(ctx,f,m,w,2.99,base,5.25,'#b2a592','#8f775e');
      bar(ctx,f,m,1.48,base+5.25,w+.38,3.05,.18,'#9b7c55');
      sign(ctx,f,m,Math.min(9,w*.87),base+.3,.57,3.15,'REDEEMER CHURCH');
      return;
    }
    case 'w1187508623': {
      const f=faces[1],m=f.length*.53;
      pitched(ctx,f,m,2.6,1.2,base+2.62,.33,1.05,'#9c5246','#9d4b3f');
      for(const s of [m-1.13,m+1.13])f.band(s-.12,s+.12,base+.10,base+2.72,.27,ivory);
      return;
    }
    case 'w1065362174': {
      for(const i of [1,13]){
        const f=faces[i],s=f.length/2;
        gothicWindow(ctx,f,s,base+2.35,Math.min(top-.5,base+8.1),Math.min(3.4,f.length*.52),'#7c6859','#d3c3a7',.30);
        f.band(s-.75,s+.75,base+4.1,base+4.19,.40,'#d0bfa2');
      }
      return;
    }
    case 'w263694630': {
      const f=faces[4],m=f.length*.66,w=3.4;
      const n=9;
      for(let i=0;i<n;i++){
        const a=Math.PI*i/n,b=Math.PI*(i+1)/n;
        const p=(t,d)=>f.point(m+Math.cos(t)*w/2,base+2.75+Math.sin(t)*.72,d);
        ctx.batch.quad('structure',p(a,.25),p(b,.25),p(b,1.75),p(a,1.75),'#39495b');
      }
      return;
    }
    case 'w729748724':
      for(const i of [0,4,7,13,16])if(faces[i].length>7)balconies(ctx,i,0,faces[i].length,Math.max(1,Math.round(faces[i].length/9)),1,5,3.25);
      return;
    case 'w263701575':
      for(const i of [0,5,15])if(faces[i].length>7)balconies(ctx,i,0,faces[i].length,Math.max(1,Math.round(faces[i].length/8)),3,8,3.16);
      return;
    case 'w995660430':
      balconies(ctx,1,4,faces[1].length-4,4,1,5,3.3,'#414647');
      return;
    case 'w995660432':
      lowerShops(ctx,[5,6],'#514e42','#a16d4f');
      balconies(ctx,5,1.1,14.6,2,2,6,3.2,'#5f6260');
      return;
    case 'w958506964': return lowerShops(ctx,[1,4,7],'#3f4649','#755943');
    case 'r13312634': return lowerShops(ctx,[52,55,56],'#4b5050','#dad9ca');
    case 'w1433410251': return lowerShops(ctx,[0,2,3],'#353f45','#4d5354');
    case 'w1471986709': return lowerShops(ctx,[6,10,11],'#404142','#916348');
    case 'w1472064549': return lowerShops(ctx,[0,1],'#494844','#a99b80');
    case 'w1433480533': return lowerShops(ctx,[0],'#434547','#8a7363');
    case 'w263588255': {
      const f=faces[0];
      portico(ctx,f,f.length*.48,f.length-.6,1.35,base,2.94,'#6b655a','#6e6254');
      return;
    }
  }
}
