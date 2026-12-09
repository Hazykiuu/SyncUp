// Gênero pela IA (site/app/js/ia.js) com fetch falso: sem rede. Rodar: node --test tests/js
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { cacheMemoria } from '../../site/app/js/capas.js';
import { chaveArtista, criarIA } from '../../site/app/js/ia.js';

const ENDERECO = 'https://syncup-ia.exemplo.workers.dev';
const esperar = async () => {};
const resposta = (status, corpo) => ({ ok: status === 200, status, json: async () => corpo });

function proxy(respostas) {
  const pedidos = [];
  const fetch = async (url, opcoes) => {
    pedidos.push({ url, corpo: JSON.parse(opcoes.body) });
    const r = respostas.shift() ?? resposta(500, {});
    if (r instanceof Error) throw r;
    return r;
  };
  return { fetch, pedidos };
}

const ia = (p, extra = {}) => criarIA({ fetch: p.fetch, cache: cacheMemoria(), esperar, endereco: ENDERECO, ...extra });

test('pede de uma vez só os artistas e devolve o gênero só com confiança alta', async () => {
  const p = proxy([resposta(200, { generos: [
    { artista: 'Matuê', genero: 'Trap', confianca: 'alta' },
    { artista: "Mind's Eye", genero: 'indie rock', confianca: 'média' },
    { artista: 'Zxqvbn', genero: 'desconhecido', confianca: 'baixa' },
  ] })]);
  const g = await ia(p).generos(['Matuê', "Mind's Eye", 'Zxqvbn', 'Matuê']);
  assert.equal(p.pedidos.length, 1);
  assert.equal(p.pedidos[0].url, `${ENDERECO}/generos`);
  assert.deepEqual(p.pedidos[0].corpo, { artistas: ['Matuê', "Mind's Eye", 'Zxqvbn'] });
  assert.deepEqual([...g], [['Matuê', 'trap'], ["Mind's Eye", null], ['Zxqvbn', null]]);
});

test('o cache evita pedir de novo, inclusive quem ficou sem gênero', async () => {
  const cache = cacheMemoria();
  const p = proxy([resposta(200, { generos: [{ artista: 'Matuê', genero: 'trap', confianca: 'alta' }, { artista: 'X', genero: 'desconhecido', confianca: 'baixa' }] })]);
  await ia(p, { cache }).generos(['Matuê', 'X']);
  const g = await ia(p, { cache }).generos(['matuê ', 'X', 'Novo']);
  assert.equal(p.pedidos.length, 2);
  assert.deepEqual(p.pedidos[1].corpo, { artistas: ['Novo'] });
  assert.equal(g.get('matuê '), 'trap');
  assert.equal(g.get('X'), null);
  assert.equal(chaveArtista(' Matuê'), chaveArtista('matuê'));
});

test('503 tenta mais uma vez; 429 e falha de rede caem direto no plano B, sem gravar no cache', async () => {
  const ok = resposta(200, { generos: [{ artista: 'Matuê', genero: 'trap', confianca: 'alta' }] });
  const p503 = proxy([resposta(503, {}), ok]);
  assert.equal((await ia(p503).generos(['Matuê'])).get('Matuê'), 'trap');
  assert.equal(p503.pedidos.length, 2);

  const cache = cacheMemoria();
  for (const r of [resposta(429, {}), new TypeError('rede'), resposta(503, {})]) {
    const p = proxy([r, resposta(503, {})]);
    assert.equal((await ia(p, { cache }).generos(['Matuê'])).get('Matuê'), null);
  }
  assert.equal(await cache.ler(chaveArtista('Matuê')), undefined);
});

test('resposta fora do formato vira plano B', async () => {
  for (const corpo of [{}, { generos: 'x' }, null]) {
    assert.equal((await ia(proxy([resposta(200, corpo)])).generos(['Matuê'])).get('Matuê'), null);
  }
});

test('no máximo 40 por pedido; sem endereço configurado, nenhum pedido sai', async () => {
  const p = proxy([resposta(200, { generos: [] })]);
  await ia(p).generos(Array.from({ length: 50 }, (_, i) => `Artista ${i}`));
  assert.equal(p.pedidos[0].corpo.artistas.length, 40);

  const sem = proxy([]);
  const g = await ia(sem, { endereco: '' }).generos(['Matuê']);
  assert.equal(sem.pedidos.length, 0);
  assert.equal(g.get('Matuê'), null);
});

test('quem o modelo pulou não vai para o cache; Desconhecido em qualquer caixa não vira gênero', async () => {
  const cache = cacheMemoria();
  const p = proxy([resposta(200, { generos: [{ artista: 'A', genero: ' Desconhecido ', confianca: 'alta' }] })]);
  const g = await ia(p, { cache }).generos(['A', 'B']);
  assert.equal(g.get('A'), null);
  assert.equal(g.get('B'), null);
  assert.equal((await cache.ler(chaveArtista('A'))).valor, null);
  assert.equal(await cache.ler(chaveArtista('B')), undefined);
});
