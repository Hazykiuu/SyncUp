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

// Frase do fim da Dupla e do Match. As pessoas vêm como P1 e P2 (o site troca pelos nomes); os números saem dos fatos.
const SISTEMA_FRASE = `Você escreve a frase final dos stories do SyncUp, um app que compara o histórico do Spotify de duas pessoas (P1 e P2).
Escreva UMA frase em português do Brasil, com até 110 caracteres: direta, divertida, carinhosa, sem emoji, sem hashtag e sem aspas.
Use só os fatos recebidos. Não invente artista, número, gênero ou fato. Se usar um número, copie-o exatamente dos fatos.
Chame as pessoas só de P1 e P2, ou não as cite.`;
const ESQUEMA_FRASE = { type: 'OBJECT', properties: { frase: { type: 'STRING' } }, required: ['frase'] };

// Frase do pódio da Batalha: P1 é o campeão; P2, se vier, o último lugar. Zoeira ácida entre amigos, mas só sobre o resultado.
const SISTEMA_BATALHA = `Você escreve a frase do pódio da Batalha do SyncUp, um app em que amigos disputam rodadas com o histórico do Spotify e o ego está em jogo.
Escreva UMA frase em português do Brasil, com até 90 caracteres, no tom de zoeira ácida de grupo de amigos: o campeão (P1) se acha, e se houver P2 (o último lugar), humilhe-o sem dó pela derrota.
Seja debochado e engraçado, sem emoji, sem hashtag e sem aspas. Zoe só o resultado da batalha e o gosto musical; nada de palavrão, aparência, corpo, origem, gênero ou qualquer coisa pessoal.
Não narre o placar: faça uma piada. Exemplos do tom (não copie):
P1 já está ensaiando o discurso de posse e P2 vai precisar de terapia musical.
P1 humilhou geral; P2 deveria pedir o dinheiro do Spotify de volta.
P2 ouviu música o ano todo pra nada. P1 agradece a participação.
Use só os fatos recebidos. Não invente artista, número, rodada ou fato. Se usar um número, copie-o exatamente dos fatos.
Chame as pessoas só de P1 e P2, ou não as cite.`;

// Fatos: só as chaves que o site manda, cada uma com tipo e faixa (a rota não serve de Gemini livre).
const texto = (v) => typeof v === 'string' && v.trim() !== '' && v.length <= MAX_NOME;
const inteiro = (v) => Number.isInteger(v) && v >= 0 && v <= 1_000_000;
const CHAVES_FATOS = {
  nivel: (v) => texto(v) && v.length <= 40,
  sintonia_pct: (v) => Number.isFinite(v) && v >= 0 && v <= 100,
  total_artistas_em_comum: inteiro,
  minutos_ouvindo_juntos: inteiro,
  artistas_em_comum: (v) => Array.isArray(v) && v.length >= 1 && v.length <= 3 && v.every(texto),
};
// Linha do arquétipo no Wrapped: liga o hábito aos artistas da pessoa, sem número nenhum.
const SISTEMA_ARQUETIPO = `Você escreve uma linha dos stories do SyncUp, o Wrapped da vida toda de uma pessoa no Spotify.
Recebe o arquétipo de escuta dela (um hábito) e os artistas que ela mais ouve. Escreva UMA frase em português do Brasil, com até 80 caracteres, falando com a pessoa (você), que ligue o arquétipo a um ou dois desses artistas.
Divertida e carinhosa, sem emoji, sem hashtag, sem aspas e sem números. Use só os artistas recebidos; não invente fato.`;
const CHAVES_ARQUETIPO = {
  arquetipo: (v) => texto(v) && v.length <= 40,
  habito: (v) => texto(v) && v.length <= 120,
  artistas: (v) => Array.isArray(v) && v.length >= 1 && v.length <= 3 && v.every(texto),
};
const CHAVES_BATALHA = {
  titulo_campeao: (v) => texto(v) && v.length <= 40,
  total_rodadas: (v) => inteiro(v) && v <= 50,
  total_pessoas: (v) => inteiro(v) && v >= 2 && v <= 10,
  ouros_p1: (v) => inteiro(v) && v <= 50,
  ouros_p2: (v) => inteiro(v) && v <= 50,
  rodadas_vencidas_p1: (v) => Array.isArray(v) && v.length >= 1 && v.length <= 3 && v.every(texto),
};
// Títulos das eras do gosto no Wrapped: um título por era, na mesma ordem; nada de ano, número ou nome da pessoa.
const SISTEMA_ERAS = `Você dá nomes às eras do gosto musical de uma pessoa nos stories do SyncUp, o Wrapped da vida toda dela no Spotify.
Recebe as eras em ordem; cada uma tem um rótulo (um gênero, ou o artista que dominou) e até 2 artistas dela.
Para cada era, escreva um título em português do Brasil com até 24 caracteres, divertido e com personalidade, como o nome de uma fase da vida.
Exemplos do tom (não copie): A fase da sofrência; Madrugadas de trap; Indie de quarto escuro; Rock de garagem.
Os títulos devem ser diferentes entre si, mesmo quando um rótulo se repete. Não repita o rótulo sozinho como título.
Sem números, sem anos, sem emoji, sem hashtag e sem aspas. Use só o que foi recebido; não invente fato.
Responda exatamente um título por era, na mesma ordem.`;
const ESQUEMA_ERAS = { type: 'OBJECT', properties: { titulos: { type: 'ARRAY', items: { type: 'STRING' } } }, required: ['titulos'] };
const linha = (v) => texto(v) && v.length <= 60 && !/[\r\n]/.test(v);
function erasValidas(dados) {
  const eras = dados?.eras;
  if (!Array.isArray(eras) || !eras.length || eras.length > 20) return null;
  const ok = eras.every((e) => e && typeof e === 'object' && !Array.isArray(e)
    && Object.keys(e).every((k) => ['rotulo', 'tipo', 'artistas'].includes(k))
    && linha(e.rotulo) && ['genero', 'artista'].includes(e.tipo)
    && Array.isArray(e.artistas) && e.artistas.length <= 2 && e.artistas.every(linha));
  return ok ? eras : null;
}
async function perguntarTitulosEras(eras, chave, buscar) {
  const r = await perguntar(SISTEMA_ERAS, `Eras: ${JSON.stringify(eras)}`, ESQUEMA_ERAS, chave, buscar);
  if (r.status !== 200) return r;
  const titulos = r.valor?.titulos;
  // A conferência fina (tamanho, número, repetição) é do site; aqui só o formato e a quantidade.
  if (!Array.isArray(titulos) || titulos.length !== eras.length) return { status: 502 };
  return { status: 200, corpo: { titulos: titulos.map((t) => (typeof t === 'string' ? t.replace(/\s+/g, ' ').trim().slice(0, 80) : '')) } };
}
const validadorDeFatos = (chaves, obrigatorias) => (dados) => {
  const fatos = dados?.fatos;
  if (!fatos || typeof fatos !== 'object' || Array.isArray(fatos)) return null;
  if (!obrigatorias.every((k) => Object.hasOwn(fatos, k))) return null;
  return Object.entries(fatos).every(([k, v]) => Object.hasOwn(chaves, k) && chaves[k](v)) ? fatos : null;
};
const fatosValidos = validadorDeFatos(CHAVES_FATOS, ['nivel', 'sintonia_pct', 'total_artistas_em_comum']);
const fatosBatalhaValidos = validadorDeFatos(CHAVES_BATALHA, ['total_rodadas', 'total_pessoas', 'ouros_p1']);
const fatosArquetipoValidos = validadorDeFatos(CHAVES_ARQUETIPO, ['arquetipo', 'artistas']);

async function perguntar(sistema, entrada, esquema, chave, buscar) {
  const corpo = {
    systemInstruction: { parts: [{ text: sistema }] },
    contents: [{ parts: [{ text: entrada }] }],
    generationConfig: { responseMimeType: 'application/json', responseSchema: esquema, thinkingConfig: { thinkingLevel: 'minimal' } },
  };
  const resp = await buscar(URL_GEMINI, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': chave },
    body: JSON.stringify(corpo),
    signal: AbortSignal.timeout(TEMPO_LIMITE_MS),
  });
  if (!resp.ok) return { status: resp.status === 429 || resp.status === 503 ? resp.status : 502 };
  const dados = await resp.json().catch(() => null);
  try { return { status: 200, valor: JSON.parse(dados?.candidates?.[0]?.content?.parts?.find((p) => !p.thought)?.text ?? '') }; }
  catch { return { status: 502 }; }
}

const perguntarFrase = (fatos, chave, buscar) => perguntarFraseCom(SISTEMA_FRASE, fatos, chave, buscar);
const perguntarFraseBatalha = (fatos, chave, buscar) => perguntarFraseCom(SISTEMA_BATALHA, fatos, chave, buscar);
const perguntarFraseArquetipo = (fatos, chave, buscar) => perguntarFraseCom(SISTEMA_ARQUETIPO, fatos, chave, buscar);
async function perguntarFraseCom(sistema, fatos, chave, buscar) {
  const r = await perguntar(sistema, `Fatos: ${JSON.stringify(fatos)}`, ESQUEMA_FRASE, chave, buscar);
  if (r.status !== 200) return r;
  const frase = typeof r.valor?.frase === 'string' ? r.valor.frase.replace(/\s+/g, ' ').trim() : '';
  return frase && frase.length <= 160 ? { status: 200, corpo: { frase } } : { status: 502 };
}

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
  const r = await perguntar(SISTEMA_GENEROS, `Artistas: ${JSON.stringify(artistas)}`, ESQUEMA_GENEROS, chave, buscar);
  if (r.status !== 200) return r;
  const lista = r.valor;
  if (!Array.isArray(lista)) return { status: 502 };
  // Só volta o que foi perguntado: o modelo não acrescenta artista nem muda o nome.
  const pedidos = new Set(artistas);
  const vistos = new Set();
  const generos = lista
    .filter((x) => pedidos.has(x?.artista) && !vistos.has(x.artista) && vistos.add(x.artista) && typeof x.genero === 'string' && typeof x.confianca === 'string')
    .map((x) => ({ artista: x.artista, genero: x.genero.trim().toLowerCase().slice(0, 40), confianca: x.confianca }));
  return { status: 200, corpo: { generos } };
}

export async function atender(req, env, buscar = fetch) {
  const origem = req.headers.get('Origin') ?? '';
  if (!ORIGENS.has(origem)) return new Response('Origem não permitida', { status: 403 });
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cabecalhos(origem) });
  if (req.method !== 'POST') return json({ erro: 'método' }, 405, origem);
  const rota = new URL(req.url).pathname;
  const ROTAS = { '/generos': [artistasValidos, perguntarGeneros], '/frase': [fatosValidos, perguntarFrase], '/frase-batalha': [fatosBatalhaValidos, perguntarFraseBatalha], '/frase-arquetipo': [fatosArquetipoValidos, perguntarFraseArquetipo], '/titulos-eras': [erasValidas, perguntarTitulosEras] };
  if (!Object.hasOwn(ROTAS, rota)) return json({ erro: 'rota' }, 404, origem);
  const [validar, perguntarRota] = ROTAS[rota];
  if (env.LIMITE) {
    const { success } = await env.LIMITE.limit({ key: req.headers.get('CF-Connecting-IP') ?? 'sem-ip' });
    if (!success) return json({ erro: 'limite' }, 429, origem);
  }
  const { grande, dados } = await lerCorpo(req);
  if (grande) return json({ erro: 'grande' }, 413, origem);
  const entrada = validar(dados);
  if (!entrada) return json({ erro: 'dados' }, 400, origem);
  if (!env.GEMINI_CHAVE) return json({ erro: 'sem chave' }, 503, origem);
  try {
    const r = await perguntarRota(entrada, env.GEMINI_CHAVE, buscar);
    return r.status === 200 ? json(r.corpo, 200, origem) : json({ erro: 'gemini' }, r.status, origem);
  } catch (e) {
    return json({ erro: 'gemini' }, e?.name === 'TimeoutError' ? 504 : 502, origem);
  }
}

export default { fetch: (req, env) => atender(req, env) };
