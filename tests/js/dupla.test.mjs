import assert from 'node:assert/strict';
import { test } from 'node:test';

import { compararDupla, pedidosCapasDupla, respostaDupla } from '../../site/app/js/dupla.js';

function exemplo(a = 'Ana', b = 'Bia') {
  const col = (itens) => ({
    utc: itens.map((x) => x.t), local: itens.map((x) => x.t), ms: itens.map(() => 180_000),
    musica: itens.map((x) => x.m), artista: itens.map((x) => x.a), uri: itens.map((x) => x.u ?? null),
    contadores: { recebidos: itens.length, podcasts: 0, ms_invalidos: 0, datas_invalidas: 0, metadados_invalidos: 0, various_artists_encontrados: 0, various_artists_descartados: 0, ignorados: 0, duplicados: 0, validos: itens.length },
  });
  const base = Date.UTC(2024, 5, 1, 12, 0, 0);
  const ca = col([
    { t: base, a: 'Banda Comum', m: 'Hit A', u: 'spotify:track:AAAAAAAAAAAAAAAAAAAAAA' },
    { t: base + 60_000, a: 'Banda Comum', m: 'Hit A', u: 'spotify:track:AAAAAAAAAAAAAAAAAAAAAA' },
    { t: base + 120_000, a: 'Solo A', m: 'Som A', u: 'spotify:track:BBBBBBBBBBBBBBBBBBBBBB' },
  ]);
  const cb = col([
    { t: base + 30_000, a: 'Banda Comum', m: 'Hit A', u: 'spotify:track:AAAAAAAAAAAAAAAAAAAAAA' },
    { t: base + 120_000, a: 'Solo B', m: 'Som B', u: 'spotify:track:CCCCCCCCCCCCCCCCCCCCCC' },
  ]);
  return respostaDupla(compararDupla(ca, cb, a, b)).dupla;
}

test('duplaJson e pedidosCapasDupla anexam uri/faixa e ordenam pedidos sem duplicar', () => {
  const dupla = exemplo();
  assert.equal(dupla.em_comum[0].faixa, 'Hit A');
  assert.equal(dupla.em_comum[0].uri, 'spotify:track:AAAAAAAAAAAAAAAAAAAAAA');
  assert.equal(dupla.sintonia.musica.uri, 'spotify:track:AAAAAAAAAAAAAAAAAAAAAA');
  assert.equal(dupla.apresentar[0].uri, 'spotify:track:BBBBBBBBBBBBBBBBBBBBBB');
  const pedidos = pedidosCapasDupla(dupla);
  const chaves = pedidos.map((p) => `${p.tipo}:${p.item.uri || p.item.nome}`);
  assert.equal(new Set(chaves).size, chaves.length);
  assert.equal(pedidos[0].item.nome, 'Banda Comum');
  assert.equal(pedidos.at(-1).tipo, 'faixa');
  assert.equal(pedidos.at(-1).item.uri, 'spotify:track:AAAAAAAAAAAAAAAAAAAAAA');
});

test('trilhaDupla reserva a música para sintonia_musica', () => {
  const { trilha, sintonia } = exemplo();
  assert.equal(Object.hasOwn(trilha.slides, 'sintonia'), false);
  assert.deepEqual(trilha.slides.sintonia_musica, [{ faixa: sintonia.musica.nome, artista: sintonia.musica.artista }]);
});

test('duplaJson distingue os dois lados mesmo quando ambos se chamam Ana', () => {
  const { apresentar } = exemplo('Ana', 'Ana');
  assert.deepEqual(apresentar.map(({ lado, artista }) => [lado, artista]), [['a', 'Solo A'], ['b', 'Solo B']]);
});
