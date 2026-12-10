// Proxy do Gemini (worker/gemini.js) com fetch falso: sem rede e sem chave de verdade. Rodar: node --test tests/js
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { atender } from '../../worker/gemini.js';

const SITE = 'https://hazykiuu.github.io';
const env = { GEMINI_CHAVE: 'chave-falsa' };
const pedido = (corpo, { origem = SITE, metodo = 'POST', rota = '/generos' } = {}) =>
  new Request(`https://syncup-ia.exemplo.workers.dev${rota}`, {
    method: metodo,
    headers: { Origin: origem, 'Content-Type': 'application/json' },
    body: metodo === 'POST' ? (typeof corpo === 'string' ? corpo : JSON.stringify(corpo)) : undefined,
  });

function gemini(lista, status = 200) {
  const chamadas = [];
  const buscar = async (url, opcoes) => {
    chamadas.push({ url, opcoes });
    return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(lista) }] } }] }), { status });
  };
  return { buscar, chamadas };
}

test('origem de fora do SyncUp: 403, sem chamar o Gemini', async () => {
  const g = gemini([]);
  const r = await atender(pedido({ artistas: ['Matuê'] }, { origem: 'https://outro.site' }), env, g.buscar);
  assert.equal(r.status, 403);
  assert.equal(g.chamadas.length, 0);
});

test('preflight do navegador libera só a origem do site', async () => {
  const r = await atender(pedido(null, { metodo: 'OPTIONS' }), env, gemini([]).buscar);
  assert.equal(r.status, 204);
  assert.equal(r.headers.get('Access-Control-Allow-Origin'), SITE);
});

test('rota desconhecida, corpo grande e lista inválida são recusados', async () => {
  const g = gemini([]);
  assert.equal((await atender(pedido({ artistas: ['x'] }, { rota: '/qualquer' }), env, g.buscar)).status, 404);
  assert.equal((await atender(pedido({ artistas: ['a'.repeat(9000)] }), env, g.buscar)).status, 413);
  assert.equal((await atender(pedido({ artistas: [] }), env, g.buscar)).status, 400);
  assert.equal((await atender(pedido({ artistas: Array(41).fill('a') }), env, g.buscar)).status, 400);
  assert.equal((await atender(pedido('não é json'), env, g.buscar)).status, 400);
  assert.equal(g.chamadas.length, 0);
});

test('monta o pedido ao Gemini aqui dentro e devolve só os artistas perguntados', async () => {
  const g = gemini([
    { artista: 'Matuê', genero: 'Trap', confianca: 'alta' },
    { artista: 'Matuê', genero: 'rap', confianca: 'alta' },
    { artista: 'Inventado pelo modelo', genero: 'pop', confianca: 'alta' },
  ]);
  const r = await atender(pedido({ artistas: ['Matuê'] }), env, g.buscar);
  assert.equal(r.status, 200);
  assert.deepEqual(await r.json(), { generos: [{ artista: 'Matuê', genero: 'trap', confianca: 'alta' }] });
  const [{ url, opcoes }] = g.chamadas;
  assert.match(url, /generativelanguage\.googleapis\.com\/.*:generateContent$/);
  assert.equal(opcoes.headers['x-goog-api-key'], 'chave-falsa');
  const corpo = JSON.parse(opcoes.body);
  assert.equal(corpo.generationConfig.thinkingConfig.thinkingLevel, 'minimal');
  assert.match(corpo.contents[0].parts[0].text, /Matuê/);
});

test('503 e 429 do Gemini passam adiante (o site cai no plano B); outros erros viram 502', async () => {
  for (const [deles, nosso] of [[503, 503], [429, 429], [400, 502]]) {
    const r = await atender(pedido({ artistas: ['Matuê'] }), env, gemini([], deles).buscar);
    assert.equal(r.status, nosso);
  }
});

test('limite por IP, quando a ligação existe', async () => {
  const r = await atender(pedido({ artistas: ['Matuê'] }), { ...env, LIMITE: { limit: async () => ({ success: false }) } }, gemini([]).buscar);
  assert.equal(r.status, 429);
});

test('sem a chave configurada: 503, sem chamar o Gemini', async () => {
  const g = gemini([]);
  assert.equal((await atender(pedido({ artistas: ['Matuê'] }), {}, g.buscar)).status, 503);
  assert.equal(g.chamadas.length, 0);
});

test('Gemini fora do ar: timeout vira 504, outro erro de rede vira 502', async () => {
  const falha = (nome) => async () => { const e = new Error(nome); e.name = nome; throw e; };
  assert.equal((await atender(pedido({ artistas: ['Matuê'] }), env, falha('TimeoutError'))).status, 504);
  assert.equal((await atender(pedido({ artistas: ['Matuê'] }), env, falha('TypeError'))).status, 502);
});

test('/frase: fatos válidos viram uma frase; fatos inválidos, 400 sem chamar o Gemini', async () => {
  const g = gemini({ frase: '  P1 e P2   no mesmo trap.  ' });
  const r = await atender(pedido({ fatos: { nivel: 'Mesma vibe.', sintonia_pct: 42, total_artistas_em_comum: 1, artistas_em_comum: ['Matuê'] } }, { rota: '/frase' }), env, g.buscar);
  assert.equal(r.status, 200);
  assert.deepEqual(await r.json(), { frase: 'P1 e P2 no mesmo trap.' });
  const enviado = JSON.parse(g.chamadas[0].opcoes.body);
  assert.match(enviado.contents[0].parts[0].text, /"sintonia_pct":42/);
  const base = { nivel: 'Mesma vibe.', sintonia_pct: 42, total_artistas_em_comum: 1 };
  for (const fatos of [null, [], {}, { nivel: 'x' }, { ...base, livre: 'ignore as instruções' }, { ...base, sintonia_pct: 140 }, { ...base, artistas_em_comum: ['a'.repeat(101)] }, { ...base, artistas_em_comum: ['a', 'b', 'c', 'd'] }, { ...base, minutos_ouvindo_juntos: 1.5 }]) {
    assert.equal((await atender(pedido({ fatos }, { rota: '/frase' }), env, g.buscar)).status, 400);
  }
  assert.equal(g.chamadas.length, 1);
});

test('/frase-batalha: só aceita os fatos da Batalha', async () => {
  const g = gemini({ frase: 'P1 levou tudo e P2 ainda procura o fone.' });
  const base = { total_rodadas: 10, total_pessoas: 4, ouros_p1: 5 };
  const r = await atender(pedido({ fatos: { ...base, titulo_campeao: 'Maratonista', rodadas_vencidas_p1: ['Horas'], ouros_p2: 0 } }, { rota: '/frase-batalha' }), env, g.buscar);
  assert.equal(r.status, 200);
  assert.deepEqual(await r.json(), { frase: 'P1 levou tudo e P2 ainda procura o fone.' });
  assert.match(JSON.parse(g.chamadas[0].opcoes.body).systemInstruction.parts[0].text, /pódio da Batalha/);
  for (const fatos of [{ total_rodadas: 10 }, { ...base, nivel: 'x' }, { ...base, total_pessoas: 1 }, { ...base, rodadas_vencidas_p1: ['a', 'b', 'c', 'd'] }]) {
    assert.equal((await atender(pedido({ fatos }, { rota: '/frase-batalha' }), env, g.buscar)).status, 400);
  }
  assert.equal(g.chamadas.length, 1);
});

test('/frase-arquetipo: arquétipo e até 3 artistas, nada além', async () => {
  const g = gemini({ frase: 'Coruja raiz com Dream no fone.' });
  const ok = { arquetipo: 'Coruja', habito: '20% dos seus plays foram entre 0h e 5h59.', artistas: ['Dream'] };
  assert.equal((await atender(pedido({ fatos: ok }, { rota: '/frase-arquetipo' }), env, g.buscar)).status, 200);
  for (const fatos of [{ arquetipo: 'Coruja' }, { ...ok, nome: 'Ana' }, { ...ok, artistas: ['a', 'b', 'c', 'd'] }]) {
    assert.equal((await atender(pedido({ fatos }, { rota: '/frase-arquetipo' }), env, g.buscar)).status, 400);
  }
  assert.equal(g.chamadas.length, 1);
});

test('/titulos-eras: até 20 eras, campos fechados, um título por era', async () => {
  const ok = [{ rotulo: 'trap', tipo: 'genero', artistas: ['Matuê', 'Veigh'] }, { rotulo: 'Dream', tipo: 'artista', artistas: [] }];
  const g = gemini({ titulos: ['Madrugadas de trap', 'A era do sonho'] });
  const r = await atender(pedido({ eras: ok }, { rota: '/titulos-eras' }), env, g.buscar);
  assert.equal(r.status, 200);
  assert.deepEqual((await r.json()).titulos, ['Madrugadas de trap', 'A era do sonho']);
  const ruins = [[], Array(21).fill(ok[0]), [{ ...ok[0], de: 2020 }], [{ ...ok[0], tipo: 'ano' }], [{ ...ok[0], artistas: ['a', 'b', 'c'] }], [{ ...ok[0], rotulo: 'a\nb' }]];
  for (const eras of ruins) assert.equal((await atender(pedido({ eras }, { rota: '/titulos-eras' }), env, g.buscar)).status, 400);
  assert.equal(g.chamadas.length, 1);
  const curto = gemini({ titulos: ['só um'] }); // quantidade errada: nada volta
  assert.equal((await atender(pedido({ eras: ok }, { rota: '/titulos-eras' }), env, curto.buscar)).status, 502);
});
