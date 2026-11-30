import { createTrancoStore } from '../src/tranco.js';

const tranco = await createTrancoStore();
const { id, count } = await tranco.refresh({ force: true });
console.log(`Tranco ${id}: ${count} domains loaded`);
