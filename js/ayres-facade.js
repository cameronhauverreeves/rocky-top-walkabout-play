import {masonryTile,printedTile,flecks,inkRandom} from './printed-surfaces.js';
// Ayres Hall. The mapped axes are scaled in campus.js. +Z is the north stair.
// All details are geometry or procedural materials. Units in this model are local.
export function ayresModel(THREE) {
  const object = new THREE.Group();
  const groups = new Map();
  const colors = new Map();
  const sx = 2.36, sy = 1.65, sz = 2.036;
  function hash(x,z) {
    let h = Math.imul(x+647,1779033703) ^ Math.imul(z+211,3432918353);
    h = Math.imul(h ^ (h >>> 16),2246822507);
    return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
  }

  function masonry(kind) {
    if(kind==='brick')return masonryTile(THREE,{columns:6,rows:12,palette:['#9a4f39','#a05239','#984d37','#9e513a','#a65940'],
      joint:'#ac7152',edge:'#b77950',seed:216});
    if(kind==='stone')return masonryTile(THREE,{columns:3,rows:6,stone:true,
      palette:['#d5bf99','#d9c8a7','#d2bf9e','#d5c3a2','#cfbda1'],joint:'#a5a08a',edge:'#e2cda7',seed:341});
    const size=256,random=inkRandom(34212);
    return printedTile(THREE,size,size,ctx=>{
      const rows=14,columns=10,w=size/columns,h=size/rows;
      ctx.fillStyle='#a15b43';ctx.fillRect(0,0,size,size);
      for(let row=0;row<rows;row++)for(let col=0;col<columns;col++){
        const x=col*w,y=row*h;
        ctx.fillStyle=['#a45b40','#a65f45','#a15941','#a45e47'][Math.floor(random()*4)];
        ctx.fillRect(x,y,w+.2,h+.2);
        ctx.fillStyle='#8b5140';ctx.fillRect(x,y+h-1.5,w,1.5);ctx.fillRect(x,y,.85,h);
        ctx.fillStyle='#bc7958';ctx.fillRect(x+2,y+1,1.5,h-.8);
      }
      flecks(ctx,random,240,['#b57351','#a2664c']);
    });
  }
  const material=(map)=>new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide,map:map||null});
  const brick=material(masonry('brick')), ashlar=material(masonry('stone')), roof=material(masonry('roof'));
  const trim=material(), glass=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.28,metalness:.20,side:THREE.DoubleSide});
  const pale='#dbc7a2', sunstone='#ecd6ad', shade='#a79e89', frameColor='#bfaf90', dark='#3b4950';
  function tint(hex) { if(!colors.has(hex)) colors.set(hex,new THREE.Color(hex)); return colors.get(hex); }
  function uv(p, axis, mat) {
    if(mat===roof) return [p[0]*sx/2.1,p[2]*sz/2.25];
    const scale=mat===ashlar?[2.7,2.35]:[1.31,.89];
    return [(axis===0?p[0]*sx:p[2]*sz)/scale[0],p[1]*sy/scale[1]];
  }
  function triangle(mat,a,b,c,color='#ffffff',gradient) {
    if(!groups.has(mat)) groups.set(mat,{p:[],c:[],uv:[]});
    const data=groups.get(mat);
    const useX=Math.abs(b[0]-a[0])+Math.abs(c[0]-a[0]) >= Math.abs(b[2]-a[2])+Math.abs(c[2]-a[2]);
    const points=[a,b,c];
    for(let i=0;i<3;i++){
      const p=points[i], t=tint(gradient?gradient[i]:color);
      data.p.push(...p);data.c.push(t.r,t.g,t.b);data.uv.push(...uv(p,useX?0:1,mat));
    }
  }
  function quad(mat,a,b,c,d,color='#ffffff',gradient) {
    triangle(mat,a,b,c,color,gradient&&[gradient[0],gradient[1],gradient[2]]);
    triangle(mat,a,c,d,color,gradient&&[gradient[0],gradient[2],gradient[3]]);
  }

  // A facade coordinate system, with distance along the wall and outward depth.
  function facade(a,b) {
    const dx=b[0]-a[0], dz=b[1]-a[1], w=Math.hypot(dx,dz), ux=dx/w, uz=dz/w;
    return {w,p:(u,y,d=0)=>[a[0]+ux*u-uz*d,y,a[1]+uz*u+ux*d]};
  }
  function rect(f,l,r,b,t,d,mat,color,gradient) {
    quad(mat,f.p(l,b,d),f.p(r,b,d),f.p(r,t,d),f.p(l,t,d),color,gradient);
  }
  function block(f,l,r,b,t,back,front,mat=trim,color=pale) {
    rect(f,l,r,b,t,front,mat,color);
    quad(mat,f.p(l,b,back),f.p(l,b,front),f.p(l,t,front),f.p(l,t,back),color);
    quad(mat,f.p(r,b,front),f.p(r,b,back),f.p(r,t,back),f.p(r,t,front),color);
    quad(mat,f.p(l,t,front),f.p(r,t,front),f.p(r,t,back),f.p(l,t,back),color);
    quad(mat,f.p(l,b,back),f.p(r,b,back),f.p(r,b,front),f.p(l,b,front),color);
  }
  function prism(f,outline,back,front,color,mat=trim) {
    const contour=outline.map(([u,y])=>new THREE.Vector2(u,y));
    for(const face of THREE.ShapeUtils.triangulateShape(contour,[])){
      triangle(mat,...face.map(i=>f.p(...outline[i],front)),color);
    }
    for(let i=0;i<outline.length;i++){
      const a=outline[i],b=outline[(i+1)%outline.length];
      quad(mat,f.p(...a,back),f.p(...b,back),f.p(...b,front),f.p(...a,front),color);
    }
  }
  function bar(f,x0,y0,x1,y1,width,back,front,color) {
    const span=Math.hypot(x1-x0,y1-y0), u=-(y1-y0)/span*width/2,v=(x1-x0)/span*width/2;
    prism(f,[[x0+u,y0+v],[x1+u,y1+v],[x1-u,y1-v],[x0-u,y0-v]],back,front,color);
  }
  function shield(f,c,y,w,h,back,front) {
    const outline=[[c-w/2,y+h*.39],[c,y+h*.51],[c+w/2,y+h*.39],[c+w*.45,y-h*.16],[c+w*.28,y-h*.35],[c,y-h*.51],[c-w*.29,y-h*.34],[c-w*.45,y-h*.16]];
    prism(f,outline,back,front,pale);
    prism(f,outline.map(([x,v])=>[c+(x-c)*.78,y+(v-y)*.78]),front,front+.025,shade);
  }
  const gradientSets=[
    ['#555d62','#647179','#929fa1','#819097'],['#494f4e','#626969','#869594','#7d898d'],
    ['#6d7173','#636f76','#93a7af','#899aa3'],['#766c60','#6f6d64','#a4a297','#97988f'],
  ];
  function sash(f,l,r,b,t,cols,seed,depth=0,small=false) {
    // Full-depth limestone jambs surround a bank of individually glazed sashes.
    const edge=small?.05:.075, reveal=.18;
    const back=depth-reveal, topGlazing=t-edge, bottomGlazing=b+edge;
    block(f,l-edge,l+edge,b,t,back,depth+.065,trim,pale);
    block(f,r-edge,r+edge,b,t,back,depth+.065,trim,pale);
    block(f,l-edge,r+edge,b-.065,b+edge,back,depth+.12,trim,sunstone);
    block(f,l-edge*1.4,r+edge*1.4,t-edge,t+.095,back,depth+.08,trim,sunstone);
    const width=(r-l-2*edge)/cols, split=b+(t-b)*.69;
    for(let i=0;i<cols;i++){
      const x=l+edge+i*width, right=x+width, variant=(seed+i*7)%4;
      rect(f,x,right,bottomGlazing,topGlazing,back,glass,'#ffffff',gradientSets[variant]);
      if(i) block(f,x-.034,x+.034,bottomGlazing,topGlazing,back,depth+.027,trim,pale);
      const barDepth=back+.035, color=small?'#a09c91':'#a9a89a';
      for(const offset of [1/3,2/3]) {
        const u=x+offset*width;
        rect(f,u-.0085,u+.0085,bottomGlazing,topGlazing,barDepth,trim,color);
      }
      for(const v of [b+(split-b)*.34,b+(split-b)*.68,split+(t-split)*.48]) {
        rect(f,x,right,v-.012,v+.012,barDepth+.003,trim,color);
      }
    }
    block(f,l+edge,r-edge,split-.032,split+.032,back,depth+.011,trim,frameColor);
  }

  const footing=-2.65, sill=.85, eaves=8.65;
  // Each solid wall is built around its openings. The ashlar basement is exposed
  // where the terrain drops away from the building's south lawn.
  function row(f,b,t,banks,mat,seed,baseFill='#ffffff') {
    let x=0;
    for(let i=0;i<banks.length;i++){
      const [center,width,cols]=banks[i], l=f.w*(center-width/2), r=f.w*(center+width/2);
      rect(f,x,l,b,t,0,mat,baseFill);
      sash(f,l,r,b,t,cols,(seed+i)%4,0,mat===ashlar);
      x=r;
    }
    rect(f,x,f.w,b,t,0,mat,baseFill);
  }
  function elevation(f,banks) {
    rect(f,0,f.w,footing,-1.8,0,ashlar);
    row(f,-1.8,.36,banks,ashlar,1);
    rect(f,0,f.w,.36,sill,0,ashlar);
    block(f,-.015,f.w+.015,sill-.09,sill+.075,-.02,.13,trim,pale);
    let y=sill;
    for(const [b,t,seed] of [[1.02,3.05,2],[3.80,5.59,1],[6.51,8.28,3]]){
      rect(f,0,f.w,y,b,0,brick);row(f,b,t,banks,brick,seed);y=t;
    }
    rect(f,0,f.w,y,eaves,0,brick);
    block(f,-.012,f.w+.012,eaves-.04,eaves+.025,-.02,.082,trim,'#615c56');
  }
  function arch(f,c,half,spring,rise,theta,d) {
    return f.p(c-half*Math.cos(theta),spring+rise*Math.sin(theta)*(1-.19*Math.abs(Math.cos(theta))),d);
  }
  function archRing(f,c,w,spring,rise,thickness,back,front,color,segments=20,stones=false,base=.13) {
    for(let i=0;i<segments;i++){
      const a=(i+(stones?.022:0))/segments*Math.PI, b=(i+1-(stones?.022:0))/segments*Math.PI;
      const inner=(theta,d)=>arch(f,c,w,spring,rise,theta,d);
      const outer=(theta,d)=>arch(f,c,w+thickness,spring,rise+thickness*1.24,theta,d);
      const tone=stones?[color,sunstone,pale,'#c2b5a2'][i%4]:color;
      quad(trim,inner(a,front),inner(b,front),outer(b,front),outer(a,front),tone);
      quad(trim,inner(a,back),inner(b,back),inner(b,front),inner(a,front),tone);
      quad(trim,outer(a,front),outer(b,front),outer(b,back),outer(a,back),tone);
      if(stones) quad(trim,inner(a,back),inner(a,front),outer(a,front),outer(a,back),shade);
    }
    for(const sign of [-1,1]){
      const a=c+sign*w,b=c+sign*(w+thickness);
      block(f,Math.min(a,b),Math.max(a,b),base,spring,back,front,trim,color);
    }
  }
  function fillAboveArch(f,c,w,spring,rise,top,d,mat,color) {
    for(let i=0;i<20;i++) {
      const a=Math.PI*i/20,b=Math.PI*(i+1)/20;
      quad(mat,arch(f,c,w,spring,rise,a,d),arch(f,c,w,spring,rise,b,d),f.p(c-w*Math.cos(b),top,d),f.p(c-w*Math.cos(a),top,d),color);
    }
  }
  function entrance(f,c,half,spring,rise,front,back) {
    const small=half<.75, out=small?.14:.36, base=.14;
    const archWidth=half+out, left=c-archWidth, right=c+archWidth, crown=spring+rise+(small?.19:.52);
    rect(f,left,right,base,spring,back-.045,trim,'#535352');
    for(let i=0;i<20;i++) {
      const a=Math.PI*i/20,b=Math.PI*(i+1)/20;
      triangle(glass,arch(f,c,half,spring,rise,a,back),arch(f,c,half,spring,rise,b,back),f.p(c,spring,back),'#526165');
      quad(ashlar,arch(f,c,half,spring,rise,a,front),arch(f,c,half,spring,rise,b,front),arch(f,c,half,spring,rise,b,back),arch(f,c,half,spring,rise,a,back),'#c5bdb0');
    }
    for(const sign of [-1,1]) {
      const side=c+sign*half;
      quad(ashlar,f.p(side,base,front),f.p(side,base,back),f.p(side,spring,back),f.p(side,spring,front),'#d9d3c7');
    }
    fillAboveArch(f,c,archWidth,spring,rise+out*1.24,crown,front-.04,ashlar,'#ffffff');
    const layers=small?[[0,.06,.04],[.06,.10,.09]]:[[0,.06,.02],[.06,.047,.095],[.107,.105,.06],[.212,.055,.13],[.267,.10,.082]];
    for(const [offset,width,d] of layers) archRing(f,c,half+offset,spring,rise+offset*1.24,width,front-.055,front+d,pale,small?14:24,width>.09);
    const outerWidth=archWidth+(small?.07:.43);
    for(const sign of [-1,1]){
      const a=c+sign*archWidth,b=c+sign*outerWidth;
      block(f,Math.min(a,b),Math.max(a,b),base,crown,front-.20,front+.015,ashlar,'#f1ede5');
      if(!small) {
        const u=c+sign*(outerWidth-.17);
        block(f,u-.17,u+.17,.15,.54,front-.23,front+.32,trim,shade);
        block(f,u-.12,u+.12,.54,3.62,front-.13,front+.19,ashlar,'#dedbd3');
        prism(f,[[u-.18,3.60],[u+.18,3.60],[u+.17,3.97],[u,4.18],[u-.17,3.97]],front-.12,front+.22,pale);
        shield(f,u,3.88,.15,.23,front+.22,front+.26);
      }
    }
    block(f,c-archWidth,c+archWidth,crown-.05,crown+.09,front-.08,front+.12,trim,sunstone);
    shield(f,c,crown-.17,small?.20:.37,small?.21:.42,front+.015,front+.11);

    const leaves=small?2:4, leafW=(2*half-.11)/leaves;
    const lintel=spring+.16;
    for(let i=0;i<leaves;i++){
      const l=c-half+.055+i*leafW,r=l+leafW, d=back+.024;
      block(f,l,r,base,lintel,back,d,trim,small?'#c4bdae':'#b7b5a6');
      rect(f,l+.045,r-.045,base+.23,lintel-.12,d+.008,glass,'#ffffff',gradientSets[(i+1)%4]);
      rect(f,l+.045,r-.045,base+.61,base+.64,d+.02,trim,frameColor);
      // Metal stops, divided upper lights and door pulls sit ahead of the glass.
      for(const j of [.33,.67]){
        const u=l+.045+(leafW-.09)*j;
        block(f,u-.009,u+.009,base+.64,lintel-.12,d+.008,d+.029,trim,'#b2af9f');
      }
      for(const j of [.53,.77]){
        const y=base+.23+(lintel-.12-base-.23)*j;
        rect(f,l+.045,r-.045,y-.012,y+.012,d+.028,trim,frameColor);
      }
      block(f,l+.025,r-.025,base+.19,base+.235,d,d+.042,trim,'#c4bdb0');
      block(f,l+.045,r-.045,lintel-.138,lintel-.104,d+.008,d+.045,trim,pale);
      block(f,r-.094,r-.045,base+.68,base+.94,d+.032,d+.068,trim,'#645c4f');
      block(f,r-.089,r-.068,base+.72,base+.92,d+.068,d+.107,trim,'#c7ac7e');
    }
    for(const j of [-3,-2,-1,0,1,2,3]){
      const x=c+j*half/4, theta=Math.acos((c-x)/half);
      const t=spring+rise*Math.sin(theta)*(1-.19*Math.abs(Math.cos(theta)));
      block(f,x-.018,x+.018,lintel,t-.037,back,back+.052,trim,frameColor);
    }
    if(!small) {
      // The floral stops and cusped transom are visible at the top of the steps.
      for(let i=1;i<=11;i++){
        const a=i*Math.PI/12, u=c-(half+.16)*Math.cos(a);
        const y=spring+(rise+.16*1.24)*Math.sin(a)*(1-.19*Math.abs(Math.cos(a)));
        const outline=[];
        for(let j=0;j<16;j++){
          const phi=j*Math.PI/8, rad=j%4===0?.051:j%2?.027:.041;
          outline.push([u+Math.cos(phi)*rad,y+Math.sin(phi)*rad*1.32]);
        }
        prism(f,outline,front+.058,front+.079,shade);
      }
      for(let i=0;i<5;i++) {
        const spacing=half*.275, x=c+(i-2)*spacing;
        const y=spring+.44+(1-Math.abs(i-2)/2)*.22;
        archRing(f,x,spacing*.44,y,.145,.020,back+.03,back+.071,shade,8,false,lintel);
      }
      for(const k of [-1,1]){
        const u=c+k*(half+.14);
        block(f,u-.080,u+.080,.14,.31,front+.041,front+.14,trim,shade);
        block(f,u-.025,u+.025,.31,spring,front+.075,front+.138,trim,sunstone);
        for(const offset of [.49,.95,1.33]){
          block(f,u-.073,u+.073,offset,offset+.023,front+.046,front+.099,trim,shade);
        }
      }
    }
    for(let i=0;i<10;i++) for(let j=0;j<5;j++){
      const x=c-half+i*2*half/10, z=back+j*(front-back)/5;
      quad(trim,f.p(x,base+.005,z),f.p(x+2*half/10,base+.005,z),f.p(x+2*half/10,base+.005,z+(front-back)/5),f.p(x,base+.005,z+(front-back)/5),(i+j)%2?'#525354':'#d3cfc2');
    }
  }
  function roofPanel(x0,x1,z0,z1,y0,y1) {
    quad(roof,[x0,y0,z0],[x1,y0,z0],[x1,y1,z1],[x0,y1,z1]);
  }
  function ledge(f,l,r,z0,z1,b,t,col=pale) {
    block(f,l,r,b,t,z0,z1,trim,col);
  }
  function gable(f) {
    const h=2.72, w=f.w;
    triangle(brick,f.p(0,eaves),f.p(w,eaves),f.p(w/2,eaves+h));
    block(f,0,w,eaves-.04,eaves+.105,-.025,.07,trim,pale);
    for(const [x0,x1] of [[0,w/2],[w,w/2]]) {
      bar(f,x0,eaves+.03,x1,eaves+h+.035,.145,-.12,.105,pale);
      block(f,x0<1?0:w-.22,x0<1?.22:w,eaves-.17,eaves+.14,-.05,.12,trim,sunstone);
    }
    for(const [y,width] of [[.54,.34],[1.45,.60],[1.76,.45],[2.01,.31]]) {
      const span=w*width;
      block(f,w/2-span/2,w/2+span/2,eaves+y,eaves+y+.115,0,.05,trim,pale);
    }
    block(f,w/2-.32,w/2+.32,eaves+.05,eaves+1.86,0,.095,ashlar,'#e5e0d4');
    shield(f,w/2,eaves+1.26,.47,.75,.093,.17);
    block(f,w/2-.13,w/2+.13,eaves+1.86,eaves+h+.032,-.04,.11,trim,pale);
    for(const [level,ww] of [[eaves-.64,.26],[eaves-1.00,.17]]){
      block(f,0,ww,level,level+.12,-.012,.025,trim,shade);
      block(f,w-ww,w,level,level+.12,-.012,.025,trim,shade);
    }
  }
  const single=[[.5,.63,5]], long=[[.157,.263,4],[.5,.268,4],[.848,.263,4]];
  const sideBanks=[[.126,.151,4],[.30,.10,2],[.5,.255,6],[.70,.10,2],[.874,.151,4]];
  for(const sign of [-1,1]){
    const outer=sign*19.74, inner=sign*14.75, shoulder=sign*11.85;
    const lo=Math.min(outer,inner), hi=Math.max(outer,inner);
    const north=-11.9, south=-27.35, ridgeX=(lo+hi)/2, ridge=eaves+2.72;
    const fn=facade([lo,north],[hi,north]),fs=facade([hi,south],[lo,south]);
    elevation(fn,single);elevation(fs,single);gable(fn);gable(fs);
    const outside=sign>0?facade([outer,north],[outer,south]):facade([outer,south],[outer,north]);
    elevation(outside,sideBanks);
    const inside=sign>0?facade([inner,-17.65],[inner,north]):facade([inner,north],[inner,-17.65]);
    elevation(inside,[[.28,.39,3],[.77,.31,2]]);
    for(const xx of [lo,hi]) {
      quad(roof,[xx,eaves-.02,north],[xx,eaves-.02,south],[ridgeX,ridge,south],[ridgeX,ridge,north]);
    }
    // Glazed tile ridge and the coping on the masonry end walls.
    const ridgeFace=facade([ridgeX,south],[ridgeX,north]);
    block(ridgeFace,0,ridgeFace.w,ridge-.025,ridge+.07,-.043,.043,trim,'#a06c59');
    const shoulder0=Math.min(inner,shoulder), shoulder1=Math.max(inner,shoulder);
    const shNorth=facade([shoulder0,-17.65],[shoulder1,-17.65]);
    const shSouth=facade([shoulder1,south],[shoulder0,south]);
    elevation(shSouth,[[.54,.66,3]]);
    const turn=sign>0?facade([shoulder,south],[shoulder,-25.7]):facade([shoulder,-25.7],[shoulder,south]);
    elevation(turn,[[.5,.60,2]]);
    // At the reentrant north corners the small pointed doors have checker spandrels.
    const center=shNorth.w*.5, half=.47;
    rect(shNorth,0,center-.80,footing,3,0,brick);rect(shNorth,center+.80,shNorth.w,footing,3,0,brick);
    entrance(shNorth,center,half,1.54,.77,.045,-.18);
    rect(shNorth,0,shNorth.w,2.66,3.8,0,brick);
    for(let i=0;i<4;i++)for(let j=0;j<2;j++) {
      const x=center+(i-2)*.175, y=2.42+j*.17;
      if((i+j)%2===0)block(shNorth,x,x+.172,y,y+.17,.053,.074,trim,pale);
    }
    row(shNorth,3.8,5.59,[[.5,.43,2]],brick,0);rect(shNorth,0,shNorth.w,5.59,6.51,0,brick);
    row(shNorth,6.51,8.28,[[.5,.54,3]],brick,3);rect(shNorth,0,shNorth.w,8.28,eaves,0,brick);
    ledge(shNorth,center-.85,center+.85,-.12,.43,-.36,.13);
    roofPanel(shoulder0,shoulder1,-17.65,-21.85,eaves,10.5);
    roofPanel(shoulder0,shoulder1,south,-21.85,eaves,10.5);
    const x0=Math.min(sign*4.25,shoulder),x1=Math.max(sign*4.25,shoulder);
    elevation(facade([x0,-17.85],[x1,-17.85]),long);
    elevation(facade([x1,-25.7],[x0,-25.7]),long);
    roofPanel(x0,x1,-17.85,-21.85,eaves,10.5);
    roofPanel(x0,x1,-25.7,-21.85,eaves,10.5);
  }

  const pavilionTop=12.6;
  function orielFace(f,count) {
    const inset=.055;
    for(const [y0,y1] of [[3.91,5.88],[6.49,8.60],[9.25,11.29]]) {
      block(f,0,inset,y0,y1,0,.07,trim,pale);
      block(f,f.w-inset,f.w,y0,y1,0,.07,trim,pale);
      sash(f,inset,f.w-inset,y0,y1,count,Math.round(y0),.055);
    }
    for(const [b,t] of [[5.88,6.49],[8.60,9.25],[11.29,12.30]]) {
      rect(f,0,f.w,b,t,0,brick);
      block(f,0,inset,b,t,-.01,.072,trim,pale);block(f,f.w-inset,f.w,b,t,-.01,.072,trim,pale);
      if(count===4) {
        for(const ratio of [.25,.5,.75])block(f,f.w*ratio-.021,f.w*ratio+.021,b,t,-.01,.028,trim,shade);
      }
      block(f,0,f.w,b-.03,b+.065,-.015,.082,trim,pale);
      block(f,0,f.w,t-.055,t+.032,-.012,.097,trim,sunstone);
    }
    block(f,-.012,f.w+.012,12.25,12.39,-.07,.13,trim,pale);
    rect(f,0,f.w,12.39,pavilionTop,0,ashlar);
    if(count===4)shield(f,f.w/2,11.82,.48,.56,.036,.126);
  }
  function flank(f) {
    rect(f,0,f.w,footing,.99,0,ashlar);
    let y=.99;
    for(const [b,t,w,n] of [[1.03,2.32,.60,2],[3.22,4.71,.34,1],[6.0,7.86,.34,1],[8.96,10.76,.55,2]]){
      rect(f,0,f.w,y,b,0,brick);
      row(f,b,t,[[.5,w,n]],brick,n);y=t;
      if(b>4){
        block(f,f.w*(.5-w/2)-.025,f.w*(.5+w/2)+.025,b-.52,b-.082,-.013,.049,trim,pale);
        shield(f,f.w*.5,b-.30,.22,.32,.048,.09);
      }
    }
    rect(f,0,f.w,y,pavilionTop,0,brick);
    block(f,0,f.w,2.57,2.655,-.02,.06,trim,pale);
    block(f,0,f.w,11.17,11.31,-.02,.057,trim,pale);
    const count=4,w=.13;
    for(let i=0;i<count;i++)for(let j=0;j<3;j++){
      if((i+j)%2===0)block(f,f.w*.50+(i-count/2)*w,f.w*.50+(i-count/2+1)*w,11.46+j*.18,11.46+(j+1)*.18,-.022,.023,trim,pale);
    }
    block(f,0,f.w,pavilionTop-.065,pavilionTop+.035,-.04,.08,trim,pale);
  }
  for(const s of [1,-1]) {
    const z=s>0?-15.9:-27.3;
    const at=(u,d=0)=>[s*u,z+s*d];
    flank(facade(at(-4.3),at(-2.08)));
    flank(facade(at(2.08),at(4.3)));
    for(const k of [-1,1]) {
      const f=k<0?facade(at(-4.3,-2),at(-4.3)):facade(at(4.3),at(4.3,-2));
      elevation(f,[[.5,.57,2]]);
      rect(f,0,f.w,eaves,pavilionTop,0,brick);
      block(f,0,f.w,pavilionTop-.065,pavilionTop+.02,-.01,.06,trim,pale);
    }
    const left=at(-1.36,.72),right=at(1.36,.72);
    const faces=[facade(at(-2.08),left),facade(left,right),facade(right,at(2.08))];
    faces.forEach((f,i)=>orielFace(f,i===1?4:1));
    const f=facade(at(-2.11),at(2.11));
    const center=f.w/2;
    entrance(f,center,1.13,1.80,1.24,.70,-.23);
    block(f,.23,f.w-.23,3.56,3.92,-.06,.62,ashlar,'#eae7de');
    for(const end of [-1,1]){
      const x=end<0?0:f.w-.26;
      block(f,x,x+.26,.14,4.1,-.03,.46,ashlar,'#eae7de');
      const u=end<0?center-.99:center+.99;
      block(f,u-.07,u+.07,1.53,1.84,-.05,.04,trim,'#726654');
      block(f,u-.048,u+.048,1.59,1.79,.038,.060,trim,'#e2b172');
    }
    ledge(f,-.08,f.w+.08,-.2,1.02,-.43,.133);
    ledge(f,-.10,f.w+.10,1.02,1.40,-.46,.045,shade);
    quad(ashlar,f.p(0,pavilionTop,-.05),f.p(f.w,pavilionTop,-.05),f.p(f.w*.822,pavilionTop,.72),f.p(f.w*.178,pavilionTop,.72));
  }

  // Close the pavilion's side elevations above the roofs of the long wings.
  for(const k of [-1,1]) {
    const x=k*4.3;
    const f=k>0?facade([x,-17.9],[x,-25.3]):facade([x,-25.3],[x,-17.9]);
    rect(f,0,f.w,eaves,10.41,0,brick);
    row(f,10.41,11.72,[[.23,.19,2],[.77,.19,2]],brick,2);
    rect(f,0,f.w,11.72,pavilionTop,0,brick);
    block(f,0,f.w,pavilionTop-.065,pavilionTop+.025,-.025,.06,trim,pale);
  }

  const halfX=2.55, halfZ=2.96, towerZ=-20.05;
  const nw=[-halfX,towerZ+halfZ], ne=[halfX,towerZ+halfZ];
  const se=[halfX,towerZ-halfZ], sw=[-halfX,towerZ-halfZ];
  const y0=pavilionTop, bottomOpening=12.96, spring=16.86, rise=.76, top=21.45;
  function clock(f,c,y) {
    const rx=f.w*.117, ry=.86;
    function orbit(theta,r,d) {
      return f.p(c+rx*r*Math.sin(theta),y+ry*r*Math.cos(theta),d);
    }
    for(let i=0;i<48;i++) {
      const a=i*Math.PI/24,b=(i+1)*Math.PI/24;
      triangle(trim,f.p(c,y,.174),orbit(a,1,.174),orbit(b,1,.174),'#d1c9b2');
      for(const [r0,r1,z,col] of [[1,1.045,.196,'#656358'],[1.045,1.16,.157,pale],[1.16,1.20,.145,shade]]){
        quad(trim,orbit(a,r0,z),orbit(b,r0,z),orbit(b,r1,z),orbit(a,r1,z),col);
        quad(trim,orbit(a,r1,z),orbit(b,r1,z),orbit(b,r1,.094),orbit(a,r1,.094),col);
      }
    }
    for(let i=0;i<60;i++){
      const a=i*Math.PI/30, major=i%5===0, r=major?.78:.928;
      const dx=rx*Math.sin(a),dy=ry*Math.cos(a);
      const hemi=major?.026:.009;
      quad(trim,f.p(c+r*dx-hemi*Math.cos(a),y+r*dy+hemi*Math.sin(a),.203),
        f.p(c+r*dx+hemi*Math.cos(a),y+r*dy-hemi*Math.sin(a),.203),
        f.p(c+.978*dx+hemi*Math.cos(a),y+.978*dy-hemi*Math.sin(a),.203),
        f.p(c+.978*dx-hemi*Math.cos(a),y+.978*dy+hemi*Math.sin(a),.203),dark);
    }
    // The two cast hands are separate from the dial and its modeled bezel.
    for(const [a,length,wid] of [[-1.16,.77,.048],[1.78,.55,.069]]) {
      const vx=rx*Math.sin(a),vy=ry*Math.cos(a), x=c+vx*length,y1=y+vy*length;
      bar(f,c-vx*.11,y-vy*.11,x,y1,wid,.198,.232,'#3e4140');
      prism(f,[[x,y1],[x-vx*.17-wid*.64,y1-vy*.17],[x-vx*.17+wid*.64,y1-vy*.17]],.204,.238,'#434440');
    }
    for(let i=0;i<12;i++)triangle(trim,f.p(c,y,.244),orbit(i*Math.PI/6,.089,.244),orbit((i+1)*Math.PI/6,.089,.244),dark);
  }
  function clockStage(f) {
    const w=f.w,c=w*.5, pos=t=>t*w;
    const stoneWidth=w*.37, left=c-stoneWidth/2, right=c+stoneWidth/2;
    block(f,0,left,y0,18.85,-.205,0,brick,'#ffffff');
    block(f,right,w,y0,18.85,-.205,0,brick,'#ffffff');
    block(f,left,right,y0,bottomOpening,-.23,.028,ashlar,'#f3efe5');
    const hole=w*.0395, delta=w*.083;
    let edge=left;
    for(const cx of [c-delta,c+delta]){
      const l=cx-hole,r=cx+hole;
      block(f,edge,l,bottomOpening,18.18,-.235,.025,ashlar,'#f1eee5');
      for(const sign of [-1,1]){
        const u=cx+sign*hole;
        quad(trim,f.p(u,bottomOpening,.026),f.p(u,spring,.026),f.p(u,spring,-.237),f.p(u,bottomOpening,-.237),shade);
      }
      // Gothic openings pass all the way through the belfry. The stepped rear
      // reveal, paired upper lights and stone saddle form the tracery.
      fillAboveArch(f,cx,hole,spring,rise,18.18,.026,ashlar,'#eee9db');
      for(let i=0;i<14;i++){
        const a=Math.PI*i/14,b=Math.PI*(i+1)/14;
        quad(trim,arch(f,cx,hole,spring,rise,a,.026),arch(f,cx,hole,spring,rise,b,.026),
          arch(f,cx,hole,spring,rise,b,-.235),arch(f,cx,hole,spring,rise,a,-.235),shade);
      }
      archRing(f,cx,hole,spring,rise,.045,-.024,.094,pale,14,false,bottomOpening);
      const tr=spring-.52;
      block(f,l,r,tr-.055,tr+.025,-.14,.006,trim,shade);
      block(f,cx-.016,cx+.016,tr,spring+.31,-.074,.011,trim,pale);
      for(const sign of [-1,1]) {
        archRing(f,cx+sign*hole*.5,hole*.44,spring+.11,.26,.021,-.083,.01,pale,8,false,tr);
      }
      edge=r;
    }
    block(f,edge,right,bottomOpening,18.18,-.235,.025,ashlar,'#f1eee5');
    // Two checker courses immediately above the paired openings.
    const checkerX=pos(.293), checkerW=w*.414/9;
    block(f,left,right,18.18,18.87,-.21,.03,ashlar,'#ffffff');
    for(let j=0;j<2;j++)for(let i=0;i<9;i++) {
      const x=checkerX+checkerW*i, b=18.18+j*.285, col=(i+j)%2;
      block(f,x,x+checkerW-.003,b,b+.278,.012,.048,col?brick:trim,col?'#ffffff':sunstone);
    }
    block(f,0,w,18.76,18.89,-.02,.045,trim,shade);
    for(const k of [-1,1]){
      const x=k<0?pos(.11):pos(.89);
      block(f,x-.045,x+.045,17.06,18.82,-.02,.052,trim,shade);
      block(f,x-.067,x+.067,18.37,18.78,-.02,.06,trim,pale);
      shield(f,x,18.47,.19,.27,.058,.084);
    }
    // The flat parapet has low notches on each side of the higher clock tablet.
    for(const [a,b,h] of [[0,.245,top],[.245,.324,top-.41],[.324,.676,top-.085],[.676,.755,top-.41],[.755,1,top]]){
      block(f,a*w,b*w,18.89,h,-.21,.005,brick,'#ffffff');
      block(f,a*w-.009,b*w+.009,h-.071,h+.012,-.235,.051,trim,pale);
    }
    const cy=20.00;
    block(f,pos(.327),pos(.673),18.95,21.16,.005,.063,trim,shade);
    block(f,pos(.344),pos(.656),19.045,21.075,.063,.089,trim,pale);
    block(f,pos(.356),pos(.644),19.13,20.99,.088,.096,brick,'#e4d8bc');
    clock(f,c,cy);
    for(const k of [-1,1]) {
      const x=c+k*w*.202;
      block(f,x-.075,x+.075,19.35,20.86,-.012,.053,trim,pale);
      shield(f,x,20.22,.18,.32,.05,.095);shield(f,x,20.57,.16,.25,.05,.094);
      block(f,x-.105,x+.105,19.17,19.32,.02,.126,trim,shade);
      const side=c+k*w*.377;
      block(f,side-.055,side+.055,20.52,21.38,.012,.044,trim,pale);
      block(f,side-.091,side+.091,21.07,21.39,.015,.050,trim,pale);
    }
    shield(f,c,21.13,.29,.30,.064,.14);
  }
  for(const [a,b] of [[nw,ne],[ne,se],[se,sw],[sw,nw]]) clockStage(facade(a,b));
  quad(trim,[-halfX,21.00,towerZ-halfZ],[-halfX,21.00,towerZ+halfZ],[halfX,21.00,towerZ+halfZ],[halfX,21.00,towerZ-halfZ],'#5f5b54');
  quad(trim,[-4.30,y0-.03,-27.30],[-4.30,y0-.03,-15.90],[4.30,y0-.03,-15.90],[4.30,y0-.03,-27.30],shade);

  for(const [material,data] of groups){
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(data.p,3));
    geometry.setAttribute('color',new THREE.Float32BufferAttribute(data.c,3));
    if(material.map)geometry.setAttribute('uv',new THREE.Float32BufferAttribute(data.uv,2));
    geometry.computeVertexNormals();geometry.computeBoundingSphere();
    const mesh=new THREE.Mesh(geometry,material);
    mesh.name='Ayres Hall '+(material===glass?'glazing':material===trim?'carved trim':material===roof?'tile roofs':material===brick?'brickwork':'limestone');
    mesh.receiveShadow=true;mesh.castShadow=material!==glass;object.add(mesh);
  }
  return {object,colliders:[]};
}
