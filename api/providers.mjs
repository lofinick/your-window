import {findCities, currentWeatherCode} from '../src/open-meteo.mjs';

// Optional explicit network adapter. Ambiguous names need a choice by the host.
// A current conditions report cannot stand in for a manually chosen instant.
export function openMeteo(options) {
  return {
    async locate({query}) {
      if(!query) return null;
      const matches=await findCities(query, options);
      return matches.length===1 ? matches[0] : null;
    },
    async weather({place, timeMode}) {
      if(timeMode==='manual')return null;
      return currentWeatherCode(place, options);
    }
  };
}
