# Jarvis Híbrido – Projeto completo para Vercel (Frontend + Backend)

Este projeto entrega:
- **Frontend PWA** moderno (Perplexity + WebLLM + Imagem SD Turbo).
- **Backend** com duas rotas:
  - `POST /api/perplexity` → proxy para a API da Perplexity (usa `PERPLEXITY_API_KEY` no Vercel).
  - `POST /api/chatgpt-web` → **placeholder** (o frontend abre o site do ChatGPT via handoff).

## Como subir no Vercel (passo a passo)
1. Crie um repositório (ou faça upload deste ZIP no Vercel com “Import Project”).  
2. No painel do projeto, vá em **Settings → Environment Variables** e crie:
   - `PERPLEXITY_API_KEY` = `pxy-...` (valor da sua chave).  
3. Faça o **Deploy**.  
4. Abra a URL e teste: o frontend já chama `/api/perplexity` por padrão.

> Dica CLI: você pode usar `vercel env add PERPLEXITY_API_KEY production` e colar o valor quando solicitado.

## Onde edito o modelo do Perplexity?
- No frontend, em **⚙️ Configurações**, existe o campo “Modelo” (padrão `sonar`).  
- Consulte os modelos disponíveis na documentação oficial (model cards).

## Sobre o endpoint da Perplexity
- O backend usa `POST https://api.perplexity.ai/chat/completions` (formato **compatível com OpenAI Chat Completions**).  
- O handler Node.js lê seu prompt e repassa para a Perplexity, retornando o JSON original.

## WebLLM (local, 100% no navegador)
- Carregado sob demanda pelo frontend.
- Modelo padrão: `Llama-3.1-8B-Instruct-q4f32_1` (pode alterar nas Configurações).
- Requer **WebGPU** no dispositivo/desktop.

## Imagem (Stable Diffusion Turbo via ONNX Runtime Web)
- O frontend inclui o runtime e um placeholder.  
- Você deve indicar URLs dos **pesos** no `app.js` (função `generateImage`). Veja exemplos nos links abaixo.

## Fontes oficiais e confiáveis
- **Perplexity – Chat Completions**: https://docs.perplexity.ai/api-reference/chat-completions  
- **Perplexity – Quickstart (compatível com OpenAI)**: https://docs.perplexity.ai/getting-started/quickstart  
- **Perplexity – Compatibilidade Chat Completions**: https://docs.perplexity.ai/guides/chat-completions-guide  
- **Perplexity – Navegar modelos (model cards)**: https://docs.perplexity.ai/  
- **Vercel – Serverless Functions (Node.js)**: https://vercel.com/docs/functions/runtimes/node-js  
- **Vercel – Environment Variables**: https://vercel.com/docs/environment-variables  
- **Vercel CLI – `vercel env`**: https://vercel.com/docs/cli/env  
- **ONNX Runtime Web (WebGPU)**: https://onnxruntime.ai/docs/execution-providers/Web.html  

> Nota sobre modelos Perplexity: alguns nomes antigos (ex.: `llama-3.1-sonar-large-128k-online`) foram substituídos. Prefira modelos **atuais** como `sonar` / `sonar-reasoning` / `sonar-deep-research` conforme a página de modelos.
