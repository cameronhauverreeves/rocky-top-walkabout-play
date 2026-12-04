import {quadClosesPath} from './quad-grounds.js';
import { ways } from './geography.js';
import { localSidewalks } from './hardscape-survey.js';

// The overwater portion is the modeled Vol Navy switchback. The final two
// sections continue from the head of the gangway up to the greenway.
export const campusWays = ways.filter(w=>!quadClosesPath(w.id)).map(w=>
  w.id==='w1441732370'?{...w,points:w.points.slice(3)}:w
).concat(localSidewalks);
