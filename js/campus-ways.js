import {quadClosesPath} from './quad-grounds.js';
import { ways } from './geography.js';
import { localSidewalks } from './hardscape-survey.js';
import {musicEntryBridge} from './music-block-grounds.js';

// The overwater portion is the modeled Vol Navy switchback. The final two
// sections continue from the head of the gangway up to the greenway.
// This short Union door link lies on the modeled door apron and bridge deck.
// Rendering it as a second bridge puts two guardrails across the main walkway.
export const campusWays = ways.filter(w=>!quadClosesPath(w.id)&&w.id!=='w1353401785').map(w=>{
  if(w.id==='w1441732370')return {...w,points:w.points.slice(3)};
  if(w.id===musicEntryBridge.id)return {...w,width:musicEntryBridge.width,points:[musicEntryBridge.start,w.points.at(-1)]};
  if(w.id===musicEntryBridge.approach)return {...w,width:musicEntryBridge.width,points:[...w.points,musicEntryBridge.crossing,musicEntryBridge.start]};
  return w;
}).concat(localSidewalks);
