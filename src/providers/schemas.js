const string = { type: 'string' };
export const imageSchema = {
  type: 'object', properties: {
    review: string,
    images: { type: 'array', items: { type: 'object', properties: { visibleText: string }, required: ['visibleText'] } },
  }, required: ['review', 'images'],
};
export const translationSchema = {
  type: 'object', properties: { findings: { type: 'array', items: {
    type: 'object', properties: { claim: string, explanation: string }, required: ['claim', 'explanation'],
  } } }, required: ['findings'],
};
