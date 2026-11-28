# Segurança e limites de execução

## Controles do servidor

- Consultas externas dependem da opção explícita no formulário. Pesquisa web usa nome público, assunto curto ou domínio. O servidor reduz o texto enviado ao modelo e oculta padrões conhecidos de identificadores, credenciais e parâmetros de links. Inclua somente conteúdo que pode compartilhar com o provedor.
- Trate e-mails, páginas e saídas de modelos como dados não confiáveis. Os endpoints externos são fixos. O modelo produz JSON e não recebe ferramentas para executar comandos, abrir links, enviar mensagens ou fazer pagamentos. O motor reconhece alguns padrões de injeção e, quando os detecta, restringe a pesquisa ao assunto público informado explicitamente.
- Cada sessão mantém seus próprios casos. A sessão usa cookie `HttpOnly` e `SameSite=Strict`. O servidor aceita origens configuradas, restringe arquivos servidos e usa políticas de segurança de conteúdo. A configuração padrão vincula o serviço ao loopback.
- O limitador reserva cada tentativa de Gemini numa janela móvel de 60 segundos. São até 15 tentativas para o 3.5 Flash-Lite, até 5 para cada modelo de reserva e 15 no total por processo, incluindo reserva, tradução e falhas. Entre inícios de chamadas do 3.8 Flash, o servidor aguarda pelo menos 15 segundos. As chamadas da Gaia também estão sujeitas à cota do projeto no Google. Uma cota conjunta aplicada antes do envio exige que os processos usem o mesmo limitador.
- A interrupção aborta a fila e as chamadas HTTP locais em trânsito. Um provedor pode já ter processado ou contabilizado uma chamada enviada. A linha do tempo evita registrar uma conclusão depois de uma interrupção.
- As chaves ficam no ambiente do servidor. `.env` e o diretório `.data` estão fora do Git. O SQLite guarda o relatório acessível à sessão dona do caso. O navegador mantém a sessão com um cookie, protegido pelo atributo `Secure` quando o app tem origem HTTPS. A exportação usa os resultados existentes e não envia o relatório aos provedores.
- PDF e Word são lidos localmente em uma thread separada com limites de memória, tamanho e tempo. A extração usa somente texto. Arquivos brutos não são gravados no histórico. Imagens dependem de autorização para leitura pelo Gemini.

## Limites da prévia

Títulos, trechos e presença em resultados de busca têm valor limitado como prova. A conclusão factual exige evidência associada ao caso. Sinais como urgência e escassez, por si sós, indicam pressão. A identidade do remetente, a existência da empresa e a validade da cobrança são verificações distintas.

O Keenable sem chave e o FileClerk usam as rotas públicas. O uso de uma chave pode consumir créditos conforme o plano. O Treg exige token e solicita teto zero por chamada. O Solari fica desligado por padrão. Quando habilitado, abre no máximo uma sessão por investigação após uma falha de leitura para uma fonte oficial selecionada. A navegação aceita apenas GET na origem da fonte, com JavaScript, gravação, resolução de CAPTCHA e modo furtivo desligados.
