import {masonryTile} from './printed-surfaces.js';

// Preserve the built brick coursing and the two buildings' distinct firing colours.
function brickMaterial(T,palette,joint,edge,seed) {
  const map=masonryTile(T,{columns:12,rows:16,palette,joint,edge,seed});
  return new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide});
}

export function architectureMaterials(THREE) {
  function glass(transparent) {
    const material=new THREE.MeshStandardMaterial({
      vertexColors:true,side:THREE.DoubleSide,roughness:.19,metalness:.10,
      transparent,opacity:transparent?.50:1,depthWrite:!transparent
    });
    // The sheen responds to the viewing direction as the player walks past a bay.
    material.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 ray = inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
        // Two distinct ridges in the reflected horizon, keyed to the
        // reflection direction so they slide together across mullions.
        float ridge = .087 + .025*sin(17.*ray.x+9.*ray.z)+.016*sin(37.*ray.z-23.*ray.x);
        float sky = smoothstep(ridge,ridge+.032,ray.y);
        vec3 daylight = mix(vec3(.035,.086,.092),vec3(.225,.375,.378),sky);
        float grazing = pow(1.-abs(dot(normalize(vViewPosition),normal)),3.);
        float nearRidge=smoothstep(.027,.054,ray.y+.022*sin(41.*ray.x+30.*ray.z));
        daylight += vec3(.017,.047,.039)*nearRidge*(1.-sky);
        float inside=smoothstep(.045,.16,diffuseColor.r-diffuseColor.b);
        outgoingLight += inside*vec3(.24,.127,.044);
        outgoingLight = mix(outgoingLight,daylight,(.32+grazing*.41)*(1.-.36*inside));
        #include <opaque_fragment>
      `);
    };
    return material;
  }
  return {
    hodgesMasonry:brickMaterial(THREE,['#955037','#974c35','#9d553d','#a55a3e','#8e4c38'],'#ab6b4b','#b77352',192),
    unionMasonry:brickMaterial(THREE,['#ad603d','#a55938','#b36a43','#b0613e','#ab5b3c'],'#c28a62','#ca9364',194),
    campusWindow:glass(false), galleryWindow:glass(true)
  };
}

export function facade(batch, a, b, cw=true) {
  const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
  const dx=(b[0]-a[0])/length,dz=(b[1]-a[1])/length,nx=cw?-dz:dz,nz=cw?dx:-dx;
  const point=(x,y,d=0)=>[a[0]+dx*x+nx*d,y,a[1]+dz*x+nz*d];
  const walls=[],cuts=[];
  function panel(start,end,low,high,depth,key,color='#ffffff',uv) {
    if(end-start<.002||high-low<.002) return;
    batch.quad(key,point(start,low,depth),point(end,low,depth),point(end,high,depth),point(start,high,depth),color,uv);
  }
  function returns(start,end,low,high,front,back,color) {
    // Four jamb/sill/head surfaces connect parallel planes. Openings have actual wall thickness.
    batch.quad('structure',point(start,high,back),point(end,high,back),point(end,high,front),point(start,high,front),color);
    batch.quad('structure',point(start,low,front),point(end,low,front),point(end,low,back),point(start,low,back),color);
    batch.quad('structure',point(start,low,back),point(start,low,front),point(start,high,front),point(start,high,back),color);
    batch.quad('structure',point(end,low,front),point(end,low,back),point(end,high,back),point(end,high,front),color);
  }
  function band(start,end,low,high,front,color,back=0) {
    if(end<=start||high<=low) return;
    panel(start,end,low,high,front,'structure',color);
    if(Math.abs(back-front)>.001) returns(start,end,low,high,front,back,color);
  }
  function wall(start,end,low,high,depth,key,color='#ffffff') {
    walls.push({start,end,low,high,depth,key,color});
  }
  function brick(key,start,end,low,high,depth=0) {
    wall(start,end,low,high,depth,'walls-'+key);
  }
  function aperture(start,end,low,high,front,back,color) {
    cuts.push({start,end,low,high,back:back-.012});
    returns(start,end,low,high,front,back,color);
  }
  function emit(w,l,r,b,t) {
    const tileW=2.71,tileH=1.19;
    const u1=l/tileW,u2=r/tileW,v1=b/tileH,v2=t/tileH;
    const uv=[[u1,v1],[u2,v1],[u2,v2],[u1,v2]];
    panel(l,r,b,t,w.depth,w.key,w.color,uv);
  }
  function finish() {
    for(const w of walls) {
      const holes=cuts.filter(c=>w.depth>=c.back&&c.end>w.start&&c.start<w.end&&c.high>w.low&&c.low<w.high);
      if(!holes.length) {emit(w,w.start,w.end,w.low,w.high);continue;}
      const levels=[...new Set([w.low,w.high,...holes.flatMap(c=>[Math.max(w.low,c.low),Math.min(w.high,c.high)])])].sort((a,b)=>a-b);
      for(let i=1;i<levels.length;i++) {
        const low=levels[i-1],high=levels[i],mid=(low+high)/2;
        const active=holes.filter(c=>c.low<mid&&c.high>mid).sort((a,b)=>a.start-b.start);
        let cursor=w.start;
        for(const c of active) {
          emit(w,cursor,Math.min(c.start,w.end),low,high);
          cursor=Math.max(cursor,c.end);
        }
        emit(w,cursor,w.end,low,high);
      }
    }
  }
  batch.finishWalls.push(finish);
  return {length,dx,dz,nx,nz,point,panel,returns,band,wall,brick,aperture};
}

const paneTints=['#607780','#536970','#59717a','#4e656e','#657d84'];
export function glazing(face,start,end,low,high,depth,opt={}) {
  const cols=opt.cols||2,rows=opt.rows||1,frame=opt.frame||'#8c9694';
  const bar=opt.bar||.057,frameFront=depth+.07;
  const paneWidth=(end-start)/cols,paneHeight=(high-low)/rows;
  for(let col=0;col<cols;col++) {
    for(let row=0;row<rows;row++) {
      const x=start+col*paneWidth,y=low+row*paneHeight;
      const palette=opt.palette||paneTints;
      const key=Math.abs(Math.round(face.point(x,y)[0]*3+col*7+row*3))%palette.length;
      face.panel(x,x+paneWidth,y,y+paneHeight,depth,opt.clear?'walls-galleryWindow':'walls-campusWindow',opt.tint||palette[key]);
    }
  }
  for(let col=0;col<=cols;col++) {
    const x=start+col*paneWidth;
    face.band(x-bar/2,x+bar/2,low,high,frameFront,frame,depth);
  }
  for(let row=0;row<=rows;row++) {
    const y=low+row*paneHeight;
    face.band(start,end,y-bar/2,y+bar/2,frameFront+.007,frame,depth);
  }
}

export function recessedWindow(face,start,end,low,high,opt={}) {
  const front=opt.front??0,back=front-(opt.recess??.28);
  face.aperture(start,end,low,high,front,back,opt.reveal||'#8e7a69');
  if(opt.room) {
    // A setback curtain wall exposes floor slab edges, piers and the rear wall from oblique views.
    const inner=back-1.66,w=end-start,height=high-low;
    face.returns(start,end,low,high,back,inner,'#908477');
    face.panel(start,end,low,high,inner,'structure','#ab9a7e');
    const floorCount=Math.max(1,Math.round(height/4.2));
    for(let level=0;level<floorCount;level++) {
      const y=low+level*height/floorCount,ceiling=low+(level+1)*height/floorCount;
      face.band(start,end,y,y+.15,back-.21,'#786f62',inner);
      face.band(start+w*.10,start+w*.10+.20,y+.15,ceiling,inner+.37,'#c6bba8',inner);
      face.band(start+w*.58,end-w*.16,ceiling-.31,ceiling-.24,inner+.25,'#e5d9af',inner);
      face.panel(start+w*.23,end-w*.26,y+.42,ceiling-.60,inner+.035,'structure','#756956');
    }
  }
  glazing(face,start+.03,end-.03,low+.035,high-.035,back,opt.room?{...opt,clear:true}:opt);
  if(opt.sill) face.band(start-.055,end+.055,low-.10,low+.035,front+.12,opt.sill,back);
  if(opt.trim) {
    const t=opt.trimWidth||.13;
    face.band(start-t,start,low-.1,high+t,front+.07,opt.trim,front);
    face.band(end,end+t,low-.1,high+t,front+.07,opt.trim,front);
    face.band(start,end,high,high+t,front+.07,opt.trim,front);
  }
  return back;
}

export function doubleDoor(face,start,end,low,high,front=0) {
  const transom=high-.67,back=front-.46,metal='#485653';
  face.aperture(start,end,low,high,front,back,'#9a8977');
  glazing(face,start,end,low,transom,back,{cols:2,bar:.095,frame:metal,tint:'#344a4e'});
  glazing(face,start,end,transom,high,back,{cols:2,bar:.065,frame:metal});
  const mid=(start+end)/2;
  face.band(start,end,transom-.055,transom+.065,back+.10,metal,back);
  for(const dir of [-1,1]) {
    const x=mid+dir*.19;
    face.band(x-.022,x+.022,low+.84,low+1.40,back+.22,'#b7bbb0',back+.12);
    for(const y of [low+.87,low+1.36]) face.band(x-.025,x+.025,y-.023,y+.023,back+.19,'#747d77',back+.06);
  }
  face.band(start-.025,end+.025,low-.03,low+.07,front+.035,'#b0aca1',back);
}
