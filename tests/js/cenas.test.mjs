import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';

// Mesmo mapa de importação do app, para carregar as cenas no Node sem montar o player.
globalThis.location = new URL('http://localhost/app/');
const mapa = registerHooks({
  resolve(nome, contexto, proximo) {
    if (nome !== 'preact-htm') return proximo(nome, contexto);
    return { url: new URL('../../site/app/vendor/standalone.module.js', import.meta.url).href, shortCircuit: true };
  },
});
const { cronogramaEmComum, placarEmComum } = await import('../../site/app/js/stories/cenas/em-comum.js');
const { letreirosRelogios } = await import('../../site/app/js/stories/cenas/relogios.js');
const { cronogramaEras } = await import('../../site/app/js/stories/cenas/eras.js');
mapa.deregister();
delete globalThis.location;

test('Em comum deixa o placar assentado nos 30% finais', () => {
  for (const n of [1, 2, 3]) {
    const { dur, passo, placar, fim } = cronogramaEmComum(n);
    assert.equal(dur, n === 1 ? 7 : 9);
    assert.ok(passo > 0 && passo <= 1.25);
    assert.ok(placar > (n - 1) * passo && placar + 0.36 <= fim);
    assert.ok(fim <= dur * 0.7);
  }
});

test('Em comum conta vitórias por artista e não dá ponto por empate', () => {
  const a = { plays_a: 2, plays_b: 1 }, b = { plays_a: 1, plays_b: 8 }, igual = { plays_a: 2, plays_b: 2 };
  const placar = (...itens) => placarEmComum(itens, 'Ana', 'Bia');
  assert.deepEqual(placar(a), ['a', 'Ana ouviu mais.']);
  assert.deepEqual(placar(a, a, b), ['a', 'Ana leva 2 de 3.']);
  assert.deepEqual(placar(b, b), ['b', 'Bia leva os 2.']);
  assert.deepEqual(placar(a, b, igual), ['', 'Deu empate.']);
  assert.deepEqual(placar(igual), ['', 'Deu empate.']);
});

test('Relógios só acrescenta sobrenome ou nome completo para distinguir homônimos', () => {
  assert.deepEqual(letreirosRelogios(' Ana Lima ', 'Bia Lopes'), ['Ana', 'Bia']);
  assert.deepEqual(letreirosRelogios('Ana de Lima', 'ana dos Santos'), ['Ana Lima', 'ana Santos']);
  assert.deepEqual(letreirosRelogios('Ana Luísa Lima', 'Ana Rosa Lima'), ['Ana Luísa Lima', 'Ana Rosa Lima']);
  assert.deepEqual(letreirosRelogios('Ana', 'Ana'), ['Ana', 'Ana']);
});

for (const n of [1, 3, 6, 10]) {
  test(`Eras com ${n} era(s): o veredito pousa até 7,7 s`, () => {
    const antigas = Array.from({ length: n - 1 }, (_, i) => ({ de: 2000 + i, ate: 2000 + i }));
    const { tempos, t, vira } = cronogramaEras(antigas);
    assert.equal(tempos.length, n - 1);
    for (const [i, tempo] of tempos.entries()) {
      assert.ok(tempo.dur > 0 && tempo.saiEm + tempo.saiDur < tempo.pilhaIni);
      assert.ok(tempo.pilhaIni < (tempos[i + 1]?.ini ?? t));
    }
    assert.ok(t < vira);
    assert.ok(vira + 1.7 + 0.35 <= 7.7); // atraso e duração de sv-eras-surge no veredito
  });
}
