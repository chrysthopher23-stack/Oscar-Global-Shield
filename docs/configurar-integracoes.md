# Credenciais do Oscar Global Shield

Copie [`.env.example`](../.env.example) para `.env` na raiz do projeto e preencha apenas as integrações que quiser usar. Como alternativa, o servidor lê `SAFE_BROWSING_API_KEY`, `WEB_RISK_API_KEY`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` e `KEENABLE_API_KEY` de um arquivo local chamado `.env.integrations`. Os dois arquivos com valores reais ficam fora do Git. Reinicie o servidor depois de salvar. Um valor já definido no ambiente ou em `.env` tem prioridade.

## Google Safe Browsing para uso não comercial

1. Na [página Safe Browsing API do Google Cloud](https://console.cloud.google.com/apis/library/safebrowsing.googleapis.com), selecione o projeto desejado e clique em **Ativar**.
2. Abra [APIs e serviços → Credenciais](https://console.cloud.google.com/apis/credentials) no mesmo projeto. Clique em **Criar credenciais → Chave de API**.
3. Dê à chave o nome **Oscar Global Shield — Safe Browsing**. Em **Restrições de API**, selecione apenas **Safe Browsing API** e salve. Cole o valor em `SAFE_BROWSING_API_KEY`.

O [Google reserva o Safe Browsing para uso não comercial](https://developers.google.com/safe-browsing/reference). Para uso comercial, o caminho é o [Web Risk](https://docs.cloud.google.com/web-risk/docs/detect-malicious-urls), com a chave em `WEB_RISK_API_KEY`. Preencha só um dos dois campos para escolher o serviço.

## Upstash Redis

1. Abra o [console Upstash](https://console.upstash.com/), selecione **Redis** e clique em **Create Database**.
2. Nome sugerido para o banco: `oscar-global-shield-cache`. Selecione o plano gratuito se estiver disponível no painel.
3. Na aba **Connect → REST**, copie os valores de `UPSTASH_REDIS_REST_URL` e `UPSTASH_REDIS_REST_TOKEN`. Use o token com permissão de escrita para o app ler e gravar o cache. [Documentação do Upstash](https://upstash.com/docs/redis/features/restapi).

## Keenable

Abra o [painel de chaves do Keenable](https://app.keenable.ai/console/api-keys). Copie uma chave disponível ou crie uma com o nome **Oscar Global Shield**. Cole em `KEENABLE_API_KEY`. Deixe esse campo vazio para continuar na consulta pública.
