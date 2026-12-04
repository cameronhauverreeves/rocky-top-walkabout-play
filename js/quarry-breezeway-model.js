// Shared outdoor circulation: the mesh uses the same galleries, treads and
// openings as the walkable layout. Local v increases into the building.
const fascia='#e4e3d3', cap='#d4ccbc', timber='#bcc2b7', dark='#303c3f';
const siding='#c9c9b9', soffit='#cdcdbf', cement='#bcb7a7';

function builder(batch,plan){
  function at(x,y,z){const [wx,wz]=plan.world(x,z);return [wx,y,wz];}
  function quad(key,a,b,c,d,ink,uv){batch.quad(key,at(...a),at(...b),at(...c),at(...d),ink,uv);}
  function face(x0,x1,y0,y1,z,key,ink){
    quad(key,[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z],ink,[[x0/2.45,y0/.98],[x1/2.45,y0/.98],[x1/2.45,y1/.98],[x0/2.45,y1/.98]]);
  }
  function end(x,y0,y1,z0,z1,key,ink){
    quad(key,[x,y0,z0],[x,y0,z1],[x,y1,z1],[x,y1,z0],ink,[[z0/2.45,y0/.98],[z1/2.45,y0/.98],[z1/2.45,y1/.98],[z0/2.45,y1/.98]]);
  }
  function slab(l,r,y,n,f,ink,key='solid'){
    quad(key,[l,y,n],[r,y,n],[r,y,f],[l,y,f],ink);
  }
  function box(l,r,y0,y1,n,f,ink,key='solid'){
    face(l,r,y0,y1,n,key,ink);face(l,r,y0,y1,f,key,ink);
    end(l,y0,y1,n,f,key,ink);end(r,y0,y1,n,f,key,ink);
    slab(l,r,y1,n,f,ink,key);slab(l,r,y0,n,f,ink,key);
  }
  // Square metal tubes, including the inclined stair handrails and stringers.
  function tube(a,b,radius,ink){
    const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],len=Math.hypot(dx,dy,dz),span=Math.hypot(dx,dz);
    if(len<.001)return;
    if(span<.001){box(a[0]-radius,a[0]+radius,Math.min(a[1],b[1]),Math.max(a[1],b[1]),a[2]-radius,a[2]+radius,ink,'metal');return;}
    const sx=-dz/span*radius,sz=dx/span*radius;
    const tx=-dx*dy/(span*len)*radius,ty=span/len*radius,tz=-dz*dy/(span*len)*radius;
    const corner=(p,s,t)=>[p[0]+s*sx+t*tx,p[1]+t*ty,p[2]+s*sz+t*tz];
    const flanks=[[-1,-1],[-1,1],[1,1],[1,-1]];
    for(let i=0;i<4;i++){
      const j=(i+1)%4;quad('metal',corner(a,...flanks[i]),corner(b,...flanks[i]),corner(b,...flanks[j]),corner(a,...flanks[j]),ink);
    }
  }
  function rail(ax,az,ay,bx,bz,by,h=1.02){
    const length=Math.hypot(bx-ax,bz-az);if(length<.12)return;
    for(const lift of [.105,h])tube([ax,ay+lift,az],[bx,by+lift,bz],lift===h?.032:.020,dark);
    for(const t of [0,1]){
      const x=ax+(bx-ax)*t,y=ay+(by-ay)*t,z=az+(bz-az)*t;
      box(x-.032,x+.032,y,y+h+.025,z-.032,z+.032,dark,'metal');
    }
    const n=Math.ceil(length/.16);
    for(let i=1;i<n;i++){const t=i/n,x=ax+(bx-ax)*t,y=ay+(by-ay)*t,z=az+(bz-az)*t;
      // Two crossed, double-sided flats give a thin picket a silhouette from
      // both the parking court and from inside the gallery.
      face(x-.012,x+.012,y+.11,y+h,z,'metal',dark);end(x,y+.11,y+h,z-.012,z+.012,'metal',dark);
    }
  }
  return {at,quad,face,end,slab,box,tube,rail};
}

function frontArcade(g,p,brick,eave){
  const {width,base,level}=p,half=width/2,bay=width/4;
  const spring=base+level*.715,rise=level*.138,lintel=base+level+.135;
  for(let i=0;i<=4;i++){
    const x=-half+bay*i,pier=.225;
    g.box(x-pier,x+pier,base-.18,base+level+.74,-.135,.245,brick,'brick');
    g.box(x-pier-.037,x+pier+.037,base+level+.74,base+level+.815,-.17,.28,cap);
    g.box(x-.115,x+.115,base+level+.815,eave-.23,-.08,.19,fascia);
    for(const h of [base+2*level+.04,eave-.28])g.box(x-.153,x+.153,h,h+.09,-.11,.22,cap);
  }
  for(let i=0;i<4;i++){
    const center=-half+bay*(i+.5),rx=bay/2-.222;
    const atAngle=(a,outer,z)=>[center+Math.cos(a)*(rx+outer),spring+Math.sin(a)*(rise+outer),z];
    for(let j=0;j<16;j++){
      const a=Math.PI*j/16,b=Math.PI*(j+1)/16;
      const p1=atAngle(a,0,-.13),p2=atAngle(b,0,-.13);
      const uv=(pt)=>[pt[0]/2.45,pt[1]/.98],top1=[p1[0],lintel,-.13],top2=[p2[0],lintel,-.13];
      g.quad('brick',p1,p2,top2,top1,brick,[uv(p1),uv(p2),uv(top2),uv(top1)]);
      g.quad('brick',atAngle(a,0,.245),atAngle(b,0,.245),[p2[0],lintel,.245],[p1[0],lintel,.245],brick,[uv(p1),uv(p2),uv(top2),uv(top1)]);
      g.quad('solid',p1,p2,atAngle(b,0,.245),atAngle(a,0,.245),'#976d58');
      // Bricks follow the arc with a slim mortar joint in the shallow outer band.
      const join=.012,ink=['#ae8065','#9b705a','#ad7d64','#a1715c'][j%4];
      g.quad('solid',atAngle(a+join,0,-.144),atAngle(b-join,0,-.144),atAngle(b-join,.127,-.144),atAngle(a+join,.127,-.144),ink);
    }
    for(const y of [base+level,base+2*level]){
      g.rail(center-bay/2+.135,.092,y,center+bay/2-.135,.092,y);
    }
  }
  g.box(-half,half,base+2*level-.18,base+2*level+.028,-.17,.15,fascia);
  g.box(-half,half,eave-.31,eave-.07,-.145,.26,fascia);
  g.box(-half-.04,half+.04,eave-.14,eave-.04,-.27,.18,cap);
}

function door(g,x,y,z){
  g.face(x-.51,x+.51,y+.025,y+2.15,z-.02,'solid','#e8e4d2');
  g.face(x-.434,x+.434,y+.035,y+2.075,z-.027,'solid','#505e5d');
  for(const h of [.28,1.05])g.face(x-.34,x+.34,y+h,y+h+.58,z-.033,'solid','#586460');
  g.box(x+.29,x+.335,y+.90,y+1.00,z-.095,z-.035,'#c2b18b');
  g.box(x-.52,x+.52,y+.012,y+.046,z-.21,z+.024,'#b2a594');
}

function window(g,x,y,z){
  g.face(x-.58,x+.58,y+.49,y+2.19,z-.019,'solid','#ece9d9');
  g.quad('sash',[x-.51,y+.56,z-.031],[x+.51,y+.56,z-.031],[x+.51,y+2.13,z-.031],[x-.51,y+2.13,z-.031],'#e6e7dc',[[0,0],[1,0],[1,1],[0,1]]);
  g.box(x-.61,x+.61,y+.46,y+.52,z-.14,z+.01,cap);
}

function ceilingLight(g,x,y,z){
  g.box(x-.125,x+.125,y-.07,y,z-.125,z+.125,'#5a625c');
  g.box(x-.1,x+.1,y-.081,y-.068,z-.1,z+.1,'#f3eacb');
}

function groundSlab(g,p,l,r,near,far,shade){
  // Extra stations make the aprons meet the sloping walk at either end.
  const rows=6;
  for(let i=0;i<rows;i++){
    const corners=[[l,i],[r,i],[r,i+1],[l,i+1]].map(([u,j])=>{
      const v=near(u)+(far(u)-near(u))*j/rows;
      return [u,p.groundY(u,v),v];
    });
    g.quad('tread',...corners,shade?corners.map(([u,,v])=>shade(v,p.rearDepth(u))):cement);
    if(i===0||i===rows-1){
      const a=corners[i===0?0:3],b=corners[i===0?1:2];
      g.quad('solid',a,b,[b[0],b[1]-.12,b[2]],[a[0],a[1]-.12,a[2]],'#aaa494');
    }
  }
}

function drawStair(g,flight){
  const {left,right,start,end,low,high,count}=flight;
  const dz=(end-start)/count,dy=(high-low)/count;
  for(let i=0;i<count;i++){
    const z=start+dz*i,next=z+dz,y=low+dy*(i+1);
    // Precast treads sit in open steel stringers. Daylight passes between risers.
    const near=Math.min(z,next),far=Math.max(z,next);
    g.slab(left,right,y,near,far,'#b3b7af','tread');
    g.slab(left,right,y-.095,near,far,'#717d79','tread');
    g.face(left,right,y-.095,y,near,'solid','#8d968e');
    g.face(left,right,y-.095,y,far,'solid','#8d968e');
    for(const x of [left,right])g.end(x,y-.095,y,near,far,'solid','#8c9790');
    const nose=dz>0?near-.007:far+.007;
    g.face(left,right,y-.045,y-.002,nose,'metal','#636f6b');
  }
  for(const x of [left+.043,right-.043]){
    g.tube([x,low+dy-.145,start],[x,high-.145,end],.074,'#596465');
    g.rail(x,start,low+dy,x,end,high);
  }
}

function recessedWalls(g,p,top,scene){
  const half=p.width/2,d=p.galleryDepth,base=p.base,well=p.wellEnd,level=p.level;
  const l=p.corridorLeft,r=p.corridorRight,exit=p.aisle;
  const galleryShade=[siding,'#abaf9f','#a0a399',siding];
  for(const x of [-half,half])g.end(x,base-.15,top,0,d,'side',galleryShade);
  g.end(l,base-.12,top,d,well,'side',['#b3b7a8','#8c9389','#879085','#a3a99c']);
  g.end(r,base-.12,top,d,well,'side',['#bec0b0','#92988d','#828b82','#a7ab9d']);
  // Only the ground floor runs through to the opposite facade.
  g.face(exit.right,r,base-.1,base+level,well,'side','#92998d');
  g.face(l,r,base+level,top,well,'side','#a4aa9d');
  const ceiling=p.rearSoffit;
  g.end(exit.left,base-.18,ceiling,well,p.rearDepth(exit.left),'side',['#929a8d','#c2c5b5','#bfc3b4','#858c84']);
  g.end(exit.right,base-.18,ceiling,well,p.rearDepth(exit.right),'side',['#8c958a','#c7caba','#bdc2b2','#899086']);
  g.quad('solid',[exit.left,ceiling,well],[exit.right,ceiling,well],[exit.right,ceiling,p.rearDepth(exit.right)],[exit.left,ceiling,p.rearDepth(exit.left)],soffit);
  g.slab(l,r,top-.16,d,well,['#b3b6aa','#b3b6aa','#8c958b','#8c958b']);g.slab(-half,half,top-.16,0,d,[soffit,soffit,'#b8bcaf','#b8bcaf']);
  ceilingLight(g,(exit.left+exit.right)/2,ceiling,(well+p.rearDepth((exit.left+exit.right)/2))/2);
  for(const [left,right] of [[-half,l],[r,half]]){
    const span=right-left;
    g.face(left,right,base-.10,top,d,'side',siding);
    // The apartment doors and transomed windows are on the recessed unit wall.
    // The open doorway-shaped hole in the middle stays unobstructed.
    for(let story=0;story<3;story++){
      const y=base+story*level;
      g.face(left,right,y+.025,y+.70,d-.011,'solid','#dde0d0');
      g.face(left,right,y+.65,y+.70,d-.018,'solid',fascia);
      if(span>1.3){
        const x=left+span*(left<0?.34:.66);
        if(p.building.number===1 && story===0 && left<0){
          // The hinged panel and the resident use this particular apartment door.
          g.face(x-.51,x+.51,y+.025,y+2.15,d-.021,'solid','#e8e4d2');
          g.face(x-.434,x+.434,y+.035,y+2.075,d-.028,'solid','#343a33');
          const u=(p.aisle.left+p.aisle.right)*.5;
          scene.userData.groceryDoor={
            hinge:p.world(x-.433,d-.05),latch:p.world(x+.43,d-.05),floor:y,
            stand:p.world(x+.61,d-.66),drop:p.world(x-.06,d-.64),
            gallery:p.world(u,.93),approach:p.world(u,-p.apronLength-.4),
          };
        }else door(g,x,y,d);
      }
      if(span>3.15)window(g,left+span*(left<0?.74:.26),y,d);
      ceilingLight(g,(left+right)/2,story===2?top-.16:y+level-.17,d*.50);
    }
  }
}

function addressPlaque(T,scene,p,b){
  const canvas=document.createElement('canvas');canvas.width=256;canvas.height=190;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#273334';ctx.fillRect(0,0,256,190);
  ctx.strokeStyle='#ada992';ctx.lineWidth=5;ctx.strokeRect(5,5,246,180);
  ctx.textAlign='center';ctx.fillStyle='#f5edda';
  ctx.font='bold 22px Arial,sans-serif';ctx.fillText('QUARRY TRAIL',128,49);
  ctx.font='bold 19px Arial,sans-serif';ctx.fillText('BUILDING',128,90);
  ctx.font='bold 72px Georgia,serif';ctx.fillText(String(b.number),128,159);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const mesh=new T.Mesh(new T.PlaneGeometry(.37,.275),new T.MeshBasicMaterial({map,toneMapped:false}));
  const [x,z]=p.world(0,-.146),[xi,zi]=p.world(0,-1.146);
  mesh.position.set(x,p.base+1.58,z);mesh.rotation.y=Math.atan2(xi-x,zi-z);
  mesh.name='Quarry Trail · Building '+b.number+' arcade plaque';scene.add(mesh);
}

export function drawBreezeway(T,scene,batch,p,building,brick,top){
  const g=builder(batch,p),half=p.width/2;
  const passageShade=(v,rear)=>{
    const distance=Math.min(v,rear-v);
    if(distance<1.6)return cement;
    if(distance<3.8)return '#adae9e';
    if(distance<6.1)return '#a1a597';
    return '#92998e';
  };
  groundSlab(g,p,-half,half,()=>0,()=>p.galleryDepth,passageShade);
  groundSlab(g,p,p.corridorLeft,p.corridorRight,()=>p.galleryDepth,()=>p.wellEnd,passageShade);
  groundSlab(g,p,p.aisle.left,p.aisle.right,()=>p.wellEnd,p.rearDepth,passageShade);
  for(const a of p.aprons)groundSlab(g,p,a.left,a.right,a.near,a.far);
  for(const s of p.frontSteps){
    for(let i=0;i<s.count;i++){
      const y=p.base-i*s.rise;
      g.box(s.left,s.right,y-s.rise-.09,y,-(i+1)*.32,-i*.32,cement,'tread');
    }
  }
  for(const deck of p.decks){
    if(deck.y<=p.base+.01)continue;
    g.box(deck.left,deck.right,deck.y-.17,deck.y,deck.near,deck.far,cement,'tread');
  }
  recessedWalls(g,p,top,scene);
  frontArcade(g,p,brick,top);
  for(const f of p.flights)drawStair(g,f);
  for(const r of p.rails)g.rail(r.u0,r.v0,r.y,r.u1,r.v1,r.y);
  // Wall lanterns flank the walk-up beneath the ground-floor arches.
  for(const x of [-p.width/4,p.width/4]){
    const y=p.base+1.96;
    g.box(x-.07,x+.07,y+.03,y+.30,-.19,-.11,dark);
    g.box(x-.10,x+.10,y-.09,y+.13,-.33,-.18,'#d2c39d');
    g.box(x-.12,x+.12,y+.13,y+.177,-.35,-.16,dark);
    g.box(x-.085,x+.085,y-.132,y-.09,-.32,-.20,dark);
  }
  addressPlaque(T,scene,p,building);
}
