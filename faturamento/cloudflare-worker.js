// Intermediário (Cloudflare Worker) do Painel de Faturamento.
//
// 1) Repassa as CONSULTAS para a API da SoftUp (que bloqueia chamadas vindas de páginas da web).
// 2) Guarda o cofre do painel (lojas, chaves, regras e pedidos já buscados) no Cloudflare KV,
//    para funcionar em qualquer aparelho. Tudo chega aqui JÁ CRIPTOGRAFADO pelo navegador com a
//    senha do painel: o Worker e o Cloudflare não conseguem ler.
//
// Precisa de um KV Namespace ligado ao Worker com o nome de variável KV.
//
// Segurança:
// - Só aceita chamadas vindas do endereço do painel (ORIGENS).
// - Só repassa endpoints de consulta (wsconsulta...). Criar, alterar e apagar ficam bloqueados.
// - No KV, cada dado fica guardado sob o resumo (SHA-256) do token que o navegador deriva da senha.

const ALVO = 'https://api64.erpgestao.com.br/sistema/rest/api_sgo/';
const ORIGENS = ['https://abner1512.github.io'];

export default {
  async fetch(req, env) {
    const origem = req.headers.get('Origin') || '';
    const cors = {
      'Access-Control-Allow-Origin': ORIGENS.includes(origem) ? origem : ORIGENS[0],
      'Access-Control-Allow-Methods': 'GET, POST, PUT, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, X-Token',
      'Access-Control-Max-Age': '86400',
      'Vary': 'Origin',
    };
    const resposta = (corpo, status, tipo) => new Response(corpo, { status, headers: { ...cors, 'Content-Type': tipo || 'application/json' } });

    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (!ORIGENS.includes(origem)) return resposta('{"error":{"message":"Origem não permitida"}}', 403);

    const caminho = new URL(req.url).pathname.replace(/^\/+|\/+$/g, '');

    // ---- armazenamento (KV) ----
    if (caminho.startsWith('kv/')) {
      const chave = caminho.slice(3);
      if (!/^[A-Za-z0-9_-]{1,120}$/.test(chave)) return resposta('{"error":"chave inválida"}', 400);
      const token = req.headers.get('X-Token') || '';
      if (!/^[0-9a-f]{64}$/.test(token)) return resposta('{"error":"token inválido"}', 401);
      const resumo = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token)))]
        .map((b) => b.toString(16).padStart(2, '0')).join('');
      const k = resumo + ':' + chave;
      if (req.method === 'GET') {
        const v = await env.KV.get(k);
        return v === null ? resposta('{"error":"não encontrado"}', 404) : resposta(v, 200, 'text/plain');
      }
      if (req.method === 'PUT') {
        const corpo = await req.text();
        if (corpo.length > 20 * 1024 * 1024) return resposta('{"error":"muito grande"}', 413);
        await env.KV.put(k, corpo);
        return resposta('{"ok":true}', 200);
      }
      return resposta('{"error":"método não permitido"}', 405);
    }

    // ---- repasse para a SoftUp (só consultas) ----
    if (req.method !== 'POST') return resposta('{"error":"Use POST"}', 405);
    if (!/^wsconsulta[a-z]*$/i.test(caminho)) return resposta('{"error":{"code":"403","message":"Somente consultas"}}', 403);
    const resp = await fetch(ALVO + caminho, {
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
