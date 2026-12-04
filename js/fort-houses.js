// National Register of Historic Places, Fort Sanders Historic District (1980), section 7.
// House numbers were matched within present-day footprints using the TN public street-address dataset.
// The neighboring western blocks use district evidence, footprint widths and surveyed roof heights.
const register='https://npgallery.nps.gov/GetAsset/f51fb05f-2429-4664-82c0-7cb058f9c051';
const district='https://www.knoxheritage.org/2023-fragile-fading/';
const records=[
  ["w690255099","1303 White Avenue",27,2,"brick","#a46b53","gable","#6f6b65",3.6,2,"none",8.8,2.17,3.15,0,"","apartments"],
  ["w294995276","1606 Laurel Avenue",4,1,"brick","#a67460","gable","#9f7055",3.15,21,"porch",4.1,1.82,2.77,2,"open","low"],
  ["w621318786","1610 Clinch Avenue",4,2,"brick","#a67460","gable","#746f66",3.6,3,"porch",8.8,2.17,3.15,4,"rail roofRail transom","house"],
  ["w294995275","1615 Clinch Avenue",4,2,"brick","#a67460","gable","#746f66",3.6,3,"porch",8.8,2.17,3.15,4,"rail roofRail","house"],
  ["w621318784","1616 Clinch Avenue",4,2,"wood","#c5bd9f","hip","#746f66",3.6,2,"porch",8.8,2.17,3.15,4,"rail roofRail capital brackets","house"],
  ["w621318785","1618 Clinch Avenue",4,2,"concrete","#c5c4b7","gable","#746f66",3.6,2,"porch",8.8,2.17,3.15,4,"open","house"],
  ["w621318787","1620 Clinch Avenue",4,2,"concrete","#c7b99d","hip","#746f66",3.6,14,"none",8.8,2.17,3.15,0,"","house"],
  ["w621318788","1628 Clinch Avenue",4,2,"wood","#c9c3b3","hip","#71746f",3.6,2,"none",8.8,2.17,3.15,0,"","house"],
  ["w621318789","1634 Clinch Avenue",4,2,"brick","#9b6652","gable","#71746f",3.6,2,"none",8.8,2.17,3.15,0,"","house"],
  ["w294994784","1634 Laurel Avenue",25,3,"concrete","#c9c4b5","flat","#746f66",3.6,20,"porch",8.8,2.17,3.15,4,"open","house"],
  ["w621318790","1636 Clinch Avenue",4,2,"wood","#c9c3b3","hip","#71746f",3.6,2,"none",8.8,2.17,3.15,0,"","house"],
  ["w621318791","1640 Clinch Avenue",4,1,"wood","#c4b1a5","gable","#71746f",3.15,2,"porch",7.7,2.17,2.77,4,"open","low"],
  ["w621318792","1644 Clinch Avenue",4,1,"concrete","#c9c4b5","gable","#71746f",3.15,2,"porch",7.7,2.17,2.77,4,"open","low"],
  ["w1158268956","1701 Laurel Avenue",23,1,"brick","#a46b53","gable","#6f6b65",3.15,13,"porch",5.5,2.4,2.77,2,"rail","low"],
  ["w1158268955","1702 Highland Avenue",22,1,"wood","#c4b1a5","gable","#6f6b65",3.15,4,"porch",7.7,2.17,2.77,4,"open","low"],
  ["w1158268954","1704 Highland Avenue",22,1,"wood","#c9c3b3","gable","#6f6b65",3.15,0,"none",7.7,2.17,2.77,0,"","low"],
  ["w1158268970","1705 Clinch Avenue",23,2,"brick","#a67460","hip","#746f66",3.6,14,"portico",4.1,2.17,3.15,2,"rail roofRail transom","apartments"],
  ["w1158268957","1705 Laurel Avenue",27,2,"brick","#a46b53","gable","#6f6b65",3.6,4,"none",8.8,2.17,3.15,0,"","apartments"],
  ["w1131918679","1707 Highland Avenue",27,2,"concrete","#c9c4b5","gable","#6f6b65",3.6,3,"none",8.8,2.17,3.15,0,"","apartments"],
  ["w1158268952","1708 Highland Avenue",22,1,"wood","#b8c2ba","gable","#6f6b65",3.15,0,"porch",7.7,2.17,2.77,4,"rail","low"],
  ["w1158268951","1710 Highland Avenue",22,1,"wood","#c4b1a5","gable","#6f6b65",3.15,2,"none",7.7,2.17,2.77,0,"","low"],
  ["w1158268972","1712 Clinch Avenue",23,2,"brick","#a67460","gable","#746f66",3.6,2,"porch",6.8,2.17,3.15,4,"rail roofRail piers","house"],
  ["w1158268151","1715 Highland Avenue",22,2,"wood","#afb7bb","gable","#746f66",3.6,0,"porch",8.8,2.17,3.15,4,"open transom","house"],
  ["w1158268974","1716 Clinch Avenue",23,2,"brick","#a67460","gable","#746f66",3.6,2,"porch",4.5,1.82,3.15,2,"open transom","house"],
  ["w1158268966","1717 Clinch Avenue",23,2,"brick","#9b6652","gable","#71746f",3.6,3,"none",8.8,2.17,3.15,0,"","house"],
  ["w1158268152","1717 Highland Avenue",22,1,"wood","#c9c9bf","hip","#737778",3.15,0,"porch",7.7,2.17,2.77,4,"open capital transom","low"],
  ["w1158268959","1717 Laurel Avenue",23,2,"brick","#8f6052","hip","#9f7055",3.6,3,"porch",8.8,2.17,3.15,4,"open piers","house"],
  ["w1314690937","1721 White Avenue",24,2,"brick","#a46b53","gable","#6f6b65",3.6,5,"none",4.3,1.82,3.15,0,"","house"],
  ["w1158268960","1723 Laurel Avenue",23,2,"brick","#9b6652","gable","#737778",3.6,0,"portico",4.1,2.17,3.15,2,"open","house"],
  ["w1314690936","1723 White Avenue",24,2,"brick","#a46b53","gable","#6f6b65",3.6,0,"none",8.8,2.17,3.15,0,"","house"],
  ["w1158268950","1724 Highland Avenue",22,1,"wood","#c9c9bf","gable","#6f6b65",3.15,2,"none",7.7,2.17,2.77,0,"","low"],
  ["w1158268967","1724 Laurel Avenue",23,2,"brick","#9b6652","gable","#71746f",3.6,1,"porch",8.8,2.17,3.15,4,"open","house"],
  ["w1158268153","1725 Highland Avenue",22,1,"wood","#d1c4ab","gable","#746f66",3.15,2,"porch",7.7,2.17,2.77,4,"open transom","low"],
  ["w1314690935","1725 White Avenue",24,2,"brick","#a46b53","gable","#6f6b65",3.6,0,"none",8.8,2.17,3.15,0,"","house"],
  ["w1158268947","1726 Highland Avenue",22,1,"wood","#d1c4ab","gable","#79736a",3.15,1,"none",7.7,2.17,2.77,0,"","low"],
  ["w1158268961","1727 Laurel Avenue",22,2,"brick","#9b6652","gable","#737778",3.6,3,"none",8.7,2.17,3.15,0,"","house"],
  ["w1314690934","1727 White Avenue",24,1,"brick","#a46b53","gable","#6f6b65",3.15,0,"porch",7.7,2.17,2.77,4,"open","low"],
  ["w744993350","1728 Highland Avenue",22,1,"wood","#c4b1a5","gable","#71746f",3.15,4,"none",7.7,2.17,2.77,0,"","low"],
  ["w1158268946","1729 Highland Avenue",22,1,"wood","#d1c4ab","gable","#79736a",3.15,1,"porch",7.7,2.17,2.77,4,"open","low"],
  ["w1158268945","1731 Highland Avenue",22,2,"wood","#b8c2ba","gable","#79736a",3.6,1,"porch",8.8,2.17,3.15,4,"open","house"],
  ["w1158268949","1731 Laurel Avenue",22,1,"brick","#a46b53","gable","#6f6b65",3.15,3,"porch",7.7,2.17,2.77,4,"rail","low"],
  ["w1158268969","1732 Laurel Avenue",23,2,"brick","#a67460","gable","#746f66",3.6,0,"none",8.8,2.17,3.15,0,"","house"],
  ["w1158268964","1733 Clinch Avenue",23,2,"brick","#9b6652","gable","#71746f",3.6,2,"none",8.8,2.17,3.15,0,"transom","house"],
  ["w1158268976","1734 Clinch Avenue",23,2,"brick","#a67460","hip","#746f66",3.6,6,"porch",5.3,1.82,3.15,2,"open piers brackets","house"],
  ["w1158268978","1800 Clinch Avenue",23,2,"brick","#9b6652","hip","#71746f",3.6,10,"porch",8.8,2.17,3.15,4,"open","house"],
  ["w294994776","1801 Highland Avenue",21,2,"wood","#c5bd9f","gable","#71746f",3.6,5,"porch",8.8,2.17,3.15,4,"open piers","house"],
  ["w1158268963","1803 Clinch Avenue",23,2,"brick","#9b6652","gable","#71746f",3.6,6,"porch",4.1,2.17,3.15,2,"open","house"],
  ["w1314690933","1803 White Avenue",24,1,"wood","#c4b1a5","gable","#6f6b65",3.15,0,"none",7.7,2.17,2.77,0,"","low"],
  ["w294994777","1805 Highland Avenue",21,2,"wood","#d1c4ab","hip","#71746f",3.6,4,"porch",8.8,2.17,3.15,4,"open piers","house"],
  ["w1566922825","1809 Highland Avenue",27,1,"wood","#c9c3b3","gable","#746f66",3.15,0,"none",3.3,1.82,2.77,0,"","low"],
  ["w1158268979","1816 Clinch Avenue",24,2,"brick","#9b6652","gable","#737778",3.6,8,"none",8.8,2.17,3.15,0,"","house"],
  ["w1158268981","1817 White Avenue",24,2,"brick","#9b6652","gable","#9f7055",3.6,3,"portico",4.1,2.17,3.15,2,"open","house"],
  ["w1158268980","1819 White Avenue",24,1,"wood","#c5bd9f","gable","#71746f",3.15,2,"porch",7.7,2.17,2.77,4,"rail piers brackets","low"],
  ["w1065360877","",0,2,"wood","#afb7bb","gable","#71746f",3.6,0,"porch",5.2,1.82,3.15,2,"rail","house"],
  ["w1065360886","",0,1,"wood","#c9c3b3","gable","#746f66",3.15,2,"porch",7.7,2.17,2.77,4,"rail piers","low"],
  ["w1065360890","",0,1,"wood","#b8c2ba","gable","#71746f",3.15,0,"porch",7.7,2.17,2.77,4,"rail piers","low"],
  ["w1065360891","",0,1,"wood","#afb7bb","gable","#71746f",3.15,7,"porch",5.7,1.82,2.77,2,"rail","low"],
  ["w1065360892","",0,1,"wood","#c5bd9f","gable","#71746f",3.15,0,"porch",7.0,2.17,2.77,4,"rail piers","low"],
  ["w1065360893","",0,1,"wood","#c9c9bf","gable","#71746f",3.15,2,"porch",7.7,2.17,2.77,4,"rail piers","low"],
  ["w1065360894","",0,1,"wood","#c9c9bf","gable","#71746f",3.15,3,"porch",7.7,2.17,2.77,4,"rail piers","low"],
  ["w1065360895","",0,1,"wood","#c4b1a5","gable","#71746f",3.15,2,"porch",7.7,2.17,2.77,4,"rail piers","low"],
  ["w1065360896","",0,1,"wood","#d1c4ab","gable","#71746f",3.15,2,"porch",7.7,2.17,2.77,4,"rail piers","low"],
  ["w1065360897","",0,1,"wood","#d1c4ab","gable","#71746f",3.15,2,"porch",7.7,2.17,2.77,4,"rail piers","low"],
  ["w1065360898","",0,1,"wood","#c5bd9f","gable","#746f66",3.15,1,"porch",7.7,2.17,2.77,4,"rail piers","low"],
  ["w1065360899","",0,1,"wood","#b8c2ba","gable","#746f66",3.15,0,"porch",7.7,2.17,2.77,4,"rail piers","low"],
  ["w1065360900","",0,1,"wood","#c9c9bf","gable","#71746f",3.15,0,"porch",7.7,2.17,2.77,4,"rail piers","low"],
  ["w1065360901","",0,1,"wood","#b8c2ba","gable","#71746f",3.15,2,"porch",7.7,2.17,2.77,4,"rail piers","low"],
  ["w1065360902","",0,1,"wood","#b8c2ba","gable","#71746f",3.15,1,"porch",4.1,1.82,2.77,2,"rail","low"],
  ["w1065360903","",0,1,"wood","#c4b1a5","gable","#71746f",3.15,2,"porch",7.7,2.17,2.77,4,"rail piers","low"],
  ["w1065360904","",0,1,"wood","#c9c9bf","gable","#71746f",3.15,0,"porch",7.7,2.17,2.77,4,"rail piers","low"],
  ["w1065360906","",0,1,"wood","#d1c4ab","gable","#71746f",3.15,2,"porch",7.7,2.17,2.77,4,"rail piers","low"],
  ["w1065360907","",0,1,"wood","#d1c4ab","gable","#71746f",3.15,3,"porch",7.7,2.17,2.77,4,"rail piers","low"],
  ["w1065360908","",0,1,"wood","#afb7bb","gable","#746f66",3.15,2,"porch",7.7,2.17,2.77,4,"rail piers","low"],
  ["w1065360909","",0,1,"wood","#c4b1a5","gable","#746f66",3.15,4,"porch",7.7,2.17,2.77,4,"rail piers","low"],
  ["w1065360910","",0,2,"wood","#c9c9bf","gable","#746f66",3.6,0,"porch",8.0,2.17,3.15,4,"rail","house"],
  ["w1065360911","",0,1,"wood","#c9c3b3","gable","#746f66",3.15,2,"porch",7.7,2.17,2.77,4,"rail piers","low"],
  ["w1065360912","",0,1,"wood","#c9c3b3","gable","#746f66",3.15,2,"porch",7.7,2.17,2.77,4,"rail piers","low"],
  ["w1065360913","",0,1,"wood","#d1c4ab","gable","#746f66",3.15,2,"porch",7.7,2.17,2.77,4,"rail piers","low"],
  ["w1065360914","",0,1,"wood","#b8c2ba","gable","#746f66",3.15,1,"porch",7.7,2.17,2.77,4,"rail piers","low"],
  ["w1065360917","",0,2,"wood","#d1c4ab","gable","#746f66",3.6,3,"porch",8.4,2.17,3.15,4,"rail","house"],
  ["w1158267851","",0,1,"wood","#c4b1a5","gable","#6f6b65",3.15,2,"porch",7.7,2.17,2.77,4,"rail piers","low"],
  ["w1158267852","",0,1,"wood","#c5bd9f","gable","#6f6b65",3.15,3,"porch",7.7,2.17,2.77,4,"rail piers","low"],
  ["w1158267855","",0,2,"wood","#c5bd9f","gable","#6f6b65",3.6,2,"porch",8.8,2.17,3.15,4,"rail","house"],
  ["w1158267858","",0,1,"wood","#c4b1a5","gable","#79736a",3.15,3,"porch",7.7,2.17,2.77,4,"rail piers","low"],
  ["w1158267859","",0,2,"wood","#c9c3b3","gable","#79736a",3.6,1,"porch",7.0,2.17,3.15,4,"rail","house"],
  ["w1158267860","",0,1,"wood","#afb7bb","gable","#71746f",3.15,2,"porch",7.7,2.17,2.77,4,"rail piers","low"],
  ["w1158267861","",0,2,"wood","#d1c4ab","gable","#71746f",3.6,0,"porch",8.8,2.17,3.15,4,"rail","house"],
  ["w1158267864","",0,1,"wood","#b8c2ba","gable","#71746f",3.15,3,"porch",6.1,2.17,2.77,2,"rail piers","low"],
  ["w1158267865","",0,1,"wood","#c5bd9f","gable","#71746f",3.15,0,"porch",6.3,2.17,2.77,2,"rail piers","low"],
  ["w1158267866","",0,1,"wood","#c4b1a5","gable","#71746f",3.15,1,"porch",7.7,2.17,2.77,4,"rail piers","low"],
  ["w1158267867","",0,1,"wood","#d1c4ab","gable","#71746f",3.15,4,"porch",6.7,2.17,2.77,4,"rail piers","low"],
  ["w1158267868","",0,1,"wood","#c4b1a5","gable","#746f66",3.15,0,"porch",5.8,2.17,2.77,2,"rail","low"],
  ["w1158267869","",0,1,"wood","#c5bd9f","gable","#746f66",3.15,0,"porch",6.4,2.17,2.77,2,"rail piers","low"],
  ["w1158267870","",0,1,"wood","#c9c9bf","gable","#746f66",3.15,0,"porch",7.7,2.17,2.77,4,"rail piers","low"],
  ["w1158267871","",0,1,"wood","#c9c9bf","gable","#746f66",3.15,1,"porch",7.7,2.17,2.77,4,"rail piers","low"],
  ["w1158267872","",0,1,"wood","#d1c4ab","gable","#746f66",3.15,3,"porch",7.7,2.17,2.77,4,"rail piers","low"],
  ["w1158267873","",0,1,"wood","#afb7bb","gable","#746f66",3.15,6,"porch",7.7,2.17,2.77,4,"rail piers","low"],
  ["w1158267874","",0,1,"wood","#c5bd9f","gable","#746f66",3.15,5,"porch",7.7,2.17,2.77,4,"rail piers","low"],
  ["w1158267875","",0,1,"wood","#b8c2ba","gable","#746f66",3.15,0,"porch",7.7,2.17,2.77,4,"rail piers","low"],
  ["w1158267876","",0,1,"wood","#b8c2ba","gable","#746f66",3.15,4,"porch",7.7,2.17,2.77,4,"rail piers","low"],
  ["w1158268150","",0,2,"wood","#d1c4ab","gable","#746f66",3.6,2,"porch",6.5,2.17,3.15,2,"rail","house"],
  ["w1158268953","",0,1,"wood","#afb7bb","gable","#6f6b65",3.15,1,"porch",7.7,2.17,2.77,4,"rail piers","low"],
  ["w1158268958","",0,2,"wood","#c9c3b3","gable","#79736a",3.6,0,"porch",4.4,1.82,3.15,2,"rail","house"],
  ["w1158268965","",0,2,"wood","#c9c9bf","gable","#71746f",3.6,3,"porch",8.8,2.17,3.15,4,"rail","house"],
  ["w1158268968","",0,2,"wood","#b8c2ba","gable","#746f66",3.6,2,"porch",7.1,2.17,3.15,4,"rail","house"],
  ["w1158268973","",0,2,"wood","#b8c2ba","gable","#746f66",3.6,5,"porch",6.1,2.17,3.15,2,"rail","house"],
  ["w1158268975","",0,2,"wood","#c9c3b3","gable","#746f66",3.6,4,"porch",8.8,2.17,3.15,4,"rail","house"],
  ["w1158268977","",0,2,"wood","#b8c2ba","gable","#746f66",3.6,1,"porch",7.6,2.17,3.15,4,"rail","house"],
  ["w1187511699","",0,2,"wood","#b8c2ba","gable","#6f6b65",3.6,2,"porch",8.8,2.17,3.15,4,"rail","house"],
  ["w1187511701","",0,1,"wood","#c5bd9f","gable","#79736a",3.15,0,"porch",7.7,2.17,2.77,4,"rail piers","low"],
  ["w1187511702","",0,1,"wood","#afb7bb","gable","#79736a",3.15,2,"porch",7.7,2.17,2.77,4,"rail piers","low"],
  ["w1187511703","",0,1,"wood","#c4b1a5","gable","#79736a",3.15,3,"porch",7.7,2.17,2.77,4,"rail piers","low"],
  ["w1187511704","",0,1,"wood","#d1c4ab","gable","#79736a",3.15,2,"porch",7.7,2.17,2.77,4,"rail piers","low"],
  ["w1187511705","",0,1,"wood","#b8c2ba","gable","#79736a",3.15,2,"porch",6.8,2.17,2.77,4,"rail piers","low"],
  ["w1187511706","",0,1,"wood","#b8c2ba","gable","#79736a",3.15,5,"porch",7.7,2.17,2.77,4,"rail piers","low"],
  ["w1187512230","",0,1,"wood","#afb7bb","gable","#746f66",3.15,0,"porch",7.7,2.17,2.77,4,"rail piers","low"],
  ["w1187512251","",0,2,"wood","#c9c9bf","gable","#71746f",3.6,0,"porch",8.8,2.17,3.15,4,"rail","house"],
  ["w1187512252","",0,2,"wood","#c9c3b3","gable","#71746f",3.6,0,"porch",8.8,2.17,3.15,4,"rail","house"],
  ["w1314690938","",0,2,"wood","#c9c3b3","gable","#79736a",3.6,6,"porch",8.8,2.17,3.15,4,"rail","house"],
  ["w1314763700","",0,1,"wood","#b8c2ba","gable","#746f66",3.15,0,"porch",4.8,1.82,2.77,2,"rail","low"],
  ["w1314763710","",0,2,"wood","#b8c2ba","gable","#71746f",3.6,2,"porch",8.8,2.17,3.15,4,"rail","house"],
  ["w1474304334","",0,2,"wood","#d1c4ab","gable","#746f66",3.6,0,"porch",8.8,2.17,3.15,4,"rail","house"],
  ["w1474304335","",0,2,"wood","#b8c2ba","gable","#746f66",3.6,0,"porch",8.8,2.17,3.15,4,"rail","house"],
  ["w1566922826","",0,2,"wood","#b8c2ba","gable","#746f66",3.6,6,"porch",8.8,2.17,3.15,4,"rail","house"],
  ["w1566922828","",0,1,"wood","#b8c2ba","gable","#71746f",3.15,2,"porch",5.1,1.82,2.77,2,"rail","low"],
  ["w621318780","",0,1,"wood","#c9c3b3","gable","#746f66",3.15,1,"porch",7.7,2.17,2.77,4,"rail piers","low"],
];
export const fortProfiles={};
for(const [id,name,page,stories,material,wall,roof,roofColor,bays,front,porch,porchWidth,porchDepth,porchHeight,porchColumns,features,kind] of records){
  const profile={family:kind==='apartments'?'apartment':'cottage',stories,wall,material,roof,roofColor,bays,entry:[front,.5],
    windows:stories===1?'punched':'vertical',glass:'#63726e',trim:material==='brick'?'#d4c6b0':'#e1dbca',evidence:name?'inventory':'district'};
  if(name){profile.name=name;profile.source=page?register+'#page='+page:register;}
  else profile.districtSource=district;
  if(porch!=='none')Object.assign(profile,{feature:[porch,'steps'],porchWidth,porchDepth,porchHeight,porchColumns});
  profile.fortFeatures=features?features.split(' '):[];
  fortProfiles[id]=profile;
}

export function addFortDetails(ctx) {
  const p=fortProfiles[ctx.building.id];
  if(!p)return;
  const f=ctx.entry.face,s=f.length*ctx.entry.fraction,flags=p.fortFeatures;
  const y=ctx.entry.ground+ctx.entryRise+.04,trim=p.trim;
  if(flags.includes('transom')){
    f.panel(s-.71,s+.71,y+2.16,y+2.48,.125,'walls-campusWindow','#738883');
    for(const x of [s-.71,s,s+.71])f.panel(x-.025,x+.025,y+2.15,y+2.49,.15,'structure',trim);
    f.band(s-.8,s+.8,y+2.49,y+2.56,.18,trim,.10);
  }
  if(!p.porchWidth)return;
  const width=Math.min(p.porchWidth,f.length*.95),half=width*.5,depth=p.porchDepth-.24;
  const edgeY=y+p.porchHeight;
  // Front rails stop at the central entry gap, with full returns at either end of the porch.
  function rails(a,b,base,offset,height){
    if(b-a<.32)return;
    const count=Math.max(2,Math.round((b-a)/.32));
    f.band(a,b,base+.08,base+.15,offset+.06,trim,offset-.04);
    f.band(a,b,base+height-.09,base+height,offset+.09,trim,offset-.06);
    for(let i=1;i<count;i++){
      const x=a+(b-a)*i/count;
      f.panel(x-.036,x+.036,base+.14,base+height-.08,offset,'structure',trim);
    }
  }
  if(flags.includes('rail')){
    const gap=Math.min(1.1,half*.43);
    rails(s-half+.2,s-gap,y,depth,.88);
    rails(s+gap,s+half-.2,y,depth,.88);
    for(const side of [-1,1]){
      const u=s+side*(half-.25),[x,,z]=f.point(u,y,depth*.48);
      ctx.box(x,y+.83,z,.10,.10,depth,-Math.atan2(f.dz,f.dx),trim);
      for(let d=.30;d<depth-.12;d+=.36){
        const [xx,,zz]=f.point(u,y,d);
        ctx.box(xx,y+.43,zz,.072,.79,.07,-Math.atan2(f.dz,f.dx),trim);
      }
    }
  }
  if(flags.includes('roofRail'))rails(s-half+.18,s+half-.18,edgeY+.13,depth,.68);
  for(let i=0;i<p.porchColumns;i++){
    const u=s-half+.23+(width-.46)*i/(p.porchColumns-1);
    if(flags.includes('piers')){
      f.band(u-.31,u+.31,y,y+.81,depth+.29,'#9f785f',depth-.29);
      f.band(u-.34,u+.34,y+.81,y+.94,depth+.34,'#bdb099',depth-.32);
    }
    if(flags.includes('capital')){
      f.band(u-.26,u+.26,edgeY-.37,edgeY-.25,depth+.24,trim,depth-.24);
      f.band(u-.30,u+.30,edgeY-.25,edgeY-.13,depth+.28,trim,depth-.28);
    }
  }
  if(flags.includes('brackets'))for(let u=s-half+.47;u<s+half-.27;u+=.79){
    f.band(u-.09,u+.09,edgeY-.36,edgeY-.13,depth+.19,trim,depth-.08);
  }
}
