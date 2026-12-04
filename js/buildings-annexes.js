// The eastern science complex has a single mapped outline but two quite
// different street elevations. Keep the LiDAR roof and both original entrances.
const offices='https://bess.tennessee.edu/facilities/';
const resources='https://classrooms.utk.edu/arb/';
const steam='https://www.icthomasson.com/markets/projects/pwr-the-university-of-tennessee';
const plantAerial='https://storymaps.arcgis.com/stories/e29922b1211a4f5ea46a41fdab8b8cf9';
const agPlan='https://eastern.tennessee.edu/wp-content/uploads/sites/62/2023/07/Roundup-Packet-2023-Complete-to-Send.pdf#page=22';
const campusPlan='https://assets.simpleviewinc.com/simpleview/image/upload/v1/clients/knoxville/Donor_Lots_Football_Parking_Map_2023_7_30_23_FINAL_b8c5be98-6e3c-49fd-bf3c-151663533466.pdf';
const aerial='https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer';
const terrace=(name,entry,stories,wall,id)=>({
  name,entry,stories,wall,trim:'#d0c4b0',family:'cottage',windows:'punched',bays:2.9,roof:'gable',
  source:'https://calendar.utk.edu/'+id
});
const plant=(name,entry,stories,wall,more={})=>({
  name,entry,stories,wall,trim:'#9faaa5',family:'industry',windows:'sparse',bays:6.2,roof:'flat',
  source:plantAerial,...more
});
export const annexProfiles={
  w962546890:{family:'cottage',stories:2,bays:3.1,wall:'#ada191',trim:'#d2c8b7',roof:'hip',entry:[3,.56],source:campusPlan},
  w962546895:{family:'lodge',stories:2,bays:3.5,wall:'#a48c78',trim:'#cdc4b4',roof:'gable',entry:[7,.56],source:campusPlan},
  w962546897:{family:'lodge',stories:2,bays:3.4,wall:'#a68972',trim:'#cec4ae',roof:'hip',entry:[6,.49],source:campusPlan},
  w963578288:{family:'cottage',stories:2,bays:2.7,wall:'#ae977e',trim:'#caba9d',roof:'hip',entry:[14,.58],source:campusPlan},
  w1187508621:{family:'apartment',stories:2,bays:3.65,wall:'#a58b76',trim:'#c5baac',roof:'flat',entry:[7,.39],source:aerial},
  w1314246177:{family:'collegiate',stories:3,bays:3.45,wall:'#96614b',trim:'#d1c1a6',roof:'hip',entry:[5,.55],source:aerial},
  w1408457307:{family:'utility',stories:1,bays:6.8,wall:'#a29177',trim:'#b4ad97',roof:'gable',entry:[2,.40],windows:'sparse',source:campusPlan},
  w155024617:{family:'industry',stories:1,bays:7.4,wall:'#b2ada3',trim:'#9d9f95',roof:'gable',entry:[3,.49],windows:'sparse',source:campusPlan},
  w1187507792:{name:'North Greenhouse complex',family:'industry',stories:1,height:4.3,survey:false,bays:2.4,wall:'#9baba6',trim:'#c3c9c0',roof:'flat',entry:[2,.36],windows:'none',source:agPlan},
  w155024596:{family:'industry',stories:1,height:2.6,survey:false,bays:2.25,wall:'#98aaa5',trim:'#b6c1b9',roof:'flat',entry:0,windows:'none',source:agPlan},
  w155024605:{family:'industry',stories:1,bays:2.6,wall:'#a1ada4',trim:'#b9c5bc',roof:'flat',entry:0,windows:'none',source:agPlan},
  w155024620:{family:'industry',stories:1,bays:6.1,wall:'#a29d91',roof:'gable',windows:'sparse',entry:[3,.61],source:agPlan},
  w155024614:{family:'utility',stories:1,bays:5.5,wall:'#9a8d78',roof:'flat',entry:0,windows:'sparse',source:agPlan},
  w1187508043:{family:'utility',stories:1,height:3.5,survey:false,bays:4.2,wall:'#9a856f',trim:'#afa18d',roof:'gable',roofRise:.86,entry:0,source:agPlan},
  w155024569:{name:'Academic Resources Building and Science & Engineering Research Facility',family:'collegiate',stories:6,entry:[3,.29],bays:3.6,
    wall:'#925e47',trim:'#d2c5b0',glass:'#5e7074',roof:'flat',source:resources,
    blankFaces:[3,4,7,8,17,23],feature:'steps'},
  w155024615:{name:'Biosystems Engineering and Environmental Science Office Building',family:'collegiate',entry:[0,.22],stories:3,bays:3.2,
    wall:'#a16851',trim:'#b39e88',glass:'#68726e',roof:'gable',blankFaces:[1,3],source:offices},
  w1187508073:terrace('Architecture Research Annex',[0,.50],2,'#aa8d73','architecture_research_annex_761'),
  w1187508074:terrace('2110 Terrace Avenue',[0,.38],1,'#af9c88','2110_terrace_avenue_474'),
  w1187508076:terrace('2106 Terrace Avenue',[2,.60],2,'#a7a294','2106_terrace_avenue_468'),
  w962546896:terrace('2101 Terrace Avenue',[3,.5],2,'#a4866d','2101_terrace_avenue_480'),
  w833709132:plant('Steam Plant',[12,.81],4,'#a27b66',{source:steam,blankFaces:[8,12,17]}),
  w1187508064:plant('Steam Plant service building',[0,.47],1,'#aa9d84'),
  w1187508060:plant('Steam Plant maintenance shed',[0,.24],1,'#68827d',{roof:'gable',blankFaces:[0,1,2,3]}),
  w1187508061:plant('Steam Plant service yard building',[3,.5],1,'#987162')
};
function block(ctx,f,u,height,depth,width,h,d,color,key){
  const p=f.point(u,height,depth);ctx.box(p[0],height,p[2],width,h,d,-Math.atan2(f.dz,f.dx),color,key);
}
function grade(ctx,f,u,d=0){
  const p=f.point(u,0,d);return ctx.groundHeight(p[0],p[2]);
}
function glazing(f,a,b,y,top,depth,count=3){
  if(top<=y||a>=b)return;
  f.panel(a,b,y,top,depth,'walls-campusWindow','#50646a');
  for(let i=0;i<=count;i++){const s=a+(b-a)*i/count;f.panel(s-.044,s+.044,y,top,depth+.03,'structure','#afafa4');}
  f.panel(a,b,y+(top-y)*.63,y+(top-y)*.63+.08,depth+.036,'structure','#a5a69c');
}
function resourceRamp(ctx,f,u){
  const g=grade(ctx,f,u,4),y=grade(ctx,f,u,.5)+.09,half=1.62,reach=4.7;
  const sample=(d,s)=> y+(grade(ctx,f,u+s,reach)-y)*Math.max(0,Math.min(1,(d-.77)/(reach-.77)));
  for(let j=0;j<5;j++){
    const d0=reach*j/5,d1=reach*(j+1)/5,p=(s,d)=>f.point(u+s,sample(d,s),d);
    ctx.batch.quad('concrete',p(-half,d0),p(half,d0),p(half,d1),p(-half,d1),'#afa89a');
    for(const side of [-1,1]){
      const s=side*half,a=p(s,d0),b=p(s,d1),height=.52;
      const a1=a.slice(),b1=b.slice();a1[1]+=height;b1[1]+=height;
      ctx.batch.quad('walls-unionMasonry',a,b,b1,a1,'#bf9680',[[0,0],[(d1-d0)/3,0],[(d1-d0)/3,.45],[0,.45]]);
      const c=p(s+side*.22,d0),d=p(s+side*.22,d1);c[1]+=height;d[1]+=height;
      ctx.batch.quad('structure',a1,b1,d,c,'#d6c6a8');
    }
  }
  ctx.access.add(f,u,half,reach,sample);
  glazing(f,u-1.05,u+1.05,y+.04,y+2.62,.10,2);
  for(const off of [-1,1])block(ctx,f,u+off*1.20,y+1.45,.13,.23,2.84,.24,'#d6c9b0');
  block(ctx,f,u,y+2.77,.13,2.62,.26,.24,'#d6c9b0');
}
function scienceComplex(ctx){
  // Stone-dressed triplet sash windows, including the downhill half basement.
  const f=ctx.faces[3],first=grade(ctx,f,f.length*.29);const half=1.24;
  for(const faceIndex of [3,4,7,8]){
    const face=ctx.faces[faceIndex],n=Math.max(1,Math.round(face.length/3.8));
    for(let i=0;i<n;i++){
      const u=(i+.5)*face.length/n,g=grade(ctx,face,u,.16);
      for(const y of [first-3.15,first+.94,first+4.62,first+8.28]){
        if(y+2<g||y+2>60.8||(faceIndex===3&&Math.abs(u-f.length*.29)<2&&y===first+.94))continue;
        face.panel(u-half-.13,u+half+.13,y-.13,y+2.17,.10,'structure','#c5b59a');
        glazing(face,u-half,u+half,y+.04,y+2.0,.132,3);
        block(ctx,face,u,y-.08,.15,2*half+.44,.16,.27,'#cec4b2');
      }
    }
  }
  resourceRamp(ctx,f,f.length*.29);
  // The modern research wing's tall non-repeating cornice and punched,
  // square stone surrounds are visible from Middle Drive below The Hill.
  const east=ctx.faces[17],floor=grade(ctx,east,east.length*.55);
  for(let k=0;k<7;k++){
    const y=floor+1.19+k*4.35;
    if(y+2.3>72.7)break;
    for(let i=0;i<11;i++){
      const u=(i+.5)*east.length/11;
      block(ctx,east,u,y+1.01,.075,2.60,2.29,.12,'#c8b9a1');
      glazing(east,u-1.07,u+1.07,y+.08,y+2.01,.152,2);
    }
    if(k%2===0)block(ctx,east,east.length/2,y+3.16,.073,east.length,.16,.12,'#c5b49a');
  }
  // A glazed gable spans the light concrete entrance pavilion on Circle Drive.
  const atrium=ctx.faces[23],w=Math.min(10.4,atrium.length*.8),u=atrium.length*.54,y=grade(ctx,atrium,u);
  glazing(atrium,u-w/2,u+w/2,y+.24,y+6.09,.18,6);
  for(const x of [-.5,0,.5])block(ctx,atrium,u+w*x,y+3.38,.25,.39,6.50,.64,'#cac3b0');
  for(const h of [2.90,6.04])block(ctx,atrium,u,y+h,.33,w+.65,.60,.92,'#cbc5b6');
  const p=(x,h)=>atrium.point(u+x,y+h,.24);
  ctx.batch.tri('walls-campusWindow',p(-w*.45,6.37),p(w*.45,6.37),p(0,9.66),'#566c72');
  for(let i=-2;i<=2;i++){const x=i*w*.134;atrium.panel(u+x-.052,u+x+.052,y+6.39,y+9.66-3.28*Math.abs(x)/(w*.45),.27,'structure','#a5aca5');}
}
function biologyOffice(ctx){
  // Each short brick end comes to a point and has two columns of openings,
  // a single high attic window, and an oval louver directly under the peak.
  for(const edge of [1,3]){
    const f=ctx.faces[edge],u=f.length/2;
    for(const h of [24.8,28.32,31.82]){
      for(const side of [-1,1]){
        const x=u+side*f.length*.185;f.panel(x-.70,x+.70,h,h+1.76,.12,'walls-campusWindow','#596562');
        block(ctx,f,x,h-.045,.16,1.57,.12,.24,'#ccb6a0');
      }
    }
    glazing(f,u-.56,u+.56,34.88,36.12,.12,1);
    const pt=k=>f.point(u+.20*Math.cos(k*Math.PI/8),36.58+.31*Math.sin(k*Math.PI/8),.16);
    for(let k=0;k<16;k++)ctx.batch.tri('structure',f.point(u,36.58,.16),pt(k),pt(k+1),'#615a48');
  }
}
function porch(ctx,whole,depth,posts){
  const f=ctx.entry.face,u=f.length*ctx.entry.fraction,w=Math.min(f.length*.91,whole);
  const y=ctx.entry.ground+.09,deck=Math.min(y+.47,grade(ctx,f,u,depth)+.60),h=2.65;
  block(ctx,f,u,deck-.125,depth*.50,w,.25,depth,'#b3a694');
  block(ctx,f,u,deck+h,depth*.48,w+.36,.22,depth+.32,'#bdb9ab');
  for(let k=0;k<posts;k++){
    const x=u+(k/(posts-1)-.5)*(w-.54);
    block(ctx,f,x,deck+h*.5,depth-.22,.18,h,.18,'#c6c2b2');
  }
  for(const side of [-1,1]){
    const x=u+side*(w/2-.24);
    block(ctx,f,x,deck+.91,depth*.5,.075,.12,depth-.33,'#bbb7a7');
    for(let d=.44;d<depth-.33;d+=.22)block(ctx,f,x,deck+.48,d,.043,.86,.043,'#bcb7a7');
  }
  const mid=Math.min(1.23,w*.24);
  for(let j=0;j<3;j++)block(ctx,f,u,deck-(j+1)*.14-.05,depth+.16+j*.30,2*mid,.14,.31,'#aaa495');
  ctx.access.add(f,u,w/2,depth,(d,s)=>deck);
  ctx.access.add(f,u,mid,depth+.94,d=>d<=depth?deck:deck-Math.min(3,Math.ceil((d-depth)/.30))*.14);
}
function flue(ctx,x,z,lower,upper,r){
  const n=12,pt=(k,h,rad)=>[x+Math.cos(k*2*Math.PI/n)*rad,h,z+Math.sin(k*2*Math.PI/n)*rad];
  for(let k=0;k<n;k++){
    ctx.batch.quad('structure',pt(k,lower,r),pt(k+1,lower,r),pt(k+1,upper,r*.83),pt(k,upper,r*.83),'#9a9a8d');
    ctx.batch.quad('structure',pt(k,upper,r*.83),pt(k+1,upper,r*.83),pt(k+1,upper+.12,r*.87),pt(k,upper+.12,r*.87),'#b0b0a0');
    ctx.batch.tri('structure',[x,upper+.005,z],pt(k,upper+.006,r*.79),pt(k+1,upper+.006,r*.79),'#53564e');
  }
}
function steamPlant(ctx){
  // The 300-ft coal chimney was removed in the gas conversion. These short
  // rooftop projections are at the peaks retained in the full 3DEP surface.
  for(const [x,z,lo,hi,r] of [[346.9,511.8,40.0,47.5,.91],[337.5,520.8,37.5,47.5,1.0],[335.0,530.0,37.0,48.3,1.22],[354.8,539.5,37.0,47.8,.97]])flue(ctx,x,z,lo,hi,r);
  for(const index of [8,12]){
    const f=ctx.faces[index],n=Math.max(2,Math.round(f.length/4.8)),g=grade(ctx,f,f.length*.44);
    for(let i=0;i<n;i++){
      const x=(i+.5)*f.length/n;
      block(ctx,f,x,g+5.05,.08,2.56,5.44,.14,'#716c61');
      for(let y=2.6;y<7.66;y+=.31)block(ctx,f,x,g+y,.18,2.31,.075,.12,'#a09d8f');
      if(i%2===0)glazing(f,x-1.12,x+1.12,g+9.16,g+11.32,.126,3);
    }
  }
}
function greenhouse(ctx,lanes){
  // A clipped border footprint at the map's southern limit includes just the
  // headhouse. The two intact adjacent houses retain separate glazing ridges.
  const {frame:f,top,batch}=ctx;
  const y=ctx.building.id==='w155024605'?ctx.base+2.5:top+.02;
  const run=f.w,span=f.d/lanes,section=(u,v,h)=>[f.x+u*f.ux-v*f.uz,h,f.z+u*f.uz+v*f.ux];
  if(ctx.building.id!=='w155024605'){
    const local=ctx.building.ring.map(([x,z])=>[(x-f.x)*f.ux+(z-f.z)*f.uz,-(x-f.x)*f.uz+(z-f.z)*f.ux]);
    const triangles=ctx.THREE.ShapeUtils.triangulateShape(local.map(p=>new ctx.THREE.Vector2(...p)),[]).map(indices=>indices.map(i=>local[i]));
    function clip(poly,axis,edge,sign){
      const out=[];for(let i=0;i<poly.length;i++){
        const a=poly[i],b=poly[(i+1)%poly.length],v=(a[axis]-edge)*sign,w=(b[axis]-edge)*sign;
        if(v>=0)out.push(a);if((v>=0)!==(w>=0))out.push([a[0]+(b[0]-a[0])*v/(v-w),a[1]+(b[1]-a[1])*v/(v-w)]);
      }return out;
    }
    const draw=(poly,yAt,offset,color)=>{
      for(let i=1;i<poly.length-1;i++)batch.tri('structure',...[poly[0],poly[i],poly[i+1]].map(([u,v])=>section(u,v,yAt(v)+offset)),color);
    };
    const n=Math.ceil(run/2.25);
    for(let j=0;j<lanes;j++){
      const a=-f.d/2+j*span,m=a+span/2,b=a+span,rise=Math.min(1.48,span*.26),yAt=v=>y+rise*(1-2*Math.abs(v-m)/span);
      for(const [lo,hi] of [[a,m],[m,b]])for(const triangle of triangles){
        const panel=clip(clip(triangle,1,lo,1),1,hi,-1);if(panel.length<3)continue;
        draw(panel,yAt,0,'#aebcb5');
        for(let k=0;k<=n;k++){
          const u=(k/n-.5)*run;draw(clip(clip(panel,0,u-.048,1),0,u+.048,-1),yAt,.029,'#d1d2c8');
        }
      }
    }
  }
  for(const face of ctx.faces){
    if(face.length<2)continue;
    const n=Math.max(1,Math.round(face.length/1.60)),g=grade(ctx,face,face.length/2);
    glazing(face,.12,face.length-.12,g+.47,Math.max(g+1.94,y-.14),.09,n);
    block(ctx,face,face.length/2,g+.38,.1,face.length,.20,.18,'#b9b8a8');
  }
}
function shedDoors(ctx,edge,bays){
  const f=ctx.faces[edge],w=Math.min(3.55,(f.length/bays)*.59);
  for(let i=0;i<bays;i++){
    const u=(i+.5)*f.length/bays,g=grade(ctx,f,u);
    const h=Math.max(1.90,Math.min(3.28,ctx.top-g-.3));
    f.panel(u-w/2,u+w/2,g+.05,g+h,.11,'structure','#90958b');
    for(let v=.33;v<h;v+=.34)f.panel(u-w/2,u+w/2,g+v,g+v+.032,.13,'structure','#717970');
    block(ctx,f,u,g+h+.083,.13,w+.17,.12,.20,'#a8aa9e');
  }
}
export function addAnnexDetails(ctx){
  const id=ctx.building.id;
  if(id==='w1187507792')greenhouse(ctx,3);
  if(id==='w155024596'||id==='w155024605')greenhouse(ctx,1);
  if(id==='w155024617')shedDoors(ctx,3,5);
  if(id==='w155024620')shedDoors(ctx,3,3);
  if(id==='w1187508043'||id==='w155024614')shedDoors(ctx,0,1);
  if(id==='w1408457307')shedDoors(ctx,2,3);
  if(id==='w962546890'||id==='w963578288')porch(ctx,4.1,1.42,2);
  if(id==='w962546895'||id==='w962546897')porch(ctx,6.2,1.86,3);
  if(id==='w155024569')scienceComplex(ctx);
  if(id==='w155024615')biologyOffice(ctx);
  if(id==='w1187508073')porch(ctx,6.65,1.89,3);
  if(id==='w1187508074')porch(ctx,8.3,2.08,4);
  if(id==='w1187508076')porch(ctx,5.4,1.6,2);
  if(id==='w962546896')porch(ctx,5.7,1.94,3);
  if(id==='w833709132')steamPlant(ctx);
  if(['w1187508060','w1187508061','w1187508064'].includes(id)){
    const f=ctx.faces[id==='w1187508064'?0:3],n=id==='w1187508060'?2:1;
    for(let i=0;i<n;i++){
      const x=(i+.5)*f.length/n,w=Math.min(4.15,f.length/n-.6),y=grade(ctx,f,x);
      f.panel(x-w/2,x+w/2,y+.04,y+2.75,.11,'structure','#899587');
      for(let row=.32;row<=2.66;row+=.32)f.panel(x-w/2,x+w/2,y+row,y+row+.042,.15,'structure','#6f7d72');
      block(ctx,f,x,y+2.84,.19,w+.32,.19,.33,'#9fa398');
    }
  }
}
