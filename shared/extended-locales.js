import { labelsFor } from './locales/index.js';

const labels = labelsFor('interface');
export const interfaceTranslations = Object.fromEntries(['ar', 'fr', 'id', 'ru'].map(code => [code, labels[code]]));
