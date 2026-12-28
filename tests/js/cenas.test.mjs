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
const { previsaoFim, passosHorasIntro, cronogramaIntro } = await import('../../site/app/js/stories/cenas/intro.js');
const { minutoAnterior, cronogramaPrimeira } = await import('../../site/app/js/stories/cenas/primeira.js');
const { planoPalitos, formatarVezesRecorde, cronogramaRecorde } = await import('../../site/app/js/stories/cenas/recorde.js');
const { CORES_DESFILE, formatarHorasArtista, cronogramaTopArtistas } = await import('../../site/app/js/stories/cenas/top-artistas.js');
const { casasDoArtista, fraseProporcaoPlays, formatarHorasArtistaVida, cronogramaArtista } = await import('../../site/app/js/stories/cenas/artista.js');
const { PERIODOS_ORDEM, periodoDaHora, escalaRelogio, cronogramaRelogio } = await import('../../site/app/js/stories/cenas/relogio.js');
const { passosPlaysMusica, cronogramaTopMusicas } = await import('../../site/app/js/stories/cenas/top-musicas.js');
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

function quadroFinal({ dur, fim }, segundos) {
  assert.equal(dur, segundos);
  assert.ok(fim > 0 && fim <= dur * 0.7);
}

test('Intro calcula o fim pelo calendário local e não arredonda frações pequenas para zero', () => {
  const agora = new Date(2026, 11, 27, 20, 15);
  assert.deepEqual([2, 7, 48, 120].map((h) => previsaoFim(h, agora)),
    ['hoje às 22h', 'amanhã às 03h', 'em 29/12', 'em 01/01/2027']);
  assert.deepEqual([0, 0.4, 0.8].map(passosHorasIntro), [['0'], ['< 1'], ['1']]);
  const passos = passosHorasIntro(20123);
  assert.equal(passos.length, 8);
  assert.equal(passos.at(-1), '20.123');
  const c = cronogramaIntro();
  assert.ok(c.roloFim <= c.rotuloIni && c.notaIni + 0.45 <= c.fim);
  quadroFinal(c, 10);
});

test('Primeira vira o minuto, a hora e a meia-noite', () => {
  for (const [hora, anterior] of [['00:00', '23:59'], ['14:00', '13:59'], ['14:05', '14:04']]) {
    const { antes, exata } = minutoAnterior('2025-05-02T' + hora + ':30');
    assert.equal(antes.h + ':' + antes.m, anterior);
    assert.equal(exata.h + ':' + exata.m, hora);
  }
  const c = cronogramaPrimeira();
  assert.ok(c.viraFim <= c.capaIni && c.capaFim <= c.tituloIni && c.fioIni + 0.55 <= c.fim);
  quadroFinal(c, 11);
});

test('Recorde conta sem perder o resto nem desenhar mais de 120 palitos', () => {
  for (const [n, individuais, gruposExtras, restoFinal, excedente, totalPassos] of [
    [0, 0, 0, 0, 0, 0], [1, 1, 0, 0, 0, 1], [5, 5, 0, 0, 0, 5],
    [6, 5, 0, 1, 0, 6], [120, 5, 23, 0, 0, 28], [135, 5, 23, 0, 15, 29],
  ]) {
    assert.deepEqual(planoPalitos(n), { individuais, gruposExtras, restoFinal, excedente, totalPassos });
    const c = cronogramaRecorde(totalPassos);
    assert.equal(c.tempos.length, totalPassos);
    assert.ok(c.tempos.every((t, k) => !k || t > c.tempos[k - 1]));
    assert.ok(c.palitosFim <= 6.8 && c.palitosFim <= c.totalIni && c.totalIni + 0.55 <= c.fim);
    quadroFinal(c, 12);
  }
  assert.equal(formatarVezesRecorde(1), '1 vez');
  assert.equal(formatarVezesRecorde(23), '23 vezes');
});

test('Top artistas troca faixas sem intervalo e preserva a ordem das cinco cores', () => {
  assert.deepEqual(CORES_DESFILE, ['#ffd23f', '#f6efe2', 'var(--logo-3)', '#faafc9', '#c4b7ff']);
  for (const formatar of [formatarHorasArtista, formatarHorasArtistaVida]) {
    assert.deepEqual([0.2, 0.5, 12].map((h) => formatar(h)), ['menos de 1 h', '1 h', '12 h']);
    assert.equal(formatar(12, true), '≈ 12 h');
  }
  for (let n = 1; n <= 5; n++) {
    const c = cronogramaTopArtistas(n);
    if (n > 1) {
      assert.ok(Math.abs(c.passo + c.overlap - c.durPassa) < 1e-9);
      assert.ok(Math.abs(c.overlap / c.durPassa - 0.2) < 1e-9);
      assert.ok(Math.abs((n - 1) * c.passo - c.entraInicio) < 1e-9);
    }
    assert.ok(c.desfileFim <= c.listaIni && c.listaFim + 0.4 <= c.fim + 1e-9);
    quadroFinal(c, 12);
  }
});

test('Artista usa plays para a grade e distingue quase todos de todos', () => {
  assert.deepEqual([0, 0.004, 0.5, 1].map((p) => casasDoArtista(p).filter(Boolean).length), [0, 1, 24, 48]);
  assert.deepEqual([0, 0.15, 0.62, 0.996, 1].map(fraseProporcaoPlays), [
    '0% dos plays.', '1 em cada 7 plays.', '6 em cada 10 plays.', 'Quase todos os seus plays.', 'Todos os seus plays.',
  ]);
  const c = cronogramaArtista();
  assert.ok(c.gradeFim <= c.fraseIni && c.fatosIni < c.fim);
  quadroFinal(c, 11);
});

test('Relógio separa a hora de pico do período mais ouvido e trata colunas vazias', () => {
  assert.deepEqual(PERIODOS_ORDEM, ['Madrugada', 'Manhã', 'Tarde', 'Noite']);
  assert.deepEqual([0, 5, 6, 11, 12, 17, 18, 23].map(periodoDaHora), PERIODOS_ORDEM.flatMap((p) => [p, p]));
  assert.ok(escalaRelogio([], {}).colunas.every((col) => col.zero && col.valor === 0));
  const horas = Array(24).fill(0);
  horas[3] = 4;
  horas.fill(1, 12, 18);
  const escala = escalaRelogio(horas, { Madrugada: 0.4, Tarde: 0.6 });
  assert.equal(escala.picoHora, 3);
  assert.equal(escala.colunas.find((col) => col.pico).nome, 'Madrugada');
  assert.equal(escala.colunas.find((col) => col.valor === 1).nome, 'Tarde');
  assert.equal(escala.colunas.filter((col) => col.zero).length, 2);
  const c = cronogramaRelogio();
  assert.ok(c.roloFim <= c.picoIni && c.picoFim < c.pctIni && c.pctIni + 0.65 <= c.fim);
  quadroFinal(c, 11);
});

test('Top músicas mantém um play fixo e limita a rolagem a oito números', () => {
  assert.deepEqual(passosPlaysMusica(1), [1]);
  assert.deepEqual(passosPlaysMusica(4), [1, 2, 3, 4]);
  const passos = passosPlaysMusica(250);
  assert.equal(passos.length, 8);
  assert.equal(passos.at(-1), 250);
  assert.ok(passos.every((v, k) => !k || v > passos[k - 1]));
  for (let n = 1; n <= 5; n++) {
    const c = cronogramaTopMusicas(n);
    assert.ok(c.roloFim <= c.listaFim && c.listaFim <= c.fim);
    assert.equal(c.listaIni === 0, n === 1);
    quadroFinal(c, 12);
  }
});
