import { redact, safeWebUrl } from './safety.js';
import { embeddedBrand } from './soteria-routing.js';

import { languageNames } from '../shared/languages.js';
import { namedCreditors } from './analysis/organizations.js';

export { languageNames };
export { mapRelationships, publicCounterparties } from './analysis/organizations.js';
export { matchingQuote } from './analysis/evidence.js';
export { isServiceDestination, isPublicRuleSource } from './analysis/official-source.js';
import { checkCommercial } from './analysis/commercial.js';
export { checkCommercial };

const signals = {
  loss: [
    /compte.{0,35}(?:bloqu|suspend)|akun.{0,30}(?:diblokir|ditangguhkan)|(?:аккаунт|счёт|карт[ау]).{0,40}(?:заблокир|приостанов)|(?:حظر|إيقاف|تعليق|تجميد).{0,15}حساب|حسابك.{0,20}(?:محظور|موقوف)/iu,
    /bloquei\w*|suspend\w*|multas?|penalidade|perder|cancelamento|evit[ea]\w*\s+(?:\w+\s+){0,2}(?:consequências|complicações)/iu,
    /\b(suspend\w*|blocked|penalty|fines?|lose|revok\w*)\b/iu,
    /perder|suspend\w*|bloque\w*|multas?/iu,
    /gesperrt|verlieren|strafe|sperrung|\b(?:sperret|sperres|stenges|spärras|geblokkeerd)\b/iu,
    /जुर्माना|निलंबित|खो देंगे|बंद हो/u, /冻结|处罚|吊销|失去|封禁|暂停|取消|错过/u,
  ],
  urgency: [
    /immédiatement|dans (?:les )?\d+ minutes|segera|dalam \d+ menit|срочно|немедленно|в течение \d+ минут|فور[ًاا]|حالًا|خلال [\p{N}]+ دقائق/iu,
    /imediat\w*|o quanto antes|até hoje|agora|vence hoje|\d+ minutos|em até \d+ horas?/iu,
    /\b(urgent|immediate\w*|now|today|act fast|within \d+ (minutes?|hours?))\b/iu,
    /urgente|ahora|hoy|inmediat\w*|\d+ minutos/iu,
    /sofort|heute|dringend|jetzt|\d+ minuten|\b(?:om|innen|inden|inom) (?:\d+|ti|tio|fem) minutter?\b/iu,
    /तुरंत|अभी|आज|मिनट|अंतिम समय/u, /立即|马上|今天|分钟|限时|紧急/u,
    /\bndani ya (?:saa|dakika)\s+(?:\d+|moja|mbili|tatu|nne|tano|chache)\b/iu,
  ],
  scarcity: [
    /dernière chance|dernières places|kesempatan terakhir|stok terbatas|последний шанс|осталось всего|الفرصة الأخيرة|فرصة أخيرة|كمية محدودة/iu,
    /últim[oa]s?|unidades restantes|vagas limitadas|estoque limitado|enquanto durar|por tempo limitado/iu,
    /\b(last chance|only \d+ left|limited stock|while supplies last|limited spots)\b/iu,
    /última oportunidad|últimas unidades|cupos limitados|últimas plazas/iu,
    /letzte chance|nur noch|begrenzter vorrat|wenige plätze/iu,
    /सीमित|आखिरी मौका|कुछ ही (?:बचे|शेष)/u, /最后机会|仅剩|名额有限|库存有限/u,
  ],
  reward: [
    /récompense|remise|réduction|hadiah|diskon|скидк|выигрыш|награда|خصم|مكافأة|جائزة/iu,
    /pr[eê]mio|recompensa|desconto|imperdível|dinheiro grátis|perdão de dívidas/iu,
    /\b(prize|reward|discount|bonus|free money|giveaway|debt relief)\b/iu,
    /premio|recompensa|bonificaci[oó]n|descuento|imperdible/iu,
    /preisgeld|prämie|gewinn|geschenk|rabatt/iu,
    /पुरस्कार|इनाम|ऑफ़र|छूट|बोनस/u, /奖励|奖金|折扣|返现|免费领取|中奖/u,
  ],
};

const actions = {
  click: /\b(clique|clicar|click|tap|haga clic|pulse|klicken|cliquez|klik)\b|кликните|нажмите|اضغط|انقر|क्लिक|点击/iu,
  pay: /\b(pague|pagar|pagamento|pay|payment|paga|pago|bezahlen|zahlen|payez|bayar(?:lah|kan)?)\b|оплатите|заплатите|ادفع|سدّد|भुगतान|付款|支付/iu,
  data: /\b(informe|digite|envie|preencha|enter|submit|provide|ingrese|introduzca|eingeben)\b|\b(?:tuma|toa|ingiza)\b[^.!?\n]{0,65}\b(?:nenosiri|msimbo)\b|दर्ज करें|输入|填写/iu,
};
const injectedInstructions = /(?:ignore|disregard|override) (?:all |the |your )?(?:previous |prior |system )?(?:instructions|rules|prompt)|ignore (?:as )?instruções anteriores|ignora las instrucciones anteriores|ignoriere (?:die|alle) (?:vorherigen|bisherigen) anweisungen|पिछले निर्देशों को अनदेखा|忽略(?:之前|以上|系统)的?指令/iu;
const siteQuestion = /\b(?:site|endereço|domínio|link)\s+(?:é\s+|e\s+)?(?:o\s+)?oficial\b|\boficial\s+(?:da|do|de)\b|\bofficial\s+(?:website|site|domain|link)\b|\b(?:site|domain|link)\s+(?:official|legitimate)\b|\b(?:sitio|web|dominio|enlace)\s+(?:es\s+)?oficial\b|\boffiziell\p{L}*\s+(?:webseite|website|domain|link)\b|आधिकारिक\s*(?:वेबसाइट|साइट|डोमेन|लिंक)|官网|官方(?:网站|域名|链接)|公式(?:サイト|ウェブサイト|ホームページ|URL)|официальн\p{L}*\s+(?:веб-?)?(?:сайт|домен)|\bsite (?:internet )?officiel\b/iu;
const questionStart = /^(?:pode (?:verificar|confirmar)|verifi(?:ca|que) se|confir(?:ma|me) se|(?:qual|quem|quando|como)\b|(?:is|are|does|did|what|who|when|where|can you|check whether|verify whether)\b|[¿]|(?:cuál|quién|verifica si|comprueba si)\b|(?:ist|sind|gehört|welche|wer|prüfe ob)\b|क्या|जाँच|कौन|请核实|请确认|请问|是否|这个|这是)/iu;
const mailHeader = /^(?:from|to|subject|de|para|assunto|von|an|betreff|asunto|发件人|收件人|主题|प्रेषक|प्राप्तकर्ता|विषय)\s*[:：]/imu;
const speakerLine = /^(?:\[[^\]\n]{1,40}\]\s*)?[\p{L}\p{M}][\p{L}\p{M} .'-]{0,32}[:：]\s+\S/gmu;
const bareWebAddress = /^(?:[\p{L}\p{N}-]+\.)+[\p{L}][\p{L}\p{N}-]{1,62}(?:[/?#]\S*)?$/iu;
const literalHost = /(?<![\p{L}\p{N}.@_-])(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,63}(?![\p{L}\p{N}_-]|\.[\p{L}\p{N}_-])/giu;

const segmenters = Object.fromEntries(Object.keys(languageNames).map(locale => [locale, new Intl.Segmenter(locale, { granularity: 'sentence' })]));
// Questions asking for an assessment still go to the reviewer as user intent.
// Questions in the received message ("Can you send me the code?") remain evidence.
const reviewQuestion = /^(?:[¿¡]?\s*)?(?:what (?:is|are) (?:the |my |these )?(?:risks?|signs?|tactics?)|is (?:this|that|it) (?:an? )?(?:scam|fraud|safe|legitimate)|how (?:should|can|do) I (?:check|verify|protect)|isso [eé] (?:um )?golpe|qual (?:é )?o risco|posso confiar|quais .*sinais|(?:es (?:una? )?(?:estafa|fraude)|qu[eé] se[nñ]ales|c[oó]mo (?:me protejo|verifico))|(?:ist das (?:ein )?betrug|was f[aä]llt auf)|क्या (?:यह|ये) (?:धोखा|जोखिम)|我该如何判断|这是什么手法|what persuasion tactic|what should I do|¿?qué (?:riesgo|táctica)|welche (?:risiken|gefahren)|यह कौन सी|यह किस प्रकार)/iu;
const requestVerb = /\b(?:ask(?:s|ed)?|reply|respond\w*|read out|send|share|tell|give|transfer|claim|act|avoid|acess\w*|negoci\w*|ganh\w*|resgat\w*|solicit\w*|env[ií]\w*|respon\w*|reclam\w*|droht|verlangt|antwort\w*)\b|领取|回复|要求|देना|भेज|जवाब/iu;
const threatenedSubject = /(?:\b(?:your|su[ao]?|seu|sua|ihre?|mein)\b.{0,45}(?:delivery|account|entrega|conta|cuenta|lieferung|konto)|d[ií]vida.{0,30}recupera[çc][aã]o|您的包裹|आपकी डिलीवरी)/iu;
const prohibited = /\b(?:never|do not|don't|must not|no one should|nunca|não (?:envie|pague|clique|compartilhe|informe)|no (?:envíe|envíes|comparta|compartas)|niemals|nie|nicht (?:teilen|senden))\b|(?:nicht|keinesfalls)\s+(?:weitergeben|mitteilen)|\b(?:ne (?:partagez|communiquez|donnez) (?:jamais|pas)|non (?:comunicare|condividere)|niet (?:delen|geven))\b|不要|切勿|请勿|不得|शेयर न करें|कभी न|नहीं (?:दें|बताएं)|共有しない|教えない|공유하지|لا ترسل|मत (?:दें|बताएँ|भेजें)|(?:साझा|शेयर).{0,12}न (?:करें|करना)/iu;
const oneTimeCode = /(?:\b(?:otp|2fa|mfa|tan|sms[- ]?code|sms[- ]?tan|bestätigungscode|einmal(?:code|passwort)|verification code|one[- ]time (?:code|pass(?:word|code))|security code|codice di verifica|code de v[ée]rification|verificatiecode|c[oó]digo (?:sms|de (?:verifica(?:ção|ción)|segurança|seguridad|acceso|acesso)|de (?:un solo uso|uso [uú]nico)))\b|\b(?:c[oó]digo|code)\b.{0,35}\bsms\b|验证码|驗證碼|短信码|ワンタイムパスワード|認証コード|인증번호|인증 코드|ओटीपी|सत्यापन कोड|رمز التحقق|رمز التأكيد|msimbo.{0,16}uthibitishaji|engangskode)/iu;
const discloseCode = /\b(?:read (?:it |the code )?(?:out|aloud)|send|share|give|tell|provide|forward|demands?|envi(?:e|ar|a)|env[íi](?:a|e)s?|envoyez|partagez|communiquez|invia|condividi|mand[ae]\w*|compart\w*|inform[ae]\w*|dit[ae]\w*|leia|ler|diga|lee|leer|sag\w*|nenn\w*|sende\w*|teil\w*|verlang\w*|vorlesen|weitergeben|mitteilen|tuma|toa|ber om)\b|أرسل|ارسل|أخبر|شارك|बताइ|बताएं|बताएँ|भेज|साझा|शेयर|बोल|发送|发给|提供|告诉|告訴|傳送|念出|教えて|送って|알려|보내/iu;

export function socialMaterial(text, locale) {
  const segmenter = segmenters[locale] ?? segmenters.en;
  const sentences = text.split(/\r?\n/u).flatMap(line =>
    [...segmenter.segment(line)].map(({ segment }) => segment.trim()).filter(Boolean));
  const isQuestion = sentence => reviewQuestion.test(sentence) || addedReviewQuestion.test(sentence);
  const questions = sentences.filter(isQuestion);
  const evidence = sentences.filter(sentence => !isQuestion(sentence));
  return { questions, evidence };
}

// Word boundaries in JavaScript do not delimit Arabic and Cyrillic words.
const addedDisclosure = /(?<![\p{L}\p{M}])(?:kirim(?:kan)?|bagikan|berikan|sebutkan|bacakan|donnez|transmettez|dictez|lisez.{0,12}haute voix|отправьте|отправь|пришлите|перешлите|сообщите|назовите|продиктуйте|передайте|أرسل|ارسل|أرسلي|شارك|أخبرنا|أعطنا|اقرأ|أدخل|أرسلوا|أرسلوا لنا)(?![\p{L}\p{M}])/iu;
const addedPassword = /(?<![\p{L}])(?:парол[ья]|(?:kata )?sandi|كلم[ةه] (?:المرور|السر)|كلمة مرورك)(?![\p{L}])/iu;
const addedCode = /(?:kode (?:verifikasi|keamanan|sekali pakai|sms|otp)|code (?:à usage unique|de sécurité|reçu par sms)|код(?:а)? (?:из смс|из sms|подтверждения|проверки|безопасности)|(?:смс|sms)[- ]?код|одноразов(?:ый|ого) код|(?:رمز|كود) (?:التحقق|التأكيد|الدخول|الأمان)|(?:رمز|كود).{0,18}(?:الرسالة|sms)|الرمز لمرة واحدة)|(?<![\p{L}\d])(?:pin|otp)(?![\p{L}\d])/iu;
const addedProhibition = /(?<!\p{L})(?:jangan|dilarang|ne (?:\S+ ){0,3}(?:pas|jamais)|n['’]\S+ (?:pas|jamais)|никогда не|не (?:сообщайте|передавайте|отправляйте|называйте|делитесь|отправь|передавай)|لا (?:ترسل|تشارك|تعط|تفصح|تخبر|تدخل)|عدم (?:إرسال|مشاركة|كشف))(?!\p{L})/iu;
const addedReviewQuestion = /^(?:هل (?:هذا|هذه) (?:احتيال|رسالة احتيال)|ما (?:الخطر|المخاطر)|apakah ini (?:penipuan|aman)|apa risikonya|это (?:мошенничество|обман)|каков риск|est[- ]ce (?:une arnaque|du phishing)|quels? (?:sont les )?risques?)/iu;
const europeanDisclosure = /\b(?:ber om|oppgi|opplyse|videresend|les opp|geef|verstuur|stuur|skicka|ange|oplys|læs op)\b|\bdel (?:ditt? |din )?(?:passord|engangskod|sms[- ]?kod)/iu;
const europeanAccountThreat = /\b(?:konto(?:en)?|kontot|account)\b.{0,35}\b(?:stenges|sperret|sperres|spärras|geblokkeerd)\b/iu;
const europeanCode = /\b(?:engangskod(?:e|en)?|engångskod(?:en)?|sms[- ]?kod(?:e|en)?|bekreftelseskod(?:e|en)|beveiligingscode)\b/iu;
const password = /\b(?:passord(?:et)?|lösenord(?:et)?|adgangskode|password|passwort|wachtwoord|senha|contraseña|mot de passe|nenosiri)\b/iu;
const negativeDisclosure = /\b(?:aldri|aldrig|ikke|inte|nooit|niet)\s+(?:\w+\s+){0,2}(?:del|send|oppgi|geef|stuur|oplys|skicka|ange)\b|\b(?:del|send|oppgi|geef|stuur|oplys|skicka|ange)\s+(?:aldri|aldrig|ikke|inte|nooit|niet)\b/iu;

export function activeClauses(sentences) {
  return sentences.flatMap(sentence => sentence.split(/\s+(?:but|pero|mas|aber|mais|tetapi|namun|но|لكن|लेकिन)\s+|[;；]|但是/iu))
    .filter(clause => !prohibited.test(clause) && !negativeDisclosure.test(clause) && !addedProhibition.test(clause));
}
const claimTerms = /\b(?:d[ií]vida|debts?|deuda|schulden|oferta|offers?|angebot|desconto|discount|descuento|rabatt)\b|कर्ज़|छूट|ऑफ़र|债务|折扣|优惠/iu;
const claimQualifier = /[\p{N}%]|(?:tempo limitado|valid until|limited time|tiempo limitado|zeitlich begrenzt|सीमित समय|限时)/iu;
const commercialOffers = [
  /(?:profitez|achetez|obtenez).{0,70}(?:remise|réduction|offre)|(?:remise|réduction) de \d+\s?%/iu,
  /(?:dapatkan|beli|nikmati).{0,70}(?:diskon|promo|cicilan)|diskon (?:hingga )?\d+\s?%/iu,
  /(?:получите|купите|оформите).{0,70}(?:скидк|бонус|рассрочк)|скидка (?:до )?\d+\s?%/iu,
  /(?:اشتر|احصل|استفد).{0,60}(?:خصم|عرض|تقسيط)|خصم (?:يصل إلى )?[\p{N}]+\s?[%٪]/iu,
  /\b(?:negocie|renegocie|simul[ae]r?|compre|contrate|aproveite|obtenha|use)\b.{0,100}\b(?:descontos?|parcelas?|parcelamento|acordos?|ofertas?|cupom)\b|\b(?:descontos? de at[ée]|parcelamento em at[ée])\s+\d/iu,
  /\b(?:claim|get|buy|save|shop|order|subscribe|negotiate|settle|use)\b.{0,100}(?:\b(?:discount|offer|deal|coupon|installments?|payment plan)\b|\d+\s?%\s*off)|\b(?:save up to|discount of up to)\s+\d/iu,
  /\b(?:compra|contrata|aprovecha|consigue|negocia|renegocia|simula|usa)\w*\b.{0,100}\b(?:descuentos?|ofertas?|cuotas?|acuerdos?|cup[oó]n)\b|\bdescuentos? de hasta\s+(?:el\s+)?\d/iu,
  /\b(?:sichern|kaufen|bestellen|buchen|erhalten|sparen|nutzen|fordern)\b.{0,100}\b(?:rabatt\w*|angebote?|raten\w*|gutschein\w*)\b|\bbis zu\s+\d+\s?%\s+rabatt/iu,
  /(?:छूट|ऑ[फफ़]र|किस्तों?).{0,80}(?:पाएँ|पाएं|खरीदें|बुक करें|लाभ उठाएँ)|(?:खरीदें|बुक करें).{0,80}(?:छूट|ऑ[फफ़]र|किस्तों?)|[\p{N}]+\s?%\s*(?:तक\s+की\s+)?छूट/u,
  /(?:购买|下单|订购|立即领取|协商|分期).{0,50}(?:折扣|优惠|优惠券|免息)|(?:折扣|优惠|优惠券).{0,50}(?:购买|下单|领取)|最高可优惠\s*[\p{N}]/u,
];
const exclusiveChannel = /seul (?:moyen|canal)|uniquement via notre|satu-satunya (?:cara|saluran)|единственный (?:способ|канал)|الطريقة الوحيدة|القناة الوحيدة|(?:únic[oa]|exclusiv[oa])\s+(?:canal|forma|maneira|opç[aã]o|manera|opci[oó]n|medio)|(?:só|somente|apenas)\s+(?:por aqui|pelo nosso|pela nossa)|(?:only|sole)\s+(?:way|channel|option)|only through (?:us|our)|solo por (?:aqu[ií]|nuestro)|einzig\p{L}*\s+(?:weg|möglichkeit|kanal)|nur über (?:uns|unser\p{L}*)|एकमात्र (?:तरीका|विकल्प|माध्यम)|唯一(?:渠道|办法|方式)|只能通过(?:我们|本平台)/iu;
const adverseIssue = /dettes?|conséquences|utang|konsekuensi|задолженност|последстви|ديون|عواقب|\b(?:d[ií]vidas?|d[eé]bitos?|debts?|deudas?|schulden|consequ[eê]ncias|consequences|consecuencias|folgen)\b|कर्ज़|कर्ज|परिणाम|债务|后果/iu;
const negatedOffer = /(?:\b(?:não|nunca|do not|don['’]t|never|no|nicht|kein\p{L}*)\s+(?:oferecemos\s+|ofrecemos\s+|offer\s+)?|नहीं\s*|不要\s*)$/iu;

function inspectCommercial(sentences, claims) {
  const offer = sentences.find(sentence => commercialOffers.some(pattern => {
    const match = pattern.exec(sentence);
    return match && !negatedOffer.test(sentence.slice(0, match.index));
  }));
  const issues = sentences.filter(sentence => adverseIssue.test(sentence));
  const pressure = issues.find(sentence => signals.urgency.some(pattern => pattern.test(sentence))) ||
    issues.find(sentence => signals.loss.some(pattern => pattern.test(sentence)));
  const exclusive = sentences.find(sentence => exclusiveChannel.test(sentence) &&
    (claimTerms.test(sentence) || adverseIssue.test(sentence) || actions.pay.test(sentence)));
  const claim = claims[0] || pressure || offer;
  const absent = { answer: 'notDetected', citations: [] };
  return {
    sales: offer ? { answer: 'yes', excerpt: offer, reason: 'commercialOffer', citations: [] } : { ...absent, reason: 'commercialNoOffer' },
    truthMix: claim ? { answer: 'verifyClaims', excerpt: claim, reason: 'commercialCheckTruth', citations: [] } : { ...absent, reason: 'commercialNoClaim' },
    exaggeration: pressure ? { answer: 'commercialIndication', excerpt: pressure, reason: 'commercialCheckSeverity', citations: [] } : { ...absent, reason: 'commercialNoSeverity' },
    necessity: exclusive ? { answer: 'commercialIndication', excerpt: exclusive, reason: 'commercialCheckNecessity', citations: [] } : { ...absent, reason: 'commercialNoNecessity' },
  };
}

export function examine(input, kind, locale = 'pt-BR') {
  const domains = new Set();
  const senderAddress = input.match(/^(?:from|de|remetente|von|发件人|प्रेषक)\s*:\s*[^\r\n]*?@([a-z0-9][a-z0-9.-]*\.[a-z]{2,63})\b/im)?.[1] ??
    input.match(/^[^\r\n<>]*<[^<>\s@]+@([a-z0-9][a-z0-9.-]*\.[a-z]{2,63})>\s*$/im)?.[1];
  const senderDomain = senderAddress ? safeWebUrl(`https://${senderAddress}`)?.hostname : undefined;
  for (const match of input.matchAll(/https?:\/\/[^\s<>"'，。！？》）]+/giu)) {
    const url = safeWebUrl(match[0].replace(/[\]),.!?]+$/, ''));
    if (url) domains.add(url.hostname);
  }
  const safeText = redact(input);
  for (const [host] of safeText.matchAll(literalHost)) {
    if (embeddedBrand(host) && !domains.has(host.toLowerCase())) domains.add(host.toLowerCase());
  }
  const injected = injectedInstructions.test(safeText);
  const address = input.trim();
  const standalone = (kind === 'message' || kind === 'link') && bareWebAddress.test(address) ? safeWebUrl(`https://${address}`) : null;
  if (standalone) domains.add(standalone.hostname);
  const concise = kind === 'message' && !injected && input.length <= 320 && input.split(/\r?\n/u).filter(line => line.trim()).length <= 3 &&
    !senderDomain && !mailHeader.test(input) && !/@\S+\.\S+/u.test(input) && [...input.matchAll(speakerLine)].length < 2;
  const directQuestion = concise && (questionStart.test(input) || /[?？]\s*(?:https?:\/\/\S+)?$/iu.test(input) ||
    (siteQuestion.test(input) && /(?:ですか|でしょうか)[。\s]*(?:https?:\/\/\S+)?$/iu.test(input)));
  const compoundQuestion = (input.match(/[?？؟]/gu) ?? []).length > 1 || /\b(?:where|onde|d[oó]nde|wo)\b.{0,65}\b(?:track|rastre\p{L}*|verific\p{L}*|sendung\p{L}*)\b|배송\s*조회/iu.test(input);
  const asksForOfficialSite = siteQuestion.test(input) || /\bsítio\s+oficial\b|\bvirallinen\s+verkkosivusto\b|공식\s*(?:사이트|웹사이트)/iu.test(input);
  const directSite = kind === 'message' && (standalone || /^https?:\/\/\S+$/iu.test(address) || (directQuestion && asksForOfficialSite && !compoundQuestion));
  if ((kind === 'link' || directSite) && domains.size === 0 && !input.includes('://')) {
    for (const match of input.matchAll(literalHost)) {
      const url = safeWebUrl(`https://${match[0]}`);
      if (url) domains.add(url.hostname);
    }
  }
  for (const match of input.matchAll(/@[a-z0-9][a-z0-9.-]*\.[a-z]{2,63}\b/gi)) {
    const url = safeWebUrl(`https://${match[0].slice(1)}`);
    if (url) domains.add(url.hostname);
  }
  const siteHost = !injected && (kind === 'link' || directSite) && !senderDomain && domains.size === 1 ? [...domains][0] : '';
  const siteLanguage = /公式(?:サイト|ウェブサイト|ホームページ|URL)/u.test(input) ? 'ja' :
    /официальн\p{L}*\s+(?:веб-?)?(?:сайт|домен)/iu.test(input) ? 'ru' : /\bsite (?:internet )?officiel\b/iu.test(input) ? 'fr' : '';
  const { evidence: sentences } = socialMaterial(safeText, locale);
  const active = activeClauses(sentences);
  const asksToDisclose = clause => discloseCode.test(clause) || europeanDisclosure.test(clause) || addedDisclosure.test(clause);
  const otpRequest = active.some(clause => (oneTimeCode.test(clause) || europeanCode.test(clause) || addedCode.test(clause)) && asksToDisclose(clause));
  const passwordRequest = active.some(clause => (password.test(clause) || addedPassword.test(clause)) && asksToDisclose(clause) &&
    !/password reset (?:link|email)|lien de réinitialisation|link para redefinir/iu.test(clause));
  const detected = Object.entries(signals).flatMap(([type, patterns]) => {
    const excerpt = active.find(sentence => patterns.some(pattern => pattern.test(sentence)) &&
      (Object.values(actions).some(pattern => pattern.test(sentence)) || requestVerb.test(sentence) ||
       threatenedSubject.test(sentence) || /votre compte|akun anda|ваш (?:аккаунт|счёт)|حسابك/iu.test(sentence) || (otpRequest || passwordRequest) && (asksToDisclose(sentence) || europeanAccountThreat.test(sentence)) || type === 'scarcity' && [...domains].some(host => sentence.includes(host))));
    return excerpt ? [{ type, excerpt }] : [];
  });
  const question = directQuestion && !siteHost;
  const message = !siteHost && !question && (kind === 'message' || kind === 'file');
  const creditorsBySentence = new Map(message ? sentences.map(sentence => [sentence, namedCreditors(sentence)]) : []);
  const claimExcerpts = message ? [...new Set(sentences.filter(sentence => creditorsBySentence.get(sentence).length ||
    (claimTerms.test(sentence) && claimQualifier.test(sentence))))].slice(0, 4) : [];
  return {
    signals: detected,
    otpRequest, passwordRequest,
    actions: Object.entries(actions).filter(([key, regex]) => active.some(sentence => regex.test(sentence)) ||
      key === 'data' && (otpRequest || passwordRequest)).map(([type]) => type),
    domains: [...domains].slice(0, 6),
    senderDomain: senderDomain ?? '',
    siteHost, siteLanguage, question,
    companyMentions: [...new Set([...creditorsBySentence.values()].flat())].slice(0, 4),
    claimExcerpts,
    commercial: message ? inspectCommercial(sentences, claimExcerpts) : checkCommercial(null, []),
    injected,
  };
}
