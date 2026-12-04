// Ground-level rail alignments along the riverfront and adjoining rail yards.
import { railLines } from './ground-survey.js';
import { mapBounds } from './aerial.js';

export function addRailwayGround(batch,height){
  const {minX,minZ,maxX,maxZ}=mapBounds;
  function at(x,z,dy){
    const clampedX=Math.min(maxX-.002,Math.max(minX,x));
    const clampedZ=Math.min(maxZ-.002,Math.max(minZ,z));
    return [x,height(clampedX,clampedZ)+dy,z];
  }
  for(const points of railLines){
    let toTie=.34;
    for(let i=1;i<points.length;i++){
      const [ax,az]=points[i-1],[bx,bz]=points[i];
      const length=Math.hypot(bx-ax,bz-az);if(length<.03)continue;
      const ux=(bx-ax)/length,uz=(bz-az)/length;
      const place=(d,side,rise)=>at(ax+ux*d-uz*side,az+uz*d+ux*side,rise);
      for(;toTie<length;toTie+=.69){
        batch.quad('mark',place(toTie-.105,-1.22,.020),place(toTie+.105,-1.22,.020),
          place(toTie+.105,1.22,.020),place(toTie-.105,1.22,.020),'#5b5146');
      }
      toTie-=length;
      for(let a=0;a<length;a+=1.80){
        const b=Math.min(length,a+1.80);
        for(const side of [-.756,.756]){
          batch.quad('mark',place(a,side-.034,.099),place(b,side-.034,.099),place(b,side+.034,.099),place(a,side+.034,.099),'#9a9690');
          batch.quad('mark',place(a,side-.031,.019),place(b,side-.031,.019),place(b,side-.031,.098),place(a,side-.031,.098),'#796756');
        }
      }
    }
  }
}
