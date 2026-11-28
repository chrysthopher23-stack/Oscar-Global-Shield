# Validação da primeira versão

## Referência e evidência visual

Referência de design fornecida pelo autor do projeto em `Painel Oscar Global Shield_ Investigação Cibernética em Dois Modos-2.png`, com 1.672 × 941 pixels e os dois modos empilhados. A implementação foi observada em [prévia local](http://127.0.0.1:8765/) com capturas de tela na conversa e medições no navegador. Os painéis são estados alternáveis, com o mesmo conteúdo de investigação.

| Estado | Viewport | Conferência |
| --- | --- | --- |
| Simplificado escuro, com resultado | 1.440 × 850 px CSS | Coluna de navegação, retrato, formulário e resultado em paralelo. Acentos dourados no formulário e ciano no resultado. Sem overflow horizontal. |
| Simplificado claro, estado inicial | 1.440 × 850 px CSS | Captura conferida após alternar e recarregar. Títulos, campos, consentimento e ações legíveis. O retrato mantém seu fundo escuro e a legenda em alto contraste. |
| Detalhado escuro, caso concluído | 524 × 581 px CSS | Linha do tempo, engenharia social, trechos e fontes presentes. A largura compacta motivou o ajuste do empilhamento dos painéis. |
| Detalhado claro, caso concluído | 390 × 844 px CSS | Painéis empilhados com largura de conteúdo de 375 px. Quatro perguntas de transparência e sete fontes da investigação acessíveis. |

As capturas mostram o navegador nesta conversa. A imagem de referência descreve estados ilustrativos e tem proporções diferentes. A verificação comparou estrutura, legibilidade, paleta e evolução de estado, sem fazer correspondência pixel a pixel.

## Conferências de interface

- **Tipografia.** Inter nos textos latinos, fallback do sistema para hindi e chinês. Título, rótulos, ações e textos auxiliares mantêm hierarquia legível nas duas paletas.
- **Espaçamento.** A tela larga mantém retrato, formulário e resultado em colunas. Abaixo de 600 px, os painéis de investigação e evidências empilham. A verificação em 390 px mostrou ausência de rolagem horizontal.
- **Cores.** O tema escuro retém a base carvão com dourado e ciano da referência. O tema claro usa superfícies claras com acentos escurecidos e estados próprios para avisos.
- **Imagem e ícones.** O retrato de Soteria foi gerado a partir da referência, recriado para a coluna vertical e comprimido em WebP. Os ícones são Phosphor. O seletor de tema mostra apenas os ícones de sol e lua, com nome localizado para leitores de tela.
- **Conteúdo.** Formulário para mensagens, links, empresas e arquivos de texto. O resultado só exibe evidências de uma investigação executada. A tela detalhada inclui abas de verificação factual, engenharia social e vínculos, com estados explícitos para evidência insuficiente.

## Testes e correções

- A terceira consulta real retornava HTTP 400 com o prefixo de ponto no domínio excluído. Um teste isolado confirmou que o valor `ups.com` era aceito. Após o ajuste, as três consultas terminaram e retornaram sete fontes de cinco domínios no caso de teste em inglês. O teste automatizado cobre a regressão.
- O navegador confirmou a troca entre os seis idiomas, preservação do tema claro após recarregar, retorno ao escuro e troca entre sol e lua sem texto na interface. A investigação ao vivo mostrou os quatro gatilhos, as quatro perguntas de transparência e fontes. A checagem final do console não registrou erros ou avisos.
- A API local confirmou isolamento entre sessões, recusa de origem diferente e estado de cancelamento preservado. Os dez testes automatizados cobrem ainda fontes inventadas, falhas de provedor, limites de chamadas, tradução e isolamento de instruções embutidas.
- A revisão seguinte distinguiu o fim da análise local do fim da busca e da verificação factual. No navegador, a análise local marcou zero fontes e omitiu a etapa factual. Trocar o texto retirou a autorização anterior e retirou o resultado anterior do formulário. A busca com um texto de teste e domínio público registrou três chamadas ao Keenable e apresentou sete fontes. A suíte passou a ter onze testes.
- A revisão do modo detalhado conferiu as quatro colunas em 1.440 px, a linha vertical com horários reais, o painel de monitoramento com registro técnico separado e os trechos completos dos gatilhos. Em 390 px, os painéis se empilharam no tema claro sem rolagem horizontal. Os títulos da linha do tempo foram conferidos nos seis idiomas.
- Uma consulta ao vivo com um texto de teste e termos empresariais públicos retornou oito fontes pelo Keenable. O mapa mostrou duas relações prováveis com fontes do próprio domínio. O remetente e as afirmações da mensagem ficaram sem confirmação. O console ficou sem erros ou avisos. A suíte de 13 testes cobre a preservação das frases e a exigência de indícios para promover uma menção no mapa.
- No teste autenticado, o Hydrogen respondeu ao planejamento, atingiu o limite de 28 segundos na verificação factual e o 3.8 Flash concluiu o relatório. Após ajustar o nível de raciocínio, a rodada final levou 18 segundos, com duas respostas do Hydrogen, três do Keenable e uma da akta.pro. O relatório reuniu dez fontes. A revisão de identidade descartou sugestões da akta.pro sem correspondência e preservou o nome citado por inteiro no mapa. Uma consulta de controle à akta.pro encontrou o domínio público da empresa pesquisada. A suíte passou a ter 16 testes.
- A revisão do botão **Analisar** conferiu a centralização e a legibilidade dos seis rótulos em 390 px. No Chrome, a transformação do aro mudou entre leituras em repouso. Durante uma investigação real, o botão ficou desabilitado e o aro passou de 4 s para 0,7 s por volta. Ao concluir, voltou a 4 s e aceitou novas análises. Os dois testes da ordem de modelos chamaram o 3.8 Flash primeiro. O Hydrogen concluiu a verificação em ambos após indisponibilidade ou limite de tempo do Flash.
- Com o 3.5 Flash-Lite como principal, uma investigação autenticada levou 4,5 segundos, reuniu dez fontes e usou duas chamadas ao Lite. A verificação factual retornou duas afirmações sem confirmação. Os testes automatizados passaram a cobrir as três tentativas na ordem configurada, o teto de 15 tentativas por minuto no servidor e o intervalo de 15 segundos entre chamadas do 3.8 Flash.

## Pendências da versão

Treg e Solari aguardam credenciais para validação. A confirmação independente dos vínculos e a revisão do pacote oficial de testes ficam para uma etapa posterior. O checklist deste arquivo cobre a prévia local em uso.

## Tela inicial com a paleta aprovada

Referências a 1.672 × 941 px na pasta de imagens geradas da conversa. Tema claro em `exec-82bc39b8-cb7f-4be8-9148-dae32855302d.png` e tema escuro em `exec-44955432-f44a-47ec-837c-925fb5cd65ae.png`. As capturas da [prévia atualizada](http://127.0.0.1:8768/) mostram os dois temas após uma investigação real com dados públicos.

- **Tipografia.** O título central ocupa uma linha no desktop e a descrição está dividida em duas linhas. A revisão aumentou o tamanho dos textos do formulário e dos avisos.
- **Espaçamento.** Soteria e o cartão de resultado começam na mesma altura. Os cinco itens do rodapé formam um grupo centralizado sob as três colunas e se reorganizam em telas estreitas.
- **Cores.** O ciano mais escuro mantém o contraste sobre fundos claros. O tema escuro usa ciano vivo e ícones dourados no rodapé. A borda dos campos claros foi escurecida após as medições de contraste. O menor contraste entre os pares de texto medidos foi 4,94:1.
- **Imagem e ícones.** O retrato vertical identifica Soteria e a barra lateral fica com os atalhos de navegação. Os cinco ícones do rodapé acompanham rótulos traduzidos.
- **Conteúdo e estados.** O painel inicial mostra o que foi confirmado, o que merece atenção e o próximo passo conforme os dados da investigação. O botão Analisar continua centralizado. O formulário mantém um nome acessível.

Nos seis idiomas, a 1.366 × 768 px e 390 × 844 px, as 24 combinações de idioma, largura e tema passaram sem cortes de rótulos ou rolagem horizontal. O console permaneceu sem erros ou avisos. A suíte de 19 testes automatizados passou.

## Seletores segmentados e relatório de largura total

As duas referências aprovadas nesta revisão têm 1.487 × 1.058 px. A captura do modo simplificado escuro e a do detalhado claro foram comparadas lado a lado com os mockups anexados, usando o resultado de uma investigação real no app. Os seletores agrupam as duas opções por controle. No formulário, a legenda de Soteria, os cinco ícones do rodapé e a fonte da confirmação ficam visíveis. No relatório, a recomendação ocupa uma faixa logo após o veredito e as afirmações ganham largura para a evidência e a citação.

- Conferimos os seis idiomas da interface, os dois temas e os dois modos em desktop e em viewport estreito. As 48 combinações renderizaram sem rolagem horizontal e com o segmento ativo correto. A verificação cobre a interface e seus rótulos. As citações mantêm o idioma da fonte.
- Em uma origem local sem preferência salva, a página abriu no tema claro. Selecionar o escuro e recarregar preservou a escolha.
- O caso público confirmou o domínio de Casas Bahia. Conferimos o cartão de canais, as 11 fontes, a aba do mapa empresarial, a linha do tempo expandida com o registro técnico e os três formatos de exportação disponíveis.
- As bordas do botão e do bloco de ações mediram 3 px e 2 px. A sessão de verificação tinha redução de movimento ativada e os dois componentes exibiram o degradê estático nessa condição. O CSS compartilha as cores e a rotação entre os componentes.
- O contraste medido entre as cores principais do texto e os fundos base e de cartões teve mínimo de 4,99:1 no tema claro e de 9,03:1 no escuro.
- O relatório se empilhou em 455 px de largura efetiva com as fontes, ações e rótulos legíveis. A revisão final também verificou a marca em desktop e o fundo do relatório claro. O console ficou sem erros. Os 23 testes automatizados passaram.

final result: passed
