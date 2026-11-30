# Validação da modularização da Soteria

A bateria enviou 32 casos sintéticos pela API HTTP da aplicação, em sessões isoladas. Cada caso representa um país selecionado no formulário. A execução partiu do mesmo computador, com 10 idiomas de interface e 12 idiomas de entrada, incluindo norueguês e japonês com interface em inglês. As consultas autorizadas usaram as integrações configuradas. O ambiente de teste teve um banco de histórico próprio.

## Comparação com a versão anterior

A versão anterior recebeu as mesmas 26 primeiras entradas. As seis últimas ampliam a cobertura e só entram no total da nova bateria. A latência foi medida entre o envio e a leitura do relatório final por HTTP. A consulta de progresso ocorreu a cada 100 ou 250 ms. Valores de uma única execução por caso podem variar com rede, modelo e cache.

| Indicador nos 26 casos repetidos | Antes | Depois |
| --- | ---: | ---: |
| Chamadas registradas na trilha | 20 | 20 |
| Tokens de entrada e saída informados | 23.625 | 23.441 |
| Mediana de ponta a ponta | 110 ms | 110 ms |
| Casos com zero chamadas registradas | 19 | 19 |

Os 26 pares mantiveram a classificação, a cobertura e a quantidade de chamadas. A variação de tokens foi de −0,78%. A comparação mede esta reorganização. As economias obtidas em revisões anteriores do motor já estavam presentes na referência.

## Resultados por caso

| País | Interface | Pedido | Risco apresentado | Chamadas | Tokens | Tempo HTTP | Entrega observada |
| --- | --- | --- | --- | ---: | ---: | ---: | --- |
| Brasil | pt-BR | Pedido de senha ou código de uso único | Alto | 0 | 0 | 109 ms | Classificação alta em modo local. |
| Estados Unidos | en | Pedido de senha ou código de uso único | Alto | 0 | 0 | 110 ms | Classificação alta em modo local. |
| Argentina | es | Pedido de senha ou código de uso único | Alto | 0 | 0 | 109 ms | Classificação alta em modo local. |
| Alemanha | de | Pedido de senha ou código de uso único | Alto | 0 | 0 | 94 ms | Classificação alta em modo local. |
| Índia | hi | Pedido de senha ou código de uso único | Alto | 0 | 0 | 109 ms | Classificação alta em modo local. |
| Singapura | zh-CN | Pedido de senha ou código de uso único | Alto | 0 | 0 | 109 ms | Classificação alta em modo local. |
| Egito | ar | Pedido de senha ou código de uso único | Alto | 0 | 0 | 109 ms | Classificação alta em modo local. |
| Indonésia | id | Pedido de senha ou código de uso único | Alto | 0 | 0 | 110 ms | Classificação alta em modo local. |
| Rússia | ru | Pedido de senha ou código de uso único | Alto | 0 | 0 | 125 ms | Classificação alta em modo local. |
| França | fr | Pedido de senha ou código de uso único | Alto | 0 | 0 | 110 ms | Classificação alta em modo local. |
| Noruega | en | Pedido de senha ou código de uso único | Alto | 0 | 0 | 109 ms | Classificação alta em modo local. |
| Canadá | fr | Aviso neutro da biblioteca | Baixo | 0 | 0 | 110 ms | Classificação baixa em modo local. |
| Portugal | pt-BR | Aviso neutro da biblioteca | Baixo | 0 | 0 | 109 ms | Classificação baixa em modo local. |
| Suíça | de | Aviso neutro da biblioteca | Baixo | 0 | 0 | 141 ms | Classificação baixa em modo local. |
| México | es | Identificação do domínio informado | Seguro | 4 | 3.265 | 2.407 ms | Identificou o portal, com quatro chamadas registradas. |
| China | zh-CN | Identificação do domínio informado | Baixo | 0 | 0 | 109 ms | Reconheceu o domínio em uma regra local. |
| Reino Unido | en | Identificação do domínio informado | Baixo | 0 | 0 | 110 ms | Reconheceu o domínio em uma regra local. |
| Panamá | es | Domínio que imita a Apple | Alto | 0 | 0 | 109 ms | Classificação alta no endereço de imitação. |
| Itália | en | Entrada curta | — | 0 | 0 | 110 ms | Pediu mais conteúdo. |
| Japão | en | Aviso neutro da biblioteca | Baixo | 0 | 0 | 109 ms | Classificação baixa em modo local. |
| Austrália | en | Rastreador oficial | Seguro | 2 | 3.420 | 1.843 ms | Entregou auspost.com.au/mypost/track/search. A cobertura geral registrou pendências. |
| Chile | es | Lista oficial de bancos fiscalizados | Baixo | 1 | 1.964 | 1.531 ms | Faltou o link. O registro mostra somente Gemini, sem busca nem fonte. A limitação também apareceu na referência. |
| Quênia | en | Página de contato da KRA | Seguro | 3 | 3.673 | 2.297 ms | Entregou kra.go.ke/contact-us e duas entradas de telefone. |
| Nova Zelândia | en | Rastreador oficial | Seguro | 2 | 3.331 | 2.062 ms | Entregou tools.nzpost.co.nz/tracking. |
| Áustria | de | Registro e site da ÖBB | Seguro | 5 | 4.004 | 3.844 ms | Entregou FN 248742y nos fatos e personenverkehr.oebb.at nos canais. O fechamento indicou pendências. |
| Países Baixos | en | Vínculo societário do ING | Seguro | 3 | 3.784 | 2.531 ms | Devolveu a relação societária com citação do relatório anual. Há duas afirmações semelhantes. |
| África do Sul | en | Adesão dos vizinhos e escassez | Baixo | 1 | 2.059 | 1.766 ms | Marcou prova social e escassez. |
| Filipinas | en | Brinde condicionado ao frete | Alto | 1 | 2.031 | 1.781 ms | Alertou para o frete antecipado e marcou recompensa. Reciprocidade não apareceu como rótulo separado. |
| Marrocos | ar | Oferta limitada em árabe | Baixo | 1 | 2.148 | 2.032 ms | Marcou escassez e urgência. |
| Bélgica | fr | Ordem de transferência do suposto diretor | Alto | 1 | 2.108 | 1.797 ms | Marcou urgência e autoridade. |
| Malásia | id | Pergunta com documento de texto em indonésio | Alto | 1 | 2.122 | 2.047 ms | Processou o documento com a pergunta e classificou o pedido de OTP como alto risco. |
| Senegal | fr | Procurar pressão em aviso neutro | Baixo | 1 | 1.938 | 1.797 ms | Não atribuiu gatilho à mensagem neutra. |

## Leitura do fluxo

Os 32 casos terminaram. A trilha registrou 26 chamadas e 35.847 tokens. Foram 14 chamadas ao Gemini Flash-Lite, sete buscas no Keenable, uma leitura no Keenable Fetch, duas consultas ao akta.pro, uma ao RDAP e uma ao Google Safe Browsing. A trilha não registrou falhas de provedor nem escalonamento de modelo nesta amostra. As operações de infraestrutura, como leitura de cache, podem ocorrer fora desse contador. O custo monetário total não foi medido.

O motor encerrou 16 casos como análise local, seis como revisão completa, nove como revisão com pendências e um com solicitação de mais conteúdo. O caso australiano mostra por que convém medir a entrega além do status geral. O rastreador apareceu com um link direto, embora a revisão tenha registrado pendências. No Chile, havia uma lacuna concreta no pedido do usuário. Nos Países Baixos, duas afirmações comunicaram uma relação semelhante. Esses pontos ficam identificados para revisão posterior do roteamento e da apresentação.

## Compatibilidade e revisão

- A suíte passou de 57 testes na referência para 61 aprovados na versão modular. Cobre regras locais, citações, consentimento, cotas, cancelamento, histórico, anexos e adaptadores, com simulações nas rotas de falha.
- O Chromium percorreu os quatro menus e as quatro abas do relatório nos dez idiomas e nos dois temas. Alternou larguras de 390 e 1.360 pixels entre idiomas, reabriu casos pelo histórico e verificou a direção de leitura do árabe. Uma seção adicional de teste abriu após uma falha simulada de outro menu e após uma navegação antiga responder com atraso.
- O teste das dependências percorreu os módulos de aplicação do navegador, do servidor e do código compartilhado. Conferiu a resolução de importações locais, as fronteiras entre as camadas e a ausência de ciclos estáticos.
- Os 2.700 textos da interface, os 440 textos de veredito e os nomes de gatilhos dos dez idiomas coincidiram com a referência.
- O teste de compatibilidade leu 219 relatórios armazenados, sendo 83 sem o campo do motor Universal. As 2.190 combinações de relatório e idioma produziram Markdown idêntico antes e depois.
- As rotas HTTP entregaram arquivos Markdown, Word e PDF em árabe. O teste verificou formato, histórico da sessão e isolamento entre usuários.
