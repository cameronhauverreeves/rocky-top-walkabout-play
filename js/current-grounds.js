// Survey corrections to construction parcels on Cumberland, Lake and Laurel
// Avenues and along the south shore of the Tennessee River.
// Building plans are traced from georeferenced aerials. Published finished
// elevations establish the storey counts, skybridge and open parking structure.
// https://www.sbginc.us/projects-1/liv-knoxville
// https://subtextliving.com/subtext-debuts-ever-knoxville-expanding-its-student-housing-presence-across-tennessee/
function building(id,name,type,levels,height,ring,tags={}) {
  return {id,name,type,levels,height,ring,holes:[],tags};
}
const laurelSite=[[-528.48,-484.56],[-483.73,-504.78],[-517.59,-579.74],[-562.34,-559.54]];
// The two traced decks on either side of the construction lane are still being
// framed. Core Spaces schedules the block for 2027; the model shows an open shell.
const hubSite=[[-462.91,-230.65],[-440.98,-240.71],[-423.59,-201.13],[-360.13,-227.84],[-398.96,-311.38],[-482.63,-273.9]];
export const currentBuildings=[
  {...building('hub-four-north','Hub Knoxville 18th work site','construction',4,13.0,[[-480.25,-272.5],[-428.5,-296.75],[-419.75,-274.75],[-392.25,-290.5],[-382.75,-271.5],[-422.25,-253.0],[-426.0,-260.25],[-431.25,-257.75],[-425.5,-246.25],[-462.25,-233.5]]),holes:[[[-450.75,-267.5],[-442.25,-271.5],[-441.25,-268.5],[-446.25,-266.0],[-443.5,-258.75],[-449.0,-256.25]]]},
  {...building('hub-four-south','Hub Knoxville 18th construction deck','construction',3,10.1,[[-439.0,-238.25],[-421.25,-246.25],[-418.75,-241.75],[-381.0,-264.25],[-362.5,-228.75],[-423.0,-202.75]]),holes:[[[-421.0,-225.0],[-415.25,-228.5],[-405.25,-215.25],[-411.5,-211.5]]]},
  building('laurel-garage-east','Laurel Avenue Garage east wing','parking',3,8.5,[[-559.25,-553],[-523.75,-569.5],[-521.25,-564],[-517,-566],[-491.5,-510.5],[-495,-508.5],[-493.5,-503.75],[-529.75,-487.25]]),
  building("livano-north","Livano Knoxville","apartments",5,17.1,[[838.33,196.33],[849.67,177.0],[915.33,219.0],[909.0,231.0],[908.67,227.33],[893.67,242.67],[875.0,230.33],[878.33,222.67],[850.0,204.33],[847.0,205.33],[845.33,200.33]]),
  building("livano-river","Livano Knoxville riverfront residences","apartments",5,17.1,[[816.0,267.0],[835.67,277.67],[856.33,278.0],[854.0,287.0],[864.67,286.0],[866.0,294.67],[850.67,297.67],[833.67,298.33],[836.0,371.33],[844.0,373.33],[835.67,374.0],[836.33,389.33],[779.67,394.0],[780.33,375.67],[782.33,352.33],[786.0,345.0],[798.67,342.67],[799.0,366.33],[819.0,366.33],[818.0,345.33],[805.33,345.67],[805.33,338.67],[818.0,338.0],[818.0,332.67],[788.33,336.33],[786.0,323.0],[790.0,312.33],[813.33,309.0],[812.67,301.0],[801.0,299.67],[802.33,293.33]]),
  building("livano-pool","Livano Knoxville pool court","apartments",5,17.1,[[834.33,232.0],[880.67,253.0],[878.67,260.67],[880.67,293.0],[868.0,294.33],[864.67,286.0],[854.33,287.33],[856.33,278.0],[855.67,266.0],[824.67,255.67]]),
  building("livano-hall","Livano Knoxville east wing","apartments",5,17.1,[[869.0,294.0],[880.67,293.0],[883.33,332.0],[885.67,353.0],[886.0,371.33],[872.0,372.33],[870.33,346.67],[871.33,346.33]]),
  building("livano-deck","Livano parking deck","parking",5,14.1,[[833.67,298.67],[868.67,296.33],[871.0,347.33],[870.0,347.67],[872.0,370.33],[836.0,371.67]]),
  building("livano-bridge","Livano skybridge","bridge",3,11.1,[[875.33,230.33],[879.33,232.33],[873.67,249.67],[869.33,247.67]],{"building:min_level":"2"}),
  building("ever-knoxville","EVER Knoxville","apartments",14,45.6,[[-597.33,-36.59],[-550.69,-57.7],[-545.54,-44.45],[-531.05,-51.32],[-521.73,-29.47],[-548.97,-18.18],[-554.37,-31.68],[-557.07,-35.12],[-575.73,-26.77],[-573.52,-22.11],[-571.55,-23.09],[-564.19,-10.33],[-580.88,-1.74]]),
  building("ever-court","EVER courtyard podium","parking",4,13.1,[[-575.73,-26.77],[-557.07,-35.12],[-554.37,-31.68],[-548.73,-18.18],[-564.19,-10.57],[-571.55,-23.34],[-573.52,-22.11]]),
];
const residence={family:'apartment',wall:'#aa806c',trim:'#d0cfca',glass:'#687881',material:'Brick',bays:3.15,roof:'flat',roofColor:'#73716d',feature:'canopy'};
const unfinished={family:'industry',entry:false,roof:'flat',roofColor:'#bba98e',hideFaces:Array.from({length:20},(_,i)=>i)};
export const currentProfiles={
  'hub-four-north':unfinished,'hub-four-south':{...unfinished},
  'laurel-garage-east':{family:'garage',wall:'#b49583',trim:'#c8c6bd',material:'Concrete',roof:'flat',roofColor:'#c1bfb6',entry:false},
  'livano-north':{...residence,roofColor:'#b9b8b1',entry:[4,.6]},
  'livano-river':{...residence,entry:[13,.42]},
  'livano-pool':{...residence,roofColor:'#b9b8b1',entry:[10,.4]},
  'livano-hall':{...residence,entry:[2,.46]},
  'livano-bridge':{family:'curtain',material:'Metal',roofColor:'#858783',entry:false},
  'livano-deck':{family:'garage',material:'Concrete',roof:'flat',roofColor:'#b5b3a9',entry:false},
  'ever-knoxville':{family:'tower',wall:'#57575c',trim:'#c2bdb4',glass:'#687b86',material:'Metal',windows:'punched',bays:3.65,entry:[10,.43],roof:'flat',roofColor:'#c7c7bf',feature:'canopy'},
  'ever-court':{family:'garage',entry:false,roof:'flat',roofColor:'#c3b7a6',material:'Concrete'}
};
for(const [id,profile] of Object.entries(currentProfiles)){
  profile.source=id.startsWith('hub-four')?'https://schenkplus.com/properties/hub-knoxville-building-04/':
    id.startsWith('livano')?'https://www.sbginc.us/projects-1/liv-knoxville':
    id.startsWith('ever')?'https://subtextliving.com/subtext-debuts-ever-knoxville-expanding-its-student-housing-presence-across-tennessee/':
      'https://www.covenanthealth.com/blog/fsrmc-opens-new-critical-care-department/';
}
export const currentCover=[
  {type:'gravel',ring:hubSite},
  {type:'soil',ring:[[-422.25,-296.5],[-399.5,-309.0],[-392.25,-292.5],[-418.5,-280.0]]},
  {type:'concrete',ring:[[-463.75,-233.75],[-381.0,-270.75],[-378.0,-265.75],[-440.5,-237.0],[-440.25,-239.25],[-462.25,-230.75]]},
  {type:'wood',ring:[[751.33,382.0],[752.0,358.0],[762.0,325.33],[765.67,303.33],[777.67,271.0],[791.33,240.67],[807.0,210.0],[811.0,193.33],[825.33,171.0],[840.67,160.0],[856.0,156.33],[868.67,150.33],[881.0,140.33],[899.33,125.33],[911.33,121.0],[916.67,121.0],[889.0,149.67],[861.0,165.67],[848.33,172.67],[839.33,179.0],[827.67,202.0],[823.67,213.0],[806.67,248.0],[799.0,271.33],[789.67,297.33],[779.33,329.67],[772.33,352.67],[768.0,370.0],[778.0,374.33],[780.0,388.0],[769.0,382.33],[763.67,384.33],[761.0,394.0]]},
  {type:'concrete',ring:laurelSite},
  {type:'mulch',ring:[[-561.5,-559],[-518.2,-578.5],[-517.6,-575.6],[-560.2,-556.2]]},
  {type:'grass',ring:[[-518.2,-578.5],[-484.8,-505.4],[-487.4,-505.1],[-520.6,-577.1]]},
  {type:'concrete',ring:[[-586.88,-37.51],[-594.23,-34.41],[-580.05,-3.19],[-520.13,-29.82],[-531.63,-55.33],[-545.65,-49.7],[-550.75,-59.91],[-589.73,-42.19]]},
  {type:'grass',ring:[[886.63,342.43],[885.56,306.74],[887.7,288.48],[893.87,268.89],[939.17,220.87],[935.69,216.85],[856.36,164.66],[841.57,162.67],[808.55,220.25],[762.78,306.25],[774.86,311.08],[747.05,399.16],[889.31,388.87]]},
  {type:'concrete',ring:[[758.0,374.0],[761.33,353.33],[768.67,323.67],[776.0,295.0],[787.67,267.33],[803.0,230.67],[818.67,196.33],[835.0,173.0],[853.67,164.67],[857.67,166.67],[849.33,175.67],[842.0,180.0],[832.33,194.67],[816.67,227.0],[801.33,263.33],[788.0,296.0],[778.67,326.67],[772.0,352.33],[767.33,369.0],[769.33,375.0],[780.67,377.0],[780.33,381.33],[768.0,380.0],[760.33,383.33],[757.33,382.0]]},
  {type:'concrete',ring:[[816.67,220.67],[823.33,210.67],[838.0,207.0],[847.0,210.67],[850.0,203.67],[853.67,206.33],[851.0,213.67],[875.33,223.33],[874.67,227.67],[847.67,216.67],[836.33,213.67],[827.33,216.67],[825.33,221.0]]},
  {type:'concrete',ring:[[782.67,336.67],[817.0,334.0],[818.0,338.33],[782.0,342.0]]},
  {type:'concrete',ring:[[810.0,255.33],[823.0,260.33],[826.0,256.0],[829.67,258.0],[827.0,264.0],[811.67,259.33]]},
  {type:'concrete',ring:[[823.0,225.0],[830.33,229.0],[835.0,220.67],[837.67,222.0],[832.33,234.33],[823.0,229.67]]},
  {type:'pavers',ring:[[816.33,267.33],[825.67,254.33],[856.33,265.33],[856.67,278.0],[836.0,279.0]]},
  {type:'water',ring:[[825.0,261.33],[828.67,259.67],[848.0,267.0],[845.0,275.0],[839.0,274.67],[823.33,267.0]]},
  {type:'concrete',ring:[[784.33,348.67],[789.33,342.0],[816.67,340.0],[820.0,345.0],[820.0,366.33],[814.67,366.33],[814.67,349.33],[790.0,350.33]]},
  {type:'concrete',ring:[[801.33,293.33],[810.33,280.0],[833.0,279.33],[839.33,288.33],[836.67,297.0],[814.0,300.33],[807.67,298.67]]},
  {type:'asphalt',ring:[[835.0,221.67],[841.0,212.67],[875.0,224.67],[876.67,229.0],[893.67,240.33],[900.0,238.0],[912.33,230.33],[914.33,233.0],[905.33,240.0],[897.33,246.33],[896.0,250.67],[899.33,255.0],[894.0,264.33],[890.67,268.67],[888.33,276.67],[885.33,302.0],[884.67,336.0],[887.33,369.67],[888.67,379.33],[886.33,383.0],[883.0,380.0],[880.0,352.0],[877.0,316.0],[877.33,288.0],[879.33,273.67],[882.33,264.33],[883.33,253.0],[880.33,247.0],[874.67,242.67],[861.67,237.33],[841.67,229.33]]},
  {type:'concrete',ring:[[832.0,223.67],[834.67,220.0],[843.33,216.0],[872.0,228.33],[874.0,232.67],[871.67,234.33],[870.67,230.67],[843.67,220.0],[837.0,223.0]]},
  {type:'mulch',ring:[[839.67,206.0],[846.67,205.33],[845.0,211.0],[839.0,209.67]]},
  {type:'mulch',ring:[[826.0,226.67],[831.67,228.67],[830.0,232.0],[824.33,229.67]]},
  {type:'grass',ring:[[761.0,364.67],[766.33,341.0],[771.67,323.33],[775.33,325.33],[770.0,346.67],[767.0,364.33]]},
];
// The east turnaround is a paved one-way loop with a planted center.
const circle=(x,z,r)=>Array.from({length:36},(_,i)=>{
  const a=i*Math.PI/18;return [x+Math.cos(a)*r,z+Math.sin(a)*r];
});
for(const [type,r] of [['concrete',13.4],['asphalt',12.3],['concrete',7.15],['mulch',5.7],['grass',4.5]]){
  currentCover.push({type,ring:circle(896.5,259.3,r)});
}

// Keep the lawn mask out of the occupied ground-floor footprints.
currentCover.push(...currentBuildings.filter(b=>b.type!=='bridge').map(b=>({type:'concrete',ring:b.ring,holes:b.holes})));

// These details share the height and face frames of the ordinary building shell.
export function addCurrentDetails(ctx){
  const {building,faces,top,base,storyHeight,floorY,batch}=ctx,id=building.id;
  if(!currentProfiles[id])return;
  if(id.startsWith('hub-four')){
    const floors=building.levels,spacing=building.height/floors;
    for(let floor=1;floor<floors;floor++)ctx.roof(building.ring,building.holes,top-spacing*floor,'#b3aa98');
    for(const f of faces){
      const bays=Math.max(1,Math.round(f.length/5.6));
      for(let j=0;j<bays;j++){
        const p=f.point(j*f.length/bays,0,-.23),bottom=ctx.groundHeight(p[0],p[2])-.20;
        ctx.box(p[0],(top+bottom)/2,p[2],.36,top-bottom,.36,0,'#9e967f');
      }
      for(let floor=0;floor<floors;floor++){
        const y=top-floor*spacing;
        f.band(0,f.length,y-.21,y+.025,.025,'#c0b39a',-.36);
      }
      // Timber framing at the leading edge of the northern deck.
      if(id==='hub-four-north'&&f.length>12) {
        const count=Math.floor(f.length/1.3);
        for(let j=0;j<count;j++)f.panel(j*f.length/count,j*f.length/count+.11,top+.03,top+2.73,-.04,'structure','#af8c69');
        f.band(0,f.length,top+2.65,top+2.80,.04,'#ac8966',-.11);
      }
    }
    return;
  }
  if(id==='livano-deck'){
    const [a,b,,,c,d]=building.ring;
    const across=(v,t)=>[0,1].map(i=>(a[i]*(1-t)+b[i]*t)*(1-v)+(d[i]*(1-t)+c[i]*t)*v);
    for(let j=1;j<26;j++){
      const v=j/26,thickness=.0016;
      for(const [l,r] of [[.025,.17],[.37,.51],[.52,.66],[.84,.978]]){
        const stripe=[[v,l],[v,r],[v+thickness,r],[v+thickness,l]];
        batch.quad('structure',...stripe.map(([f,t])=>{const p=across(f,t);return[p[0],top+.045,p[1]];}),'#eee9cf');
        if(j===25)continue;
        const station=(j+.5)/26,[x,z]=across(station,(l+r)/2);
        const seed=Math.abs(Math.round(x*17+z*7));
        if(seed%13>6)continue;
        const start=across(station,l),end=across(station,r);
        const yaw=Math.atan2(end[0]-start[0],end[1]-start[1])+(seed%3?0:Math.PI);
        ctx.roofParking.push({x,z,y:top+.025,yaw,lot:id});
      }
    }
    return;
  }
  if(id==='ever-court'){
    const [a,b,,c,d]=building.ring;
    const at=(u,v)=>[0,1].map(i=>(a[i]*(1-u)+b[i]*u)*(1-v)+(d[i]*(1-u)+c[i]*u)*v);
    function tile(u,v,r,s,h,color){
      batch.quad('structure',...[[u,v],[r,v],[r,s],[u,s]].map(([x,y])=>{const p=at(x,y);return[p[0],top+h,p[1]];}),color);
    }
    tile(.14,.17,.64,.80,.055,'#ded8c5');tile(.16,.19,.62,.78,.063,'#6caab1');
    return;
  }
  if(id==='ever-knoxville'){
    // Narrow ivory piers with a dark, two-storey lower band frame the Lake frontage.
    for(const k of [0,2,4,9,12]){
      const f=faces[k];if(f.length<8)continue;
      const n=Math.max(1,Math.round(f.length/10));
      for(let i=0;i<=n;i++){
        const s=i===n?f.length-.34:Math.max(.34,i*f.length/n);
        f.panel(s-.30,s+.30,base+6.6,top,.16,'structure','#bab9b4');
      }
      f.band(0,f.length,base+6.15,base+6.48,.22,'#c1beb7');
    }
    return;
  }
  if(!id.startsWith('livano')||building.type!=='apartments')return;
  const publicFaces={
    'livano-north':[1,5,7], 'livano-pool':[0,3,10],
    'livano-hall':[2], 'livano-river':[12,13,15,27,30]
  }[id]||[];
  for(const k of publicFaces){
    const f=faces[k];if(!f||f.length<7)continue;
    // Grey upper siding, brick lower storeys, projecting slab and metal balustrade.
    const bays=Math.max(1,Math.round(f.length/3.15));
    for(let row=3;row<5;row++){
      const floor=floorY+row*storyHeight;
      if(floor<top-.85)f.panel(0,f.length,floor-.46,Math.min(top,floor+.80),.035,'structure','#c4c5c2');
      for(let j=0;j<=bays;j++){
        const pos=j*f.length/bays;
        f.panel(Math.max(0,pos-.15),Math.min(f.length,pos+.15),floor+.80,Math.min(top,floor+storyHeight-.46),.035,'structure','#c4c5c2');
      }
    }
    for(let j=1;j<bays;j+=3){
      const mid=(j+.5)*f.length/bays,half=Math.min(1.43,f.length/bays*.46),lo=mid-half,hi=mid+half;
      for(let row=1;row<5;row++){
        const floor=floorY+row*storyHeight;
        if(floor>top-1.35)continue;
        f.band(lo,hi,floor-.17,floor,1.42,'#9b9c95');
        for(const h of [.14,.54,.96])f.panel(lo,hi,floor+h,floor+h+.055,1.38,'structure','#4c5050');
        for(let n=0;n<=6;n++){const s=lo+(hi-lo)*n/6;f.panel(s-.024,s+.024,floor,floor+1.0,1.39,'structure','#525655');}
        for(const side of [lo,hi])batch.quad('structure',f.point(side,floor+.94,.035),f.point(side,floor+.94,1.42),
          f.point(side,floor+1.01,1.42),f.point(side,floor+1.01,.035),'#4c5050');
      }
    }
  }
}
