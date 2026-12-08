/**
 * Every area keeps English and Spanish side by side ({ en: {...}, es: {...} }) so a missing
 * translation is easy to spot. Keys are flat strings, prefixed with the area name.
 */
import common from './common';
import landing from './landing';
import auth from './auth';
import layout from './layout';
import dashboard from './dashboard';
import goals from './goals';
import bills from './bills';
import birthdays from './birthdays';

const AREAS = [common, landing, auth, layout, dashboard, goals, bills, birthdays];

export const collect = (lang) => Object.assign({}, ...AREAS.map((area) => area[lang] || {}));
