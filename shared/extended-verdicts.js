import { labelsFor } from './locales/index.js';

const labels = labelsFor('verdict');
export const verdictTranslations = Object.fromEntries(['ar', 'fr', 'id', 'ru'].map(code => [code, labels[code]]));
