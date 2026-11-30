export const websiteVerdict = run => run.observations.siteHost &&
  ({ confirmed: 'siteConfirmed', contradicted: 'contradicted' })[run.findings[0]?.status];

export function recommendationKeys(run) {
  const recommendations = ['holdAction'];
  if (run.status !== 'completed') return recommendations;
  const { actions, senderDomain, siteHost, injected, signals } = run.observations;
  if (injected) recommendations.push('ignoreEmbedded');
  if (siteHost && run.findings[0]?.status !== 'confirmed') recommendations.push('checkDomain');
  if (senderDomain && !run.businessContacts?.length && !siteHost) recommendations.push('checkChannel');
  if (actions.includes('pay')) recommendations.push('checkPayment');
  else if (run.commercial?.sales?.answer === 'yes' || signals.some(signal => signal.type === 'reward')) recommendations.push('checkPromotion');
  if (actions.includes('data')) recommendations.push('protectPersonalData');
  return recommendations;
}
