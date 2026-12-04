// UT Facilities' public job cameras: Cumberland/16th at noon December 2,
// 2026 and the Carrick courtyard October 6. OSM local survey 190471839
// then records the removal of the Carrick wings on October 13.
// https://facilities.utk.edu/our-projects/
// https://app.oxblue.com/open/christmanco/UTChemistryBuilding
// https://app.oxblue.com/open/UTK/P3NewResidenceHalls
import { groundHeight as survey } from './elevation.js';
import {walkObstacles} from './walk-obstacles.js';
import { landcover } from './geography.js';

const c=.91266,s=.40871;
const world=(u,d)=>[-19.54+c*u-s*d,-390.11-s*u-c*d];
const local=(x,z)=>[(x+19.54)*c-(z+390.11)*s,-(x+19.54)*s-(z+390.11)*c];
const rectangle=(u,d,w,h)=>[[u,d],[u+w,d],[u+w,d+h],[u,d+h]];
const cover=(type,ring)=>({type,ring});
const chem=(type,uv)=>cover(type,uv.map(([u,d])=>world(u,d)));
const carrick=landcover.find(a=>a.id==='w155024520').ring;
const inside=(x,z,ring)=>{
  let yes=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const [a,b]=ring[i],[c,d]=ring[j];
    if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)yes=!yes;
  }
  return yes;
};

// The cream crushed-stone staging platform lies between Cumberland and the
// pit. The grey band is the tied-back retaining face across the north cut.
export const activeCampusCover=[
  chem('gravel',[[.9,1.3],[43.6,1.3],[43.8,23.6],[38.1,27.4],[26.2,23.8],
    [20.0,20.8],[13.6,22.3],[6.6,17.4],[1.4,15.8]]),
  chem('soil',[[1.9,3.2],[8.2,3.0],[10.4,9.5],[9.1,15.2],[3.2,14.1]]),
  chem('gravel',[[37.7,15.2],[43.9,14.3],[43.6,73.5],[39.4,75],[37.2,61.1],[39.6,42.3],[34.8,34.1]]),
  chem('soil',[[3.1,23.3],[14,22.7],[23.7,23.4],[37.4,33.2],[38.9,48.0],
    [36.7,66.5],[34.9,79.9],[8.2,79.5],[3.1,70.4]]),
  chem('gravel',[[3.7,69.4],[6.2,70.5],[8.5,78.6],[32.9,78.6],[36.1,73.9],
    [38.4,74.2],[36.7,82.4],[6.2,82.5],[4.4,76.5]]),
  // Carrick's former foundation is two offset bars joined by a narrow neck.
  // Their irregular mapped outlines survive as the transition to the old apron.
  cover('gravel',carrick),
  cover('soil',[[-474.7,184.1],[-469.8,181.2],[-460.8,196.0],[-447.6,188.2],[-437.2,205.7],
    [-444.5,210.6],[-450.9,210.4],[-457.1,217.0],[-463.1,207.9],[-467.7,198.7]]),
  cover('soil',[[-443.1,234.0],[-435.2,229.0],[-439.2,221.4],[-433.8,217.6],[-421.5,238.4],
    [-432.4,245.1],[-425.9,257.7],[-430.6,261.0],[-436.8,250.9],[-437.3,245.9]]),
];

export function activeCampusCeiling(x,z){
  if(x < -57 || x>23 || z < -491 || z>-389)return Infinity;
  const [u,d]=local(x,z);
  const inset=Math.min(u-3.2,40.4-u,d-18.5,83.4-d);
  if(inset<=0)return Infinity;
  // The rear cut supports the high White Avenue corner. The south end
  // descends gradually to the lower drilling level through an earth ramp.
  const floor=34.30+.009*d+.018*u;
  return Math.max(floor, survey(x,z)-inset*Math.min(2.45,.24+(d-18.5)*.048));
}

export function activeSitePlantingClear(x,z){
  if(x>=-57&&x<=23&&z>=-491&&z<=-389){
    const [u,d]=local(x,z);
    return u>.65 && u<44.15 && d>.60 && d<84.8;
  }
  return x>=-480&&x<=-414&&z>=176&&z<=269&&inside(x,z,carrick);
}

export function addActiveCampusSites(batch,sticks,height){
  const obstacles=walkObstacles();
  function groundPoint(p,h=0){return [p[0],height(...p)+h,p[1]];}
  function sheet(a,b,bottom,top,color){
    batch.quad('structure',groundPoint(a,bottom),groundPoint(b,bottom),groundPoint(b,top),groundPoint(a,top),color);
  }
  // Ballasted movable posts and fitted windscreen. Short gaps at a change in
  // panel are deliberate; their foreshortened silhouettes read from the walk.
  function fence(path,colors){
    let index=0;
    for(let j=1;j<path.length;j++){
      const [a,b]=[path[j-1],path[j]];
      const dx=b[0]-a[0],dz=b[1]-a[1],n=Math.ceil(Math.hypot(dx,dz)/2.9);
      obstacles.fence(a,b,Math.min(height(...a),height(...b)),Math.max(height(...a),height(...b))+1.98);
      const point=t=>[a[0]+t*dx,a[1]+t*dz];
      for(let i=0;i<n;i++){
        const left=point(i/n),right=point((i+1)/n);
        sheet(point((i+.018)/n),point((i+.982)/n),.17,1.82,colors[index++%colors.length]);
        sticks.push([groundPoint(left,.04),groundPoint(left,1.98),.038,'#96948b'],
          [groundPoint(left,1.91),groundPoint(right,1.91),.030,'#9d9d94']);
        if(i===n-1)sticks.push([groundPoint(right,.04),groundPoint(right,1.98),.038,'#96948b']);
      }
    }
  }
  const banners=['#b65f2c','#c96d35','#cecebd','#8b8c85','#c06d3c'];
  fence([[1.3,.88],[44.0,.92],[44.0,13.5]].map(a=>world(...a)),banners);
  fence([[1.3,1.0],[1.3,14.0],[.92,28.5],[.85,81.7]].map(a=>world(...a)),['#545c54','#626961']);
  fence([[-476.8,182],[-468.4,177.6],[-459.1,192.9],[-446.9,185.3],[-414.85,238.05],
    [-427.4,245.65],[-419.9,258.85],[-426.8,263.1]],['#484b47','#424742','#51534d']);

  // Anchors and horizontal shotcrete lifts on the rear retaining slope. Follow
  // the same rendered terrain sample on each side so the lifts do not float.
  for(let u=6.7;u<=35.7;u+=2.9){
    for(const d of [80.2,81.6]){
      const a=groundPoint(world(u,d),.09),b=groundPoint(world(u+.24,d),.08);
      sticks.push([a,b,.081,'#6e7471']);
    }
  }
  function box(u,d,w,l,h,color,top){
    const corners=rectangle(u,d,w,l).map(v=>world(...v));
    const base=Math.max(...corners.map(p=>height(...p)))+.08;
    obstacles.solid(corners,Math.min(...corners.map(p=>height(...p)))-.05,base+h);
    const at=(p,y)=>[p[0],y,p[1]];
    corners.forEach((a,i)=>{
      const b=corners[(i+1)%4];
      batch.quad('structure',groundPoint(a,-.05),groundPoint(b,-.05),at(b,base+h),at(a,base+h),color);
    });
    batch.quad('structure',...corners.map(p=>at(p,base+h)),top);
    return base;
  }
  // The two ribbed site boxes and open red skip are visible above the orange
  // perimeter along Cumberland. Ribs cast alternating light at walking height.
  for(const [u,d,w,l,h,side,top,rib] of [
    [24.0,4.6,11.8,2.75,2.8,'#438ab1','#a3c9d6','#5897b6'],
    [16.6,5.5,5.9,2.55,2.52,'#c2b9a0','#d2cbb4','#aa9f88']
  ]){
    const y=box(u,d,w,l,h,side,top);
    for(let n=.22;n<w;n+=.38){
      const [x,z]=world(u+n,d-.02);
      sticks.push([[x,y+.16,z],[x,y+h-.16,z],.032,rib]);
    }
  }
  const skip=rectangle(9.25,6.5,6.2,2.4).map(v=>world(...v));
  obstacles.solid(skip,-Infinity,Math.max(...skip.map(p=>height(...p)))+1.18);
  for(let i=0;i<4;i++)sheet(skip[i],skip[(i+1)%4],.03,1.18,'#844938');

  // Yellow drilling mast in the excavated half, supported on its two tracks.
  // Horizontal casings alongside it lie on the earth, below the street frontage.
  box(10.5,50.8,.74,5,.71,'#56524a','#686457');
  box(13.0,50.8,.74,5,.71,'#56524a','#686457');
  box(10.7,51.5,2.7,3.8,1.49,'#c5a04d','#d7b65c');
  const mastBase=world(12.15,55.05),mastFoot=height(...mastBase)+1.25;
  const mast=(u,d,y)=>{const [x,z]=world(12.15+u,55.05+d);return [x,mastFoot+y,z]};
  for(const u of [-.40,.40])sticks.push([mast(u,0,0),mast(u,.20,12.5),.17,'#cdab58']);
  for(let y=.7;y<12;y+=1.15)sticks.push([mast(-.40,.10,y),mast(.40,.11,y+1.02),.08,'#9e7f39']);
  for(let i=0;i<6;i++)sticks.push([groundPoint(world(5.3+i*.33,43.5),.15),groundPoint(world(5.3+i*.33,48.2),.15),.13,'#82705e']);
  return obstacles.blocked;
}
