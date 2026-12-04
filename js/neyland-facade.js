import { groundHeight } from './elevation.js';
import {stadiumEntryFaces} from './neyland-entry.js';

// Meter-scale local axes follow the field. West Tower faces Peyton Manning Pass;
// the freestanding Gate 21 arcade and grandstand rim have separate surveyed outlines.
export function addNeylandExterior(THREE, scene) {
  const root = new THREE.Group();
  root.name = 'Neyland Stadium · West Tower and Gate 21';
  root.position.set(451.205, 0, -109.995);
  const eastX = .593684625, eastZ = .804697811;
  root.rotation.y = Math.atan2(-eastZ, eastX);
  scene.add(root);
  const batches = new Map();
  const colors = new Map();
  const obstacles = [];
  const brick = 'brick:#ffffff';
  const glazing = ['glass:#40585a','glass:#3b5456','glass:#465c5c','glass:#405554','glass:#374f52'];
  let cutStadiumFrame=false;

  function addTriangle(key,a,b,c) {
    const [kind,tint] = key.startsWith('#') ? ['solid',key] : key.split(':');
    if (!batches.has(kind)) batches.set(kind,{p:[],c:[],uv:[]});
    if (!colors.has(tint)) colors.set(tint,new THREE.Color(tint));
    const color=colors.get(tint),group=batches.get(kind);
    const ab=[b[0]-a[0],b[1]-a[1],b[2]-a[2]], ac=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
    const nx=ab[1]*ac[2]-ab[2]*ac[1], ny=ab[2]*ac[0]-ab[0]*ac[2], nz=ab[0]*ac[1]-ab[1]*ac[0];
    for(const v of [a,b,c]){
      group.p.push(...v);
      group.c.push(color.r,color.g,color.b);
      if(kind==='brick') {
        const along=Math.abs(nz)>=Math.abs(nx)?v[0]:v[2];
        group.uv.push(along/1.96,Math.abs(ny)>Math.max(Math.abs(nx),Math.abs(nz))?v[2]/1.12:v[1]/1.12);
      }
    }
  }
  function quad(key,a,b,c,d) {
    // Thread the same opening through the lower stadium piers, grilles and
    // steelwork as the passage through the seating bowl.
    const faces=cutStadiumFrame&&stadiumEntryFaces([a,b,c,d],0);
    if(faces){
      for(const face of faces)for(let i=2;i<face.length;i++)addTriangle(key,face[0],face[i-1],face[i]);
      return;
    }
    addTriangle(key,a,b,d);addTriangle(key,b,c,d);
  }
  function prism(key,front,back) {
    quad(key,...front);quad(key,back[3],back[2],back[1],back[0]);
    for(let j=0;j<4;j++){const k=(j+1)%4;quad(key,front[k],front[j],back[j],back[k]);}
  }
  function block(key,x0,x1,y0,y1,z0,z1) {
    const corners=z=>[[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]];
    prism(key,corners(z1),corners(z0));
  }

  function beam(key,a,b,width,depth=width) {
    const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b);
    const axis=end.clone().sub(start).normalize();
    const up=Math.abs(axis.y)>.95?new THREE.Vector3(0,0,1):new THREE.Vector3(0,1,0);
    const right=axis.clone().cross(up).normalize().multiplyScalar(width/2);
    const normal=axis.clone().cross(right).normalize().multiplyScalar(depth/2);
    const corners=center=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([r,n])=>
      center.clone().addScaledVector(right,r).addScaledVector(normal,n).toArray());
    prism(key,corners(start),corners(end));
  }

  function arcadeBay(a,b,base,top,openingDepth,plaza,terminal=false,open=plaza) {
    const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz),nx=-dz/length,nz=dx/length;
    const at=(u,y,depth=0)=>[a[0]+dx*u+nx*depth,y,a[1]+dz*u+nz*depth];
    const face=(u0,u1,y0,y1,z)=>[at(u0,y0,z),at(u1,y0,z),at(u1,y1,z),at(u0,y1,z)];
    const wall=(key,u0,u1,y0,y1,front,back)=>prism(key,face(u0,u1,y0,y1,front),face(u0,u1,y0,y1,back));
    const height=top-base,half=terminal?.277:plaza?.34:open?.40:.31;
    const left=.5-half,right=.5+half, spring=base+height*(plaza?.48:.48), radius=length*half;
    const rise=plaza?radius:radius*.94, back=-openingDepth;
    const arch=(theta,out,z)=>at(.5+Math.cos(theta)*(half+out/length),spring+Math.sin(theta)*(rise+out),z);
    for(const [u0,u1] of [[0,left],[right,1]]){
      wall(brick,u0,u1,base,top,0,back);
      // The lowest courses and the impost band are pale limestone ashlar.
      const stoneTop=base+height*(plaza?.223:.14);
      const brickWidth=(u1-u0);
      for(let row=0;row<4;row++){
        const splits=row%2?[0,.36,.87,1]:[0,.62,1];
        for(let j=1;j<splits.length;j++){
          const gap=.008/length;
          wall(['#c0b5a5','#c9bdad','#bfb4a6'][(row+j)%3],u0+brickWidth*splits[j-1]+gap,u0+brickWidth*splits[j]-gap,
            base+row*(stoneTop-base)/4+.015,base+(row+1)*(stoneTop-base)/4-.014,.075,-.05);
        }
      }
      wall('#c4b8a6',u0,u1,spring-.57,spring+.16,.12,back+.1);
      wall('#9e8a73',u0,u1,spring-.67,spring-.57,.14,back+.12);
    }
    for(let i=0;i<24;i++){
      const low=Math.PI*(1-i/24),high=Math.PI*(1-(i+1)/24);
      const p=arch(low,0,0),q=arch(high,0,0),r=arch(high,0,back),s=arch(low,0,back);
      const upper=(point,y)=>[point[0],y,point[2]];
      quad(brick,p,q,upper(q,top),upper(p,top));
      quad(brick,s,upper(s,top),upper(r,top),r);
      quad('brick:#b6a89c',q,p,s,r);
      // Two projecting rings of individually jointed brick voussoirs.
      for(let ring=0;ring<2;ring++){
        const r0=.015+ring*.23,r1=r0+.215,lip=.15-ring*.045;
        const theta0=low-.0045,theta1=high+.0045;
        const wedge=z=>[arch(theta0,r0,z),arch(theta1,r0,z),arch(theta1,r1,z),arch(theta0,r1,z)];
        const shade=['#a87158','#9d6049','#a66c50','#965c48','#aa7159'][(i+ring*2)%5];
        prism(shade,wedge(lip),wedge(-.012));
      }
    }
    quad('#95806c',at(0,top,.13),at(1,top,.13),at(1,top,back),at(0,top,back));
    if(plaza){
      const band=top-(terminal?3.9:2.85);
      wall('#c5b9a9',0,1,band-.78,band,.13,-.16);
      wall('#998575',0,1,band-.87,band-.78,.15,-.16);
      wall('#d2c4ae',0,1,top-.18,top+.02,.18,-.3);
      if(terminal) {
        for(const u of [0,.92]) wall(brick,u,u+.08,band+.08,top+.35,.22,-.35);
        wall('#bcb09f',.36,.64,top-1.85,top+.12,.17,-.25);
      } else {
        // The paired diagonal brick courses form the patterned frieze above the arcade.
        const count=8,step=1/count,cy=(band+top)/2+.02;
        for(let j=0;j<count;j++){
          const u=(j+.5)*step,hd=step*.46;
          for(const s of [-1,1]){
            const v=u+s*hd;
            quad('#b78365',at(u,cy+.44,.036),at(u,cy+.375,.036),at(v,cy-.025,.036),at(v,cy+.037,.036));
            quad('#9c6c55',at(u,cy-.41,.036),at(u,cy-.348,.036),at(v,cy+.034,.036),at(v,cy-.03,.036));
          }
        }
      }
    }
    const gateZ=back+.22,gateTop=spring+.18;
    if(open){
      // Game-day leaves are swung back against the inside of each brick pier.
      const leafTop=base+3.25, leafLength=(right-left)*length/2;
      for(const hinge of [left+.055/length,right-.055/length]){
        const near=-.12,far=near-leafLength;
        for(const y of [base+.29,base+1.24,leafTop-.08])
          wall('#454c47',hinge-.035/length,hinge+.035/length,y,y+.08,near,far);
        for(let j=0;j<=8;j++){
          const z=near-leafLength*j/8;
          wall('#39433e',hinge-.025/length,hinge+.025/length,base+.18,leafTop,z+.025,z-.025);
        }
      }
    }else{
      wall('#303b3a',left,right,base,gateTop,gateZ-.09,gateZ-.15);
      for(let j=0;j<=14;j++){
        const u=left+(right-left)*j/14;
        wall(j===7?'#313938':'#48504a',u-.028/length,u+.028/length,base,gateTop,gateZ+.035,gateZ-.02);
      }
      for(const y of [base+.26,base+1.12,gateTop-.14])wall('#48514c',left,right,y,y+.085,gateZ+.06,gateZ-.04);
      for(const u of [.48,.51])wall('#8c8f82',u,u+.018,base+.95,base+1.07,gateZ+.135,gateZ);
    }
    obstacles.push({a,b,nx,nz,length,left,right,closed:!open,gateInset:-gateZ,depth:openingDepth});
  }

  // The tower sits behind the freestanding west marquee. Full-depth shoulder bays,
  // vertical pilasters and inset windows continue around its exposed ends.
  // The center arch is a through-bay. The tower widens at the marquee
  // (1.3x below), so its masonry returns leave a clear hallway behind it.
  const westHallWidth=2.82,innerJamb=westHallWidth/1.3;
  block(brick,-48,-innerJamb,26,50,82,97.7);
  block(brick,innerJamb,48,26,50,82,97.7);
  block(brick,-innerJamb,innerJamb,35.9,50,82,97.7);
  block('#53574f',-19.25,19.25,41.4,43.1,97.7,100.0);
  block('#b79d82',-48,48,49.3,60.25,83.6,98.2);
  block('#a9aeab',-24.2,24.2,44.9,63.8,85.4,99.1);
  for(const side of [-1,1]){
    const start=side>0?24:-48;
    for(let j=0;j<4;j++){
      const x0=start+j*6;
      // Cladding is broken at each storey and every panel return.
      for(let floor=0;floor<3;floor++){
        const y=50.75+floor*3.16;
        block('#bfa385',x0+.055,x0+5.945,y,y+3.095,98.2,99.55);
        block('#606965',x0+1.12,x0+1.98,y+.84,y+2.09,99.54,99.62);
        block(glazing[(j+floor)%5],x0+1.22,x0+1.88,y+.94,y+1.99,99.6,99.67);
      }
      block(brick,x0+.09,x0+5.91,37.75,41.1,98.12,100.03);
      block('#c7b79f',x0,x0+6,37.63,37.92,98.0,100.12);
      block('#cebfa9',x0,x0+6,40.92,41.22,98.0,100.13);
      for(const [lo,hi] of [[30.85,37.64],[41.24,50.75]]){
        for(let col=0;col<2;col++){
          const u=x0+.12+col*2.89;
          for(let floor=0;floor<3;floor++){
            const y=lo+.06+floor*(hi-lo)/3;
            block(glazing[(floor+j+col)%5],u,u+2.79,y,y+(hi-lo)/3-.11,98.3,99.31);
          }
          block('#acb2aa',u+2.79,u+2.9,lo,hi,99.31,99.7);
        }
        for(let floor=1;floor<3;floor++){
          const y=lo+floor*(hi-lo)/3;
          block('#b5b9ad',x0,x0+6,y-.075,y+.075,99.31,99.78);
        }
      }
      block('#c1b7a7',x0-.08,x0+.12,30.8,50.74,99.32,100.06);
    }
    const x0=side>0?15:-24,x1=side>0?24:-15;
    block('#6a7674',x0,x1,46.25,63.55,99.1,99.65);
    for(let slat=0;slat<65;slat++){
      const y=46.4+slat*.257;
      const f=[[x0,y,99.72],[x1,y,99.72],[x1,y+.134,100.14],[x0,y+.134,100.14]];
      prism('#bdc2bb',f,f.map(v=>[v[0],v[1]-.031,v[2]]));
    }
    for(let j=0;j<=2;j++){const x=x0+(x1-x0)*j/2;block('#cbd0c8',x-.055,x+.055,46.25,63.8,99.7,100.22);}
    block('#c6cbc3',x0,x1,63.68,64.0,85.2,100.42);
    const x=side>0?24:-26;
    block('#b69b7e',x,x+2,30.6,61.8,96.0,100.35);
    for(let y=32;y<61.7;y+=1.54)block('#a58b73',x,x+2,y,y+.035,100.35,100.38);
  }
  for(let j=0;j<7;j++){
    const a=-19.25+j*5.5;
    arcadeBay([a,101.6],[a+5.5,101.6],30.8,41.4,2.15,false,false,j===3);
  }

  const bowed=(x,width,face,bulge)=>face+bulge*(1-(2*x/width)**2);
  function drum(width,front,bulge,bottom,top,key,depth){
    const count=32,half=width/2;
    const at=(x,y,z)=>[x,y,bowed(x,width,front,bulge)+z];
    for(let i=0;i<count;i++){
      const a=-half+width*i/count,b=-half+width*(i+1)/count;
      const outer=[at(a,bottom,0),at(b,bottom,0),at(b,top,0),at(a,top,0)];
      const inner=outer.map(v=>[v[0],v[1],v[2]-depth]);
      quad(key,...outer);
      quad('#c1c2b8',outer[3],outer[2],inner[2],inner[3]);
      quad('#878c85',inner[0],inner[1],outer[1],outer[0]);
      if(i===0)quad(key,inner[0],outer[0],outer[3],inner[3]);
      if(i===count-1)quad(key,outer[1],inner[1],inner[2],outer[2]);
    }
  }
  function glassRibbon(width,front,bulge,y0,y1,panels){
    const z=x=>bowed(x,width,front,bulge);
    for(let j=0;j<panels;j++){
      const x0=width*(j/panels-.5),x1=width*((j+1)/panels-.5);
      for(let k=0;k<3;k++){
        const low=y0+(y1-y0)*k/3,high=y0+(y1-y0)*(k+1)/3;
        quad(glazing[(j%4===0?1:k%2)+2], [x0,low,z(x0)],[x1,low,z(x1)],[x1,high,z(x1)],[x0,high,z(x0)]);
        if(k>0)quad('#899c95',[x0,low-.035,z(x0)+.03],[x1,low-.035,z(x1)+.03],[x1,low+.035,z(x1)+.03],[x0,low+.035,z(x0)+.03]);
      }
      const m=.045;
      block('#627b77',x0-m,x0+m,y0,y1,z(x0)-.04,z(x0)+.07);
    }
  }
  for(let level=0;level<4;level++){
    const y=47.53+level*3.83;
    glassRibbon(31.2,100.52,3.1,y,y+2.4,18);
    drum(34.05,100.98,3.15,y+2.39,y+3.77,'#bdc1bb',2.45);
    drum(34.1,101.01,3.15,y+2.47,y+2.55,'#986c60',.16);
    drum(34.1,101.02,3.15,y+3.65,y+3.76,'#d3d3c7',.23);
  }
  for(let j=0;j<10;j++){
    const x=(j-5)*4.75;
    block('#c2c6c0',x+.015,x+4.72,62.95,63.65,98.8,99.36);
  }
  drum(41.8,102.08,3.68,43.05,45.95,'#293d40',3.05);
  glassRibbon(41.8,102.16,3.72,43.08,45.94,25);
  for(const y of [43.15,43.66,44.19,44.74])drum(42.05,102.22,3.76,y,y+.095,'#b1b8b0',.15);
  drum(42.7,102.45,3.96,45.9,48.25,'#d0d0c5',4.4);
  drum(42.73,102.48,3.98,47.95,48.03,'#9e746c',.15);
  drum(42.8,102.5,3.98,45.83,45.97,'#8e9790',.17);
  drum(42.9,102.5,3.98,42.55,43.04,'#c3c4bc',4.3);
  for(let i=-5;i<=5;i++){
    const x=i*3.85,end=102+3.5*(1-(x/21)**2);
    const side=d=>[[x+d,40.03,99.89],[x+d,40.03,100.49],[x+d,42.58,end],[x+d,42.58,end-.71]];
    prism('#a29d91',side(.27),side(-.27));
    const z=bowed(x,42,101.96,3.75);
    block('#68756f',x-.045,x+.045,48.24,49.14,z-.045,z+.045);
  }
  for(const y of [48.46,48.81,49.10])drum(41.7,101.95,3.76,y,y+.052,'#808c83',.06);
  // The sign letters have closed backs, front faces, counters and deep returns.
  // Their centers follow the bow of the aluminum fascia.
  function sign(text,width,height,y,front,bulge,depth,face,side){
    const tracking=9;
    const advances=[...text].map(ch=>ch===' '?33:letters[ch][0]+tracking);
    const total=advances.reduce((sum,n)=>sum+n,0)-tracking;
    let cursor=-total/2;
    for(let n=0;n<text.length;n++){
      const ch=text[n];
      if(ch!==' '){
        const contours=letters[ch].slice(1).map(flat=>{
          const points=[];
          for(let i=0;i<flat.length;i+=2)points.push(new THREE.Vector2(flat[i],flat[i+1]));
          return points;
        });
        const xy=(p,zOff)=>{
          const x=(cursor+p.x)*width/total;
          return [x,y+p.y*height/100,bowed(x,42.7,front,bulge)+zOff];
        };
        const vertices=contours.flat(),faces=THREE.ShapeUtils.triangulateShape(contours[0],contours.slice(1));
        for(const [i,j,k] of faces){
          addTriangle(face,xy(vertices[i],depth),xy(vertices[j],depth),xy(vertices[k],depth));
          addTriangle(side,xy(vertices[k],0),xy(vertices[j],0),xy(vertices[i],0));
        }
        for(const contour of contours)for(let i=0;i<contour.length;i++){
          const a=contour[i],b=contour[(i+1)%contour.length];quad(side,xy(a,0),xy(b,0),xy(b,depth),xy(a,depth));
        }
      }
      cursor+=advances[n];
    }
  }
  sign('NEYLAND STADIUM',35.5,1.87,46.06,102.48,3.98,.18,'#39474a','#222b2e');
  sign('SHIELDS-WATKINS FIELD',25.2,.65,45.06,102.52,3.99,.09,'#d2d7c9','#89938e');
  block('#555044',-.89,.89,49.76,50.17,103.64,103.95);
  block('#555044',-.32,.32,48.99,50.14,103.64,103.95);
  block('#f98316',-.84,.84,49.8,50.13,103.92,104.01);
  block('#f98316',-.26,.26,49.04,50.08,103.92,104.01);

  // Meter-scale fit to USGS 3DEP returns: around y=58 at the projecting
  // marquee roof, 75 on the club drum, and 80–81 on its upper shoulders.
  const mappedX=x=>Math.abs(x)<25 ? x*1.3 : x+Math.sign(x)*Math.max(0,(48-Math.abs(x))/23)*7.5;
  const mappedZ=z=>z+.75*Math.max(0,z-100);
  for(const batch of batches.values()){
    for(let k=0;k<batch.p.length;k+=3) {
      batch.p[k]=mappedX(batch.p[k]);batch.p[k+1]=31+(batch.p[k+1]-31)*1.5;batch.p[k+2]=mappedZ(batch.p[k+2]);
    }
  }
  for(const entry of obstacles){
    const front=mappedZ(entry.a[1]);
    entry.gateInset=front-mappedZ(entry.a[1]-entry.gateInset);
    entry.depth=front-mappedZ(entry.a[1]-entry.depth);
    entry.a=[mappedX(entry.a[0]),front];
    entry.b=[mappedX(entry.b[0]),mappedZ(entry.b[1])];
    entry.length=entry.b[0]-entry.a[0];
  }
  const local=(x,z)=>[(x-451.205)*eastX+(z+109.995)*eastZ,-(x-451.205)*eastZ+(z+109.995)*eastX];
  // OSM way 1313509601 records the freestanding arcade, separate from the
  // bleachers. The USGS survey picks out the taller piers at either end.
  const edge=[[323.58,-178.08],[320.29,-171.22],[317.72,-163.64],[315.03,-155.94],
    [313.03,-147.63],[311.35,-139.63],[309.82,-130.5]].map(p=>local(...p));
  for(let i=0;i<6;i++){
    const terminal=i===0||i===5;
    arcadeBay(edge[i],edge[i+1],27,terminal?46.8:44.4,terminal?6.8:2.15,true,terminal);
  }

  // Suspended panels mark the open arches on both public approaches.
  const panels=[];
  function gateSign(cx,y,cz,dx,dz,width,height,title,subtitle,arrow){
    const point=(x,h)=>[cx+dx*x,y+h,cz+dz*x];
    panels.push({title,subtitle,arrow,corners:[point(-width/2,0),point(width/2,0),
      point(width/2,height),point(-width/2,height)]});
  }
  const gateA=edge[2],gateB=edge[3],gx=(gateA[0]+gateB[0])/2,gz=(gateA[1]+gateB[1])/2;
  const span=Math.hypot(gateB[0]-gateA[0],gateB[1]-gateA[1]);
  const tx=(gateB[0]-gateA[0])/span,tz=(gateB[1]-gateA[1])/span;
  const panelPoint=(x,y,n)=>[gx+x*tx-n*tz,y,gz+x*tz+n*tx];
  for(const x of [-1.82,1.82])beam('#545952',panelPoint(x,33.18,-.56),panelPoint(x,37.9,-.56),.062);
  const front=[[-2.16,32.1],[2.16,32.1],[2.16,33.22],[-2.16,33.22]];
  prism('#59645d',front.map(([x,y])=>panelPoint(x,y,-.49)),front.map(([x,y])=>panelPoint(x,y,-.63)));
  const [sx,,sz]=panelPoint(0,0,-.48),[rx,,rz]=panelPoint(0,0,-.64);
  gateSign(sx,32.13,sz,tx,tz,4.24,1.06,'GATE 21','FIELD ENTRANCE','↑');
  gateSign(rx,32.13,rz,-tx,-tz,4.24,1.06,'EXIT 21','PHILLIP FULMER WAY','↑');
  // Project past the raised brick arch rings so the full sign reads from the plaza.
  const westSignFront=mappedZ(101.6+.15)+.19;
  block('#59645d',-3.48,3.48,38.14,39.76,102.84,westSignFront);
  gateSign(0,38.18,westSignFront+.015,1,0,6.84,1.54,'FIELD ENTRY','WEST SIDELINE','↑');
  block('#59645d',-2.05,2.05,35.04,36.14,100.8,100.94);
  gateSign(0,35.07,100.79,-1,0,4.04,1.04,'WEST EXIT','PEYTON MANNING PASS','↑');

  const atlas=document.createElement('canvas');atlas.width=1024;atlas.height=panels.length*256;
  const ctx=atlas.getContext('2d'),positions=[],uv=[],indices=[];
  for(const [i,{title,subtitle,arrow,corners}] of panels.entries()){
    const y=i*256;
    ctx.fillStyle='#203935';ctx.fillRect(0,y,1024,256);
    ctx.fillStyle='#ff902a';ctx.fillRect(0,y,198,256);
    ctx.fillStyle='#213b37';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.font='bold 158px Arial';ctx.fillText(arrow,99,y+127);
    ctx.textAlign='left';ctx.fillStyle='#fff4da';ctx.font='bold 116px Arial';
    ctx.fillText(title,238,y+93,740);
    ctx.fillStyle='#ffdca5';ctx.font='bold 42px Arial';ctx.fillText(subtitle,243,y+194,738);
    const top=1-i/panels.length,bottom=1-(i+1)/panels.length,j=i*4;
    positions.push(...corners.flat());uv.push(0,bottom,1,bottom,1,top,0,top);
    indices.push(j,j+1,j+2,j,j+2,j+3);
  }
  const signMap=new THREE.CanvasTexture(atlas);signMap.colorSpace=THREE.SRGBColorSpace;signMap.anisotropy=4;
  const signGeometry=new THREE.BufferGeometry();signGeometry.setIndex(indices);
  signGeometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  signGeometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  const gateSigns=new THREE.Mesh(signGeometry,new THREE.MeshBasicMaterial({map:signMap}));
  gateSigns.name='Neyland entrance and exit signs';root.add(gateSigns);

  // The stadium's lattice is visible through and above the brick gates.
  // The upper apron follows the real stadium rim behind the arcade.
  const steelEdge=[[371,-203],[352.27,-186.49],[341.79,-169.37],[334.18,-152.91],
    [331.09,-136.74],[330.34,-118.29],[335.5,-100.76],[342.67,-86.43]].map(p=>local(...p));
  cutStadiumFrame=true;
  for(let i=0;i<steelEdge.length-1;i++){
    const a=steelEdge[i],b=steelEdge[i+1];
    const dx=b[0]-a[0],dz=b[1]-a[1],lng=Math.hypot(dx,dz),nx=-dz/lng,nz=dx/lng;
    const pt=(t,h,offset)=>[a[0]+dx*t+nx*offset,h,a[1]+dz*t+nz*offset];
    // Steel girders support each slab. The underside of the raked stand sits
    // behind the breezeway, so the floor above is visible through its open bays.
    for(let run=0;run<4;run++){
      const t0=run/4,t1=(run+1)/4;
      const low=34.7+run*1.2,high=low+1.2;
      quad('#89877c',pt(t0,low,-4.2),pt(t1,high,-4.2),pt(t1,high+1.4,-8),pt(t0,low+1.4,-8));
      for(const y of [40.5,46,51.5,57]){
        beam('#8e9389',pt(t0,y-.12,0),pt(t0,y-.12,-5),.19,.38);
      }
    }
    for(const h of [35,40.5,46,51.5,57,61]){
      quad('#aaa99c',pt(0,h,0),pt(1,h,0),pt(1,h+.27,0),pt(0,h+.27,0));
      quad('#777a70',pt(0,h+.27,0),pt(1,h+.27,0),pt(1,h+.27,-5),pt(0,h+.27,-5));
    }
    for(const h of [35,40.5,46,51.5,57]){
      for(let span=0;span<3;span++){
        const t0=span/3,t1=(span+1)/3;
        beam('#a7aa9d',pt(t0,h+.2,-.13),pt(t1,h+5.3,-.13),.11,.17);
        for(const rail of [.5,.92,1.28]){
          quad('#a6a69a',pt(t0,h+rail,.10),pt(t1,h+rail,.10),pt(t1,h+rail+.074,.10),pt(t0,h+rail+.074,.10));
        }
      }
    }
    for(const t of [0,1/3,2/3]){
      const post=(lo,hi,z)=>[pt(t,lo,z),pt(t+.015,lo,z),pt(t+.015,hi,z),pt(t,hi,z)];
      prism('#d1d1c1',post(27,63.6,.12),post(27,63.6,-.36));
      const pier=z=>[pt(t,28,z),pt(t+.09,28,z),pt(t+.09,45.6,z),pt(t,45.6,z)];
      prism(brick,pier(-3.2),pier(-4.3));
      const end=t+1/3-.02;
      for(let k=0;k<=14;k++){
        const u=t+.105+(end-t-.105)*k/14;
        beam('#46514b',pt(u,27.4,-4.5),pt(u,34.3,-4.5),.057,.057);
      }
      for(const y of [28.65,31.4,34.28]) beam('#555f57',pt(t+.105,y,-4.49),pt(end,y,-4.49),.085,.082);
    }
    quad('#625e53',pt(0,54.7,-10),pt(1,54.7,-10),pt(1,61.5,-3),pt(0,61.5,-3));
    for(let j=0;j<3;j++){
      const from=j/3,to=(j+1)/3,mid=(from+to)/2;
      quad('#c7bfa9',pt(from,59.94,.10),pt(from+.01,59.94,.10),pt(mid+.005,61.82,.10),pt(mid-.005,61.82,.10));
      quad('#c7bfa9',pt(mid-.005,61.82,.10),pt(mid+.005,61.82,.10),pt(to,59.94,.10),pt(to-.01,59.94,.10));
    }
    for(const h of [59.9,61.85,63.55])quad('#d1cfbe',pt(0,h,.15),pt(1,h,.15),pt(1,h+.15,.15),pt(0,h+.15,.15));
    quad('#aaa79a',pt(0,63.8,.3),pt(1,63.8,.3),pt(1,64.5,-5),pt(0,64.5,-5));
  }
  cutStadiumFrame=false;
  // Peyton Manning Pass carries a double-yellow line toward the marquee.
  // Its checkerboard crossing is at the mapped intersection with Volunteer Boulevard.
  const paintPoint=(x,z,offset=.24)=>{
    const [u,v]=local(x,z);
    return [u,groundHeight(x,z)+offset,v];
  };
  const approach=[[283.1,26.74],[315.35,-2.42],[322.05,-8.15],[338.79,-22.44],[342.23,-25.47],[350.0,-32.2]];
  for(let j=1;j<approach.length;j++){
    const [ax,az]=approach[j-1],[bx,bz]=approach[j],dx=bx-ax,dz=bz-az,length=Math.hypot(dx,dz);
    const nx=-dz/length,nz=dx/length;
    const paint=(t,d)=>paintPoint(ax+t*dx+nx*d,az+t*dz+nz*d,.225);
    const divisions=Math.ceil(length/2);
    for(let k=0;k<divisions;k++){
      const t0=k/divisions,t1=(k+1)/divisions;
      for(const d of [-.18,.05])quad('#e7bc50',paint(t0,d),paint(t1,d),paint(t1,d+.115),paint(t0,d+.115));
    }
  }
  const checker=(u,v)=>paintPoint(283.1+.684*u+.729*v,26.74+.729*u-.684*v,.255);
  for(let x=-5;x<5;x++)for(let z=-1;z<2;z++){
    quad((x+z)%2?'#e58237':'#ece6d7',checker(x,z),checker(x+1,z),checker(x+1,z+1),checker(x,z+1));
  }
  // The running bond is generated in masonry units. Close-up relief comes from
  // the separate brick arch rings, the projecting stone courses and their reveals.
  const tileSize=256, brickPixels=new Uint8Array(tileSize*tileSize*4);
  for(let y=0;y<tileSize;y++)for(let x=0;x<tileSize;x++){
    const row=Math.floor(y/16),shifted=(x+(row%2)*16)%tileSize,col=Math.floor(shifted/32);
    const unit=shifted%32,course=y%16,i=4*(y*tileSize+x);
    const hash=(row*355+col*71+row*col*641)%19;
    const grain=(x*19+y*47+(x*y)%37)%11-5;
    const inJoint=unit<1.05||course<1.2;
    const exposed=(unit===1||course===1)?-6:0;
    const rgb=inJoint?[129,105,88]:[143+hash,88+hash*.64,66+hash*.45];
    for(let c=0;c<3;c++)brickPixels[i+c]=rgb[c]+grain+exposed;
    brickPixels[i+3]=255;
  }
  const masonry=new THREE.DataTexture(brickPixels,tileSize,tileSize);
  masonry.wrapS=masonry.wrapT=THREE.RepeatWrapping;
  masonry.colorSpace=THREE.SRGBColorSpace;masonry.generateMipmaps=true;
  masonry.magFilter=THREE.LinearFilter;masonry.minFilter=THREE.LinearMipmapLinearFilter;
  masonry.anisotropy=4;masonry.needsUpdate=true;
  const base={vertexColors:true,side:THREE.DoubleSide};
  const materials={
    solid:new THREE.MeshLambertMaterial(base),
    brick:new THREE.MeshLambertMaterial({...base,map:masonry}),
    glass:new THREE.MeshPhongMaterial({...base,shininess:69,specular:0x91a8a5}),
  };
  for(const [key,{p,c,uv}] of batches) {
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
    geometry.setAttribute('color',new THREE.Float32BufferAttribute(c,3));
    if(uv.length)geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    geometry.computeVertexNormals();
    const mesh=new THREE.Mesh(geometry,materials[key]);
    mesh.name='Neyland · '+key;
    mesh.receiveShadow=true;
    mesh.castShadow=key!=='glass';
    root.add(mesh);
  }
  return (x,z)=>{
    const dx=x-root.position.x,dz=z-root.position.z;
    const localX=dx*eastX+dz*eastZ, localZ=-dx*eastZ+dz*eastX;
    const shoulder=Math.abs(localX);
    const wallFront=shoulder<mappedX(24)?97.7:shoulder<=mappedX(26)?mappedZ(100.35):99.41;
    if(shoulder>=westHallWidth-.10 && shoulder<=48 && localZ>=82 && localZ<=wallFront)return true;
    return obstacles.some(({a,b,nx,nz,length,left,right,closed,gateInset,depth})=>{
      const ox=localX-a[0],oz=localZ-a[1];
      const t=(ox*(b[0]-a[0])+oz*(b[1]-a[1]))/(length*length);
      const inset=ox*nx+oz*nz;
      if(t<0||t>1||inset>.12||inset< -depth-.12)return false;
      return t<left+.10/length||t>right-.10/length||(closed&&inset< -gateInset+.14);
    });
  };
}

// Vector outlines of the two sign inscriptions, drawn in STIX General.
// Coordinates are hundredths of the capital height, with holes recorded after the outer outline.
const letters = {
  "-":[50,[43,29,6,29,6,39,43,39]],
  "A":[109,[107,0,68,0,68,3,77,4,78,5,79,8,77,15,70,33,30,33,23,15,22,9,22,7,23,5,24,4,32,3,32,0,2,0,2,3,5,3,10,6,13,10,18,21,52,102,55,102,94,13,99,6,100,5,107,3],[68,39,50,80,33,39]],
  "D":[109,[2,100,50,100,63,98,75,95,84,89,92,83,98,75,101,66,103,56,103,50,103,44,101,32,97,24,94,19,90,15,85,11,79,7,71,4,61,1,45,0,2,0,2,3,6,3,12,5,13,6,14,8,16,13,16,17,16,87,14,93,13,94,12,95,2,97],[31,88,31,13,32,8,33,6,38,6,53,7,61,8,68,11,75,16,81,23,85,33,87,43,87,50,87,55,85,65,81,73,76,81,69,87,62,91,54,93,45,94,37,94,34,94,32,92]],
  "E":[92,[90,26,83,0,2,0,2,3,6,3,11,5,13,6,14,8,15,13,15,17,15,87,14,92,13,94,11,95,6,97,2,97,2,100,82,100,82,78,79,78,78,83,76,88,73,91,70,93,61,94,55,94,36,94,31,93,30,89,30,56,58,56,64,57,66,58,67,60,69,66,70,70,74,70,74,35,70,35,69,39,67,45,66,47,64,48,58,49,30,49,31,11,32,8,34,7,42,6,59,6,68,7,74,10,79,14,83,20,86,26]],
  "F":[84,[82,78,79,78,78,83,76,88,73,91,70,93,62,94,55,94,35,94,31,93,30,88,30,56,56,56,63,57,65,58,66,60,68,66,69,70,72,70,72,35,69,35,68,39,66,45,65,47,63,48,56,49,30,49,30,17,31,13,32,7,34,5,40,3,44,3,44,0,2,0,2,3,6,3,11,5,13,6,14,8,15,14,15,19,15,87,14,92,13,94,11,95,6,97,2,97,2,100,82,100]],
  "H":[109,[106,0,64,0,64,3,68,3,74,5,75,6,76,8,77,14,77,48,32,48,32,17,32,13,33,8,36,5,41,3,45,3,45,0,3,0,3,3,7,3,12,5,14,6,15,8,16,14,16,18,16,87,15,92,14,94,12,95,7,97,3,97,3,100,45,100,45,97,36,95,33,92,32,87,32,83,32,54,77,54,77,83,77,87,76,92,73,95,64,97,64,100,106,100,106,97,102,97,97,95,95,94,94,92,93,87,93,83,93,13,94,8,95,6,97,5,102,3,106,3]],
  "I":[50,[48,0,3,0,3,3,7,3,13,5,15,6,16,7,17,13,17,17,17,87,16,93,15,94,13,95,7,97,3,97,3,100,48,100,48,97,43,97,37,95,35,94,34,93,33,87,33,83,33,13,34,7,35,6,37,5,43,3,48,3]],
  "K":[109,[109,0,63,0,63,3,70,3,73,5,74,6,74,8,71,12,63,22,38,48,34,45,34,13,35,8,37,6,38,5,48,3,48,0,5,0,5,3,9,3,15,5,16,6,17,8,19,14,19,19,19,87,17,92,16,94,15,95,9,97,5,97,5,100,48,100,48,97,44,97,38,95,36,94,35,92,34,83,34,53,61,77,71,88,73,92,72,95,70,97,63,97,63,100,102,100,102,97,98,97,90,94,82,88,50,58,90,15,99,6,102,5,107,3,109,3]],
  "L":[92,[90,26,83,0,2,0,2,3,6,3,11,5,13,6,14,8,15,13,15,17,15,87,14,92,13,94,11,95,6,97,2,97,2,100,45,100,45,97,40,97,35,95,33,94,32,92,31,87,30,13,31,11,32,8,35,7,40,6,59,6,67,7,73,9,78,13,83,20,86,26]],
  "M":[134,[131,0,88,0,88,3,92,3,98,5,99,6,100,8,102,14,102,86,63,0,61,0,23,83,23,23,23,17,25,9,26,7,28,5,33,3,37,3,37,0,2,0,2,3,11,5,15,8,16,12,16,23,16,87,15,92,14,94,12,95,6,97,2,97,2,100,32,100,67,24,100,100,130,100,130,97,127,97,121,95,120,94,119,93,117,87,117,17,117,13,119,8,120,6,121,5,127,3,131,3]],
  "N":[109,[107,100,107,97,98,95,96,93,93,89,93,84,92,-2,90,-2,23,81,23,23,23,17,25,10,26,8,27,6,33,4,37,3,37,0,2,0,2,3,6,4,12,6,14,7,15,10,16,17,16,23,16,89,10,96,4,97,2,97,2,100,27,100,86,27,86,78,86,84,84,91,83,93,79,96,71,97,71,100]],
  "S":[84,[71,70,67,70,63,81,61,84,53,91,48,94,42,96,36,96,30,94,26,90,24,85,24,82,24,79,27,73,31,68,35,66,56,52,65,45,71,38,74,30,74,23,73,17,71,12,65,6,58,1,53,-1,47,-2,39,-2,30,0,22,3,18,3,15,2,14,-2,11,-2,6,30,10,30,13,24,17,16,21,12,25,8,29,6,33,4,38,3,45,4,51,6,56,11,59,17,59,20,59,24,56,30,55,32,50,36,38,45,25,52,18,58,13,64,11,72,11,79,12,84,14,89,16,93,20,97,24,99,29,101,34,102,41,102,49,100,57,97,60,97,61,97,64,100,64,102,68,102]],
  "T":[92,[90,74,86,74,85,80,82,86,80,89,78,91,75,92,68,93,54,94,54,13,55,7,56,6,58,5,64,3,68,3,68,0,24,0,24,3,28,3,34,5,36,6,37,8,38,14,38,94,24,93,17,92,14,91,12,89,10,86,7,80,6,74,3,74,4,100,89,100]],
  "U":[109,[106,100,106,97,102,97,96,94,95,93,94,90,92,83,92,39,91,25,90,18,86,12,84,9,82,6,75,2,68,-1,59,-2,50,-2,42,-1,36,1,28,5,25,7,20,14,17,22,16,32,16,84,16,88,14,93,12,95,2,97,2,100,45,100,45,97,41,97,35,95,33,94,32,92,31,87,31,36,32,24,33,18,36,13,40,10,44,7,49,5,57,5,67,6,73,8,80,13,82,16,85,23,86,38,86,77,85,83,84,91,83,93,80,95,76,97,71,97,71,100]],
  "W":[143,[141,100,141,97,133,94,129,89,120,64,97,-2,95,-2,71,62,48,-2,45,-2,15,84,10,93,8,95,3,97,1,97,1,100,38,100,38,97,33,97,29,95,28,94,28,89,51,29,67,71,61,87,58,93,55,96,47,97,47,100,87,100,87,97,80,96,77,95,76,93,76,92,78,83,100,28,119,79,121,89,121,92,120,95,117,96,111,97,111,100]],
  "Y":[109,[106,100,106,97,103,97,98,95,94,91,85,80,63,46,63,17,63,13,65,7,66,6,68,5,74,3,79,3,79,0,32,0,32,3,37,3,43,5,45,6,46,8,47,14,48,44,23,80,16,90,11,94,6,97,3,97,3,100,45,100,45,97,39,97,36,95,35,94,35,91,37,86,60,53,81,86,83,91,83,94,82,95,78,97,73,97,73,100]],
};
