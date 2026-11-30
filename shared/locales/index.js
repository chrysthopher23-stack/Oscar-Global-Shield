import ptBR from './pt-BR.js';
import en from './en.js';
import es from './es.js';
import de from './de.js';
import hi from './hi.js';
import zhCN from './zh-CN.js';
import ar from './ar.js';
import fr from './fr.js';
import id from './id.js';
import ru from './ru.js';

const catalogs = { "pt-BR": ptBR, "en": en, "es": es, "de": de, "hi": hi, "zh-CN": zhCN, "ar": ar, "fr": fr, "id": id, "ru": ru };
export const labelsFor = group => Object.fromEntries(Object.entries(catalogs).map(([locale, catalog]) => [locale, catalog[group]]));
