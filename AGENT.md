# Soteria

Soteria investiga comunicações potencialmente enganosas. O fluxo separa sinais no conteúdo, pesquisas públicas e afirmações sustentadas por evidências.

## Fluxo

1. O servidor valida o conteúdo, a preferência de idioma, a região e a autorização de consulta. O campo aceita texto direto e até quatro anexos no mesmo caso. Com autorização, o Gemini lê as imagens e a Soteria usa o texto visível junto da pergunta e dos demais anexos.
2. A análise local extrai domínios, gatilhos, ações solicitadas e afirmações que poderão ser verificadas. Os padrões de pressão cobrem os seis idiomas da interface. Os trechos do conteúdo são delimitados por frases ou linhas após o mascaramento de identificadores.
3. Com Gemini e autorização, o motor pode extrair uma entidade pública e um assunto curto. Na ausência de um nome público, o domínio do remetente observado em um cabeçalho tem prioridade sobre links incorporados. O Keenable pesquisa a identidade, a alegação e outras origens. A última consulta evita os domínios da primeira. As fontes são deduplicadas pela URL canônica e limitadas por domínio. Origens editoriais compartilhadas ainda exigem revisão.
4. A Soteria identifica contrapartes públicas citadas no texto. A pesquisa faz consultas por empresa no domínio observado e procura fontes que mencionem o par de organizações. O mapa inclui empresas candidatas da akta.pro. A revisão do Gemini examina se a relação foi divulgada por uma das partes ou corroborada por ambas. Cada conclusão exige trecho literal da fonte. A confirmação bilateral exige fontes de domínios distintos. A autoria da mensagem e a cobrança individual exigem verificações próprias. O Treg é uma rota complementar quando o Keenable falha ou retorna poucas origens.
5. A transparência comercial identifica propostas explícitas e sinais de pressão ou exclusividade no próprio texto. Quando há Gemini e fontes, o modelo propõe verificações. Uma conclusão comercial sobre os fatos exige uma passagem do material analisado e outra em uma fonte citada. A relevância semântica continua dependendo da qualidade da análise e da revisão humana.
6. O navegador apresenta a mesma investigação em dois modos. O servidor exporta o relatório com verificação factual, sinais, vínculos, fontes, linha do tempo e registro técnico em PDF, Word ou Markdown, sem novas consultas aos provedores da investigação. O sistema registra a etapa de verificação factual quando chama o Gemini com evidências e recebe uma revisão processável.

As consultas de domínio usam o endereço exato e consideram o país selecionado. Uma confirmação exige citação direta de uma publicação da empresa, do grupo controlador ou de uma autoridade. A busca inicial pode reunir até 14 fontes nesse fluxo e reserva uma consulta para contato. O cartão Canais da empresa exibe o site confirmado e os dados públicos localizados em páginas oficiais, com fonte por campo. As ações recomendadas usam os sinais e o resultado de cada caso, também nos arquivos exportados.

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

Após revisar o primeiro conjunto de fontes, o motor calcula quais afirmações, vínculos, sinais de afiliação e tipos de canais ainda precisam de evidência. Para condições de uma lei ou programa público, procura uma citação oficial para cada condição. Para um domínio não confirmado, busca a referência institucional ao endereço exato. Para contatos, direciona separadamente a pesquisa para suporte e vendas ou para registro e endereço. Para um vínculo divulgado por uma empresa, procura evidência de outra origem. O complemento admite uma rodada de até oito consultas, leitura de até quatro páginas e uma revisão adicional do modelo quando houver material novo. O sistema preserva resultados já sustentados e deixa as conclusões em aberto quando ainda falta evidência. A prancheta orienta o motor e a linha do tempo registra a execução do caso.

## Modelos e ferramentas

| Componente | Uso | Evidência desta versão |
| --- | --- | --- |
| Gemini 3.5 Flash-Lite | Modelo principal para planejamento, verificação factual e tradução de conclusões | Chamadas de planejamento e verificação factual validadas pela API. Usa `GEMINI_API_KEY`. |
| Gemini 3.8 Flash | Primeira reserva em caso de falha transitória ou de cota do modelo principal | Intervalo mínimo de 15 segundos entre chamadas. |
| Gemini 4 Hydrogen | Segunda reserva após falha transitória ou de cota do 3.8 Flash | Planejamento e verificação factual validados pela API. |
| Keenable | Pesquisa e trechos de fontes públicas | Consulta sem chave exercitada ponta a ponta. |
| akta.pro | Busca de empresas por nome ou domínio | Consulta autenticada validada. A interface exibe as candidatas compatíveis com a busca e informa a quantidade no registro técnico. |
| Treg | Pesquisa de contingência com teto de custo zero por chamada | O teste verifica o adaptador e o teto. A chamada autenticada depende de um token com uma rota grátis disponível. |
| Solari | Leitura isolada de uma fonte governamental quando o Keenable não retorna a página | O teste verifica a navegação somente leitura e o fechamento da sessão. A chamada real depende de uma chave e da opção `SOLARI_READ_PUBLIC_PAGES=1`. |
| FileClerk | Registro empresarial do Reino Unido por nome exato ou número | A opção Reino Unido e a autorização externa habilitam a consulta pública. O relatório cita o registro correspondente na Companies House. |

Os catálogos locais têm as mesmas chaves de texto nos seis idiomas. IDs, status e citações são preservados na troca. A tradução de conclusões já geradas é solicitada no modo detalhado e compartilha o mesmo limitador do Gemini. Nomes, domínios e trechos originais mantêm a identidade da fonte.

O campo aceita `.txt`, `.eml`, `.md`, `.csv`, `.json`, PDF com camada de texto, Word `.docx` e imagens PNG, JPG e WebP. São até quatro anexos, 2 MB por arquivo binário, 30 páginas por PDF e 10.000 caracteres no texto da pergunta e nos documentos combinados. O relatório guarda os trechos analisados e a interpretação da imagem. Relatórios finalizados ficam em SQLite por 30 dias por padrão. Investigações em andamento usam a memória do servidor.
