// Fraternity Park's indented boundary is the inside curb of three rows of
// nose-in parking. Its turf, bays and tree crowns were compared in both the
// spring 2023 and fall 2025 USDA frames (the latter includes temporary tents).
import {landcover} from './geography.js';

const park=landcover.find(a=>a.id==='w469597917');
export const fraternityGreen={type:'grass',base:true,ring:park.ring};

const angle=Math.atan2(.766,.642);
function parkPoint(u,v){
  return [park.ring[0][0]+Math.cos(angle)*u+Math.sin(angle)*v,
    park.ring[0][1]+Math.sin(angle)*u-Math.cos(angle)*v];
}
export const parkCrowns=[
  [7,9,5.1],[15,8,6.6],[25,12,7.5],[34,9,5.7],[47,6,5.5],[57,7,7.1],
  [72,9,6.3],[80,12,5.0],[94,14,4.7],[108,7,5.3],[8,34,6.8],
  [66,50,7.0],[75,49,6.9],[68,64,7.2],[97,68,5.0],[108,69,5.6],
  [7,66,5.7],[18,70,6.8],[34,70,6.6]
].map(([u,v,r])=>[...parkPoint(u,v),r]);

export function addFraternityBays(batch,height,paint){
  // The three long setbacks share their exact curb coordinates with the park.
  for(const [start,end,count] of [[7,8,22],[17,18,20],[27,28,21]]){
    const [ax,az]=park.ring[start],[bx,bz]=park.ring[end],len=Math.hypot(bx-ax,bz-az);
    const ux=(bx-ax)/len,uz=(bz-az)/len;
    const nx=-uz,nz=ux;
    for(let i=0;i<=count;i++){
      const d=.22+(len-.44)*i/count,x=ax+d*ux,z=az+d*uz;
      paint(x+nx*.25,z+nz*.25,x+4.65*nx,z+4.65*nz,.094,'#d8d2bb');
    }
  }
  for(let i=0;i<park.ring.length;i++){
    const [ax,az]=park.ring[i],[bx,bz]=park.ring[(i+1)%park.ring.length];
    const dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz);
    const nx=-dz/len,nz=dx/len;
    const p=(t,inset,dy)=>{
      const x=ax+t*dx+nx*inset,z=az+t*dz+nz*inset;
      return [x,height(x,z)+dy,z];
    };
    const steps=Math.ceil(len/1.5);
    for(let j=0;j<steps;j++){
      const l=j/steps,r=(j+1)/steps;
      batch.quad('structure',p(l,0,.025),p(r,0,.025),p(r,0,.14),p(l,0,.14),'#aaa596');
      batch.quad('structure',p(l,0,.14),p(r,0,.14),p(r,-.16,.14),p(l,-.16,.14),'#c8c2ac');
    }
  }
}
