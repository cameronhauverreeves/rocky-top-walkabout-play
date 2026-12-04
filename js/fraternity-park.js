// Chapter names were matched to street numbers on Fraternity Park Drive, where
// several university directory pins fall on the neighboring parcel.
const chapter='https://studentlife.utk.edu/gogreek/councils-organizations/interfraternity-council/';
const housing='https://studentlife.utk.edu/gogreek/how-to-join/financial-breakdown/';
const row=[
  ['399','Lambda Chi Alpha','lambda-chi-alpha','#94654f','punched','porch'],
  ['400','Delta Tau Delta','deltataudelta','#965e46','punched','porch'],
  ['401','Alpha Gamma Rho','alpha-gamma-rho','#a78c70','ribbon','canopy'],
  ['402','Phi Gamma Delta','phi-gamma-delta','#975d48','punched','porch'],
  ['403','Phi Kappa Tau','phi-kappa-tau','#998574','vertical','glassAtrium'],
  ['404','Pi Kappa Phi','pi-kappa-phi','#ab8b6f','punched','canopy'],
  ['405','Sigma Nu','sigma-nu','#a86751','vertical','porch'],
  ['406','Pi Kappa Alpha','pikappaalpha','#96755a','vertical','arcade'],
  ['407','Sigma Chi','sigma-chi','#985b44','punched','steps'],
  ['408','Alpha Tau Omega','alpha-tau-omega','#a26a50','punched','porch'],
  ['409','Sigma Alpha Epsilon','sigma-alpha-epsilon','#95644f','punched','porch'],
  ['410','Phi Kappa Psi','phi-kappa-psi','#9f765e','punched','porch'],
  ['411','Phi Sigma Kappa','phi-sigma-kappa','#8d5e49','punched','portico']
];
export const fraternityProfiles=Object.fromEntries(row.map(([n,name,page,wall,windows,feature])=>['w963608'+n,{
  name:name+' Fraternity',family:'lodge',windows,feature,wall,trim:'#dcd7c6',stories:2,bays:3.5,
  source:n==='405'?'https://utksigmanu.com/building.shtml':chapter+page+'/',directorySource:housing
}]));
fraternityProfiles.w963623186={name:'Kappa Alpha Order',family:'lodge',wall:'#995941',roof:'gable',feature:'porch',stories:2,source:chapter+'kappa-alpha/'};

// Street-level elevations are keyed to the face that fronts Fraternity Park Drive.
const fronts=[
  ['399',12,'canopy'],['400',19,'porch'],['401',9,'canopy'],['402',15,'porch'],
  ['403',14,'glassAtrium'],['404',13,'canopy'],['405',11,'porch'],['406',17,'arcade'],
  ['407',13,'portico'],['408',7,'canopy'],['409',5,'steps'],['410',3,'canopy'],['411',14,'portico']
];
for(const [suffix,index,feature] of fronts)Object.assign(fraternityProfiles['w963608'+suffix],{entry:[index,.50],feature});
Object.assign(fraternityProfiles.w963608405,{porchWidth:19.7,porchDepth:2.9,porchHeight:3.2,porchColumns:7,feature:['porch','steps']});
Object.assign(fraternityProfiles.w963608407,{porchWidth:8.5,porchHeight:6.05,porchColumns:4});
Object.assign(fraternityProfiles.w963608411,{porchWidth:9.2,porchHeight:5.8,porchColumns:4});
Object.assign(fraternityProfiles.w963608409,{windows:'sparse',blankFaces:[5],roof:'flat'});
Object.assign(fraternityProfiles.w963608410,{windows:'sparse',blankFaces:[3],roof:'flat'});
Object.assign(fraternityProfiles.w963608403,{glass:'#384e4e',wall:'#79584e',roof:'flat'});

// Public street-side views keep the full porch and roofline in frame.
for(const [id,x,z] of [
  ['w963608399',-353.13,640.47],
  ['w963608400',-272.91,609.71],
  ['w963608401',-243.71,643.27],
  ['w963608402',-225.31,647.42],
  ['w963608403',-197.59,625.13],
  ['w963608404',-171.13,599.76],
  ['w963608405',-176.88,577.3],
  ['w963608406',-201.0,549.39],
  ['w963608407',-165.34,474.44],
  ['w963608408',-87.39,444.8],
  ['w963608409',-63.53,469.93],
  ['w963608410',-44.66,468.59],
  ['w963608411',-7.24,434.67]
])fraternityProfiles[id].view=[x,z];

export function addFraternityDetails(ctx) {
  const id=ctx.building.id,profile=fraternityProfiles[id];if(!profile)return;
  const f=ctx.entry.face,s=f.length*ctx.entry.fraction,g=ctx.entry.ground;
  const board=(u,depth,width,height,thick,y,color)=>{
    const p=f.point(u,y,depth);ctx.box(p[0],p[1],p[2],width,height,thick,-Math.atan2(f.dz,f.dx),color);
  };
  if(id==='w963608405'){
    const w=Math.min(profile.porchWidth,f.length*.95),top=g+.48;
    const front=-1.2,lo=top+3.14,hi=top+6.66;
    // The scan sees the low veranda at the footprint edge. The upper storey
    // steps back behind its roof and ends at the taller enclosed stair tower.
    board(s,front-1.55,w-.8,hi-lo,3.1,(lo+hi)*.5,'#a76f56');
    board(s,front-1.55,w-.38,.21,3.52,hi+.105,'#d7cbb2');
    for(let i=0;i<7;i++){
      const u=s-w*.43+i*w*.86/6,wl=u-.50,wr=u+.50;
      f.panel(wl,wr,lo+.48,hi-.54,front+.025,'walls-campusWindow','#526566');
      f.panel(wl,wr,lo+1.36,lo+1.43,front+.055,'structure','#c0bca9');
      f.band(wl-.085,wr+.085,lo+.41,lo+.53,front+.10,'#ddcdb0',front);
      f.band(wl-.085,wr+.085,hi-.54,hi-.41,front+.10,'#d9c4a9',front);
    }
    const right=(f.dx*f.nz-f.dz*f.nx)>0?1:-1,t=s+right*(w/2-1.1),towerW=2.8;
    board(t,-.75,towerW,7.7,3.1,top+3.85,'#ab7459');
    f.panel(t-towerW*.43,t+towerW*.43,top+6.55,top+7.42,.81,'walls-campusWindow','#4a6264');
    board(t,-.75,towerW+.4,.24,3.45,top+7.78,'#d4cebb');
    const ca=profile.porchColumns;
    for(let i=0;i<ca;i++){
      const u=s-w/2+.23+(w-.46)*i/(ca-1);
      board(u,profile.porchDepth-.24,.50,.91,.52,top+.455,'#a56d55');
      board(u,profile.porchDepth-.24,.59,.09,.61,top+.945,'#d7d1b9');
    }
    for(const side of [-1,1])board(s+side*(w*.25+1),profile.porchDepth+.16,w*.5-2.3,.4,.46,top+.20,'#a6937c');
  }else if(id==='w963608401'){
    const w=f.length*.52,h=Math.min(5.0,ctx.top-g-.5);
    for(const dh of [2.6,h])board(s,.51,w+.75,.20,1.05,g+dh,'#85887a');
    for(const dh of [1.55,3.8]){
      const bands=dh<2?[[s-w/2,s-1.05],[s+1.05,s+w/2]]:[[s-w/2,s+w/2]];
      for(const [l,r] of bands)f.panel(l,r,g+dh-.60,g+dh+.34,.19,'walls-campusWindow','#526e68');
      const count=Math.round(w/1.3);for(let i=0;i<=count;i++){
        const u=s-w/2+w*i/count;if(dh<2&&Math.abs(s-u)<1.05)continue;f.panel(u-.04,u+.04,g+dh-.6,g+dh+.34,.24,'structure','#6e7668');
      }
    }
  }else if(id==='w963608403'){
    const h=Math.min(5.65,Math.max(4.6,ctx.top-g-.32)),w=Math.min(f.length*.84,8);
    board(s,1.16,w+1.5,.43,3.20,g+h,'#665b53');
    for(const side of [-1,1])board(s+side*w/2,2.32,.36,h,.48,g+h/2,'#594e46');
    ctx.sign(ctx.faces[10],ctx.faces[10].length*.5,2.7,g+2.82,.82,.12,'ΦΚΤ');
  }else if(id==='w963608409'){
    const w=Math.min(9.5,f.length-.26),h=5.0;
    board(s,.13,w,h,.30,g+h/2,'#92624b');
    const arch=(u,y,d)=>f.point(s+u,g+y,d),center=2.25,rad=.98;
    f.panel(s-rad,s+rad,g+.1,g+center,.32,'walls-campusWindow','#394248');
    for(let i=0;i<16;i++){
      const a=Math.PI*i/16,b=Math.PI*(i+1)/16;
      ctx.batch.tri('structure',arch(0,center,.322),arch(rad*Math.cos(a),center+rad*Math.sin(a),.322),arch(rad*Math.cos(b),center+rad*Math.sin(b),.322),'#41403c');
      ctx.batch.quad('structure',arch(rad*Math.cos(a),center+rad*Math.sin(a),.34),arch((rad+.18)*Math.cos(a),center+(rad+.18)*Math.sin(a),.34),
        arch((rad+.18)*Math.cos(b),center+(rad+.18)*Math.sin(b),.34),arch(rad*Math.cos(b),center+rad*Math.sin(b),.34),'#a57a63');
    }
  }else if(id==='w963608410'){
    const hi=g+3.75;
    for(const side of [-1,1]){
      const u=s+side*f.length*.324;
      for(const offset of [-.72,.72])board(u+offset,.16,.13,2.7,.14,hi+1.35,'#747970');
      board(u,.16,1.58,.25,.16,hi+2.65,'#6a6d63');
    }
  }
}
