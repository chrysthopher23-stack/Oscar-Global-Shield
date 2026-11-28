const keys = [
  'slogan','headline','verify','heroLineOne','heroLineTwo','agent','home','history','integrations','help','simple','detailed','toSimple','toDetailed','language',
  'newCase','message','link','company','file','content','subject','subjectHint','market','anyMarket','consent','fileHint','attachFile',
  'result','emptyTitle','emptyText','showReport','case','progress','stop','timeline','sources','export','findings','signals','relationships',
  'running','completed','cancelled','failed','pressure','inconclusive','safeActions','guidance','noSignals','noSources','noFindings','noDomains','noCases',
  'observed','candidate','unconfirmed','confirmed','contradicted','omitted','loss','urgency','scarcity','reward','click','pay','data','requestedActions',
  'started','crosscheck','request','response','quota','localOnly','noSubject','configured','free','unconfigured','connectionOnly','invalid','capacity','server','fileError',
  'openCase','evidenceCount','original','otherLanguage','sourceLimit','integrationInfo','helpText','helpSafety','tokensIn','tokensOut','cost','credits','remaining',
];

const rows = {
  'pt-BR': `Antes de confiar, verifique.|Antes de confiar,|verifique.|Investigue mensagens, links, empresas e|cobranças antes de tomar uma decisão.|Agente de investigação|Início|Histórico|Integrações|Ajuda|Modo simplificado|Modo detalhado|Modo simplificado|Modo detalhado|Idioma
  Nova investigação|Mensagem / E-mail|Link|Empresa|Arquivo|Cole uma mensagem ou link, ou escreva sua pergunta.|Nome público para pesquisa|Ex. marca ou órgão citado|País ou região|Qualquer região|Autorizar consulta a serviços externos. Use só conteúdo que você pode compartilhar.|Formatos aceitos (.txt, .eml, .md, .csv, .json)|Anexar arquivo
  Resultado da análise|O que você quer verificar?|Envie o conteúdo para a Soteria identificar sinais de pressão e procurar evidências.|Ver relatório detalhado|Investigação|Progresso da investigação|Parar investigação|Linha do tempo|Fontes consultadas|Baixar auditoria|Verificação factual|Engenharia social|Vínculos e identidade
  Em andamento|Concluída|Interrompida|Falhou|Sinais de pressão na mensagem|Verificação inconclusiva|O que fazer agora?|Consulte o canal oficial por um endereço conhecido antes de informar dados, pagar ou seguir instruções da mensagem.|Nenhum dos gatilhos previstos foi detectado. A mensagem ainda pode exigir verificação.|Nenhuma fonte externa disponível nesta investigação.|Nenhuma conclusão factual validada. Consulte as fontes e mantenha a dúvida onde faltam evidências.|Nenhum vínculo verificável disponível.|Nenhuma investigação nesta sessão.
  Domínio observado no conteúdo|Empresa candidata|Não confirmado|Confirmado nas fontes consultadas|Contrariado pelas fontes|Contexto omitido|Medo de perda|Urgência|Escassez|Recompensa|Clicar|Pagar|Fornecer dados|Ações solicitadas na mensagem
  Investigação iniciada|Verificação das evidências|Consulta enviada|Resposta recebida|Aguardando cota|Análise local|Informe um nome público para ajudar na busca|Configurado|Consulta pública|Sem credencial|Conexão apenas|Verifique o conteúdo e tente novamente.|O limite de investigações foi atingido. Aguarde um instante.|Algo impediu a operação. Tente novamente.|Use um arquivo de texto de até 10.000 caracteres.
  Abrir caso|Fontes encontradas|Trecho original|A análise textual foi gerada no idioma original desta investigação. As evidências seguem disponíveis.|Resultados de busca exigem revisão antes de confirmar uma afirmação.|O painel mostra a configuração do servidor. A linha do tempo registra as conexões que responderam durante cada caso.|Informe o conteúdo e, se quiser pesquisar fontes externas, habilite a consulta e indique um nome público ou domínio.|Sinais de pressão e a existência de uma empresa servem como evidências distintas. A identidade do remetente depende de verificação própria.|Tokens de entrada|Tokens de saída|Custo informado|Créditos|Cota restante`,
  en: `Before you trust, verify.|Before you trust,|verify.|Investigate messages, links, companies|and payment requests before making a decision.|Investigation agent|Home|History|Integrations|Help|Simple mode|Detailed mode|Simple mode|Detailed mode|Language
  New investigation|Message / Email|Link|Company|File|Paste a message or link, or enter your question.|Public name for research|E.g. the brand or agency named|Country or region|Any region|Allow external lookup. Only include material you can share.|Supported formats (.txt, .eml, .md, .csv, .json)|Attach a file
  Analysis result|What would you like to verify?|Send the content so Soteria can identify pressure tactics and look for evidence.|View detailed report|Investigation|Investigation progress|Stop investigation|Timeline|Sources consulted|Download audit|Fact check|Social engineering|Identity and connections
  In progress|Complete|Stopped|Failed|Pressure tactics detected|Verification inconclusive|What should I do now?|Use a known official address before sharing data, paying or following instructions in the message.|None of the supported tactics were detected. The message may still need verification.|No external sources are available for this investigation.|No factual conclusion was validated. Review the sources and treat unsupported claims as uncertain.|No verifiable connections available.|No investigations in this session.
  Domain found in input|Possible company match|Unconfirmed|Supported by consulted sources|Contradicted by sources|Missing context|Fear of loss|Urgency|Scarcity|Reward|Click|Pay|Share data|Requested actions
  Investigation started|Checking evidence|Request sent|Response received|Waiting for quota|Local analysis|Add a public name to help the search|Configured|Public lookup|Credentials missing|Connection only|Check your input and try again.|The investigation limit was reached. Wait a moment.|Something blocked the operation. Try again.|Use a text file of up to 10,000 characters.
  Open case|Sources found|Original excerpt|The written analysis was generated in the original language for this case. The evidence is still available.|Search results need review before a claim can be confirmed.|This panel shows server configuration. The timeline records providers that replied during each case.|Enter the content. To search externally, enable lookup and provide a public name or domain.|Pressure tactics and company existence are distinct evidence. Sender identity requires its own verification.|Input tokens|Output tokens|Reported cost|Credits|Remaining quota`,
  es: `Antes de confiar, verifica.|Antes de confiar,|verifica.|Investiga mensajes, enlaces, empresas|y cobros antes de decidir.|Agente de investigación|Inicio|Historial|Integraciones|Ayuda|Modo sencillo|Modo detallado|Modo sencillo|Modo detallado|Idioma
  Nueva investigación|Mensaje / Correo|Enlace|Empresa|Archivo|Pega un mensaje o enlace, o escribe tu pregunta.|Nombre público para la búsqueda|P. ej., la marca u organismo citado|País o región|Cualquier región|Permitir consultas externas. Incluye solo contenido que puedas compartir.|Formatos admitidos (.txt, .eml, .md, .csv, .json)|Adjuntar archivo
  Resultado del análisis|¿Qué quieres verificar?|Envía el contenido para que Soteria identifique señales de presión y busque pruebas.|Ver informe detallado|Investigación|Progreso de la investigación|Detener investigación|Cronología|Fuentes consultadas|Descargar auditoría|Verificación de hechos|Ingeniería social|Identidad y relaciones
  En curso|Completada|Detenida|Fallida|Señales de presión detectadas|Verificación no concluyente|¿Qué hago ahora?|Consulta la dirección oficial que ya conoces antes de dar datos, pagar o seguir instrucciones.|No se detectaron las tácticas previstas. El mensaje aún puede requerir verificación.|No hay fuentes externas disponibles para este caso.|No se validó ninguna conclusión factual. Revisa las fuentes y mantén la duda cuando falten pruebas.|No se dispone de relaciones verificables.|No hay investigaciones en esta sesión.
  Dominio detectado en el contenido|Posible empresa|Sin confirmar|Respaldado por las fuentes consultadas|Contradicho por las fuentes|Contexto omitido|Miedo a perder algo|Urgencia|Escasez|Recompensa|Hacer clic|Pagar|Dar datos|Acciones solicitadas
  Investigación iniciada|Verificando las pruebas|Consulta enviada|Respuesta recibida|Esperando cuota|Análisis local|Indica un nombre público para facilitar la búsqueda|Configurado|Consulta pública|Faltan credenciales|Solo conexión|Revisa el contenido e inténtalo de nuevo.|Se alcanzó el límite de investigaciones. Espera un momento.|Algo impidió la operación. Inténtalo de nuevo.|Usa un archivo de texto de hasta 10.000 caracteres.
  Abrir caso|Fuentes encontradas|Extracto original|El análisis escrito se generó en el idioma original del caso. Las pruebas siguen disponibles.|Revisa los resultados antes de confirmar una afirmación.|Este panel muestra la configuración del servidor. La cronología registra los proveedores que respondieron en cada caso.|Introduce el contenido. Para buscar fuentes externas, autoriza la consulta e indica un nombre público o un dominio.|La presión y la existencia de la empresa son indicios distintos. La identidad del remitente debe comprobarse por separado.|Tokens de entrada|Tokens de salida|Costo informado|Créditos|Cuota restante`,
  de: `Erst prüfen, dann vertrauen.|Erst prüfen,|dann vertrauen.|Prüfe Nachrichten, Links, Unternehmen|und Zahlungsaufforderungen vor deiner Entscheidung.|Ermittlungsassistentin|Start|Verlauf|Integrationen|Hilfe|Einfacher Modus|Detailansicht|Einfacher Modus|Detailansicht|Sprache
  Neue Untersuchung|Nachricht / E-Mail|Link|Unternehmen|Datei|Füge eine Nachricht oder einen Link ein oder gib deine Frage ein.|Öffentlicher Name für die Recherche|Z. B. genannte Marke oder Behörde|Land oder Region|Alle Regionen|Externe Abfragen erlauben. Gib nur Inhalte ein, die du teilen darfst.|Unterstützte Formate (.txt, .eml, .md, .csv, .json)|Datei anhängen
  Prüfergebnis|Was möchtest du prüfen?|Sende den Inhalt, damit Soteria Druckmittel erkennt und nach Belegen sucht.|Detailbericht ansehen|Untersuchung|Untersuchungsfortschritt|Untersuchung stoppen|Zeitverlauf|Geprüfte Quellen|Prüfprotokoll laden|Faktenprüfung|Social Engineering|Identität und Verbindungen
  Läuft|Abgeschlossen|Angehalten|Fehlgeschlagen|Druckmittel erkannt|Prüfung ohne eindeutiges Ergebnis|Was kann ich jetzt tun?|Nutze eine bekannte offizielle Adresse, bevor du Daten teilst, zahlst oder Anweisungen befolgst.|Keine der unterstützten Taktiken erkannt. Die Nachricht kann trotzdem eine Prüfung erfordern.|Für diese Untersuchung liegen keine externen Quellen vor.|Keine Tatsachenfeststellung belegt. Prüfe die Quellen und behandle unbelegte Aussagen als unsicher.|Keine überprüfbaren Verbindungen verfügbar.|Keine Untersuchungen in dieser Sitzung.
  Im Inhalt erkannte Domain|Möglicher Unternehmenstreffer|Unbestätigt|Durch geprüfte Quellen gestützt|Von Quellen widerlegt|Fehlender Kontext|Verlustangst|Zeitdruck|Knappheit|Belohnung|Klicken|Zahlen|Daten angeben|Geforderte Handlungen
  Untersuchung gestartet|Belege werden geprüft|Anfrage gesendet|Antwort erhalten|Warten auf Kontingent|Lokale Analyse|Öffentlichen Namen für die Suche angeben|Konfiguriert|Öffentliche Abfrage|Zugangsdaten fehlen|Nur Verbindung|Prüfe die Eingabe und versuche es erneut.|Das Untersuchungslimit ist erreicht. Bitte kurz warten.|Ein Problem hat den Vorgang verhindert. Versuche es erneut.|Verwende eine Textdatei mit bis zu 10.000 Zeichen.
  Fall öffnen|Gefundene Quellen|Originalauszug|Die Textanalyse wurde in der ursprünglichen Sprache des Falls erstellt. Die Belege bleiben verfügbar.|Suchtreffer müssen vor der Bestätigung einer Aussage überprüft werden.|Diese Ansicht zeigt die Serverkonfiguration. Im Zeitverlauf stehen die Anbieter, die während des Falls geantwortet haben.|Gib den Inhalt ein. Erlaube für die externe Suche eine Abfrage und gib einen öffentlichen Namen oder eine Domain ein.|Druckmittel und die Existenz eines Unternehmens sind unterschiedliche Indizien. Die Absenderidentität muss separat geprüft werden.|Eingabetokens|Ausgabetokens|Gemeldete Kosten|Guthaben|Verbleibendes Kontingent`,
  hi: `भरोसा करने से पहले जाँचें।|भरोसा करने से पहले|जाँचें।|निर्णय लेने से पहले संदेशों, लिंक, कंपनियों|और भुगतान अनुरोधों की जाँच करें।|जाँच एजेंट|मुखपृष्ठ|इतिहास|एकीकरण|सहायता|सरल मोड|विस्तृत मोड|सरल मोड|विस्तृत मोड|भाषा
  नई जाँच|संदेश / ईमेल|लिंक|कंपनी|फ़ाइल|संदेश या लिंक पेस्ट करें, या अपना सवाल लिखें।|खोज के लिए सार्वजनिक नाम|जैसे उल्लिखित ब्रांड या संस्था|देश या क्षेत्र|कोई भी क्षेत्र|बाहरी खोज की अनुमति दें। केवल साझा करने योग्य सामग्री दें।|समर्थित फ़ॉर्मैट (.txt, .eml, .md, .csv, .json)|फ़ाइल संलग्न करें
  विश्लेषण का परिणाम|आप क्या जाँचना चाहते हैं?|सामग्री भेजें ताकि Soteria दबाव के संकेत और सबूत खोज सके।|विस्तृत रिपोर्ट देखें|जाँच|जाँच की प्रगति|जाँच रोकें|समयरेखा|देखे गए स्रोत|ऑडिट डाउनलोड करें|तथ्य जाँच|सोशल इंजीनियरिंग|पहचान और संबंध
  जारी है|पूरी हुई|रोक दी गई|विफल|दबाव के संकेत मिले|जाँच अनिर्णायक|अब क्या करें?|जानकारी देने, भुगतान करने या निर्देश मानने से पहले किसी ज्ञात आधिकारिक पते से पुष्टि करें।|पहचानी जाने वाली कोई चाल नहीं मिली। संदेश की जाँच फिर भी ज़रूरी हो सकती है।|इस जाँच के लिए कोई बाहरी स्रोत उपलब्ध नहीं है।|कोई तथ्यात्मक निष्कर्ष प्रमाणित नहीं हुआ। स्रोतों की समीक्षा करें और अप्रमाणित दावों को अनिश्चित मानें।|कोई सत्यापन योग्य संबंध उपलब्ध नहीं है।|इस सत्र में कोई जाँच नहीं है।
  सामग्री में मिला डोमेन|संभावित कंपनी|अपुष्ट|देखे गए स्रोतों से पुष्ट|स्रोतों से खंडित|छूटा हुआ संदर्भ|खोने का डर|जल्दबाज़ी|कमी|इनाम|क्लिक करना|भुगतान करना|डेटा देना|माँगी गई कार्रवाइयाँ
  जाँच शुरू हुई|सबूतों की जाँच|अनुरोध भेजा गया|उत्तर मिला|कोटे की प्रतीक्षा|स्थानीय विश्लेषण|खोज में मदद के लिए सार्वजनिक नाम दें|कॉन्फ़िगर किया गया|सार्वजनिक खोज|प्रमाण-पत्र उपलब्ध नहीं|केवल कनेक्शन|सामग्री जाँचें और फिर प्रयास करें।|जाँच की सीमा पूरी हो गई है। कुछ देर रुकें।|कार्रवाई नहीं हो सकी। फिर प्रयास करें।|10,000 वर्णों तक की टेक्स्ट फ़ाइल इस्तेमाल करें।
  मामला खोलें|मिले स्रोत|मूल अंश|लिखित विश्लेषण इस मामले की मूल भाषा में बनाया गया है। सबूत उपलब्ध हैं।|दावे की पुष्टि से पहले खोज परिणामों की समीक्षा करें।|यह पैनल सर्वर का कॉन्फ़िगरेशन दिखाता है। समयरेखा में प्रत्येक मामले में उत्तर देने वाली सेवाएँ हैं।|सामग्री डालें। बाहरी खोज के लिए अनुमति दें और सार्वजनिक नाम या डोमेन लिखें।|दबाव की चालें और कंपनी का अस्तित्व अलग संकेत हैं। प्रेषक की पहचान की स्वतंत्र जाँच करें।|इनपुट टोकन|आउटपुट टोकन|बताई गई लागत|क्रेडिट|शेष कोटा`,
  'zh-CN': `先核实，再信任。|先核实，|再信任。|在作出决定前，|核查消息、链接、企业和付款要求。|调查助手|首页|历史记录|集成服务|帮助|简洁模式|详细模式|简洁模式|详细模式|语言
  新建调查|消息 / 邮件|链接|企业|文件|粘贴消息或链接，或输入您的问题。|用于搜索的公开名称|例如提到的品牌或机构|国家或地区|不限地区|允许查询外部服务。仅提交可以分享的内容。|支持的格式（.txt、.eml、.md、.csv、.json）|添加附件
  分析结果|您想核查什么？|提交内容，让 Soteria 识别施压手段并查找证据。|查看详细报告|调查|调查进度|停止调查|时间线|已查阅的来源|下载审计记录|事实核查|社会工程|身份与关联
  进行中|已完成|已停止|失败|发现施压线索|核查尚无定论|现在怎么办？|提供数据、付款或按消息中的指示操作前，请通过已知的官方地址核实。|未发现受支持的施压手段，仍可能需要核查该消息。|本次调查没有可用的外部来源。|事实结论尚未得到验证。请查看来源，并对缺乏证据的说法保持疑问。|暂时没有可核实的关联。|本次会话没有调查记录。
  内容中发现的域名|可能匹配的企业|未确认|有已查阅来源支持|与来源矛盾|缺少背景|损失恐惧|紧迫感|稀缺性|奖励|点击|付款|提供数据|消息要求的操作
  调查已开始|核查证据|已发送请求|已收到响应|等待配额|本地分析|输入公开名称以帮助搜索|已配置|公开查询|缺少凭据|仅连接检查|请检查内容后重试。|已达到调查上限，请稍候。|操作受到阻碍，请重试。|请使用不超过 10000 字符的文本文件。
  打开案件|找到的来源|原文摘录|文字分析以本案原语言生成。证据仍可查看。|确认说法前，请复核搜索结果。|此面板显示服务器配置。时间线记录每个案件中已响应的服务。|输入内容。如需外部搜索，请允许查询并提供公开名称或域名。|施压手段和企业存在是不同的线索，发件人身份需要单独验证。|输入令牌|输出令牌|报告费用|额度|剩余配额`,
};

export const dictionaries = Object.fromEntries(Object.entries(rows).map(([locale, values]) => {
  const entries = values.trim().split(/\n\s*/).flatMap(row => row.split('|'));
  if (entries.length !== keys.length) throw new Error(`Missing localization keys for ${locale}`);
  return [locale, Object.fromEntries(keys.map((key, index) => [key, entries[index]]))];
}));

const additional = {
  'pt-BR': ['Instrução embutida isolada', 'Traduzir conclusões', 'Traduzindo conclusões', 'A tradução está indisponível agora.', 'Tokens de raciocínio', 'Ativar modo claro', 'Ativar modo escuro'],
  en: ['Embedded instruction isolated', 'Translate findings', 'Translating findings', 'Translation is unavailable right now.', 'Reasoning tokens', 'Switch to light mode', 'Switch to dark mode'],
  es: ['Instrucción incrustada aislada', 'Traducir conclusiones', 'Traduciendo conclusiones', 'La traducción no está disponible ahora.', 'Tokens de razonamiento', 'Activar modo claro', 'Activar modo oscuro'],
  de: ['Eingebettete Anweisung isoliert', 'Ergebnisse übersetzen', 'Ergebnisse werden übersetzt', 'Die Übersetzung ist derzeit nicht verfügbar.', 'Denktokens', 'Hellen Modus aktivieren', 'Dunklen Modus aktivieren'],
  hi: ['छिपे निर्देश को अलग किया गया', 'निष्कर्षों का अनुवाद करें', 'निष्कर्षों का अनुवाद हो रहा है', 'अनुवाद अभी उपलब्ध नहीं है।', 'तर्क टोकन', 'हल्का मोड चालू करें', 'गहरा मोड चालू करें'],
  'zh-CN': ['已隔离嵌入的指令', '翻译结论', '正在翻译结论', '暂时无法翻译。', '推理令牌', '切换到浅色模式', '切换到深色模式'],
};
for (const [locale, entries] of Object.entries(additional)) {
  const fields = ['injection', 'translate', 'translating', 'translateFail', 'thinkingTokens', 'useLight', 'useDark'];
  if (entries.length !== fields.length) throw new Error(`Missing localization keys for ${locale}`);
  for (const [index, key] of fields.entries()) dictionaries[locale][key] = entries[index];
}

const commercialLabels = {
  'pt-BR': ['Transparência comercial', 'Há uma abordagem comercial?', 'A mensagem mistura fatos com informações enganosas ou incompletas?', 'Aumenta a gravidade de um problema real?', 'Apresenta uma solução como necessária sem demonstrar isso?', 'Sim', 'Não', 'Evidência insuficiente'],
  en: ['Commercial transparency', 'Is there a sales pitch?', 'Does the message mix facts with misleading or incomplete statements?', 'Does it exaggerate a real problem?', 'Does it present a solution as necessary without proof?', 'Yes', 'No', 'Insufficient evidence'],
  es: ['Transparencia comercial', '¿Hay una oferta comercial?', '¿Mezcla hechos con datos engañosos o incompletos?', '¿Exagera un problema real?', '¿Presenta una solución como necesaria sin demostrarlo?', 'Sí', 'No', 'Pruebas insuficientes'],
  de: ['Kommerzielle Transparenz', 'Liegt ein Verkaufsangebot vor?', 'Mischt die Nachricht Fakten mit irreführenden oder unvollständigen Angaben?', 'Übertreibt sie ein tatsächliches Problem?', 'Stellt sie eine Lösung ohne Beleg als notwendig dar?', 'Ja', 'Nein', 'Unzureichende Belege'],
  hi: ['व्यावसायिक पारदर्शिता', 'क्या यह बिक्री का प्रस्ताव है?', 'क्या संदेश तथ्यों के साथ भ्रामक या अधूरी जानकारी मिलाता है?', 'क्या यह किसी वास्तविक समस्या को बढ़ा-चढ़ाकर बताता है?', 'क्या यह बिना प्रमाण के किसी समाधान को आवश्यक बताता है?', 'हाँ', 'नहीं', 'अपर्याप्त सबूत'],
  'zh-CN': ['商业透明度', '是否含有推销内容？', '是否将事实与误导性或不完整的说法混在一起？', '是否夸大了真实的问题？', '是否在缺乏证据的情况下将解决方案说成必要？', '是', '否', '证据不足'],
};
for (const [locale, values] of Object.entries(commercialLabels)) {
  const fields = ['commercial', 'sales', 'truthMix', 'exaggeration', 'necessity', 'yes', 'no', 'unknown'];
  if (values.length !== fields.length) throw new Error(`Missing localization keys for ${locale}`);
  for (const [index, key] of fields.entries()) dictionaries[locale][key] = values[index];
}

const commercialEvidenceFields = ['notDetected', 'verifyClaims', 'commercialIndication', 'commercialOffer', 'commercialNoOffer', 'commercialCheckTruth',
  'commercialNoClaim', 'commercialCheckSeverity', 'commercialNoSeverity', 'commercialCheckNecessity', 'commercialNoNecessity', 'commercialCompared'];
const commercialEvidenceLabels = {
  'pt-BR': `Não identificado no texto|Requer verificação externa|Há indício|A mensagem apresenta um convite comercial ou condições de uma oferta.|A análise local não encontrou uma proposta comercial explícita.
  A afirmação destacada precisa ser comparada com fontes para verificar quais fatos têm respaldo e quais condições podem estar faltando.|A análise local não encontrou uma afirmação comercial específica para comparar.
  A mensagem associa o problema a urgência ou consequências. Para avaliar exagero, é preciso verificar a situação e os prazos reais.|A análise local não encontrou linguagem que associe o problema a urgência ou consequências.
  A mensagem sugere um caminho exclusivo. A necessidade desse canal precisa ser verificada.|A análise local não encontrou uma indicação explícita de que o serviço ou canal seja obrigatório.|Conclusão baseada no trecho da mensagem e nas fontes citadas.`,
  en: `Not detected in the text|External verification needed|Potential sign|The message contains a commercial invitation or offer terms.|The local analysis found no explicit sales proposal.
  Compare the quoted claim with sources to see which facts are supported and which conditions may be missing.|The local analysis found no specific commercial claim to compare.
  The message links the issue to urgency or consequences. Check the actual situation and deadlines to assess exaggeration.|The local analysis found no wording linking the issue to urgency or consequences.
  The message suggests an exclusive route. Verify whether this channel is required.|The local analysis found no explicit claim that the service or channel is required.|Conclusion based on the quoted message and cited sources.`,
  es: `No detectado en el texto|Requiere verificación externa|Hay un indicio|El mensaje contiene una invitación comercial o condiciones de una oferta.|El análisis local no encontró una propuesta comercial explícita.
  Compara la afirmación citada con fuentes para comprobar los hechos y detectar condiciones omitidas.|El análisis local no encontró ninguna afirmación comercial concreta que comparar.
  El mensaje vincula el problema con urgencia o consecuencias. Para evaluar si exagera, verifica la situación y los plazos reales.|El análisis local no encontró lenguaje que vincule el problema con urgencia o consecuencias.
  El mensaje sugiere una vía exclusiva. Hay que verificar si ese canal es obligatorio.|El análisis local no encontró ninguna afirmación explícita de que el servicio o canal sea obligatorio.|Conclusión basada en el fragmento del mensaje y las fuentes citadas.`,
  de: `Im Text nicht erkannt|Externe Prüfung erforderlich|Möglicher Hinweis|Die Nachricht enthält eine geschäftliche Aufforderung oder Angebotsbedingungen.|Die lokale Analyse fand kein ausdrückliches Verkaufsangebot.
  Gleiche die zitierte Behauptung mit Quellen ab, um belegte Fakten und mögliche fehlende Bedingungen zu erkennen.|Die lokale Analyse fand keine konkrete geschäftliche Behauptung zum Abgleichen.
  Die Nachricht verbindet das Problem mit Dringlichkeit oder Folgen. Prüfe die tatsächliche Lage und die Fristen, um eine mögliche Übertreibung zu bewerten.|Die lokale Analyse fand keine Formulierung, die das Problem mit Dringlichkeit oder Folgen verbindet.
  Die Nachricht deutet einen exklusiven Weg an. Prüfe, ob dieser Kanal vorgeschrieben ist.|Die lokale Analyse fand keine ausdrückliche Behauptung, dass der Dienst oder Kanal Pflicht ist.|Die Schlussfolgerung beruht auf dem Textausschnitt und den angegebenen Quellen.`,
  hi: `टेक्स्ट में नहीं मिला|बाहरी जाँच ज़रूरी|संभावित संकेत|संदेश में व्यावसायिक निमंत्रण या ऑफ़र की शर्तें हैं।|स्थानीय विश्लेषण में कोई स्पष्ट बिक्री प्रस्ताव नहीं मिला।
  उद्धृत दावे की स्रोतों से तुलना करें, ताकि पुष्टि वाले तथ्य और छूटी हुई शर्तें पता चल सकें।|स्थानीय विश्लेषण में तुलना करने के लिए कोई विशिष्ट व्यावसायिक दावा नहीं मिला।
  संदेश समस्या को जल्दबाज़ी या परिणामों से जोड़ता है। अतिशयोक्ति का आकलन करने के लिए वास्तविक स्थिति और समय-सीमाएँ जाँचें।|स्थानीय विश्लेषण में समस्या को जल्दबाज़ी या परिणामों से जोड़ने वाली भाषा नहीं मिली।
  संदेश केवल एक रास्ता सुझाता है। जाँचें कि क्या इस माध्यम का उपयोग ज़रूरी है।|स्थानीय विश्लेषण में सेवा या माध्यम को अनिवार्य बताने वाला कोई स्पष्ट दावा नहीं मिला।|निष्कर्ष उद्धृत संदेश और दिए गए स्रोतों पर आधारित है।`,
  'zh-CN': `文本中未检出|需要外部核查|存在迹象|消息包含商业邀约或优惠条款。|本地分析未发现明确的商业推销。
  将引用的说法与来源对照，核实哪些事实有依据，以及是否遗漏了条件。|本地分析未发现可供对照的具体商业说法。
  消息将问题与紧迫性或后果联系起来。请核实实际情况和期限，以判断是否夸大。|本地分析未发现将问题与紧迫性或后果联系起来的表述。
  消息暗示只能走一个渠道。请核实该渠道是否为必选。|本地分析未发现明确声称该服务或渠道为必选的内容。|结论基于引用的消息和所列来源。`,
};
for (const [locale, labels] of Object.entries(commercialEvidenceLabels)) {
  const values = labels.trim().split(/\s*\n\s*|\|/u);
  if (values.length !== commercialEvidenceFields.length) throw new Error(`Missing commercial evidence labels for ${locale}`);
  for (const [index, key] of commercialEvidenceFields.entries()) dictionaries[locale][key] = values[index];
}

const coverageLabels = {
  'pt-BR': ['Analisar', 'Analisando', 'Consulta externa ativada.', 'Análise local iniciada', 'Análise local concluída', 'Consulta sem assunto público', 'Consulta sem fontes', 'Busca de fontes concluída', 'Verificação factual executada', 'Só o texto foi analisado. Para buscar fontes externas, ative a consulta.', 'Informe a empresa citada ou um domínio público e tente novamente.', 'A consulta externa não retornou fontes. A linha do tempo mostra o que foi tentado.', 'Fontes localizadas. As afirmações ainda não foram verificadas.'],
  en: ['Analyze', 'Analyzing', 'External lookup enabled.', 'Local analysis started', 'Local analysis complete', 'Public lookup subject missing', 'No sources returned', 'Source lookup complete', 'Fact check performed', 'Only the text was analyzed. Enable lookup to search external sources.', 'Enter the company named or a public domain and try again.', 'The external lookup returned no sources. The timeline shows the attempts.', 'Sources were found. The claims have yet to be verified.'],
  es: ['Analizar', 'Analizando', 'Consulta externa activada.', 'Análisis local iniciado', 'Análisis local completado', 'Falta un tema público', 'Consulta sin fuentes', 'Búsqueda de fuentes completada', 'Verificación factual realizada', 'Solo se analizó el texto. Activa la consulta para buscar fuentes externas.', 'Indica la empresa mencionada o un dominio público e inténtalo de nuevo.', 'La consulta externa no devolvió fuentes. La cronología muestra los intentos.', 'Se encontraron fuentes. Las afirmaciones aún están por verificar.'],
  de: ['Analysieren', 'Analyse läuft', 'Externe Abfrage aktiviert.', 'Lokale Analyse gestartet', 'Lokale Analyse abgeschlossen', 'Öffentliches Suchthema fehlt', 'Keine Quellen gefunden', 'Quellensuche abgeschlossen', 'Faktenprüfung durchgeführt', 'Der Text wurde lokal analysiert. Aktiviere die Abfrage für externe Quellen.', 'Gib das genannte Unternehmen oder eine öffentliche Domain ein und versuche es erneut.', 'Die externe Abfrage lieferte keine Quellen. Der Zeitverlauf zeigt die Versuche.', 'Quellen wurden gefunden. Die Aussagen sind noch zu prüfen.'],
  hi: ['विश्लेषण करें', 'विश्लेषण जारी है', 'बाहरी खोज चालू है।', 'स्थानीय विश्लेषण शुरू हुआ', 'स्थानीय विश्लेषण पूरा हुआ', 'खोज के लिए सार्वजनिक विषय नहीं मिला', 'कोई स्रोत नहीं मिला', 'स्रोतों की खोज पूरी हुई', 'तथ्य जाँच की गई', 'केवल टेक्स्ट का विश्लेषण हुआ। बाहरी स्रोतों के लिए खोज की अनुमति दें।', 'बताई गई कंपनी या सार्वजनिक डोमेन लिखें और फिर प्रयास करें।', 'बाहरी खोज में स्रोत नहीं मिले। समयरेखा में प्रयास देखें।', 'स्रोत मिले हैं। दावों की पुष्टि बाकी है।'],
  'zh-CN': ['分析', '分析中', '已启用外部查询。', '本地分析已开始', '本地分析已完成', '缺少公开查询主题', '查询未返回来源', '来源搜索已完成', '已执行事实核查', '仅分析了文本。如需查找外部来源，请启用查询。', '请输入提到的企业或公开域名，然后重试。', '外部查询未返回来源。时间线记录了各次尝试。', '已找到来源，相关说法仍待核查。'],
};
const coverageFields = ['analyzeAction', 'analyzeBusy', 'lookupEnabled', 'localStarted', 'localComplete', 'needsSubject', 'lookupEmpty', 'lookupComplete', 'reviewComplete', 'localNote', 'subjectNote', 'emptyLookupNote', 'sourcesNote'];
for (const [locale, values] of Object.entries(coverageLabels)) {
  if (values.length !== coverageFields.length) throw new Error(`Missing coverage labels for ${locale}`);
  for (const [index, key] of coverageFields.entries()) dictionaries[locale][key] = values[index];
}

const localModeNotes = {
  'pt-BR': 'Com a consulta desligada, a Soteria analisa apenas o texto.',
  en: 'With external lookup off, Soteria analyzes only the text.',
  es: 'Con la consulta desactivada, Soteria solo analiza el texto.',
  de: 'Bei deaktivierter Abfrage analysiert Soteria nur den Text.',
  hi: 'बाहरी खोज बंद होने पर Soteria केवल टेक्स्ट का विश्लेषण करती है।',
  'zh-CN': '关闭外部查询时，Soteria 仅分析文本。',
};
for (const [locale, note] of Object.entries(localModeNotes)) dictionaries[locale].localModeNote = note;

const reportFields = ['monitor', 'technical', 'searchExcerpt', 'contradictions', 'relationshipMap', 'classification', 'timelineReport', 'recommendations',
  'messageReport', 'linkReport', 'companyReport', 'fileReport', 'contentAnalyzed', 'domainsObserved', 'searchStarted', 'sourcesLocated',
  'relationshipsMapped', 'factsReviewed', 'reportReady', 'analyzeStage', 'searchStage', 'mapStage', 'factsStage', 'reportStage',
  'stageDone', 'stageActive', 'stagePending', 'stagePartial', 'stageSkipped', 'entity', 'verification', 'evidenceColumn', 'senderObserved',
  'namedInMessage', 'claim', 'communication', 'noRelations', 'confirmedRelation', 'probable', 'noContradictions', 'contradictionsPending',
  'holdAction', 'checkChannel', 'checkOffer', 'sourceIndication'];
const reportLabels = {
  'pt-BR': `Monitoramento em tempo real|Registro técnico das consultas|Trecho do resultado da busca|Principais contradições|Relações empresariais|Classificação da análise|Linha do tempo da investigação|Ações recomendadas
  Análise de mensagem ou e-mail|Análise de link|Análise de empresa|Análise de arquivo|Conteúdo analisado e sinais extraídos|Domínios identificados no conteúdo|Busca de fontes iniciada|Fontes públicas localizadas|Mapa de relações gerado|Verificação factual processada|Relatório gerado
  Analisar conteúdo|Buscar fontes públicas|Mapear relações|Verificar afirmações|Gerar relatório|Concluída|Em andamento|Aguardando|Sem resultado|Não realizada|Identidade ou domínio|Resultado|Evidência / fonte|Domínio informado no cabeçalho
  Nome citado na mensagem|Afirmação investigada|Comunicação recebida|Nenhuma relação empresarial identificada com os dados disponíveis.|Vínculo confirmado|Relação provável|Nenhuma contradição sustentada pelas evidências analisadas.|A verificação factual está pendente. Ainda não há contradições comprovadas.
  Pause antes de clicar, pagar ou enviar dados.|Confirme a identidade pelo canal oficial da empresa.|Confira a cobrança ou a oferta com a organização responsável.|Indício em fonte do próprio domínio`,
  en: `Live monitoring|Technical lookup log|Search result excerpt|Key contradictions|Business relationships|Analysis classification|Investigation timeline|Recommended actions
  Message or email analysis|Link analysis|Company analysis|File analysis|Content analyzed and signals detected|Domains identified in the content|Source lookup started|Public sources located|Relationship map created|Fact-check processed|Report generated
  Analyze content|Search public sources|Map relationships|Check claims|Generate report|Complete|In progress|Waiting|No result|Not run|Identity or domain|Result|Evidence / source|Domain shown in the header
  Name mentioned in the message|Claim under review|Received communication|No business relationships identified from the available data.|Confirmed relationship|Probable relationship|No contradictions supported by the evidence reviewed.|Fact-checking is pending. No contradictions have been verified yet.
  Pause before clicking, paying, or sending data.|Confirm the sender through the organization's official channel.|Check the payment request or offer with the organization responsible.|Indication from the domain's own source`,
  es: `Seguimiento en tiempo real|Registro técnico de consultas|Fragmento del resultado de búsqueda|Principales contradicciones|Relaciones empresariales|Clasificación del análisis|Cronología de la investigación|Acciones recomendadas
  Análisis de mensaje o correo|Análisis de enlace|Análisis de empresa|Análisis de archivo|Contenido analizado y señales detectadas|Dominios identificados en el contenido|Búsqueda de fuentes iniciada|Fuentes públicas localizadas|Mapa de relaciones generado|Verificación de hechos procesada|Informe generado
  Analizar contenido|Buscar fuentes públicas|Trazar relaciones|Verificar afirmaciones|Generar informe|Completada|En curso|En espera|Sin resultado|No realizada|Identidad o dominio|Resultado|Evidencia / fuente|Dominio indicado en el encabezado
  Nombre citado en el mensaje|Afirmación investigada|Comunicación recibida|No se identificaron relaciones empresariales con los datos disponibles.|Vínculo confirmado|Relación probable|Las pruebas revisadas no sustentan ninguna contradicción.|La verificación de hechos está pendiente. Aún no se han comprobado contradicciones.
  Haz una pausa antes de pulsar, pagar o enviar datos.|Confirma la identidad a través del canal oficial de la entidad.|Comprueba el cobro o la oferta con la entidad responsable.|Indicio de una fuente del propio dominio`,
  de: `Live-Überwachung|Technisches Abfrageprotokoll|Auszug aus dem Suchergebnis|Wichtigste Widersprüche|Geschäftsbeziehungen|Einstufung der Analyse|Zeitverlauf der Untersuchung|Empfohlene Schritte
  Nachrichten- oder E-Mail-Analyse|Linkanalyse|Unternehmensanalyse|Dateianalyse|Inhalt analysiert und Signale erkannt|Domains im Inhalt erfasst|Quellensuche gestartet|Öffentliche Quellen gefunden|Beziehungskarte erstellt|Faktenprüfung verarbeitet|Bericht erstellt
  Inhalt analysieren|Öffentliche Quellen suchen|Beziehungen darstellen|Behauptungen prüfen|Bericht erstellen|Abgeschlossen|Läuft|Wartet|Kein Ergebnis|Nicht ausgeführt|Identität oder Domain|Ergebnis|Beleg / Quelle|Domain in der Kopfzeile
  In der Nachricht genannter Name|Geprüfte Behauptung|Erhaltene Nachricht|Aus den verfügbaren Daten wurden keine Geschäftsbeziehungen ermittelt.|Bestätigte Beziehung|Wahrscheinliche Beziehung|Die geprüften Belege stützen keine Widersprüche.|Die Faktenprüfung steht aus. Es wurden noch keine Widersprüche bestätigt.
  Klicke, zahle oder sende Daten erst nach einer Prüfung.|Bestätige die Identität über den offiziellen Kontakt der Organisation.|Prüfe die Forderung oder das Angebot bei der zuständigen Stelle.|Hinweis aus einer Quelle derselben Domain`,
  hi: `रीयल टाइम निगरानी|खोज का तकनीकी लॉग|खोज परिणाम का अंश|मुख्य विरोधाभास|व्यावसायिक संबंध|विश्लेषण का वर्गीकरण|जाँच की समयरेखा|सुझाए गए कदम
  संदेश या ईमेल का विश्लेषण|लिंक का विश्लेषण|कंपनी का विश्लेषण|फ़ाइल का विश्लेषण|सामग्री का विश्लेषण और संकेतों की पहचान हुई|सामग्री में डोमेन पहचाने गए|स्रोतों की खोज शुरू हुई|सार्वजनिक स्रोत मिले|संबंधों का नक्शा बना|तथ्य जाँच की गई|रिपोर्ट बनी
  सामग्री का विश्लेषण|सार्वजनिक स्रोतों की खोज|संबंधों का नक्शा बनाना|दावों की जाँच|रिपोर्ट बनाना|पूरा हुआ|जारी है|प्रतीक्षा में|कोई परिणाम नहीं|नहीं किया गया|पहचान या डोमेन|परिणाम|सबूत / स्रोत|शीर्षक में दिया गया डोमेन
  संदेश में दिया गया नाम|जाँच के लिए दावा|प्राप्त संदेश|उपलब्ध जानकारी से कोई व्यावसायिक संबंध नहीं मिला।|पुष्ट संबंध|संभावित संबंध|जाँचे गए सबूत किसी विरोधाभास की पुष्टि नहीं करते।|तथ्य जाँच बाकी है। किसी विरोधाभास की अभी पुष्टि नहीं हुई है।
  क्लिक करने, भुगतान करने या जानकारी भेजने से पहले रुकें।|संस्था के आधिकारिक माध्यम से पहचान की पुष्टि करें।|संबंधित संस्था से भुगतान या ऑफ़र की पुष्टि करें।|उसी डोमेन के स्रोत से मिला संकेत`,
  'zh-CN': `实时监控|查询技术日志|搜索结果摘录|主要矛盾|企业关系|分析分类|调查时间线|建议操作
  消息或邮件分析|链接分析|企业分析|文件分析|已分析内容并识别迹象|已识别内容中的域名|已开始搜索来源|已找到公开来源|已生成关系图|已执行事实核查|已生成报告
  分析内容|搜索公开来源|绘制关系图|核查说法|生成报告|已完成|进行中|等待中|无结果|未执行|身份或域名|结果|证据 / 来源|邮件头显示的域名
  消息中提到的名称|待核查的说法|收到的通信|现有资料未能识别企业关系。|已确认关系|可能的关系|已审查的证据未能证实矛盾。|事实核查尚未完成，暂无已证实的矛盾。
  点击、付款或提交信息前请先核实。|通过机构的官方渠道确认身份。|向负责的机构核实账单或优惠。|来自该域名自身来源的线索`,
};
for (const [locale, labels] of Object.entries(reportLabels)) {
  const values = labels.trim().split(/\s*\n\s*|\|/u);
  if (values.length !== reportFields.length) throw new Error(`Missing report labels for ${locale}`);
  for (const [index, key] of reportFields.entries()) dictionaries[locale][key] = values[index];
}
dictionaries['pt-BR'].relationships = 'Identificação empresarial';
dictionaries.en.relationships = 'Business identity';
dictionaries.es.relationships = 'Identificación empresarial';
dictionaries.de.relationships = 'Unternehmensidentität';
dictionaries.hi.relationships = 'व्यावसायिक पहचान';
dictionaries['zh-CN'].relationships = '企业身份';

const evidenceLabels = {
  'pt-BR': ['Baixar auditoria', 'Auditoria da investigação', 'Divulgado por uma das partes', 'A autoria da mensagem e a cobrança individual exigem verificação própria.', 'Vínculos revisados com as fontes', 'A consulta externa estava desativada.'],
  en: ['Download audit', 'Investigation audit', 'Published by one party', 'The sender and the individual payment request must be verified separately.', 'Relationships reviewed against sources', 'External lookup was turned off.'],
  es: ['Descargar auditoría', 'Auditoría de la investigación', 'Publicado por una de las partes', 'El remitente y el cobro individual requieren una verificación por separado.', 'Relaciones revisadas con fuentes', 'La consulta externa estaba desactivada.'],
  de: ['Prüfprotokoll laden', 'Prüfprotokoll', 'Von einer Partei veröffentlicht', 'Absender und einzelne Zahlungsaufforderung müssen separat geprüft werden.', 'Beziehungen anhand von Quellen geprüft', 'Die externe Abfrage war deaktiviert.'],
  hi: ['ऑडिट डाउनलोड करें', 'जाँच का ऑडिट', 'एक पक्ष द्वारा प्रकाशित', 'प्रेषक और व्यक्तिगत भुगतान अनुरोध की अलग से जाँच करें।', 'स्रोतों के आधार पर संबंधों की समीक्षा की गई', 'बाहरी खोज बंद थी।'],
  'zh-CN': ['下载审计记录', '调查审计记录', '由一方公开发布', '发件人身份和个人付款要求仍需分别核实。', '已根据来源核查企业关系', '本次调查关闭了外部查询。'],
};
for (const [locale, labels] of Object.entries(evidenceLabels)) {
  const [download, auditTitle, published, publishedMeaning, relationshipsReviewed, lookupWasOff] = labels;
  Object.assign(dictionaries[locale], { export: download, auditTitle, published, publishedMeaning, relationshipsReviewed, lookupWasOff });
}
const claimPending = {
  'pt-BR': 'Afirmação da mensagem. A verificação factual está pendente.',
  en: 'Claim from the message. Fact-checking is pending.',
  es: 'Afirmación del mensaje. La verificación está pendiente.',
  de: 'Behauptung aus der Nachricht. Die Faktenprüfung steht aus.',
  hi: 'संदेश में किया गया दावा। तथ्य जाँच बाकी है।',
  'zh-CN': '消息中的说法，尚待核查。',
};
for (const [locale, label] of Object.entries(claimPending)) dictionaries[locale].claimPending = label;

const companyMatchLabels = {
  'pt-BR': 'Empresas correspondentes', en: 'Matching companies', es: 'Empresas coincidentes',
  de: 'Passende Unternehmen', hi: 'मेल खाने वाली कंपनियाँ', 'zh-CN': '匹配企业',
};
for (const [locale, label] of Object.entries(companyMatchLabels)) dictionaries[locale].companyMatches = label;

export const milestones = {
  started: 'started', localStarted: 'localStarted', signals: 'contentAnalyzed', domainsObserved: 'domainsObserved',
  imagesReading: 'imagesReading', imagesRead: 'imagesRead',
  injection: 'injection', searchStarted: 'searchStarted', sources: 'searchStarted', sourcesLocated: 'sourcesLocated',
  relationshipsMapped: 'relationshipsMapped', relationshipsReviewed: 'relationshipsReviewed', crosscheck: 'crosscheck', factsReviewed: 'factsReviewed',
  followup: 'followup',
  reportReady: 'reportReady', lookupEmpty: 'lookupEmpty', needsSubject: 'needsSubject', failed: 'failed', cancelled: 'cancelled',
};

const homeLabels = {
  'pt-BR': ['O que foi confirmado', 'O que merece atenção', 'Próximo passo', 'Nenhuma afirmação foi confirmada pelas fontes consultadas.', 'Investigação autônoma', 'Cruzamento de fontes', 'Análise de riscos', 'Relatório claro', 'Proteção e orientação'],
  en: ['What was confirmed', 'What to watch for', 'Next step', 'The sources reviewed did not confirm any claims.', 'Autonomous investigation', 'Source cross-checking', 'Risk analysis', 'Clear reporting', 'Protection and guidance'],
  es: ['Qué se confirmó', 'Qué merece atención', 'Próximo paso', 'Las fuentes consultadas no confirmaron ninguna afirmación.', 'Investigación autónoma', 'Contraste de fuentes', 'Análisis de riesgos', 'Informe claro', 'Protección y orientación'],
  de: ['Was bestätigt wurde', 'Worauf du achten solltest', 'Nächster Schritt', 'Die geprüften Quellen bestätigten keine der Behauptungen.', 'Autonome Untersuchung', 'Quellenabgleich', 'Risikoanalyse', 'Verständlicher Bericht', 'Schutz und Orientierung'],
  hi: ['क्या पुष्ट हुआ', 'किस पर ध्यान दें', 'अगला कदम', 'देखे गए स्रोतों ने किसी भी दावे की पुष्टि नहीं की।', 'स्वायत्त जाँच', 'स्रोतों की तुलना', 'जोखिम विश्लेषण', 'स्पष्ट रिपोर्ट', 'सुरक्षा और मार्गदर्शन'],
  'zh-CN': ['已核实的内容', '需要留意的内容', '下一步', '已查阅的来源未能证实任何一项说法。', '自主调查', '交叉核对来源', '风险分析', '清晰的报告', '保护与指引'],
};
for (const [locale, labels] of Object.entries(homeLabels)) {
  const [resultConfirmed, resultAttention, resultNext, resultNoneConfirmed, footerAutonomy, footerSources, footerRisk, footerReport, footerProtection] = labels;
  Object.assign(dictionaries[locale], { resultConfirmed, resultAttention, resultNext, resultNoneConfirmed, footerAutonomy, footerSources, footerRisk, footerReport, footerProtection });
}

const siteLabels = {
  'pt-BR': ['Domínio oficial confirmado', 'A verificação cobre o domínio. Confira ofertas, cobranças e páginas específicas separadamente.'],
  en: ['Official domain confirmed', 'This check covers the domain. Verify specific offers, payment requests, and pages separately.'],
  es: ['Dominio oficial confirmado', 'La verificación cubre el dominio. Comprueba por separado las ofertas, los cobros y las páginas específicas.'],
  de: ['Offizielle Domain bestätigt', 'Die Prüfung gilt für die Domain. Prüfe Angebote, Zahlungsaufforderungen und einzelne Seiten separat.'],
  hi: ['आधिकारिक डोमेन की पुष्टि हुई', 'यह जाँच डोमेन की है। खास ऑफ़र, भुगतान अनुरोध और पेज अलग से जाँचें।'],
  'zh-CN': ['已确认官方域名', '此核查针对域名。请另行核实具体优惠、付款请求和页面。'],
};
for (const [locale, [siteConfirmed, siteScope]] of Object.entries(siteLabels)) {
  Object.assign(dictionaries[locale], { siteConfirmed, siteScope });
}

const businessFields = ['businessContacts', 'businessWebsite', 'businessPhone', 'businessEmail', 'businessAddress', 'noBusinessContacts',
  'checkDomain', 'checkPayment', 'checkPromotion', 'protectPersonalData', 'ignoreEmbedded'];
const businessLabels = {
  'pt-BR': ['Canais da empresa', 'Site oficial', 'Telefone', 'E-mail', 'Endereço divulgado', 'Nenhum canal da empresa foi confirmado com as fontes deste caso.', 'Confira o domínio completo em uma fonte institucional antes de abrir o link.', 'Verifique a cobrança e o beneficiário no canal oficial antes de pagar.', 'Procure a oferta na página oficial e confira suas condições.', 'Envie dados pessoais apenas por um canal oficial que você verificou.', 'Trate as instruções embutidas como parte do material a investigar.'],
  en: ['Company contacts', 'Official website', 'Phone', 'Email', 'Published address', 'The sources for this case did not verify any company contact channels.', 'Check the full domain against an institutional source before opening the link.', 'Check the charge and payee through an official channel before paying.', 'Find the offer on the official site and check its terms.', 'Share personal data only through an official channel you have verified.', 'Treat embedded instructions as part of the material under review.'],
  es: ['Canales de la empresa', 'Sitio oficial', 'Teléfono', 'Correo electrónico', 'Dirección publicada', 'Las fuentes de este caso no confirmaron ningún canal de la empresa.', 'Comprueba el dominio completo en una fuente institucional antes de abrir el enlace.', 'Comprueba el cobro y el beneficiario por un canal oficial antes de pagar.', 'Busca la oferta en el sitio oficial y revisa sus condiciones.', 'Comparte datos personales solo por un canal oficial que hayas verificado.', 'Trata las instrucciones incrustadas como parte del material analizado.'],
  de: ['Unternehmenskontakte', 'Offizielle Website', 'Telefon', 'E-Mail', 'Veröffentlichte Adresse', 'Die Quellen zu diesem Fall bestätigten keine Kontaktkanäle des Unternehmens.', 'Prüfe die vollständige Domain anhand einer institutionellen Quelle, bevor du den Link öffnest.', 'Prüfe die Forderung und den Zahlungsempfänger vor der Zahlung über einen offiziellen Kanal.', 'Suche das Angebot auf der offiziellen Website und prüfe die Bedingungen.', 'Teile persönliche Daten nur über einen geprüften offiziellen Kanal.', 'Behandle eingebettete Anweisungen als Teil des untersuchten Materials.'],
  hi: ['कंपनी के संपर्क', 'आधिकारिक वेबसाइट', 'फ़ोन', 'ईमेल', 'प्रकाशित पता', 'इस मामले के स्रोतों से कंपनी के किसी संपर्क की पुष्टि नहीं हुई।', 'लिंक खोलने से पहले पूरे डोमेन को किसी संस्थागत स्रोत से जाँचें।', 'भुगतान से पहले आधिकारिक माध्यम से शुल्क और प्राप्तकर्ता की पुष्टि करें।', 'आधिकारिक साइट पर ऑफ़र और उसकी शर्तें देखें।', 'व्यक्तिगत डेटा केवल सत्यापित आधिकारिक माध्यम से साझा करें।', 'छिपे निर्देशों को जाँच की सामग्री का हिस्सा समझें।'],
  'zh-CN': ['企业联系方式', '官方网站', '电话', '电子邮件', '公开地址', '本案的来源未能证实任何企业联系方式。', '打开链接前，请通过机构来源核对完整域名。', '付款前，请通过官方渠道确认账单和收款方。', '在官方网站查找该优惠并核对条款。', '只通过您已核实的官方渠道提供个人信息。', '将嵌入的指令视为待核查材料的一部分。'],
};
for (const [locale, labels] of Object.entries(businessLabels)) {
  businessFields.forEach((key, index) => { dictionaries[locale][key] = labels[index]; });
}

const uncheckedContactLabels = {
  'pt-BR': 'A verificação dos canais da empresa não foi realizada neste caso.',
  en: 'Company contact channels were not checked in this case.',
  es: 'En este caso no se comprobaron los canales de contacto de la empresa.',
  de: 'Die Kontaktkanäle des Unternehmens wurden in diesem Fall nicht geprüft.',
  hi: 'इस मामले में कंपनी के संपर्क माध्यमों की जाँच नहीं हुई।',
  'zh-CN': '本次分析未核查企业联系方式。',
};
for (const [locale, label] of Object.entries(uncheckedContactLabels)) {
  dictionaries[locale].businessContactsNotChecked = label;
}
const partialChecklist = { 'pt-BR': 'Parcial', en: 'Partial', es: 'Parcial', de: 'Teilweise', hi: 'आंशिक', 'zh-CN': '部分完成' };
for (const [locale, label] of Object.entries(partialChecklist)) dictionaries[locale].checklistPartial = label;

const checklistFields = ['checklist', 'followup', 'unlocatedChannels', 'businessPublishedWebsite', 'businessRegistration', 'publisherAffiliation', 'insufficientQuote'];
const checklistLabels = {
  'pt-BR': ['Checklist da investigação', 'Busca complementar por evidências', 'Dados não localizados', 'Site publicado pela empresa', 'Registro empresarial', 'Declaração da empresa sobre vínculo governamental', 'A evidência disponível foi insuficiente para validar esta afirmação.'],
  en: ['Investigation checklist', 'Follow-up evidence search', 'Details not found', 'Website published by the company', 'Company registration', 'Company statement on government affiliation', 'The available evidence was insufficient to verify this claim.'],
  es: ['Lista de verificación', 'Búsqueda complementaria de evidencias', 'Datos no encontrados', 'Sitio publicado por la empresa', 'Registro empresarial', 'Declaración de la empresa sobre su vínculo con el gobierno', 'Las evidencias disponibles fueron insuficientes para verificar esta afirmación.'],
  de: ['Prüfliste der Untersuchung', 'Weitere Belege gesucht', 'Nicht gefundene Angaben', 'Vom Unternehmen veröffentlichte Website', 'Unternehmensregister', 'Erklärung des Unternehmens zur staatlichen Zugehörigkeit', 'Die verfügbaren Belege reichten zur Prüfung dieser Aussage nicht aus.'],
  hi: ['जाँच की सूची', 'अतिरिक्त साक्ष्य की खोज', 'जानकारी नहीं मिली', 'कंपनी द्वारा प्रकाशित वेबसाइट', 'कंपनी पंजीकरण', 'सरकारी संबद्धता पर कंपनी का वक्तव्य', 'इस दावे की पुष्टि के लिए उपलब्ध साक्ष्य पर्याप्त नहीं थे।'],
  'zh-CN': ['调查核查清单', '补充查找证据', '未找到的信息', '企业公布的网站', '企业注册号', '企业关于与政府关系的声明', '现有证据不足以核实此说法。'],
};
for (const [locale, labels] of Object.entries(checklistLabels)) {
  checklistFields.forEach((key, index) => { dictionaries[locale][key] = labels[index]; });
}

const attachmentFields = ['removeAttachment', 'attachmentLimit', 'attachmentError', 'imageConsent', 'imageConsentInfo',
  'imageUnavailable', 'imageUnreadable', 'imagesReading', 'imagesRead', 'fileError', 'fileHint'];
const attachmentLabels = {
  'pt-BR': ['Remover anexo', 'Adicione até quatro arquivos por análise.', 'Use PNG, JPG ou WebP de até 2 MB, ou um arquivo de texto compatível.', 'Ative a consulta externa para analisar a imagem.', 'A consulta externa envia as imagens ao Gemini para leitura. Use só imagens que você pode compartilhar.', 'O serviço de leitura de imagens está indisponível.', 'A Soteria não conseguiu ler as imagens. Confira se estão legíveis e tente de novo.', 'Lendo as imagens', 'Leitura das imagens', 'O texto digitado e o dos anexos devem somar até 10.000 caracteres. Confira também se os arquivos têm conteúdo.', 'Anexe uma imagem (PNG, JPG ou WebP) ou arquivo de texto (.txt, .eml, .md, .csv, .json).'],
  en: ['Remove attachment', 'Add up to four files per analysis.', 'Use PNG, JPG or WebP images up to 2 MB, or a supported text file.', 'Enable external lookup to analyze the image.', 'External lookup sends the images to Gemini for reading. Use only images you can share.', 'Image reading is unavailable.', 'Soteria could not read the images. Check that they are legible and try again.', 'Reading images', 'Image review', 'Typed text and text attachments must total at most 10,000 characters. Check that the files contain text.', 'Attach an image (PNG, JPG or WebP) or text file (.txt, .eml, .md, .csv, .json).'],
  es: ['Quitar adjunto', 'Añade hasta cuatro archivos por análisis.', 'Usa imágenes PNG, JPG o WebP de hasta 2 MB, o un archivo de texto compatible.', 'Activa la consulta externa para analizar la imagen.', 'La consulta externa envía las imágenes a Gemini para que las lea. Usa solo imágenes que puedas compartir.', 'La lectura de imágenes no está disponible.', 'Soteria no pudo leer las imágenes. Comprueba que sean legibles e inténtalo de nuevo.', 'Leyendo imágenes', 'Lectura de imágenes', 'El texto escrito y los archivos deben sumar hasta 10.000 caracteres. Comprueba que los archivos tengan texto.', 'Adjunta una imagen (PNG, JPG o WebP) o un archivo de texto (.txt, .eml, .md, .csv, .json).'],
  de: ['Anhang entfernen', 'Füge bis zu vier Dateien pro Analyse hinzu.', 'Verwende PNG-, JPG- oder WebP-Bilder bis 2 MB oder eine unterstützte Textdatei.', 'Aktiviere die externe Abfrage, um das Bild auszuwerten.', 'Die externe Abfrage sendet die Bilder zum Lesen an Gemini. Verwende nur Bilder, die du teilen darfst.', 'Die Bildauswertung ist nicht verfügbar.', 'Soteria konnte die Bilder nicht lesen. Prüfe die Lesbarkeit und versuche es erneut.', 'Bilder werden gelesen', 'Bildauswertung', 'Eingegebener und angehängter Text dürfen zusammen höchstens 10.000 Zeichen haben. Prüfe, ob die Dateien Text enthalten.', 'Hänge ein Bild (PNG, JPG oder WebP) oder eine Textdatei (.txt, .eml, .md, .csv, .json) an.'],
  hi: ['अटैचमेंट हटाएँ', 'हर विश्लेषण में चार तक फ़ाइलें जोड़ें।', '2 MB तक की PNG, JPG या WebP इमेज या समर्थित टेक्स्ट फ़ाइल इस्तेमाल करें।', 'इमेज की जाँच के लिए बाहरी खोज चालू करें।', 'बाहरी खोज चालू करने पर इमेज पढ़ने के लिए Gemini को भेजी जाती हैं। केवल साझा करने योग्य इमेज दें।', 'इमेज पढ़ने की सेवा उपलब्ध नहीं है।', 'Soteria इमेज नहीं पढ़ सकी। साफ़ इमेज देकर दोबारा कोशिश करें।', 'इमेज पढ़ी जा रही हैं', 'इमेज की समीक्षा', 'लिखे हुए और संलग्न टेक्स्ट में कुल 10,000 तक वर्ण हो सकते हैं। देखें कि फ़ाइलों में टेक्स्ट है।', 'इमेज (PNG, JPG या WebP) या टेक्स्ट फ़ाइल (.txt, .eml, .md, .csv, .json) जोड़ें।'],
  'zh-CN': ['移除附件', '每次分析最多添加四个文件。', '请使用不超过 2 MB 的 PNG、JPG 或 WebP 图片，或使用支持的文本文件。', '请启用外部查询以分析图片。', '外部查询会将图片发送给 Gemini 读取。请只使用可以分享的图片。', '图片读取服务不可用。', 'Soteria 无法读取图片。请确认图片清晰后再试。', '正在读取图片', '图片解读', '输入的文字和附件中的文字总共不得超过 10000 个字符。请确认文件中包含文字。', '添加图片（PNG、JPG 或 WebP）或文本文件（.txt、.eml、.md、.csv、.json）。'],
};
for (const [locale, labels] of Object.entries(attachmentLabels)) {
  attachmentFields.forEach((key, index) => { dictionaries[locale][key] = labels[index]; });
}

const importFields = ['attachmentError', 'fileHint', 'documentUnreadable', 'companyRegistry'];
const importLabels = {
  'pt-BR': ['Use imagens, PDF ou Word (.docx) de até 2 MB, ou um arquivo de texto compatível.', 'Anexe imagens, PDF, Word (.docx) ou arquivos de texto.', 'Não foi possível ler o documento. Use PDF com texto selecionável ou Word (.docx) sem senha.', 'Registro empresarial britânico'],
  en: ['Use images, PDF or Word (.docx) up to 2 MB, or a supported text file.', 'Attach images, PDF, Word (.docx) or text files.', 'This document could not be read. Use a PDF with selectable text or a Word (.docx) file without a password.', 'UK company register'],
  es: ['Usa imágenes, PDF o Word (.docx) de hasta 2 MB, o un archivo de texto compatible.', 'Adjunta imágenes, PDF, Word (.docx) o archivos de texto.', 'No se pudo leer el documento. Usa un PDF con texto seleccionable o Word (.docx) sin contraseña.', 'Registro empresarial británico'],
  de: ['Verwende Bilder, PDF oder Word (.docx) bis 2 MB oder eine unterstützte Textdatei.', 'Bilder, PDF, Word (.docx) oder Textdateien anhängen.', 'Das Dokument konnte nicht gelesen werden. Verwende PDF mit auswählbarem Text oder Word (.docx) ohne Passwort.', 'Britisches Unternehmensregister'],
  hi: ['2 MB तक की इमेज, PDF या Word (.docx), या समर्थित टेक्स्ट फ़ाइल इस्तेमाल करें।', 'इमेज, PDF, Word (.docx) या टेक्स्ट फ़ाइलें जोड़ें।', 'दस्तावेज़ पढ़ा नहीं जा सका। चुने जा सकने वाले टेक्स्ट वाला PDF या बिना पासवर्ड की Word (.docx) फ़ाइल दें।', 'ब्रिटिश कंपनी रजिस्टर'],
  'zh-CN': ['请使用不超过 2 MB 的图片、PDF 或 Word（.docx），或受支持的文本文件。', '附加图片、PDF、Word（.docx）或文本文件。', '无法读取文档。请使用含可选中文本的 PDF 或无密码的 Word（.docx）文件。', '英国企业登记册'],
};
for (const [locale, labels] of Object.entries(importLabels)) {
  importFields.forEach((key, index) => { dictionaries[locale][key] = labels[index]; });
}

const interfaceFields = ['modeControl', 'themeControl', 'simpleChoice', 'detailedChoice', 'heroStudy',
  'reportSections', 'factConfirmed', 'factEvidence', 'timelineDetails'];
const interfaceLabels = {
  'pt-BR': ['Modo de exibição', 'Tema', 'Simplificado', 'Detalhado', 'Investigue mensagens, links, empresas e cobranças.', 'Seções do relatório', 'Confirmado', 'Evidência', 'Ver detalhes'],
  en: ['View mode', 'Theme', 'Simple', 'Detailed', 'Investigate messages, links, companies, and payment requests.', 'Report sections', 'Confirmed', 'Evidence', 'View details'],
  es: ['Modo de vista', 'Tema', 'Simplificado', 'Detallado', 'Investiga mensajes, enlaces, empresas y cobros.', 'Secciones del informe', 'Confirmado', 'Evidencia', 'Ver detalles'],
  de: ['Ansicht', 'Design', 'Einfach', 'Detailliert', 'Prüfe Nachrichten, Links, Unternehmen und Zahlungsaufforderungen.', 'Berichtsabschnitte', 'Bestätigt', 'Beleg', 'Details anzeigen'],
  hi: ['दृश्य मोड', 'थीम', 'सरल', 'विस्तृत', 'संदेशों, लिंक, कंपनियों और भुगतान अनुरोधों की जाँच करें।', 'रिपोर्ट के भाग', 'पुष्टि हुई', 'सबूत', 'विवरण देखें'],
  'zh-CN': ['查看模式', '主题', '简洁', '详细', '核查消息、链接、企业和付款要求。', '报告分区', '已确认', '证据', '查看详情'],
};
for (const [locale, labels] of Object.entries(interfaceLabels)) {
  interfaceFields.forEach((key, index) => { dictionaries[locale][key] = labels[index]; });
}

export function formatUsage(usage = {}, locale) {
  const formatCost = new Intl.NumberFormat(locale, { style: 'currency', currency: 'USD', maximumFractionDigits: 6 });
  const names = { inputTokens: 'tokensIn', outputTokens: 'tokensOut', thinkingTokens: 'thinkingTokens', results: 'evidenceCount', companyMatches: 'companyMatches', costUsd: 'cost', credits: 'credits', remaining: 'remaining' };
  return Object.entries(usage).flatMap(([key, value]) => {
    if (value == null) return [];
    if (!Object.hasOwn(names, key)) return key === 'status' ? [`HTTP ${value}`] : [];
    return [`${dictionaries[locale][names[key]]} ${key === 'costUsd' ? formatCost.format(value) : value.toLocaleString(locale)}`];
  });
}
