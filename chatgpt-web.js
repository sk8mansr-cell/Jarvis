export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method Not Allowed' });
  }
  // Placeholder seguro: por padrão, não automatiza o site do ChatGPT aqui.
  // Quando quiser, você poderá configurar automação headless no backend.
  // Por ora, o frontend usa "handoff": copia o prompt e abre https://chat.openai.com/
  return res.status(501).json({ 
    error: 'Não configurado. Use o botão ↗️ no frontend para abrir o ChatGPT.',
    nextStep: 'Quando quiser, ativamos um conector seguro aqui.'
  });
}
