// Each passage follows a surveyed gate axis in world metres. The visible floor,
// clearance through the stands, camera and walking surfaces share that frame.
import {groundHeight} from './elevation.js';

const center=[451.205,-109.995],c=.593684625,s=.804697811;
const start=-2;
function passage(name,origin,{w,portal,mouth,wallEnd,level,end,apron=0}){
  const dx=center[0]-origin[0],dz=center[1]-origin[1],length=Math.hypot(dx,dz);
  const ux=dx/length,uz=dz/length;
  const point=(station,across=0)=>[origin[0]+ux*station-uz*across,origin[1]+uz*station+ux*across];
  const coordinates=(x,z)=>[(x-origin[0])*ux+(z-origin[1])*uz,-(x-origin[0])*uz+(z-origin[1])*ux];
  const bounds=(points)=>{
    const xs=points.map(p=>p[0]),zs=points.map(p=>p[1]);
    return [Math.min(...xs),Math.max(...xs),Math.min(...zs),Math.max(...zs)];
  };
  const corners=[start-4,end+4].flatMap(d=>[-1,1].map(k=>point(d,k*(w+apron+4))));
  const [x0,x1,z0,z1]=bounds(corners);
  const inBounds=(x,z)=>x>x0&&x<x1&&z>z0&&z<z1;
  const entryHeight=groundHeight(...point(portal))+.38;
  const grade=(22.15-entryHeight)/(level-portal);
  const soffitAt=d=>entryHeight+4.85+(d-portal)*grade;
  const chartOrigin=[-dx*c-dz*s,dx*s-dz*c],chartForward=[ux*c+uz*s,-ux*s+uz*c];
  const chartStation=(u,v)=>(u-chartOrigin[0])*chartForward[0]+(v-chartOrigin[1])*chartForward[1];
  const chartAcross=(u,v)=>-(u-chartOrigin[0])*chartForward[1]+(v-chartOrigin[1])*chartForward[0];
  const chartCorners=corners.map(([x,z])=>[(x-center[0])*c+(z-center[1])*s,-(x-center[0])*s+(z-center[1])*c]);
  const [u0,u1,v0,v1]=bounds(chartCorners);
  const cutWidth=w+.22,cutEnd=wallEnd+2;
  function inCut(u,y,v,datum,margin){
    if(u<u0||u>u1||v<v0||v>v1)return false;
    const d=chartStation(u,v);
    return d>=portal-2-margin&&d<=cutEnd+margin&&Math.abs(chartAcross(u,v))<=cutWidth+margin&&y+datum<soffitAt(d)+.30+margin;
  }
  const horizontalPlanes=[
    p=>chartStation(p[0],p[2])-(portal-2),
    p=>cutEnd-chartStation(p[0],p[2]),
    p=>cutWidth-chartAcross(p[0],p[2]),
    p=>cutWidth+chartAcross(p[0],p[2])
  ];
  function clip(face,datum){
    if(face.every(p=>p[0]<u0)||face.every(p=>p[0]>u1)||face.every(p=>p[2]<v0)||face.every(p=>p[2]>v1)||
      face.every(p=>p[1]+datum>entryHeight+5.6))return;
    const planes=[...horizontalPlanes,p=>soffitAt(chartStation(p[0],p[2]))+.30-p[1]-datum];
    if(planes.some(plane=>face.every(p=>plane(p)<0)))return;
    return outsideFaces(face,planes);
  }
  const stations=[],shoulders=[[],[]];
  for(let d=start;d<=end;d+=2){
    stations.push(d<portal?groundHeight(...point(d))+.38:entryHeight+Math.min(d-portal,level-portal)*grade);
    if(apron&&d<=portal)for(const sign of [-1,1]){
      shoulders[(sign+1)/2].push(groundHeight(...point(d,sign*(w+apron)))+.12);
    }
  }
  function heightAt(d){
    const f=Math.max(0,Math.min(stations.length-1,(d-start)/2)),i=Math.floor(f);
    return stations[i]+(stations[Math.min(i+1,stations.length-1)]-stations[i])*(f-i);
  }
  const outerHeight=(d,sign)=>shoulders[(sign+1)/2][(d-start)/2];
  function surface(d,n){
    if(d<start||d>end)return;
    if(Math.abs(n)<=w)return heightAt(d);
    if(!apron||d>=portal||Math.abs(n)>w+apron)return;
    const span=(Math.abs(n)-w)/apron,sign=Math.sign(n),f=(d-start)/2,i=Math.floor(f),t=f-i;
    const a=stations[i],b=stations[i+1],h0=outerHeight(start+2*i,sign),h1=outerHeight(start+2*(i+1),sign);
    // Both sides use the same diagonal as the apron mesh.
    return t>=span?a+(b-a)*t+(h1-b)*span:a+(h1-h0)*t+(h0-a)*span;
  }
  function wallTop(d){
    if(d<=mouth)return soffitAt(d)+.24;
    const t=Math.min(1,(d-mouth)/(wallEnd-mouth));
    return (1-t)*(soffitAt(mouth)+.24)+t*(heightAt(wallEnd)+.9);
  }
  const sideWall=(d,n,y)=>d>=portal&&d<=wallEnd&&Math.abs(Math.abs(n)-w)<=.20&&(!Number.isFinite(y)||y<wallTop(d));
  const terrainCeiling=(d,n)=>d>=portal-2&&d<=end+1&&Math.abs(n)<=w+2?heightAt(d)-.28:Infinity;
  return {name,w,portal,mouth,wallEnd,end,apron,point,coordinates,inBounds,clip,inCut,surface,wallTop,sideWall,terrainCeiling,heightAt,soffitAt,outerHeight};
}

// The third Gate 21 arch faces the northwest bowl. The center West Tower arch
// on Peyton Manning Pass is perpendicular to the home sideline at midfield.
const gate21=passage('Gate 21',[316.375,-159.79],{w:2.62,portal:18,mouth:74,wallEnd:82,level:80,end:88,apron:3.8});
const west=passage('West Tower',[center[0]-s*102.8,center[1]+c*102.8],{w:2.08,portal:2,mouth:54,wallEnd:64,level:66,end:72});
const entries=[gate21,west];
export const gate21Point=gate21.point,gate21Spawn=gate21Point(-12),westTowerPoint=west.point;
function entryAt(x,z){
  if(gate21.inBounds(x,z))return gate21;
  if(west.inBounds(x,z))return west;
}
export function stadiumEntrySurface(x,z){
  const e=entryAt(x,z);
  return e?.surface(...e.coordinates(x,z));
}
export function stadiumEntrySideWall(x,z,previousY){
  const e=entryAt(x,z);
  return !!e&&e.sideWall(...e.coordinates(x,z),previousY);
}
export function stadiumPassageCeiling(x,z){
  const entry=entryAt(x,z);
  if(!entry)return;
  const [d,n]=entry.coordinates(x,z);
  if(d>=entry.portal&&d<=entry.mouth&&Math.abs(n)<=entry.w)return entry.soffitAt(d);
}
export function stadiumEntryTerrainCeiling(x,z){
  const e=entryAt(x,z);
  return e?e.terrainCeiling(...e.coordinates(x,z)):Infinity;
}
export function inStadiumEntryCut(u,y,v,datum=0,margin=0){
  return gate21.inCut(u,y,v,datum,margin)||west.inCut(u,y,v,datum,margin);
}
export function stadiumEntryFaces(face,datum){
  const first=gate21.clip(face,datum);
  if(!first)return west.clip(face,datum);
  return first.flatMap(p=>west.clip(p,datum)??[p]);
}
// Subtract a convex clearance volume from a face, retaining the pieces above
// the tunnel and both sides. Adjacent seat and roof faces keep their edges.
function outsideFaces(face,planes){
  const remaining=[];
  let inside=face;
  for(const plane of planes){
    if(!inside.length)break;
    const within=[],outside=[];
    let last=inside.at(-1),a=plane(last);
    for(const point of inside){
      const b=plane(point);
      if((a>=0)!==(b>=0)){
        const t=a/(a-b),q=last.map((v,i)=>v+(point[i]-v)*t);
        within.push(q);outside.push(q);
      }
      (b>=0?within:outside).push(point);
      last=point;a=b;
    }
    if(outside.length>=3)remaining.push(outside);
    inside=within;
  }
  return remaining;
}

export function addStadiumPassages(THREE,scene){
  for(const entry of entries)drawPassage(THREE,scene,entry);
}
function drawPassage(THREE,scene,entry){
  const {point,w,portal,mouth,wallEnd,end,apron,heightAt,outerHeight,wallTop,soffitAt,name}=entry;
  const positions=[],colors=[],indices=[],palette=new Map();
  function quad(a,b,c,d,color){
    if(!palette.has(color))palette.set(color,new THREE.Color(color));
    const rgb=palette.get(color),i=positions.length/3;
    for(const [station,across,y] of [a,b,c,d]){
      const [x,z]=point(station,across);
      positions.push(x,y,z);colors.push(rgb.r,rgb.g,rgb.b);
    }
    indices.push(i,i+1,i+2,i,i+2,i+3);
  }

  for(let a=start;a<end;a+=2){
    const b=a+2,A=heightAt(a),B=heightAt(b);
    quad([a,-w,A],[b,-w,B],[b,w,B],[a,w,A],a<portal?'#c9bba2':'#abaaa0');
    // A flared apron meets the grade of the surrounding plaza on both sides.
    if(apron&&a<portal){
      for(const sign of [-1,1]){
        const inner=sign*w,outer=sign*(w+apron);
        quad([a,inner,A],[b,inner,B],[b,outer,outerHeight(b,sign)],[a,outer,outerHeight(a,sign)],'#c9bba2');
      }
    }
    if(a<portal||a>=wallEnd)continue;
    for(const sign of [-1,1]){
      const side=sign*w,outer=sign*(w+.22),ta=wallTop(a),tb=wallTop(b);
      quad([a,side,A-.08],[b,side,B-.08],[b,side,tb],[a,side,ta],'#a6a399');
      quad([a,outer,ta],[b,outer,tb],[b,outer,B-.08],[a,outer,A-.08],'#969488');
      quad([a,side,ta],[b,side,tb],[b,outer,tb],[a,outer,ta],'#d5ccba');
      const inset=sign*(w-.012);
      quad([a,inset,A+.49],[b,inset,B+.49],[b,inset,B+.64],[a,inset,A+.64],'#d88a41');
      if(a<mouth&&a%8===2){
        quad([a+.35,inset,A+3.15],[a+1.5,inset,A+3.15],[a+1.5,inset,A+3.30],[a+.35,inset,A+3.30],'#fff1c4');
      }
      if(a===portal||b===wallEnd){
        const s=a===portal?a:b,top=wallTop(s),base=heightAt(s);
        quad([s,side,base],[s,outer,base],[s,outer,top],[s,side,top],'#b6ad9b');
      }
    }
    if(a<mouth){
      const ya=soffitAt(a),yb=soffitAt(b);
      quad([a,-w,ya],[a,w,ya],[b,w,yb],[b,-w,yb],'#a6a59a');
      quad([a,-w,ya+.23],[b,-w,yb+.23],[b,w,yb+.23],[a,w,ya+.23],'#a19f93');
      if(a===portal||b===mouth){
        const t=a===portal?a:b,y=soffitAt(t);
        quad([t,-w,y],[t,w,y],[t,w,y+.23],[t,-w,y+.23],'#c6baa4');
      }
    }
  }
  const geom=new THREE.BufferGeometry();
  geom.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geom.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geom.setIndex(indices);geom.computeVertexNormals();geom.computeBoundingSphere();
  const mesh=new THREE.Mesh(geom,new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}));
  mesh.name=name+' · field passage';mesh.receiveShadow=true;mesh.userData.cameraFloor=true;scene.add(mesh);
}
