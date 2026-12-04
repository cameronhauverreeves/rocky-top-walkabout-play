// Keep the downloadable OSM extract separate from the updated site plans.
import {buildings as mappedBuildings} from './geography.js';
import {currentBuildings} from './current-grounds.js';
export const buildings=[...mappedBuildings,...currentBuildings];
