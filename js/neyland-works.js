// The 865 Neyland groundbreaking and G10 east closure took place in fall 2026.
// The mapped construction boundary is surveyed. Aggregate, grading and movable
// site materials depict the demolition phase; their placement is illustrative.
import {walkObstacles} from './walk-obstacles.js';
import {landcover} from './geography.js';

const parcel=landcover.find(area=>area.id==='w1255702037');
const lerp=(p,q,t)=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t];
const site=(u,v)=>lerp(lerp([569.8,-54.66],[616.7,-35.22],u),lerp([477.96,167.83],[524.96,186.46],u),v);
const area=(type,outline)=>({type,ring:outline.map(([u,v])=>site(u,v))});

export const neylandWorksCover=[
  {type:'gravel',ring:parcel.ring},
  area('soil',[[.09,.04],[.48,.04],[.70,.12],[.65,.22],[.49,.31],[.46,.42],[.36,.54],[.17,.59],[.12,.52]]),
  area('soil',[[.15,.67],[.37,.57],[.54,.52],[.63,.42],[.75,.37],[.79,.56],[.68,.73],[.48,.87],[.24,.90],[.12,.82]]),
  area('gravel',[[.28,.70],[.46,.66],[.53,.68],[.49,.73],[.31,.77],[.23,.76]])
];

export function addNeylandWorks(batch,height) {
  const obstacles=walkObstacles();
  const vertex=(p,h)=>[p[0],height(...p)+h,p[1]];
  const surfaceUV=p=>[p[0]*.5,p[1]*.5];
  // Temporary perimeter screens and their galvanised post/rail frames, stepped
  // with the grade. The gate opening faces the accessible end of the yard.
  function panel(a,b,part){
    obstacles.fence(a,b,Math.min(height(...a),height(...b)),Math.max(height(...a),height(...b))+1.84);
    const p=lerp(a,b,.015),q=lerp(a,b,.985);
    batch.quad('structure',vertex(p,.14),vertex(q,.14),vertex(q,1.70),vertex(p,1.74),part%3===0?'#626a5e':'#596359');
    batch.quad('structure',vertex(a,1.80),vertex(b,1.80),vertex(b,1.84),vertex(a,1.84),'#aaada5');
    const nx=b[1]-a[1],nz=a[0]-b[0],d=Math.hypot(nx,nz);
    const post=[[.042,.042],[-.042,.042],[-.042,-.042],[.042,-.042]].map(([x,z])=>[a[0]+x,a[1]+z]);
    for(let j=0;j<4;j++){
      const c=post[j],e=post[(j+1)%4];
      batch.quad('structure',vertex(c,0),vertex(e,0),vertex(e,1.90),vertex(c,1.90),'#a6aaa2');
    }
    if(part%5===0){
      const c=lerp(a,b,.08),e=lerp(a,b,.27),offset=[nx*.015/d,nz*.015/d];
      const r=[c[0]+offset[0],c[1]+offset[1]],s=[e[0]+offset[0],e[1]+offset[1]];
      batch.quad('structure',vertex(r,1.15),vertex(s,1.15),vertex(s,1.24),vertex(r,1.24),'#d7ad67');
    }
  }
  const centre=site(.5,.5);
  for(let i=0;i<parcel.ring.length;i++){
    const a=lerp(parcel.ring[i],centre,.013),b=lerp(parcel.ring[(i+1)%parcel.ring.length],centre,.013);
    const n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/3.05);
    for(let j=0;j<n;j++){
      if(i===15&&j/n>.32&&j/n<.57)continue;
      panel(lerp(a,b,j/n),lerp(a,b,(j+1)/n),j);
    }
  }
  // Shallow rubble windrows have a rounded, uneven shoulder and exposed
  // fragments, facing the stockpiling aisle inside the work area.
  function stockpile(u,v,rx,rz,h,phase,palette){
    const c=site(u,v),rings=[[],[]],facets=15;
    for(let j=0;j<facets;j++){
      const a=j*2*Math.PI/facets;
      for(let k=0;k<2;k++){
        const f=(k?.49:1)*(1+.09*Math.sin(j*11.6+phase+k)),x=rx*f*Math.cos(a),z=rz*f*Math.sin(a);
        const p=[c[0]+.925*x-.381*z,c[1]+.381*x+.925*z];
        rings[k].push(vertex(p,k?h*(.54+.15*Math.sin(phase+j*2.21)):.015));
      }
    }
    const top=vertex([c[0]-rx*.09,c[1]+rz*.09],h);
    obstacles.solid(rings[0].map(([x,,z])=>[x,z]),-Infinity,top[1]);
    for(let j=0;j<facets;j++){
      const k=(j+1)%facets,p=rings[0][j],q=rings[0][k],r=rings[1][k],s=rings[1][j];
      const uv=a=>surfaceUV([a[0],a[2]]);
      batch.quad('aggregate',p,s,r,q,palette[j%3],[p,s,r,q].map(uv));
      batch.tri('aggregate',s,top,r,palette[(j+1)%3],[s,top,r].map(uv));
    }
  }

  // Earthmover passes follow a through aisle and two unloading turns. Individual
  // treads are discontinuous and fade into the loose stone at the ends.
  function haulpath(knots) {
    const controls=knots.map(([u,v])=>site(u,v)),points=[];
    for(let j=0;j<controls.length-1;j++){
      const a=controls[Math.max(0,j-1)],b=controls[j],c=controls[j+1],d=controls[Math.min(j+2,controls.length-1)];
      const count=Math.ceil(Math.hypot(c[0]-b[0],c[1]-b[1])/1.4);
      for(let k=0;k<count;k++){
        const t=k/count;
        points.push(b.map((val,axis)=>val+.5*t*((c[axis]-a[axis])+t*((2*a[axis]-5*val+4*c[axis]-d[axis])+t*(-a[axis]+3*val-3*c[axis]+d[axis])))));
      }
    }
    points.push(controls.at(-1));
    for(let j=0;j<points.length-1;j++){
      const a=points[j],b=points[j+1],len=Math.hypot(b[0]-a[0],b[1]-a[1]);
      const edge=(t,d)=>[a[0]+(b[0]-a[0])*t+(b[1]-a[1])*d/len,a[1]+(b[1]-a[1])*t-(b[0]-a[0])*d/len];
      for(const side of [-1,1]){
        const x=side*.94,w=.25+.045*Math.sin(j*2+side),tint=['#ac9a80','#ac9b81','#ad9f8b'][j%3];
        const corners=[edge(0,x-w),edge(.98,x-w),edge(.98,x+w),edge(0,x+w)];
        batch.quad('aggregate',...corners.map(p=>vertex(p,.027)),tint,corners.map(surfaceUV));
        if(j%7<5){
          const tread=[edge(.22,x-w),edge(.36,x-w),edge(.60,x+w),edge(.46,x+w)];
          batch.quad('aggregate',...tread.map(p=>vertex(p,.031)),'#a59379',tread.map(surfaceUV));
        }
      }
    }
  }
  haulpath([[.44,.983],[.61,.935],[.73,.86],[.81,.70],[.81,.51],[.75,.40],[.80,.25],[.74,.15],[.63,.09],[.48,.064]]);
  haulpath([[.79,.75],[.66,.82],[.49,.84],[.41,.82],[.37,.78]]);
  haulpath([[.77,.24],[.64,.25],[.50,.25],[.37,.23]]);
  function stockStack(u,v,rows) {
    for(let j=0;j<rows;j++){
      const ring=[[u+j*.026,v],[u+.017+j*.026,v],[u+.017+j*.026,v+.030],[u+j*.026,v+.030]].map(([x,z])=>site(x,z));
      for(let k=0;k<4;k++){
        const a=ring[k],b=ring[(k+1)%4];
        batch.quad('structure',vertex(a,.018),vertex(b,.018),vertex(b,.48),vertex(a,.48),'#928c7c');
      }
      batch.quad('aggregate',...ring.map(p=>vertex(p,.48)),'#b5ad9c',ring.map(surfaceUV));
    }
  }
  stockStack(.24,.43,5);stockStack(.24,.48,3);
  const concrete=['#9e998a','#a8a393','#aea899'], earth=['#a18463','#a98c6a','#aa9273'];
  stockpile(.32,.19,5.2,11.2,2.35,1.1,concrete);
  stockpile(.29,.325,4.0,7.4,1.85,2.8,concrete);
  stockpile(.34,.72,3.1,8.6,1.65,.4,earth);
  stockpile(.59,.61,3.9,6.9,1.9,3.4,earth);
  return obstacles.blocked;
}
