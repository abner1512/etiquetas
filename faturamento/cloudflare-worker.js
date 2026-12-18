// Intermediário (Cloudflare Worker) entre o Painel de Faturamento e a API da SoftUp.
// Motivo: a API da SoftUp não libera chamadas vindas de páginas da web (CORS).
// O Worker só repassa a chamada e devolve a resposta. Não guarda nada (nem as chaves).
//
// Segurança:
// - Só aceita chamadas vindas do endereço do painel (ORIGENS).
// - Só repassa endpoints de CONSULTA (wsconsulta...). Criar, alterar e apagar ficam bloqueados.
// - Só fala com o servidor da SoftUp (ALVO).

const ALVO = 'https://api64.erpgestao.com.br/sistema/rest/api_sgo/';
const ORIGENS = ['https://abner1512.github.io'];

export default {
  async fetch(req) {
    const origem = req.headers.get('Origin') || '';
    const cors = {
      'Access-Control-Allow-Origin': ORIGENS.includes(origem) ? origem : ORIGENS[0],
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Max-Age': '86400',
      'Vary': 'Origin',
    };

    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (req.method !== 'POST') return new Response('Use POST', { status: 405, headers: cors });
    if (!ORIGENS.includes(origem)) return new Response('Origem não permitida', { status: 403, headers: cors });

    const endpoint = new URL(req.url).pathname.replace(/^\/+|\/+$/g, '');
    if (!/^wsconsulta[a-z]*$/i.test(endpoint)) {
      return new Response(JSON.stringify({ error: { code: '403', message: 'Só endpoints de consulta são permitidos' } }),
        { status: 403, headers: { ...cors, 'Content-Type': 'application/json' } });
    }

    const resp = await fetch(ALVO + endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: await req.text(),
    });
    return new Response(resp.body, {
      status: resp.status,
      headers: { ...cors, 'Content-Type': resp.headers.get('Content-Type') || 'application/json' },
    });
  },
};
