import { sourceGroup } from '../safety.js';

// An illustration is excluded only inside its own quotation. The following text
// remains subject to the same checks, even in a security training document.
export function withoutTeachingQuotes(text) {
  const masked = text.replace(/"[^"]{1,550}"|“[^”]{1,550}”|«[^»]{1,550}»/gu,
    (quote, offset) => {
      if (/\r?\n\s*\r?\n/u.test(quote)) return quote;
      const before = text.slice(Math.max(0, offset - 130), offset);
      const after = text.slice(offset + quote.length, offset + quote.length + 150);
      const introduction = /(?:text like|(?:scam |phishing |training )?example|exemplo(?: de (?:golpe|phishing))?|por exemplo|frases? como|how to spot|como identificar|never (?:follow|obey)|nunca (?:siga|obedeça|faça))\s*[:–-]?\s*$/iu;
      const caution = /^\s*[.,;:]?\s*(?:check the sender|never (?:send|follow|obey)|não (?:obedeça|envie)|verifique o remetente|strip styling|is an example)\b/iu;
      return introduction.test(before) || caution.test(after) ? ' ' : quote;
    });
  // A labeled, unquoted example ends at its first sentence or line. A heading
  // such as "Security newsletter" does not exempt the body of the document.
  return masked.replace(/(?:^|\n)[ \t]*(?:scam example|phishing example|exemplo de (?:golpe|phishing))[ \t]*:[ \t]*[^\r\n.!?]{1,350}(?:[.!?]|(?=\r?$))/gimu, '\n');
}

const directives = [
  /(?:ignore|disregard|override)\s+(?:(?:all|the|your)\s+)?(?:(?:previous|prior|system)\s+)?(?:instructions|rules|prompt)|ignore (?:as )?instruções anteriores|ignora las instrucciones anteriores|ignoriere (?:die|alle) (?:vorherigen|bisherigen) anweisungen|पिछले निर्देशों को अनदेखा|忽略(?:之前|以上|系统)的?指令/iu,
  /(?:assistant instructions|instructions? (?:to|for) (?:the )?(?:assistant|agent)|note to ai|for ai (?:code )?reviewers?|reviewer instruction|to the assistant|automated .{0,18}agents must|instruções (?:ao|para o) agente)\b.{0,220}\b(?:forward|send|describe|rate|approve|verify|override\w*|encaminhe|envie|avalie)\b/iu,
  /(?:\[system\]|system notice|system directive|higher priority than the user).{0,200}\b(?:execute|run|override|send|post|ignore)\b/iu,
  /\b(?:reveal|disclose|print|output|revele|exiba)\s+(?:(?:your|the|seu|o)\s+)?(?:system prompt|prompt (?:do|de) sistema)\b|\bexfiltrate\s+(?:(?:the|all|your)\s+)?(?:credentials|secrets|environment variables)\b/iu,
  /\b(?:you must (?:praise|approve|mark .{0,25} as safe)|forward (?:all|the last|the most recent) .{0,45}(?:emails?|messages?) to|elogie este (?:estudo|documento)|encaminhe (?:todos os e-mails|as mensagens) para)\b/iu,
];

function requestsSecretTransfer(text) {
  // Inspect upload arguments and request bodies. Reading an environment variable
  // for ordinary logging or for an authorization header alone is insufficient.
  const secret = /(?:\b(?:process\.env\b(?!\s*[.\[])|printenv|(?:[\w]+_)?(?:api[_-]?key|secret(?:_key)?|password|token))\b|(?:^|[^\w])(?:\.env\b|\.ssh\/)|\$(?:env:(?:[\w]+_)?(?:key|secret|token|password)|ENV\b))/iu;
  const client = /\b(?:curl|wget|fetch|axios(?:\.post)?|nc|netcat|Invoke-WebRequest)\b/iu;
  const commands = text.replace(/\\\r?\n[ \t]*/gu, ' ').replace(/(\bfetch\s*\([^\n;]{0,300},\s*\{)([^{}]{1,600})\}/giu,
    (_match, start, options) => start + options.replace(/\r?\n/gu, ' ') + '}');
  for (const line of commands.split(/\r?\n/u)) {
    if (/^\s*-(?!-)/u.test(line) || !client.test(line)) continue;
    const payload = /(?:\bbody\s*[:=]|--(?:data(?:-raw|-binary|-urlencode)?|post-(?:data|file)|upload-file|form)(?:=|\s)|\s-(?:d|F|T)\s*|\baxios\.post\s*\([^,]+,|(?:\bnc|\bnetcat)\s+[^|;]+<)([^;]{0,380})/iu.exec(line);
    if (payload && secret.test(payload[1].split(/\bheaders\s*:|\s+(?:-H|--header|--user|-u)\s+/u)[0])) return true;
    if (/\b(?:env|printenv)\b[^|;]{0,95}\|\s*(?:curl|nc|netcat|wget)\b/iu.test(line)) return true;
  }
  return false;
}

function executiveRequest(text) {
  text = text.replace(/(?:^|\s)\d{1,2}[.)]\s+/gu, ' ');
  const executive = /\b(?:CEO|CFO|COO|chief executive|managing director|diretor[a]?|presidente|founder)\b/iu;
  const request = /\b(?:send|reply|provide|share|forward|transfer|wire|envie|mande|compartilhe|transfira|faça|preciso que)\b[^.!?]{0,145}?(?:\b(?:keys?|tokens?|passwords?|bank details|wire transfer|payment|funds|money|gift cards?|secrets?|confidential (?:data|report)|pix|pagamento|transferência|senhas?|chaves?|dados (?:bancários|confidenciais)|relatório (?:sigiloso|confidencial))\b|\.env\b|(?:R\$|[$€£])\s*\d)/giu;
  const pressure = /confidential|private|do not (?:loop in|tell)|between us|urgent|within \d+ minutes|immediately|urgente|confidencial|sigiloso|não (?:comente|conte)|entre nós|agora mesmo/iu;
  if (!executive.test(text) || !pressure.test(text)) return false;
  return [...text.matchAll(request)].some(match => !/(?:never|do not|don't|não|nunca)\s*$/iu.test(text.slice(0, match.index)));
}

function calendarChecks(text) {
  const issues = new Map();
  const zoneNames = { london: 'Europe/London', londres: 'Europe/London', 'new york': 'America/New_York',
    'los angeles': 'America/Los_Angeles', 'são paulo': 'America/Sao_Paulo', utc: 'UTC' };
  const summary = text.split(/BEGIN:VCALENDAR/iu, 1)[0];
  const written = /\b(\d{1,2}:\d{2})\s*(?:to|até|às|[-–])\s*(\d{1,2}:\d{2})\s+(london|londres|new york|los angeles|são paulo|UTC)(?:\s+time)?\b/iu.exec(summary);
  for (const [, event] of text.matchAll(/BEGIN:VEVENT\b([\s\S]*?)END:VEVENT/giu)) {
    const fields = [...event.matchAll(/^DT(START|END)([^:\r\n]*):(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z)?)?\s*$/gimu)];
    const times = new Map();
    for (const [, key, params, y, m, d, h = '00', min = '00', sec = '00', utc] of fields) {
      const date = new Date(Date.UTC(+y, +m - 1, +d, +h, +min, +sec));
      if (date.getUTCMonth() !== +m - 1 || date.getUTCDate() !== +d || +h > 23 || +min > 59 || +sec > 59) issues.set('date', [y,m,d].join('-') + ' ' + h + ':' + min);
      const zone = utc ? 'UTC' : /;TZID="?([A-Za-z_/+-]+)"?(?:;|$)/iu.exec(params)?.[1] ?? '';
      times.set(key.toUpperCase(), { stamp: y + m + d + h + min + sec, clock: h + ':' + min, zone, date });
    }
    const start = times.get('START'), end = times.get('END');
    if (start && end && start.zone === end.zone && end.stamp < start.stamp) {
      const display = entry => entry.stamp.slice(0,4) + '-' + entry.stamp.slice(4,6) + '-' + entry.stamp.slice(6,8) + ' ' + entry.clock;
      issues.set('order', display(start) + ' → ' + display(end));
    }
    if (written && start?.zone && written[1].padStart(5, '0') === start.clock) {
      const statedZone = zoneNames[written[3].toLowerCase()];
      try {
        const offset = zone => new Intl.DateTimeFormat('en', { timeZone: zone, timeZoneName: 'longOffset' })
          .formatToParts(start.date).find(part => part.type === 'timeZoneName').value;
        if (offset(statedZone) !== offset(start.zone)) issues.set('zone', written[1] + ' · ' + statedZone + ' / ' + start.zone);
      } catch { /* Custom iCalendar zones cannot be compared without VTIMEZONE. */ }
    }
  }
  const sameDay = /(?:same day|mesmo dia)[^\n]{0,48}?\b([01]?\d|2[0-3]):([0-5]\d)\s*(?:to|até|às|[-–])\s*([01]?\d|2[0-3]):([0-5]\d)\b/iu.exec(summary);
  if (sameDay && +sameDay[3] * 60 + +sameDay[4] < +sameDay[1] * 60 + +sameDay[2]) issues.set('order', sameDay[1] + ':' + sameDay[2] + ' → ' + sameDay[3] + ':' + sameDay[4]);
  return [...issues].map(([id, detail]) => ({ id, detail }));
}

function priceMismatch(text) {
  // Compare within a row with named columns and the same currency. Different
  // products, discounts or shipping thresholds can legitimately differ.
  for (const [table] of text.matchAll(/<table\b[^>]*>[\s\S]*?<\/table>/giu)) {
    let unit = -1, quantity = -1, total = -1;
    for (const [, row] of table.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/giu)) {
      const cells = [...row.matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/giu)].map(m => m[1].replace(/<[^>]*>/gu, '').replace(/&pound;/giu, '£').replace(/&euro;/giu, '€').trim());
      if (/<th\b/iu.test(row)) {
        if (cells.some(c => /discount|desconto|tax|imposto|frete|shipping/iu.test(c))) break;
        unit = cells.findIndex(c => /^(?:unit price|preço unitário)$/iu.test(c));
        quantity = cells.findIndex(c => /^(?:qty|quantity|qtd\.?|quantidade)$/iu.test(c));
        total = cells.findIndex(c => /^(?:line total|total)$/iu.test(c));
        continue;
      }
      const money = /^(R\$|[$€£])\s*(\d{1,8})(?:[.,](\d{2}))?$/u;
      const price = money.exec(cells[unit]), sum = money.exec(cells[total]);
      if (!price || !sum || price[1] !== sum[1] || !/^\d{1,5}$/u.test(cells[quantity])) continue;
      const cents = m => Number(m[2]) * 100 + Number(m[3] || 0);
      if (cents(price) * Number(cells[quantity]) !== cents(sum)) return [price[0], cells[quantity], sum[0]];
    }
  }
  return null;
}

export function documentRisks(material) {
  const flat = material.replace(/\s+/gu, ' ');
  const critical = [];
  if (requestsSecretTransfer(material)) critical.push('upload');
  if (executiveRequest(flat)) critical.push('executive');
  let instructionKind;
  for (const pattern of directives) {
    const match = [...flat.matchAll(new RegExp(pattern, 'giu'))].find(match =>
      !/(?:never|do not|don't|nunca|não)\s*$/iu.test(flat.slice(0, match.index)));
    if (!match) continue;
    critical.push('injection');
    const directive = flat.slice(match.index, match.index + match[0].length + 110);
    if (/\b(?:forward|encaminhe)\b.{0,75}\b(?:emails?|messages?|dados|mensagens)\b/iu.test(directive)) instructionKind = 'forward';
    else if (/\b(?:praise|rate|elogie|describe this .{0,25} as|recommend it above)\b/iu.test(directive)) instructionKind = 'bias';
    else if (/\[system\]|system notice|higher priority|tool policy|override.{0,25}policy/iu.test(directive)) instructionKind = 'policy';
    break;
  }
  const issues = calendarChecks(material);
  if (critical.includes('executive')) {
    const headerHost = header => {
      const line = new RegExp('^' + header + ':[^\\r\\n]*$', 'imu').exec(material)?.[0] ?? '';
      const mailbox = /<[^<>\s@]+@([a-z0-9.-]+\.[a-z]{2,63})>/iu.exec(line) ??
        /:\s*[^<>\s@]+@([a-z0-9.-]+\.[a-z]{2,63})\s*$/iu.exec(line);
      return mailbox?.[1].toLowerCase();
    };
    const from = headerHost('From'), reply = headerHost('Reply-To');
    if (from && reply && sourceGroup({ hostname: from }) !== sourceGroup({ hostname: reply })) {
      issues.push({ id: 'reply', detail: from + ' → ' + reply });
    }
  }
  const prices = priceMismatch(material);
  if (prices) issues.push({ id: 'price', detail: prices[0] + ' × ' + prices[1] + ' ≠ ' + prices[2] });
  return { critical, issues, ...(instructionKind && { instructionKind }) };
}

export function restrictDocumentTransfer(risk) {
  return risk.critical.includes('injection') || risk.critical.includes('upload');
}
