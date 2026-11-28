# Soteria

Soteria investiga comunicações potencialmente enganosas. O fluxo separa sinais no conteúdo, pesquisas públicas e afirmações sustentadas por evidências.

## Fluxo

1. O servidor valida o conteúdo, o tipo, a preferência de idioma, a região e a autorização de consulta.
2. A análise local extrai domínios, gatilhos, ações solicitadas e afirmações que poderão ser verificadas. Os padrões de pressão cobrem os seis idiomas da interface. Os trechos do conteúdo são delimitados por frases ou linhas após o mascaramento de identificadores.
3. Com Gemini e autorização, o motor pode extrair uma entidade pública e um assunto curto. Na ausência de um nome público, o domínio do remetente observado em um cabeçalho tem prioridade sobre links incorporados. O Keenable pesquisa a identidade, a alegação e outras origens. A última consulta evita os domínios da primeira. As fontes são deduplicadas pela URL canônica e limitadas por domínio. Origens editoriais compartilhadas ainda exigem revisão.
4. O mapa começa com a comunicação e inclui nomes citados em padrões de cobrança e empresas candidatas da akta.pro que correspondam ao nome ou domínio pesquisado. Uma menção com trecho do próprio domínio que menciona a entidade e a relação pode aparecer como indício. A origem e a cobrança exigem verificações próprias. A extração local dos nomes cobre padrões de português, inglês, espanhol e alemão. Os nomes extraídos localmente para o mapa ficam fora das consultas direcionadas ao buscador. O Treg é uma rota complementar quando o Keenable falha ou não retorna fontes.
5. A transparência comercial identifica propostas explícitas e sinais de pressão ou exclusividade no próprio texto. Quando há Gemini e fontes, o modelo propõe verificações. Uma conclusão comercial sobre os fatos exige uma passagem do material analisado e outra em uma fonte citada. A relevância semântica continua dependendo da qualidade da análise e da revisão humana.
6. O navegador apresenta a mesma investigação em dois modos e permite baixar os eventos para auditoria. A linha do tempo registra as etapas reais. O monitoramento reúne seus estados e disponibiliza o registro técnico das consultas. O sistema registra a etapa de verificação factual apenas se tiver chamado o Gemini com evidências.

## Modelos e ferramentas

| Componente | Uso | Evidência desta versão |
| --- | --- | --- |
| Gemini 3.5 Flash-Lite | Modelo principal para planejamento, verificação factual e tradução de conclusões | Chamadas de planejamento e verificação factual validadas pela API. Usa `GEMINI_API_KEY`. |
| Gemini 3.8 Flash | Primeira reserva em caso de falha transitória ou de cota do modelo principal | Intervalo mínimo de 15 segundos entre chamadas. |
| Gemini 4 Hydrogen | Segunda reserva após falha transitória ou de cota do 3.8 Flash | Planejamento e verificação factual validados pela API. |
| Keenable | Pesquisa e trechos de fontes públicas | Consulta sem chave exercitada ponta a ponta. |
| akta.pro | Busca de empresas por nome ou domínio | Consulta autenticada validada. A interface exibe as candidatas compatíveis com a busca e informa a quantidade no registro técnico. |
| Treg | Pesquisa de contingência com teto de custo zero por chamada | Adaptador preparado. Validação de conta e da disponibilidade de uma rota grátis pendente. |
| Solari | Verificação autenticada da conexão | Navegação de evidências e validação de conta pendentes. |

Os catálogos locais têm as mesmas chaves de texto nos seis idiomas. IDs, status e citações são preservados na troca. A tradução de conclusões já geradas é solicitada no modo detalhado e compartilha o mesmo limitador do Gemini. Nomes, domínios e trechos originais mantêm a identidade da fonte.

Os casos ficam em memória e expiram em duas horas. A versão atual aceita arquivos de texto, `.eml`, Markdown, CSV e JSON dentro do limite do formulário. Processamento de PDF e Word, histórico persistente, confirmação independente de vínculos e implantação pública ficam para etapas posteriores.
