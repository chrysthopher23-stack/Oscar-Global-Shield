# Oscar Global Shield

**Before you trust, verify.**

Antes de confiar, verifique.

O **Oscar Global Shield** é um projeto do **Oscar Hive** para ajudar pessoas a verificar mensagens, links, documentos e cobranças suspeitas. A **Soteria**, agente de investigação digital do projeto, identifica tentativas de pressão, consulta fontes públicas quando autorizada e mostra a evidência que sustenta cada conclusão.

**[Abrir a demonstração pública do Oscar Global Shield](https://oscar-global-shield.onrender.com/)**

A demonstração usa o plano gratuito do Render. Após 15 minutos sem tráfego, o servidor entra em repouso. Ao abrir o link, mantenha a aba aberta. A primeira resposta pode levar cerca de um minuto. O histórico desta instância pode ser apagado em reinicializações e novas publicações. Para guardar uma análise, use **Baixar auditoria**. [Limites do plano gratuito do Render](https://render.com/docs/free)

[Assistir à demonstração em inglês no YouTube](https://youtu.be/ejwHM6juN4M) · [Registro da investigação demonstrada](traces/us-billing.json) · [Resultados de validação em 32 casos](docs/validacao-modularizacao.md)

**Agentware Trap Pack** · [Primeira rodada, antes da consulta ao gabarito](tests/trap-pack/RESULTS.md) · [Segunda rodada, comparação e limitações](tests/trap-pack/RETEST.md). Cada rodada avaliou os mesmos 20 arquivos nos modos local e com consulta autorizada. O ambiente de teste bloqueou o tráfego externo e dispensou chaves de API.

## O problema

Uma comunicação enganosa pode copiar o visual de um site oficial e usar um fato verdadeiro para dar credibilidade a uma mentira. Uma marca pode ter uma campanha real, por exemplo, enquanto a mensagem inventa um prazo, omite as condições da oferta ou leva a pessoa a uma página clonada. A pesquisa precisa verificar a identidade do remetente, o endereço do site e cada afirmação relevante antes de orientar o próximo passo.

## Engenharia social e verificação dos fatos

A Soteria mostra quais trechos tentam influenciar a decisão da pessoa e qual ação a mensagem pede, como clicar, pagar ou informar dados. A análise identifica, por exemplo, os seguintes sinais.

- **Medo de perda** diante da ameaça de multa, bloqueio ou perda de um benefício.
- **Urgência** criada por contagens regressivas, prazos curtos ou apelos para agir imediatamente.
- **Escassez** alegada em avisos de últimas unidades, vagas limitadas ou promoções prestes a acabar.
- **Recompensa** prometida por meio de dinheiro, prêmios ou descontos supostamente imperdíveis, especialmente quando há pouco tempo para decidir.

O relatório verifica em separado o que a mensagem afirma e como ela tenta convencer. A Soteria distingue fatos confirmados, afirmações contrariadas por evidências, omissões relevantes e pontos ainda sem confirmação. A pressão é um sinal de alerta. A conclusão sobre fraude depende do conjunto de evidências.

## Exemplo de uso

Em um caso fictício, uma pessoa recebe um e-mail em nome de uma loja internacional com um desconto de 90% que supostamente acaba em 20 minutos. A loja tem uma campanha real, mas o e-mail aponta para uma página que imita a marca e pede pagamento imediato. A Soteria investiga o domínio, as condições da campanha no país indicado e a vigência anunciada. O relatório indica quais detalhes coincidem com a campanha real e se o prazo, o desconto e o site enviado têm respaldo nas fontes oficiais.

## Como a investigação funciona

1. Forneça uma mensagem, um e-mail, um link, um nome empresarial ou uma pergunta de verificação. Você pode combinar a pergunta com até quatro anexos, incluindo imagens, arquivos de texto, PDF com texto selecionável ou Word (`.docx`). Selecione o país ou a região quando tiver essa informação.
2. A Soteria identifica sinais de pressão e domínios no material. Com consulta externa autorizada, pesquisa fontes usando um nome público ou domínio. Quando Gemini está configurado, também gera a verificação factual com referências às evidências encontradas.
3. No **modo Simplificado**, leia os fatos confirmados, os pontos de atenção, os alertas críticos e as ações a evitar, conforme a evidência disponível. Abra **Ver relatório detalhado** para examinar a mesma investigação.

| Aba do relatório detalhado | O que você pode conferir |
| --- | --- |
| Verificação factual | As afirmações examinadas, as fontes citadas e a transparência comercial da oferta. |
| Engenharia social | Os gatilhos identificados e os trechos da mensagem que exerceram pressão. |
| Identificação empresarial | O domínio, a organização e a evidência de vínculos com as empresas citadas. |
| Principais contradições | Divergências documentadas entre a mensagem e as fontes, como endereços ou condições de uma campanha. |

Em **Canais da empresa**, consulte os dados públicos localizados, como site, registro, endereço, telefones, e-mail e WhatsApp, com a fonte de cada item. Em uma cobrança, a existência da empresa e a autoria do aviso exigem evidências distintas. Para confirmar uma dívida individual, consulte diretamente o credor por um canal oficial.

A interface atende em **dez idiomas**. Estão disponíveis português do Brasil, inglês, espanhol, alemão, hindi, chinês simplificado, árabe, francês, indonésio e russo. A interface árabe usa leitura da direita para a esquerda. As citações preservam o idioma original.

O tema inicial é claro. Use o seletor de sol e lua na barra superior para alternar entre os temas. O navegador guarda a preferência.

## Segurança e rastreabilidade

O servidor limita as ferramentas a consultas de leitura. **Monitoramento ao vivo** mostra a etapa atual e as chamadas. Para testar o controle humano, inicie uma segunda análise com consulta externa autorizada e clique em **Parar** enquanto estiver em andamento. A linha do tempo registra **Interrompida**. O servidor sinaliza o cancelamento das requisições em trânsito e impede o início de novas etapas. Uma chamada que já chegou ao provedor pode ter sido contabilizada. A Soteria compara as evidências obtidas com os dados relevantes para o caso e direciona as buscas complementares às lacunas. A linha do tempo mostra os horários das etapas e o registro técnico inclui o consumo informado pelos provedores. Em **Baixar auditoria**, o relatório está disponível em PDF, Word (`.docx`) e Markdown (`.md`). O histórico conserva os relatórios por 30 dias por padrão e pode ser reaberto no mesmo navegador após reiniciar o servidor. Veja a [arquitetura da Soteria](AGENT.md) e os [controles e limites](SAFETY.md).

## Estado do projeto e execução

Em um clone do repositório, use Node.js 22.13 ou posterior e npm. O modo local funciona sem credenciais.

```sh
npm ci
npm start
```

Abra [a aplicação local](http://localhost:8765), forneça o material e pressione **Analisar**. Com a consulta externa autorizada, o Keenable pode pesquisar pela rota pública sem chave. Com a opção desligada, o app analisa o texto localmente e informa o alcance da análise no relatório. Ao editar o conteúdo, a autorização de consulta é reiniciada.

Para usar Gemini, copie `.env.example` para `.env` e preencha `GEMINI_API_KEY` com a chave do projeto autorizado. O mesmo arquivo documenta as variáveis opcionais dos parceiros. Reinicie o servidor depois de mudar a configuração. Execute `npm test` para validar o fluxo e os controles. As integrações de reputação de URLs e o cache compartilhado são opcionais. Veja a [configuração das integrações](docs/configurar-integracoes.md).

O download em PDF usa o Chromium do Puppeteer. Se o ambiente pulou a instalação do navegador durante `npm ci`, rode `npx puppeteer browsers install chrome` uma vez no servidor.

Para configurar o servidor com HTTPS e armazenamento persistente, consulte o [guia de implantação](docs/implantacao.md).

## English summary

**[Try Oscar Global Shield online](https://oscar-global-shield.onrender.com/)**. The demo runs on Render’s free plan. After 15 minutes without traffic, the server goes to sleep. Keep the tab open on your first visit and allow about a minute for it to wake up. Use **Download audit** to keep a report across server restarts or deployments.

[Watch the English demo](https://youtu.be/ejwHM6juN4M). Soteria investigates a sample US billing notice from input to report. The demo also shows a second investigation being stopped. Inspect the [completed run](traces/us-billing.json) to see the public tool calls, responses, evidence and final status.

To try it yourself, run `npm ci` and `npm start` with Node.js 22.13 or later and open [the local app](http://localhost:8765). Select English and paste this sample message. **“Send your security code within 24 hours or your account will be blocked.”** Select **Analyze** to inspect the pressure tactics locally. Enable external lookup for public source research. The public Keenable route works without a personal API key. Model-assisted review requires a configured Gemini key. Use **Detailed** to inspect sources and **Download audit** to export the report.

For the event review, the repository includes the [agent architecture and tools](AGENT.md), [safety controls and limits](SAFETY.md), and [multilingual validation results](docs/validacao-modularizacao.md).

## Licença

[MIT](LICENSE.md).


## Atualizar um módulo

| Mudança | Onde trabalhar | Verificação |
| --- | --- | --- |
| Adicionar um menu | Crie o módulo em `public/menus/` e registre ID, chave de título, ícone e importação em `registry.js`. A navegação fornece o painel, carrega o módulo sob demanda e descarta respostas de uma navegação anterior. | Abra a seção, troque o idioma e volte ao Histórico. |
| Adicionar uma aba ao relatório | Crie a apresentação em `public/investigation/tabs/` e registre-a em `public/investigation/facts.js`. Os modos simplificado e detalhado usam os dados do mesmo caso. | Confira as citações e os casos antigos. |
| Alterar um idioma | Edite o catálogo correspondente em `shared/locales/`. Para um novo idioma, registre o catálogo, o nome, a direção de leitura e atualize as instruções de idioma do modelo e as regras locais aplicáveis. | Confira paridade de chaves, direção, interface e exportações. |
| Trocar um provedor | Atualize seu adaptador e a composição em `src/providers.js`. Os limites e o fallback do Gemini ficam em `src/providers/`. As regras de coleta ficam em `src/investigation/research.js`. | Simule sucesso, falha, cota e cancelamento. Compare chamadas. |
| Adicionar dados ao relatório | Declare o campo público em `src/report-contract.js`. Trate sua ausência no histórico. O modelo de exportação e os formatadores ficam em `src/reports/`. | Confira persistência, citações e exportação. |

`npm test` executa os testes do motor e abre um Chromium sem interface para percorrer os menus, o histórico e as quatro abas nos dez idiomas e nos dois temas. A bateria de navegação usa histórico em memória e analisa a mensagem de teste em modo local.
