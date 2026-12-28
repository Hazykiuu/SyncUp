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
const { cronogramaAbertura, passosPorcentagem, porcentagemAbertura } = await import('../../site/app/js/stories/cenas/abertura.js');
const { cronogramaFrente, formatarHorasFrente, passosRanking, profundidadeFrente } = await import('../../site/app/js/stories/cenas/frente.js');
const { agruparApresentar, cronogramaApresentar } = await import('../../site/app/js/stories/cenas/apresentar.js');
const { cronogramaSintonia, formatarMinutosSintonia, textoQuaseSemMomentos } = await import('../../site/app/js/stories/cenas/sintonia.js');
const { batidasSintonia, cronogramaSintoniaMusica, formatarMinutosMusica, formatarVezesMusica } = await import('../../site/app/js/stories/cenas/sintonia-musica.js');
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

test('Abertura vai de 0% a 100% e termina a contagem antes do pouso', () => {
  assert.deepEqual([-1, 0, 0.736, 1, 2].map(porcentagemAbertura), [0, 0, 74, 100, 100]);
  assert.deepEqual(passosPorcentagem(0), [0]);
  assert.deepEqual(passosPorcentagem(100), [0, 14, 29, 43, 57, 71, 86, 100]);
  const { dur, cortinaFim, pctFim, fim } = cronogramaAbertura();
  assert.equal(dur, 9);
  assert.ok(cortinaFim < pctFim && pctFim <= fim && fim <= 6.3);
});

test('Frente ordena a queda pelo ranking e mostra um traço para o ausente', () => {
  const profundidade = (pos) => profundidadeFrente(pos, 1000);
  assert.equal(profundidade(null), 1);
  assert.equal(profundidade(1), 0);
  assert.ok(0 < profundidade(2) && profundidade(2) < profundidade(100));
  assert.ok(profundidade(100) < profundidade(1000));
  assert.equal(profundidade(1000), 1);
  assert.deepEqual(passosRanking(1), ['1º']);
  assert.deepEqual(passosRanking(128), ['1º', '2º', '4º', '8º', '16º', '32º', '64º', '128º']);
  assert.deepEqual(passosRanking(null, 64), ['1º', '2º', '4º', '8º', '16º', '32º', '64º', '—']);
  const { quedaFim, fim } = cronogramaFrente();
  assert.ok(quedaFim <= fim && fim <= 7);
});

test('Frente distingue frações de hora e horas aproximadas', () => {
  assert.equal(formatarHorasFrente(0.49), 'menos de 1 h');
  assert.equal(formatarHorasFrente(0.5), '1 h');
  assert.equal(formatarHorasFrente(12, true), '≈ 12 h');
});

test('Apresentar distingue homônimos pelo lado e preserva as duas primeiras sugestões de cada um', () => {
  const itens = ['b', 'a', 'a', 'b', 'a', 'b'].map((lado, i) => ({ lado, de: 'Ana', para: 'Ana', artista: String(i) }));
  assert.deepEqual(agruparApresentar(itens, 'Ana'), {
    a: [itens[1], itens[2]], b: [itens[0], itens[3]],
  });
  const ana = { de: 'Ana' }, bia = { de: 'Bia' };
  assert.deepEqual(agruparApresentar([bia, ana], 'Ana'), { a: [ana], b: [bia] });
});

test('Apresentar pousa até 7 s com um ou dois lados', () => {
  for (const [a, b] of [[1, 0], [0, 2], [1, 1], [2, 2]]) {
    const { nota, fim, laco } = cronogramaApresentar(a, b);
    assert.ok(nota < fim && fim <= 7 && fim < laco);
  }
});

test('Sintonia formata minutos e distingue os quase encontros', () => {
  assert.equal(formatarMinutosSintonia(0.49).curto, 'menos de 1 minuto');
  for (const m of [0.5, 1]) assert.equal(formatarMinutosSintonia(m).curto, '1 minuto ao mesmo tempo');
  assert.equal(formatarMinutosSintonia(1234).curto, '1.234 minutos ao mesmo tempo');
  assert.equal(textoQuaseSemMomentos(0), '');
  assert.equal(textoQuaseSemMomentos(1), '1 vez a mesma música com até 1 h de diferença.');
  assert.equal(textoQuaseSemMomentos(5), '5 vezes a mesma música com até 1 h de diferença.');
  const { impacto, rosaFim, fim } = cronogramaSintonia();
  assert.ok(impacto < rosaFim && rosaFim <= fim && fim <= 7);
});

test('Sintonia música mostra minutos e repetições no singular e no plural', () => {
  assert.equal(formatarMinutosMusica(0.49).texto, 'menos de 1 min');
  assert.equal(formatarMinutosMusica(0.5).texto, '1 min juntos');
  assert.equal(formatarMinutosMusica(2).texto, '2 min juntos');
  assert.equal(formatarVezesMusica(1), '1 vez juntos');
  assert.equal(formatarVezesMusica(3), '3 vezes juntos');
});

test('Sintonia música limita as batidas a três trocas por segundo e pousa até 7 s', () => {
  assert.deepEqual(batidasSintonia(1), [1]);
  assert.deepEqual(batidasSintonia(12), [1, 3, 5, 7, 8, 10, 12]);
  for (let n = 1; n <= 7; n++) {
    const { preTempos, tFinal, fim } = cronogramaSintoniaMusica(n);
    const tempos = [...preTempos, tFinal];
    assert.equal(tempos.length, n);
    for (let i = 1; i < n; i++) assert.ok(tempos[i] - tempos[i - 1] >= 1 / 3);
    assert.ok(tFinal < fim && fim <= 7);
  }
});
