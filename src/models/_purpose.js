// What each landmark is for today. It decides which hours the lamps behind its windows keep: atPlace() and atHome() in src/light/rhythm.js.
import { PURPOSE } from '../facade/rooms.js';

/** Ids of landmarks by purpose (PURPOSE in src/facade/rooms.js). Whatever is not named here is public: museums, palaces, churches, stations, markets, theatres, clubs and monuments. */
const USED = {
  home: 'bellesguard casa_barbey casa_calvet casa_comalat casa_marti casa_planells casa_tarongers ferrer_cajigal vila_lorda',
  office: 'casa_bruno_cuadros casa_lleo_morera casa_terrades edifici_desigual francesc_macia_10 illa_diagonal norrsken_house palau_quadras port_vell_marina telefonica_bcn torre_barcelona torre_glories torre_mapfre torre_one_ocean torres_colon torres_trade torres_venecianes',
  school: 'conservatori_municipal edifici_el_far universitat_bcn',
  health: 'hospital_vall_hebron',
  hotel: 'balneari_blancafort casa_fuster hotel_arts hotel_w',
  shop: 'corte_ingles maremagnum',
  works: 'llotja_peix tinglados_llevant',
};
const BY = new Map(Object.entries(USED).flatMap(([p, ids]) => ids.split(' ').map(id => [id, PURPOSE[p]])));
export const purposeOf = id => BY.get(id) ?? PURPOSE.public;

/** The purpose and a house number of its own (0 to 126), so that two museums do not go dark floor by floor alike: one whole number below 1016. */
export const useOf = id => { let h = 7; for (const c of id) h = Math.imul(h, 31) + c.charCodeAt(0) | 0; return purposeOf(id) + 8 * (((h ^ h >>> 15) >>> 0) % 127); };
