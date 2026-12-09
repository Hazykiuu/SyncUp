// Proxy do SyncUp para o Gemini (Cloudflare Worker). A chave fica só no secret GEMINI_CHAVE: o Google bloqueia
// chave do Gemini exposta na internet, e o site é público. O pedido ao Gemini é montado aqui dentro, então este
// endereço não serve de Gemini grátis para outro uso: o site manda só os dados de uma rota fixa. Nada é guardado.

const ORIGENS = new Set(['https://hazykiuu.github.io', 'http://localhost:7871', 'http://127.0.0.1:7871']);
const MODELO = 'gemini-3.5-flash';
const URL_GEMINI = `https://generativelanguage.googleapis.com/v1beta/models/${MODELO}:generateContent`;
const MAX_BYTES = 8 * 1024;
const MAX_ARTISTAS = 40;
const MAX_NOME = 100;
const TEMPO_LIMITE_MS = 15000;

// Exemplos fixos: deixam os nomes de gênero padronizados (minúsculas, em português quando houver nome comum).
const EXEMPLOS = [
  ['Matuê', 'trap', 'alta'],
  ['Marília Mendonça', 'sertanejo', 'alta'],
  ['Legião Urbana', 'rock nacional', 'alta'],
  ['Anitta', 'funk', 'alta'],
  ['Beach House', 'dream pop', 'alta'],
  ['Racionais MC\'s', 'rap nacional', 'alta'],
  ['Taylor Swift', 'pop', 'alta'],
  ['Metallica', 'metal', 'alta'],
  ['Caetano Veloso', 'mpb', 'alta'],
  ['Banda Qwrtz Imaginária', 'desconhecido', 'baixa'],
];

const SISTEMA_GENEROS = `Você classifica artistas musicais pelo gênero principal.
Para cada artista, responda o gênero em português, minúsculo, com 1 a 3 palavras, e a confiança (alta, média ou baixa).
Use nomes de gênero comuns e consistentes. Se não tiver certeza de qual artista é, ou não conhecer, responda "desconhecido" com confiança baixa. Nunca chute.
Exemplos:
${EXEMPLOS.map(([a, g, c]) => `${a} → ${g} (${c})`).join('\n')}`;

const ESQUEMA_GENEROS = {
  type: 'ARRAY',
  items: {
    type: 'OBJECT',
    properties: { artista: { type: 'STRING' }, genero: { type: 'STRING' }, confianca: { type: 'STRING', enum: ['alta', 'média', 'baixa'] } },
    required: ['artista', 'genero', 'confianca'],
  },
};

function cabecalhos(origem) {
  return {
    'Access-Control-Allow-Origin': origem,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'content-type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

const json = (corpo, status, origem) =>
  new Response(JSON.stringify(corpo), { status, headers: { 'Content-Type': 'application/json', ...cabecalhos(origem) } });

// Lê o corpo com teto de tamanho (Content-Length pode mentir ou faltar).
async function lerCorpo(req) {
  if (Number(req.headers.get('Content-Length')) > MAX_BYTES) return { grande: true };
  const texto = await req.text();
  if (new TextEncoder().encode(texto).length > MAX_BYTES) return { grande: true };
  try { return { dados: JSON.parse(texto) }; } catch { return { dados: null }; }
}

function artistasValidos(dados) {
  const lista = dados?.artistas;
  if (!Array.isArray(lista) || !lista.length || lista.length > MAX_ARTISTAS) return null;
  if (!lista.every((a) => typeof a === 'string' && a.trim() && a.length <= MAX_NOME)) return null;
  return lista.map((a) => a.trim());
}

async function perguntarGeneros(artistas, chave, buscar) {
  const corpo = {
    systemInstruction: { parts: [{ text: SISTEMA_GENEROS }] },
    contents: [{ parts: [{ text: `Artistas: ${JSON.stringify(artistas)}` }] }],
    generationConfig: { responseMimeType: 'application/json', responseSchema: ESQUEMA_GENEROS, thinkingConfig: { thinkingLevel: 'minimal' } },
  };
  const resp = await buscar(URL_GEMINI, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': chave },
    body: JSON.stringify(corpo),
    signal: AbortSignal.timeout(TEMPO_LIMITE_MS),
  });
  if (!resp.ok) return { status: resp.status === 429 || resp.status === 503 ? resp.status : 502 };
  const dados = await resp.json().catch(() => null);
  let lista;
  try { lista = JSON.parse(dados?.candidates?.[0]?.content?.parts?.find((p) => !p.thought)?.text ?? ''); } catch { return { status: 502 }; }
  if (!Array.isArray(lista)) return { status: 502 };
  // Só volta o que foi perguntado: o modelo não acrescenta artista nem muda o nome.
  const pedidos = new Set(artistas);
  const vistos = new Set();
  const generos = lista
    .filter((x) => pedidos.has(x?.artista) && !vistos.has(x.artista) && vistos.add(x.artista) && typeof x.genero === 'string' && typeof x.confianca === 'string')
    .map((x) => ({ artista: x.artista, genero: x.genero.trim().toLowerCase().slice(0, 40), confianca: x.confianca }));
  return { status: 200, generos };
}

export async function atender(req, env, buscar = fetch) {
  const origem = req.headers.get('Origin') ?? '';
  if (!ORIGENS.has(origem)) return new Response('Origem não permitida', { status: 403 });
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cabecalhos(origem) });
  if (req.method !== 'POST') return json({ erro: 'método' }, 405, origem);
  const rota = new URL(req.url).pathname;
  if (rota !== '/generos') return json({ erro: 'rota' }, 404, origem);
  if (env.LIMITE) {
    const { success } = await env.LIMITE.limit({ key: req.headers.get('CF-Connecting-IP') ?? 'sem-ip' });
    if (!success) return json({ erro: 'limite' }, 429, origem);
  }
  const { grande, dados } = await lerCorpo(req);
  if (grande) return json({ erro: 'grande' }, 413, origem);
  const artistas = artistasValidos(dados);
  if (!artistas) return json({ erro: 'dados' }, 400, origem);
  if (!env.GEMINI_CHAVE) return json({ erro: 'sem chave' }, 503, origem);
  try {
    const r = await perguntarGeneros(artistas, env.GEMINI_CHAVE, buscar);
    return r.status === 200 ? json({ generos: r.generos }, 200, origem) : json({ erro: 'gemini' }, r.status, origem);
  } catch (e) {
    return json({ erro: 'gemini' }, e?.name === 'TimeoutError' ? 504 : 502, origem);
  }
}

export default { fetch: (req, env) => atender(req, env) };
