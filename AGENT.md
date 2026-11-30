# Soteria

Soteria investiga comunicações potencialmente enganosas. O fluxo separa sinais no conteúdo, pesquisas públicas e afirmações sustentadas por evidências.

## Fluxo

1. O servidor valida o conteúdo, a preferência de idioma, a região e a autorização de consulta. O campo aceita texto direto e até quatro anexos no mesmo caso. Com autorização, o Gemini lê as imagens e a Soteria usa o texto visível junto da pergunta e dos demais anexos.
2. A análise local extrai domínios, gatilhos, ações solicitadas e afirmações que poderão ser verificadas. Os padrões de pressão cobrem os dez idiomas da interface. Os trechos do conteúdo são delimitados por frases ou linhas após o mascaramento de identificadores.
3. O motor Universal identifica a intenção, o assunto e a organização mencionada. Na pesquisa empresarial, agrupa os campos de registro e contato para aproveitar as fontes já recebidas.
4. O roteamento usa o tipo de pedido para selecionar fontes públicas, registro empresarial, reputação de links e, quando aplicável, leitura complementar. O cache permite reutilizar evidências elegíveis. As regras do modelo ficam em `src/soteria-system-prompt.md`.
5. A transparência comercial identifica propostas explícitas e sinais de pressão ou exclusividade no próprio texto. Quando há Gemini e fontes, o modelo propõe verificações. Uma conclusão comercial sobre os fatos exige uma passagem do material analisado e outra em uma fonte citada. A relevância semântica continua dependendo da qualidade da análise e da revisão humana.
6. O navegador apresenta a mesma investigação em dois modos. O servidor exporta o relatório com verificação factual, sinais, vínculos, fontes, linha do tempo e registro técnico em PDF, Word ou Markdown, sem novas consultas aos provedores da investigação. O sistema registra a etapa de verificação factual quando processa evidência local suficiente ou recebe uma revisão processável do Gemini.

As consultas de domínio usam o endereço exato e consideram o país selecionado. Uma confirmação exige citação direta de uma publicação da empresa, do grupo controlador ou de uma autoridade. O cartão Canais da empresa exibe o site confirmado e os dados públicos localizados em páginas oficiais, com fonte por campo. As ações recomendadas usam os sinais e o resultado de cada caso, também nos arquivos exportados.

## Campos do relatório e prancheta interna

| Grupo | Campos preenchidos conforme o caso |
| --- | --- |
| Caso e execução | Identificador, data, tipo de entrada, título, status, alcance da análise, linha do tempo, fontes e registro das chamadas. |
| Resumo e ações | Classificação, achados confirmados, alertas, contradições, próximo passo e ações recomendadas. |
| Engenharia social | Gatilhos, trechos do original, ações solicitadas e transparência comercial. A transparência trata de venda, mistura de fatos com informação enganosa, exagero e necessidade da solução proposta. |
| Afirmações | Uma linha por afirmação relevante, com resultado, justificativa e fonte. Uma dívida individual, pagamento específico ou elegibilidade pessoal pode exigir acesso do titular a um canal oficial. |
| Identificação e vínculos | Domínio observado, remetente observado, empresa candidata, registro público e sua situação, contrapartes, vínculos e declaração de afiliação pública. Cada conclusão usa sua própria evidência. |
| Canais públicos da empresa | Site, registro empresarial, endereço, telefones e e-mails. Um canal distinto tem seu próprio valor, fonte e rótulo quando publicado, como SAC, televendas ou ouvidoria. |
| Anexos | Trechos relevantes dos documentos e leitura das imagens quando aplicável. |

A revisão usa as evidências coletadas para fundamentar as conclusões. Campos sem comprovação permanecem identificados como pendentes.

O monitoramento no modo detalhado mostra a etapa, o motivo das chamadas e os totais informados pelos provedores. A trilha associa cada tentativa à sua resposta por identificador, inclusive em buscas simultâneas, e registra consultas públicas mascaradas, filtros, fontes retornadas e fontes citadas no relatório. A trilha também integra as exportações. Os painéis se recolhem ao fim do caso e podem ser reabertos. O registro não inclui prompts do modelo, anexos, chaves ou parâmetros de URLs.

A revisão recebe um lote de evidências selecionadas por afirmação, com limite de contexto. Em casos legais, publicações oficiais têm prioridade. A análise factual usa a mesma rota para perguntas públicas, mensagens, links e empresas: uma revisão estruturada depois da coleta. O Gemini Flash-Lite é o principal; 3.8 Flash e Hydrogen são reservas sequenciais em caso de falha, respeitando o limite global de 15 tentativas por minuto, os limites por modelo e o intervalo mínimo de 15 segundos do 3.8. Imagens podem exigir uma chamada de leitura antes da revisão factual. Uma investigação só recebe cobertura `reviewComplete` quando todas as entregas explícitas têm um resultado e uma explicação; “não confirmado” continua sendo uma conclusão inconclusiva, não uma confirmação.

## Modelos e ferramentas

| Componente | Uso | Evidência desta versão |
| --- | --- | --- |
| Gemini 3.5 Flash-Lite | Revisão factual, triagem de pedidos ambíguos e tradução de conclusões | A revisão recebe as evidências selecionadas pelo motor Universal. Usa `GEMINI_API_KEY`. |
| Gemini 3.8 Flash | Primeira reserva em caso de falha transitória ou de cota do modelo principal | Intervalo mínimo de 15 segundos entre chamadas. |
| Gemini 4 Hydrogen | Última reserva quando Flash-Lite e 3.8 Flash falham | Mantém o limite por minuto. |
| Keenable | Pesquisa e trechos de fontes públicas | Consulta sem chave exercitada ponta a ponta. |
| akta.pro | Busca de empresas por nome ou domínio | Consulta autenticada validada. A interface exibe as candidatas compatíveis com a busca e informa a quantidade no registro técnico. |
| Solari | Leitura isolada de uma fonte governamental quando o Keenable não retorna a página | O teste verifica a navegação somente leitura e o fechamento da sessão. A chamada real depende de uma chave e da opção `SOLARI_READ_PUBLIC_PAGES=1`. |
| FileClerk | Registro empresarial do Reino Unido por nome exato ou número | A opção Reino Unido e a autorização externa habilitam a consulta pública. O relatório cita o registro correspondente na Companies House. |

Os catálogos locais têm as mesmas chaves de texto nos dez idiomas. IDs, status e citações são preservados na troca. A tradução de conclusões já geradas é solicitada no modo detalhado e compartilha o mesmo limitador do Gemini. Nomes, domínios e trechos originais mantêm a identidade da fonte.

O campo aceita `.txt`, `.eml`, `.md`, `.csv`, `.json`, PDF com camada de texto, Word `.docx` e imagens PNG, JPG e WebP. São até quatro anexos, 2 MB por arquivo binário, 30 páginas por PDF e 10.000 caracteres no texto da pergunta e nos documentos combinados. O relatório guarda os trechos analisados e a interpretação da imagem. Relatórios finalizados ficam em SQLite por 30 dias por padrão. Investigações em andamento usam a memória do servidor.
