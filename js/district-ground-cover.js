import {hperStreetCover} from './hper-sidewalks.js';
import {currentCover} from './current-grounds.js';
import {waterfrontCover} from './waterfront-ground.js';
import {neylandWorksCover} from './neyland-works.js';
import {activeCampusCover} from './active-campus-sites.js';
// Both the terrain and the field-guide map follow the same ordered site plans.
import {fieldCover} from './district-fields.js';
import {hillCover} from './hill-grounds.js';
import {quadCover} from './quad-grounds.js';

import {neighborhoodCover} from './neighborhood-grounds.js';
import {fraternityGreen} from './fraternity-green.js';
import {westRailCover} from './west-rail-survey.js';
import {musicBlockCover} from './music-block-grounds.js';

export const districtCover=[...neighborhoodCover,fraternityGreen,...westRailCover,...fieldCover,...hillCover,...quadCover,...activeCampusCover,...currentCover,...waterfrontCover,...neylandWorksCover,...musicBlockCover,...hperStreetCover];
