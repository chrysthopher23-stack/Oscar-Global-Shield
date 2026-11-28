# Implantação do Oscar Global Shield

O aplicativo usa um processo Node.js 22.13 ou posterior, SQLite no disco local e Chromium para exportar PDF. Use uma VM ou um serviço de hospedagem com processo persistente e volume gravável. Um único processo mantém o limitador conjunto de chamadas e as investigações em andamento.

1. Faça checkout da versão que será publicada e execute `npm ci`. Se o Chromium não tiver sido instalado, execute `npx puppeteer browsers install chrome` com a conta que roda o app. Instale as dependências de sistema da plataforma para executar o Chromium com sandbox.
2. Configure `HOST`, `PORT`, `APP_ORIGIN` e `HISTORY_PATH`. Use `APP_ORIGIN=https://seu-dominio` e aponte `HISTORY_PATH` para um arquivo no volume persistente privado. O prazo padrão é 30 dias e pode ser ajustado em `HISTORY_DAYS`.
3. Guarde as chaves externas no gerenciador de segredos da hospedagem. Use `.env.example` como referência. A consulta continua dependendo da autorização escolhida no formulário.
4. Execute `npm start` como serviço e encaminhe o tráfego HTTPS pelo proxy. Preserve o cabeçalho `Host` com o domínio público, encaminhe `/health` e configure o proxy para permitir corpos JSON de pelo menos 11 MB se for oferecer os quatro anexos máximos.
5. Abra `/health` no domínio público e confira a origem HTTPS. Teste uma análise local, uma consulta autorizada, os três downloads e a recuperação do relatório no mesmo navegador após reiniciar o serviço. Em um navegador separado, confirme que a URL do relatório não dá acesso ao caso.
