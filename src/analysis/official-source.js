const trackingPage = /track|trace|rastre|seguimiento|sendungsverfolgung/iu;
const informationalPage = /\b(?:features?|guide|faq|policy|rates?|instructions?|information|overview)\b/iu;

export function isServiceDestination(address, purpose) {
  if (!address || address.protocol !== 'https:' || address.pathname === '/') return false;
  const page = address.pathname.split('/').filter(Boolean).at(-1);
  if (purpose === 'tracking') return trackingPage.test(page) && !informationalPage.test(page) &&
    !/(?:^|\/)(?:article|topic|faq|help|support)(?:\/|$)/iu.test(address.pathname);
  if (purpose === 'contact') return /contact|support|atendimento|contato|kontakt|help|assistance/iu.test(address.pathname);
  return true;
}

export const isPublicRuleSource = domain => /\.(?:gov|(?:gov|gouv|go|leg)\.[a-z]{2})$/iu.test(domain);
