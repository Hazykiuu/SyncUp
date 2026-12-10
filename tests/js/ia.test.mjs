// Gênero pela IA (site/app/js/ia.js) com fetch falso: sem rede. Rodar: node --test tests/js
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { cacheMemoria } from '../../site/app/js/capas.js';
import { chaveArtista, criarIA, validarFrase, validarTitulos } from '../../site/app/js/ia.js';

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

test('frase: troca P1/P2 pelos nomes e só aceita números que estão nos fatos', async () => {
  const fatos = { pct: 42, comuns: ['21 Savage'] };
  const nomes = ['Ana', 'Bia'];
  assert.equal(validarFrase(' P1 e P2:  42% de 21 Savage. ', fatos, nomes), 'Ana e Bia: 42% de 21 Savage.');
  assert.equal(validarFrase('P1 e P2 com 99% de sintonia.', fatos, nomes), null); // número inventado
  assert.equal(validarFrase('P1, P2 e P3 no mesmo trap.', fatos, nomes), null);
  assert.equal(validarFrase('Que dupla 🔥', fatos, nomes), null);
  assert.equal(validarFrase('x'.repeat(141), fatos, nomes), null);
  assert.equal(validarFrase(null, fatos, nomes), null);
  const outros = { sintonia_pct: 24.6, minutos_ouvindo_juntos: 1234 };
  assert.equal(validarFrase('P1 e P2: 24,6% e 1.234 min.', outros, nomes), 'Ana e Bia: 24,6% e 1.234 min.');
  assert.equal(validarFrase('P1 e P2 em 23 faixas.', outros, nomes), null); // pedaço de 1234 não conta
  assert.equal(validarFrase('p1 e P2 juntos.', outros, nomes), null);
});

test('frase: um pedido, guarda no cache a versão anônima e cai no plano B quando a frase não passa', async () => {
  const p = proxy([resposta(200, { frase: 'P1 e P2 no mesmo trap.' }), resposta(200, { frase: 'P1 e P2: 100%.' })]);
  const cache = cacheMemoria();
  const a = ia(p, { cache });
  assert.equal(await a.frase({ pct: 42 }, ['Ana', 'Bia']), 'Ana e Bia no mesmo trap.');
  assert.equal(await a.frase({ pct: 42 }, ['Carla', 'Duda']), 'Carla e Duda no mesmo trap.'); // do cache
  assert.equal(p.pedidos.length, 1);
  assert.deepEqual(p.pedidos[0].corpo, { fatos: { pct: 42 } });
  assert.equal(await a.frase({ pct: 7 }, ['Ana', 'Bia']), null); // "100" não está nos fatos
  assert.equal(await ia(proxy([resposta(429, {})])).frase({ pct: 1 }, ['A', 'B']), null);
});

test('frase da Batalha: rota própria, cache separado e P2 recusado quando não há último lugar', async () => {
  const p = proxy([resposta(200, { frase: 'P1 levou o ouro.' }), resposta(200, { frase: 'P1 venceu e P2 ficou no banco.' })]);
  const a = ia(p, { cache: cacheMemoria() });
  assert.equal(await a.frase({ ouros_p1: 3 }, ['Ana'], '/frase-batalha'), 'Ana levou o ouro.');
  assert.match(p.pedidos[0].url, /\/frase-batalha$/);
  assert.equal(await a.frase({ ouros_p1: 4 }, ['Ana'], '/frase-batalha'), null); // cita P2 sem último lugar
  assert.equal(validarFrase('P1 e P2.', {}, ['Ana', 'Bia']), 'Ana e Bia.');
});

test('frase do arquétipo: sem pessoas, qualquer P1/P2 derruba a frase', () => {
  const fatos = { arquetipo: 'Coruja', artistas: ['Dream', 'Ivory'] };
  assert.equal(validarFrase('Coruja raiz: Dream e Ivory de madrugada.', fatos, []), 'Coruja raiz: Dream e Ivory de madrugada.');
  assert.equal(validarFrase('P1 é coruja.', fatos, []), null);
  assert.equal(validarFrase('Coruja de 3 da manhã.', fatos, []), null); // número inventado
});

test('títulos das eras: limpa aspas e descarta só o título ruim', () => {
  const eras = [{ rotulo: 'trap' }, { rotulo: 'pop' }, { rotulo: 'Dream' }, { rotulo: 'mpb' }, { rotulo: 'trap' }, { rotulo: 'rock' }];
  const t = validarTitulos(['"Madrugadas de trap"', 'Pop', 'a era Dream', 'MPB dos anos 2000', 'madrugadas de trap', 'Um título comprido demais para caber aqui'], eras);
  assert.deepEqual(t, ['Madrugadas de trap', null, null, null, null, null]); // igual ao rótulo, número, repetido, longo
  assert.equal(validarTitulos(['só um'], eras), null); // quantidade errada: tudo fora
});

test('títulos das eras: uma ida ao Worker, cache próprio, e nada com mais de 20 eras', async () => {
  const eras = [{ rotulo: 'trap', tipo: 'genero', artistas: ['Matuê', 'Veigh'], de: 2020, horas: 9 }, { rotulo: 'Dream', tipo: 'artista', artistas: [] }];
  const p = proxy([resposta(200, { titulos: ['Madrugadas de trap', 'Sonhando acordado'] })]);
  const app = ia(p);
  assert.deepEqual(await app.titulosEras(eras), ['Madrugadas de trap', 'Sonhando acordado']);
  assert.deepEqual(await app.titulosEras(eras), ['Madrugadas de trap', 'Sonhando acordado']); // do cache
  assert.equal(p.pedidos.length, 1);
  assert.ok(p.pedidos[0].url.endsWith('/titulos-eras'));
  assert.deepEqual(p.pedidos[0].corpo.eras[0], { rotulo: 'trap', tipo: 'genero', artistas: ['Matuê', 'Veigh'] }); // sem anos nem horas
  assert.equal(await ia(proxy([])).titulosEras(Array(21).fill(eras[1])), null);
});
