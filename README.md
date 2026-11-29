# Oscar Global Shield

**Before you trust, verify.**

Antes de confiar, verifique.

O **Oscar Global Shield** é um projeto do **Oscar Hive** para ajudar pessoas a verificar mensagens, links, documentos e cobranças suspeitas. A **Soteria**, agente de investigação digital do projeto, vai identificar tentativas de pressão, verificar as afirmações em fontes independentes e explicar o que conseguiu comprovar.

## O problema

Uma comunicação enganosa pode copiar o visual de um site oficial e usar um fato verdadeiro para dar credibilidade a uma mentira. Uma marca pode ter uma campanha real, por exemplo, enquanto a mensagem inventa um prazo, omite as condições da oferta ou leva a pessoa a uma página clonada. A pesquisa precisa verificar a identidade do remetente, o endereço do site e cada afirmação relevante antes de orientar o próximo passo.

## Engenharia social e verificação dos fatos

A Soteria vai mostrar quais trechos tentam influenciar a decisão da pessoa e qual ação a mensagem pede, como clicar, pagar ou informar dados. A análise vai identificar sinais como:

- **Medo de perda** diante da ameaça de multa, bloqueio ou perda de um benefício.
- **Urgência** criada por contagens regressivas, prazos curtos ou apelos para agir imediatamente.
- **Escassez** alegada em avisos de últimas unidades, vagas limitadas ou promoções prestes a acabar.
- **Recompensa** prometida por meio de dinheiro, prêmios ou descontos supostamente imperdíveis, especialmente quando há pouco tempo para decidir.

O relatório vai verificar em separado o que a mensagem afirma e como ela tenta convencer. A Soteria vai distinguir fatos confirmados, afirmações contrariadas por evidências, omissões relevantes e pontos ainda sem confirmação. A pressão é um sinal de alerta. A conclusão sobre fraude depende do conjunto de evidências.

## Exemplo de uso

Em um caso fictício, uma pessoa recebe um e-mail em nome de uma loja internacional com um desconto de 90% que supostamente acaba em 20 minutos. A loja tem uma campanha real, mas o e-mail aponta para uma página que imita a marca e pede pagamento imediato. A Soteria vai conferir o domínio, as condições da campanha no país indicado e a vigência anunciada. O relatório vai explicar quais detalhes coincidem com a campanha real e se o prazo, o desconto e o site enviado têm respaldo nas fontes oficiais.

## Como a investigação funciona

1. Forneça uma mensagem, um e-mail, um link, um nome empresarial ou uma pergunta de verificação. Você pode combinar a pergunta com até quatro anexos, incluindo imagens, arquivos de texto, PDF com texto selecionável ou Word (`.docx`). Selecione o país ou a região quando tiver essa informação.
2. A Soteria identifica sinais de pressão e domínios no material. Com consulta externa autorizada, pesquisa fontes usando um nome público ou domínio. Quando Gemini está configurado, também gera a verificação factual com referências às evidências encontradas.
3. O **modo simplificado** resume o resultado e o próximo passo seguro. O **modo detalhado** reúne monitoramento, linha do tempo, verificação factual, sinais de engenharia social, identificação empresarial, mapa de relações, fontes e recomendações. O mapa indica quando um nome só aparece na mensagem e quando há indício em uma fonte pública.

O projeto tem alcance mundial e foi pensado para pessoas idosas, pequenos empreendedores e usuários com pouca experiência em segurança digital. Escolha entre inglês, português do Brasil, hindi, chinês simplificado, espanhol e alemão. As citações do conteúdo analisado e das fontes preservam o idioma original.

O tema inicial é claro. Use o seletor de sol e lua na barra superior para alternar entre os temas. O navegador guarda a preferência.

## Segurança e rastreabilidade

O servidor restringe as consultas a integrações de leitura, acompanha o andamento e permite interromper a investigação. A Soteria compara as evidências obtidas com os dados relevantes para o caso e direciona as buscas complementares às lacunas. A linha do tempo mostra os horários das etapas e o registro técnico inclui o consumo informado pelos provedores. Em **Baixar auditoria**, o relatório está disponível em PDF, Word (`.docx`) e Markdown (`.md`). O histórico conserva os relatórios por 30 dias por padrão e pode ser reaberto no mesmo navegador após reiniciar o servidor. Veja a [arquitetura da Soteria](AGENT.md) e os [controles e limites](SAFETY.md).

## Estado do projeto e execução

**Primeira versão em desenvolvimento.** É preciso ter Node.js 22.13 ou posterior e npm.

```sh
npm ci
npm start
```

Abra [a aplicação local](http://localhost:8765), forneça o material e pressione **Analisar**. Com a consulta externa autorizada, o Keenable pode pesquisar pela rota pública sem chave. Com a opção desligada, o app analisa o texto localmente e informa o alcance da análise no relatório. Ao editar o conteúdo, a autorização de consulta é reiniciada.

Para usar Gemini, copie `.env.example` para `.env` e preencha `GEMINI_API_KEY` com a chave do projeto autorizado. O mesmo arquivo documenta as variáveis opcionais dos parceiros. Reinicie o servidor depois de mudar a configuração. Execute `npm test` para validar o fluxo e os controles.

O download em PDF usa o Chromium do Puppeteer. Se o ambiente pulou a instalação do navegador durante `npm ci`, rode `npx puppeteer browsers install chrome` uma vez no servidor.

Para configurar o servidor com HTTPS e armazenamento persistente, consulte o [guia de implantação](docs/implantacao.md).

## English summary

Oscar Global Shield is a digital protection project by Oscar Hive. Soteria identifies social engineering cues, retrieves public sources, and offers a plain-language summary and a detailed audit view. Gemini can add evidence-linked fact checks when configured. Run `npm ci` and `npm start` with Node.js 22.13 or later. Open [the local application](http://localhost:8765), enter a message or a public organization name, and enable external lookup to run a live search.

## Licença

[MIT](LICENSE.md).
