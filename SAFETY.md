# Segurança e limites de execução

## Controles do servidor

- Consultas externas dependem da opção explícita no formulário. Pesquisa web usa nome público, assunto curto ou domínio. O servidor reduz o texto enviado ao modelo e oculta padrões conhecidos de identificadores, credenciais e parâmetros de links. Inclua somente conteúdo que pode compartilhar com o provedor.
- Trate e-mails, páginas e saídas de modelos como dados não confiáveis. Os endpoints externos são fixos. O modelo produz JSON e não recebe ferramentas para executar comandos, abrir links, enviar mensagens ou fazer pagamentos. O motor reconhece alguns padrões de injeção e, quando os detecta, restringe a pesquisa ao assunto público informado explicitamente.
- Cada sessão mantém seus próprios casos. A sessão usa cookie `HttpOnly` e `SameSite=Strict`. O servidor aceita origens configuradas, restringe arquivos servidos e usa políticas de segurança de conteúdo. A configuração padrão vincula o serviço ao loopback.
- O limitador reserva cada tentativa de Gemini numa janela móvel de 60 segundos. São até 15 tentativas para o 3.5 Flash-Lite, até 5 para cada modelo de reserva e 15 no total por processo, incluindo reserva, tradução e falhas. Entre inícios de chamadas do 3.8 Flash, o servidor aguarda pelo menos 15 segundos. As chamadas da Gaia também estão sujeitas à cota do projeto no Google. Uma cota conjunta aplicada antes do envio exige que os processos usem o mesmo limitador.
- A interrupção aborta a fila e as chamadas HTTP locais em trânsito. Um provedor pode já ter processado ou contabilizado uma chamada enviada. A linha do tempo evita registrar uma conclusão depois de uma interrupção.
- As chaves ficam no ambiente do servidor. `.env` está fora do Git. A auditoria exporta horários, passos, provedores, uso recebido e domínios, com exclusão do texto bruto e dos segredos.

## Limites da prévia

Títulos, trechos e presença em resultados de busca têm valor limitado como prova. A conclusão factual exige evidência associada ao caso. Sinais como urgência e escassez, por si sós, indicam pressão. A identidade do remetente, a existência da empresa e a validade da cobrança são verificações distintas.

O Keenable sem chave usa a rota pública. O uso de uma chave pode consumir créditos conforme o plano. Em caso de dúvida sobre cotas ou condições de dados do Gemini, rode a análise local com a consulta externa desligada. Solari permanece em consulta de conexão, sem alocação de navegador. O Treg só é usado se uma chave for configurada, com teto zero e sem escalada automática para rotas pagas.
