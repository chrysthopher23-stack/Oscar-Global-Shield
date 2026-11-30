import { triggerNames } from '../../shared/universal-copy.js';

// Match collection language in the communication, after the user's question is separated.
const collection = /(?:notifica[çc][aã]o de (?:registro de )?d[ée]bito|sua (?:d[ií]vida|pend[eê]ncia|fatura)|(?:possui|consta com) (?:um )?d[ée]bito|pague (?:agora|o boleto|a fatura)|pay (?:now|immediately|within)\b|please (?:make|send) (?:a |the |your )?payment|cobrança (?:pendente|extrajudicial)|your (?:debt|outstanding balance|payment is due|overdue (?:bill|invoice))|payment (?:is )?(?:due|overdue)|debt (?:collection|notice)|pay (?:your|this|the) (?:bill|invoice|balance)|su (?:deuda|factura)|pague la factura|Ihre (?:Schulden|offene Forderung|Rechnung)|Zahlungsaufforderung|votre (?:dette|facture|solde impayé)|mise en demeure de payer|(?:tagihan|utang) Anda|(?:ваш[аиу]? (?:долг|задолженность)|оплатите сч[её]т)|(?:سداد الدين|عليك مديونية|فاتورتك)|(?:आपका बकाया|अपना बिल|बकाया राशि)|(?:您[的有](?:一笔)?欠款|催款通知|支付账单))/iu;
export function isPaymentNotice(evidence) {
  return collection.test(evidence);
}

const terms = {
  discount: /(?:descontos? de (?:até )?|discount(?:s)? (?:of |up to )?|descuentos? (?:de |hasta )+)(\d{1,3})\s*%|(\d{1,3})\s*%\s*(?:de desconto|de descuento|discount|off\b)/giu,
  installments: /(?:parcel(?:ar|amento)(?: em)?|pagamento em|pay in|pagar en)\s+(?:(?:até|up to|hasta)\s+)?(\d{1,3})\s*(?:x\b|vezes|parcelas|installments|cuotas)|(\d{1,3})\s*(?:parcelas|installments|cuotas)\b/giu,
  simulationHours: /(\d{1,3})\s+(?:horas?|hours?)\s+(?:para simular|to simulate)\b/giu,
  paymentHours: /(\d{1,3})\s+(?:horas?|hours?)\s+(?:para (?:pagar|quitar)|to pay)\b/giu,
};

// A quoted percentage cannot corroborate a claim about an installment count.
export function comparableOfferQuotes(left, right) {
  const units = [
    /\d\s*[%٪]/u,
    /\d+\s*(?:x\b|vezes|parcelas|installments|cuotas|Raten|fois|cicilan|期|قس|किस्त|платеж)/iu,
    /\d+\s*(?:horas?|hours?|heures?|Stunden|jam|час|ساعة|घंट|小时)/iu,
    /\d+\s*(?:dias?|days?|jours?|Tage|hari|дн|день|дней|أيام|दिन|天)/iu,
  ];
  const a = units.filter(unit => unit.test(left));
  const b = units.filter(unit => unit.test(right));
  return !a.length && !b.length || a.some(unit => b.includes(unit));
}

function singleTerm(text, pattern) {
  const values = new Map();
  for (const match of text.matchAll(pattern)) values.set(Number(match[1] ?? match[2]), match[0]);
  if (values.size === 1) {
    const [[value, quote]] = values;
    return { value, quote };
  }
  return null;
}

export function compareOfferTerms(message, relations, sources) {
  const rows = [];
  for (const party of relations ?? []) {
    if (!['published', 'confirmed'].includes(party.status)) continue;
    const relevantLines = message.split(/\n|(?<=[.!?])\s+/u).filter(line =>
      !relations.some(other => other !== party && line.toLowerCase().includes(other.name.toLowerCase()) &&
        !line.toLowerCase().includes(party.name.toLowerCase())));
    for (const id of party.citations) {
      const source = sources.find(row => row.id === id);
      if (!source) continue;
      // The cited relationship excerpt and a creditor-specific page title have attributable scope.
      const title = typeof source.title === 'string' && source.title.toLowerCase().includes(party.name.toLowerCase()) ? source.title : '';
      const publication = [title, party.evidenceQuote].filter(Boolean).join('\n');
      for (const [metric, pattern] of Object.entries(terms)) {
        const observed = singleTerm(relevantLines.join('\n'), pattern);
        const published = singleTerm(publication, pattern);
        if (!observed || !published || observed.value === published.value) continue;
        rows.push({ kind: 'offerTerms', party: party.name, metric, observed: observed.quote,
          published: published.quote, sourceId: id });
      }
    }
  }
  return rows;
}

// Preserve separately evidenced consequences when a model reports only the deadline.
export function completeCollectionTriggers(rows, evidence, text, locale) {
  const names = triggerNames[locale];
  const consequences = [
    [0, /(?:você tem|you have) \d{1,3} (?:horas|hours)\b[^.!?\n]{0,65}?(?:para (?:simular|pagar|negociar|regularizar|responder)|to (?:pay|respond|settle|claim))\b[^.!?\n]{0,30}/iu],
    [1, /(?:pode(?:rá)? (?:gerar|causar|resultar em) (?:restrições|negativação)(?: sérias)? (?:no seu nome|no seu CPF|de crédito)|your credit (?:score|rating) (?:may|will) (?:drop|be affected))/iu],
    [1, /(?:ignorar (?:este|o) aviso pode (?:impactar na|resultar na|causar a) perda (?:dos|de) benefícios|you (?:may|will) lose (?:your|these) benefits)[^.!?\n]{0,55}/iu],
    [3, /(?:não deixe que (?:essa|esta) (?:chance|oportunidade) única expire|last chance to (?:settle|claim) (?:your|this) offer)/iu],
    [7, /(?:descontos? de até|save up to) \d{1,3}\s*%/iu],
  ];
  for (const [index, pattern] of consequences) {
    const quote = pattern.exec(evidence)?.[0].trim();
    if (!quote || !text.includes(quote) || /(?:não|nunca|never|not)\s*$/iu.test(evidence.slice(0, evidence.indexOf(quote)))) continue;
    const trigger = names[index];
    if (rows.some(row => row.trigger === trigger && (quote.includes(row.evidence_quote) || row.evidence_quote.includes(quote)))) continue;
    if (rows.length < 8) rows.push({ trigger, evidence_quote: quote });
  }
  return rows;
}
