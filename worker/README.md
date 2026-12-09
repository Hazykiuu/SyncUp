# Proxy do Gemini (Cloudflare Worker)

O SyncUp usa o Gemini para dar gênero aos artistas (eras do gosto). A chave do Gemini não pode ficar no site: ele é público, e o Google bloqueia chave do Gemini exposta na internet. A chave fica só neste Worker, como *secret*.

O Worker:
- aceita só pedidos do site (`hazykiuu.github.io` e o servidor local da porta 7871);
- aceita só a rota `/generos`, com até 40 nomes de artistas, e monta aqui dentro o pedido ao Gemini;
- limita a 20 pedidos por minuto por IP;
- não guarda nada.

## Publicar (uma vez)

1. Crie uma conta grátis em <https://dash.cloudflare.com/sign-up>.
2. Gere uma chave nova do Gemini em <https://aistudio.google.com/apikey>, sem cadastrar cartão.
3. Na pasta `worker`, rode:

```powershell
npx wrangler login
```

```powershell
npx wrangler deploy
```

```powershell
npx wrangler secret put GEMINI_CHAVE
```

O último comando pede a chave. Cole a chave ali, no terminal, e em nenhum outro lugar.

4. O `deploy` mostra o endereço do Worker (algo como `https://syncup-ia.<sua-conta>.workers.dev`; o do SyncUp é `https://syncup-ia.syncup.workers.dev`). Esse endereço vai em `ENDERECO_IA`, no `site/app/js/ia.js`. Ele não é segredo.

## Conferir

Um pedido de outra origem precisa voltar 403:

```powershell
curl.exe -s -o NUL -w "%{http_code}" -X POST -H "Origin: https://outro.site" https://syncup-ia.SUA-CONTA.workers.dev/generos
```

Os testes ficam em `tests/js/proxy-gemini.test.mjs` (`node --test tests/js/*.test.mjs`).
