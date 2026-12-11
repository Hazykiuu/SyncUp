// Lógica pura dos stories do Wrapped. Rodar: node --test tests/js
import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  ajustarCor, centsDe, correr, dataBr, duracaoMs, fmtNum, fmtPct, hashNome, inicial, mesAno, parar, pausado, player, relogio, restanteEm, textoCents,
} from '../../site/app/js/stories/logica.js';

test('avança, volta e para no fim', () => {
  let e = inicial(3);
  e = player(e, { tipo: 'TEMPO' });
  assert.equal(e.i, 1);
  e = player(e, { tipo: 'AVANCAR' });
  e = player(e, { tipo: 'AVANCAR' });
  assert.equal(e.i, 2);
  assert.ok(e.fim && pausado(e));
  e = player(e, { tipo: 'VOLTAR' });
  assert.equal(e.i, 1);
  assert.ok(!e.fim);
  e = player(player(e, { tipo: 'VOLTAR' }), { tipo: 'VOLTAR' });
  assert.equal(e.i, 0);
  assert.equal(player(e, { tipo: 'IR', i: 99 }).i, 2);
});

test('IR (fila do palco): pula mantendo tocando ou pausado e recomeça a barra', () => {
  const tocando = player(inicial(5), { tipo: 'IR', i: 3 });
  assert.equal(tocando.i, 3);
  assert.ok(!pausado(tocando));
  const parado = player(player(inicial(5), { tipo: 'PAUSAR', motivo: 'usuario' }), { tipo: 'IR', i: 2 });
  assert.equal(parado.i, 2);
  assert.deepEqual(parado.motivos, ['usuario']); // a pausa de propósito continua
  assert.equal(player(inicial(5), { tipo: 'IR', i: -4 }).i, 0); // fora do intervalo: limita
  assert.equal(player(inicial(5), { tipo: 'IR', i: 99 }).i, 4);
  const fimAntes = player(player(player(inicial(2), { tipo: 'AVANCAR' }), { tipo: 'AVANCAR' }), { tipo: 'IR', i: 0 });
  assert.ok(!fimAntes.fim);
  const ultimo = player(inicial(3), { tipo: 'IR', i: 2 });
  assert.ok(!ultimo.fim && !pausado(ultimo)); // o último toca até o fim antes de parar
  // Mesmo story: a chave do relógio (i-volta) muda e a barra recomeça do zero; outro story já muda a chave pelo i.
  const e = inicial(4);
  assert.equal(player(e, { tipo: 'IR', i: 0 }).volta, e.volta + 1);
  assert.equal(player(e, { tipo: 'IR', i: 1 }).volta, e.volta);
});

test('soltar o dedo não retoma a pausa feita de propósito', () => {
  let e = inicial(5);
  e = player(e, { tipo: 'PAUSAR', motivo: 'usuario' });
  e = player(e, { tipo: 'PAUSAR', motivo: 'segurar' });
  e = player(e, { tipo: 'RETOMAR', motivo: 'segurar' });
  assert.ok(pausado(e));
  e = player(e, { tipo: 'RETOMAR', motivo: 'usuario' });
  assert.ok(!pausado(e));
  assert.deepEqual(player(player(e, { tipo: 'PAUSAR', motivo: 'oculta' }), { tipo: 'PAUSAR', motivo: 'oculta' }).motivos, ['oculta']);
});

test('menos movimento começa pausado; replay volta ao início tocando', () => {
  let e = inicial(4, { semMovimento: true });
  assert.ok(pausado(e));
  e = player(player(e, { tipo: 'IR', i: 3 }), { tipo: 'AVANCAR' });
  e = player(e, { tipo: 'REPLAY' });
  assert.equal(e.i, 0);
  assert.ok(!pausado(e));
  assert.equal(player(inicial(2), { tipo: 'ALTERNAR' }).motivos[0], 'usuario');
});

test('formatação igual à do Python (pt-BR)', () => {
  assert.equal(fmtNum(1764.4), '1.764');
  assert.equal(fmtNum(73.56, 1), '73,6');
  assert.equal(fmtPct(0.183), '18%');
  assert.equal(mesAno('2019-12-31T21:00:36'), 'dez/2019');
  assert.equal(dataBr('2021-02-03T10:00:00'), '03/02/2021');
});

test('cor da capa sempre utilizável', () => {
  for (const [r, g, b] of [[0, 0, 0], [255, 255, 255], [128, 128, 128], [250, 20, 20]]) {
    const [r2, g2, b2] = ajustarCor(r, g, b);
    const l = (Math.max(r2, g2, b2) + Math.min(r2, g2, b2)) / 2 / 255;
    assert.ok(l >= 0.34 && l <= 0.61, `luminosidade ${l} para ${[r, g, b]}`);
  }
  assert.equal(hashNome('Legião'), hashNome('Legião'));
  assert.notEqual(hashNome('A'), hashNome('B'));
});

test('frases de cada faixa (stories 7, 8, 10 e 12)', async () => {
  const L = await import('../../site/app/js/stories/logica.js');
  assert.equal(L.fraseRecorde(13), 'Mais horas de música do que de sono.');
  assert.equal(L.fraseRecorde(11.4), 'Um expediente inteiro de música.');
  assert.equal(L.fraseRecorde(6), 'Dava para ouvir uns 8 álbuns inteiros.');
  assert.equal(L.fraseRecorde(2), 'Um dia intenso, no seu ritmo.');
  assert.equal(L.fraseRepeticao(23), 'Ouviu até decorar.');
  assert.equal(L.fraseRepeticao(12), 'Virou a trilha daquele dia.');
  assert.equal(L.fraseRepeticao(3), 'Um dia com trilha sonora definida.');
  assert.equal(L.fraseSequencia(400), 'Um ano inteiro sem um dia de silêncio.');
  assert.equal(L.fraseSequencia(142), '4 meses sem pausa.');
  assert.equal(L.fraseSequencia(45), 'Mais de um mês inteiro, todo dia.');
  assert.equal(L.fraseSequencia(9), 'Uma boa sequência de 9 dias.');
  assert.equal(L.fraseSequencia(3), 'Você ouve no seu ritmo, sem obrigação.');
  assert.equal(L.fraseConstancia(0.95), 'Música é rotina.');
  assert.equal(L.fraseConstancia(0.81), 'Quase todo dia tem trilha.');
  assert.equal(L.fraseConstancia(0.4), 'Você escolhe os momentos.');
  assert.deepEqual(L.habitoDestaque({ pulos: 0.42, aleatorio: 0.61, fim_natural: 0.5, offline: null }), { chave: 'pulos', frase: 'Dedo rápido: 42% das faixas puladas.' });
  assert.equal(L.habitoDestaque({ pulos: 0.1, aleatorio: 0.3, fim_natural: 0.5, offline: 0 }).chave, null);
  assert.equal(L.habitoDestaque({}).frase, 'Pula pouco e escolhe o que toca.');
  assert.deepEqual(L.descobertasCurta(0.1), { n: 10, frase: 'Você vive caçando som novo.' });
  assert.equal(L.descobertasCurta(0.02).frase, 'Você sabe do que gosta.');
});

test('pôster: texto longo corta com reticências', async () => {
  const { cortar } = await import('../../site/app/js/stories/logica.js');
  const ctx = { measureText: (t) => ({ width: t.length * 10 }) }; // 10 px por letra
  assert.equal(cortar(ctx, 'doll', 100), 'doll');
  assert.equal(cortar(ctx, 'we fell in love in october', 100), 'we fell i…');
  assert.ok(cortar(ctx, 'abcdefghijklmnop', 50).length <= 5);
});

test('slides condicionais', async () => {
  const { tiposDoWrapped } = await import('../../site/app/js/stories/logica.js');
  const base = { anos: [{}, {}], quantidade_artistas: 300, habitos: { pulos: 0.2 } };
  assert.equal(tiposDoWrapped(base).length, 15);
  assert.equal(tiposDoWrapped(base)[tiposDoWrapped(base).indexOf('anos') + 1], 'eras'); // eras logo depois do ano a ano
  assert.ok(!tiposDoWrapped(base).some((t) => t.startsWith('suspense_'))); // artista e arquétipo se revelam no próprio story
  const umAno = tiposDoWrapped({ ...base, anos: [{}] });
  assert.ok(!umAno.includes('anos') && !umAno.includes('eras') && umAno.includes('descobertas'));
  assert.ok(!tiposDoWrapped({ ...base, quantidade_artistas: 5 }).includes('descobertas'));
  assert.ok(!tiposDoWrapped({ ...base, habitos: { pulos: null, offline: null } }).includes('habitos'));
  // "Sua trilha" só com as capas ligadas e pelo menos 9 músicas, logo depois do top músicas.
  const nove = { ...base, top_musicas: Array(9).fill({}) };
  assert.ok(!tiposDoWrapped(nove).includes('trilha'));
  const comCapas = tiposDoWrapped(nove, { capas: true });
  assert.equal(comCapas[comCapas.indexOf('top_musicas') + 1], 'trilha');
  assert.ok(!tiposDoWrapped({ ...base, top_musicas: [{}] }, { capas: true }).includes('trilha'));
});

test('stories da dupla: quais entram e as frases', async () => {
  const { faixaEmComum, fraseEmComum, frasePosicao, fraseRelogios, tiposDaDupla } = await import('../../site/app/js/stories/logica.js');
  const musica = { nome: 'Hit', artista: 'Ana', vezes: 2, minutos: 5 };
  const cheia = { em_comum: [{}], favoritos: [{}, {}], apresentar: [{}], sintonia: { momentos: 3, musica } };
  assert.deepEqual(tiposDaDupla(cheia), [
    'abertura', 'em_comum', 'suspense_frente', 'frente', 'apresentar', 'relogios',
    'suspense_sintonia', 'sintonia', 'suspense_musica', 'sintonia_musica', 'poster',
  ]);
  // Sem nada em comum, sem ponte e sem sintonia calculada: fica o esqueleto.
  assert.deepEqual(tiposDaDupla({ em_comum: [], favoritos: [{}, null], apresentar: [], sintonia: null }), ['abertura', 'relogios', 'poster']);
  // Sintonia calculada, mas nenhuma música ao mesmo tempo: só o suspense e a tela dos "quase juntos".
  const quase = tiposDaDupla({ ...cheia, sintonia: { momentos: 0, musica: null } });
  assert.ok(quase.includes('suspense_sintonia') && quase.includes('sintonia') && !quase.includes('suspense_musica') && !quase.includes('sintonia_musica'));

  assert.deepEqual([0, 0.199, 0.2, 0.299, 0.3, 0.399, 0.4, 0.93].map(faixaEmComum), ['baixa', 'baixa', 'media', 'media', 'boa', 'boa', 'alta', 'alta']);
  assert.deepEqual([0.15, 0.25, 0.35, 0.45].map(fraseEmComum), ['Cada um no seu som.', 'Alguns pontos em comum.', 'Bastante coisa em comum.', 'Na mesma trilha.']);
  assert.equal(frasePosicao(14, 'Bruno'), 'No ranking de Bruno, é o 14º.');
  assert.equal(frasePosicao(1, 'Bruno'), 'Também é o nº 1 de Bruno.');
  assert.equal(frasePosicao(null, 'Bruno'), 'Não aparece no ranking de Bruno.');
  assert.equal(fraseRelogios(23, 0), 'Vocês ouvem no mesmo horário.'); // dá a volta no relógio
  assert.equal(fraseRelogios(9, 13), 'Horários parecidos.');
  assert.equal(fraseRelogios(9, 22), 'Cada um no seu turno.');
});

// O 73% da página inicial (index.html) mostra "−14 cents": o mesmo número sai daqui.
test('cents da sintonia', () => {
  assert.equal(centsDe(1), 0);
  assert.equal(centsDe(0), -50);
  assert.equal(centsDe(0.73), -14);
  assert.equal(textoCents(0.73), '−14 cents');
  assert.equal(textoCents(0.995), 'afinados');
});

test('duração dos stories lida do CSS: s, ms, decimal e padrão', () => {
  assert.equal(duracaoMs('10s'), 10000);
  assert.equal(duracaoMs(' 13s '), 13000);
  assert.equal(duracaoMs('13.5s'), 13500);
  assert.equal(duracaoMs('13000ms'), 13000);
  assert.equal(duracaoMs('13000MS'), 13000);
  for (const ruim of ['', undefined, null, '10', 'abc', '0s', '-5s', 'calc(10s)']) assert.equal(duracaoMs(ruim), 10000, String(ruim));
  assert.equal(duracaoMs('', 7000), 7000);
});

test('relógio: corre, pausa guardando o restante e retoma descontando só o tempo corrido', () => {
  let r = relogio(10000);
  assert.equal(restanteEm(r, 0), 10000);
  r = correr(r, 1000);
  assert.equal(restanteEm(r, 4000), 7000);
  r = parar(r, 4000);
  assert.equal(restanteEm(r, 99999), 7000); // parado não anda
  assert.equal(parar(r, 50000), r); // pausar de novo não muda nada
  r = correr(r, 60000);
  assert.equal(correr(r, 61000), r); // correr de novo não reinicia
  assert.equal(restanteEm(r, 62000), 5000);
  assert.equal(restanteEm(r, 80000), 0); // nunca negativo
  assert.deepEqual(relogio(r.dur), { dur: 10000, restante: 10000, desde: null });
});

test('modo escondido pausa junto com os outros motivos', () => {
  let e = inicial(3);
  e = player(e, { tipo: 'PAUSAR', motivo: 'escondido' });
  e = player(e, { tipo: 'PAUSAR', motivo: 'oculta' });
  e = player(e, { tipo: 'RETOMAR', motivo: 'escondido' });
  assert.ok(pausado(e)); // a aba ainda está oculta
  e = player(e, { tipo: 'RETOMAR', motivo: 'oculta' });
  assert.ok(!pausado(e));
  e = player(e, { tipo: 'ALTERNAR' });
  e = player(e, { tipo: 'PAUSAR', motivo: 'escondido' });
  e = player(e, { tipo: 'RETOMAR', motivo: 'escondido' });
  assert.ok(pausado(e)); // a pausa da pessoa continua
});

test('luz ambiente: duas cores vivas e distantes; capa sem cor vira verde e violeta', async () => {
  const { coresVivas, CORES_PADRAO } = await import('../../site/app/js/stories/logica.js');
  const pinta = (...cores) => { const px = []; for (const [c, n] of cores) for (let k = 0; k < n; k++) px.push(...c, 255); return px; };
  const [a, b] = coresVivas(pinta([[250, 40, 40], 120], [[40, 60, 240], 80], [[20, 20, 20], 56]));
  assert.ok(a[0] > 200 && a[2] < 80, `primária vermelha: ${a}`);
  assert.ok(b[2] > 200 && b[0] < 80, `secundária azul: ${b}`);
  assert.deepEqual(coresVivas(pinta([[128, 128, 128], 256])), CORES_PADRAO);
  const [, sozinha] = coresVivas(pinta([[250, 40, 40], 256]));
  assert.deepEqual(sozinha, CORES_PADRAO[1]); // uma matiz só: a secundária é o violeta
});

test('piso dos desenhos da Batalha: valor maior que 0 sempre aparece; 0 não acende nada', async () => {
  const { acesas, piso } = await import('../../site/app/js/stories/logica.js');
  assert.equal(acesas(6, 0.06, 10), 1); // Sextou 6%: uma casa, não zero
  assert.equal(acesas(0.4, 0.004, 20), 1);
  assert.equal(acesas(0, 0, 20), 0);
  assert.equal(acesas(50, 0.5, 20), 10);
  assert.equal(piso(0.4, 0.004, 0.05), 0.05);
  assert.equal(piso(0, 0, 0.05), 0);
  assert.equal(piso(64.2, 0.642, 0.05), 0.642);
});

test('duplaJson e pedidosCapasDupla anexam uri/faixa e ordenam pedidos sem duplicar', async () => {
  const { compararDupla, pedidosCapasDupla, respostaDupla } = await import('../../site/app/js/dupla.js');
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
    { t: base + 180_000, a: 'Solo B', m: 'Som B', u: 'spotify:track:CCCCCCCCCCCCCCCCCCCCCC' },
  ]);
  const { dupla } = respostaDupla(compararDupla(ca, cb, 'Ana', 'Bia'));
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

test('eras do gosto: anos seguidos de mesmo gênero viram uma era, e o veredito conta as eras', async () => {
  const { artistasDasEras, eras, VEREDITO_ERAS } = await import('../../site/app/js/stories/logica.js');
  const ano = (a, artistas) => ({ ano: a, horas: 100, top_artistas_era: artistas.map(([nome, plays]) => ({ nome, plays })) });
  const anos = [ano(2019, [['Matuê', 50], ['Veigh', 30]]), ano(2020, [['Matuê', 40], ['Kayblack', 20]]), ano(2021, [['Beach House', 60], ['Matuê', 5]])];
  const g = new Map([['Matuê', 'trap'], ['Veigh', 'trap'], ['Kayblack', 'trap'], ['Beach House', 'dream pop']]);

  const r = eras(anos, g);
  assert.equal(r.veredito, 'mudou');
  assert.deepEqual(r.lista.map((e) => [e.de, e.ate, e.tipo, e.rotulo, e.horas]), [[2019, 2020, 'genero', 'trap', 200], [2021, 2021, 'genero', 'dream pop', 100]]);
  assert.deepEqual(r.lista[0].artistas, ['Matuê', 'Veigh']);
  assert.equal(VEREDITO_ERAS.mudou.frase(r.lista), '2 eras: de trap a dream pop.');

  // Sem IA: o artista nº 1 de cada ano, e o rosto da era não repete o rótulo.
  const semIA = eras(anos);
  assert.deepEqual(semIA.lista.map((e) => [e.tipo, e.rotulo]), [['artista', 'Matuê'], ['artista', 'Beach House']]);
  assert.ok(!semIA.lista[0].artistas.includes('Matuê'));

  // Menos da metade dos plays com gênero: o ano fica com o artista (não mistura as duas fontes).
  const pouco = eras([ano(2022, [['Desconhecido', 70], ['Matuê', 30]])], g);
  assert.deepEqual(pouco.lista.map((e) => [e.tipo, e.rotulo]), [['artista', 'Desconhecido']]);

  // Um rótulo só: fiel. Quatro ou mais: camaleão. Ano pulado não emenda a era.
  assert.equal(eras([anos[0], anos[1]], g).veredito, 'fiel');
  assert.equal(VEREDITO_ERAS.fiel.frase(eras([anos[0], anos[1]], g).lista), 'Desde 2019, é trap.');
  assert.equal(VEREDITO_ERAS.fiel.frase(eras([anos[0]]).lista), 'Desde 2019, é a era Matuê.');
  const quatro = eras([ano(2018, [['A', 1]]), ano(2019, [['B', 1]]), ano(2020, [['C', 1]]), ano(2021, [['D', 1]])]);
  assert.equal(quatro.veredito, 'camaleao');
  assert.equal(eras([ano(2018, [['A', 1]]), ano(2020, [['A', 1]])]).lista.length, 2);

  assert.deepEqual(artistasDasEras(anos), ['Matuê', 'Beach House', 'Veigh', 'Kayblack']);
});

test('duelo: só anos completos, rodadas e placar', async () => {
  const { duelo, tiposDoWrapped } = await import('../../site/app/js/stories/logica.js');
  const ano = (a, horas, novos) => ({ ano: a, horas, novos_artistas: novos, top_musica: { nome: `m${a}` } });
  const d = { inicio: '2023-01-03T10:00:00', fim: '2026-03-01T00:00:00', anos: [ano(2023, 90, 50), ano(2024, 100.4, 80), ano(2025, 138, 80), ano(2026, 20, 5)] };
  const r = duelo(d); // 2026 está incompleto: o duelo é 2025 contra 2024
  assert.deepEqual([r.antes.ano, r.agora.ano], [2024, 2025]);
  assert.deepEqual(r.rodadas.map((x) => x.vence), [1, 0]); // horas para 2025; artistas novos empatados
  assert.equal(r.variacao, 38);
  assert.deepEqual(r.placar, [1, 0]);
  assert.equal(duelo({ ...d, inicio: '2025-02-01T00:00:00' }), null); // só 2025 completo
  assert.equal(duelo({ anos: d.anos }), null); // sem datas, sem duelo
  const base = { ...d, quantidade_artistas: 300, habitos: {} };
  const tipos = tiposDoWrapped(base);
  assert.equal(tipos[tipos.indexOf('eras') + 1], 'duelo');
});

test('playlist da dupla em texto: até 30 músicas, uma por linha', async () => {
  const { textoPlaylist } = await import('../../site/app/js/dupla.js');
  const playlist = Array.from({ length: 40 }, (_, k) => [`Artista ${k}`, `Música ${k}`, 1, 1, '']);
  const linhas = textoPlaylist({ playlist }, ['Ana', 'Bia']).split('\n');
  assert.equal(linhas[0], 'Nossa playlist em comum (Ana e Bia), pelo SyncUp:');
  assert.equal(linhas[1], '1. Música 0 — Artista 0');
  assert.equal(linhas.length, 31);
  assert.equal(textoPlaylist({ playlist: [] }, ['Ana', 'Bia']), '');
});

test('cemitério: top 5 que saiu do top 10 por 2 anos, só anos do histórico', async () => {
  const { cemiterio } = await import('../../site/app/js/stories/logica.js');
  const top = (...xs) => xs.map(([nome, plays]) => ({ nome, plays }));
  const anos = [
    { ano: 2019, top_artistas_era: top(['Velho', 500], ['Pouco', 20], ['Volta', 300]) },
    { ano: 2020, top_artistas_era: top(['Novo', 400], ['Velho', 80], ['Pausa', 90]) }, // Velho ainda no top 10
    { ano: 2021, top_artistas_era: top(['Novo', 300], ['Volta', 10]) },
    { ano: 2022, top_artistas_era: top(['Novo', 300]) },
    { ano: 2023, top_artistas_era: top(['Novo', 200], ['Pausa', 50]) },
    { ano: 2024, top_artistas_era: top(['Novo', 20], ['Volta', 5]) }, // incompleto: Volta voltou, está vivo
  ];
  const d = { inicio: '2019-01-02T00:00:00', fim: '2024-03-01T00:00:00', anos };
  const r = cemiterio(d);
  // Velho: pico 2019, fora desde 2021 (2021-2023 contam; 2024 não). Pausa: só 2021-2022 fora e voltou. Pouco: 20 plays.
  assert.deepEqual(r, [{ nome: 'Velho', pico: { ano: 2019, plays: 500 }, desde: 2021 }]);
  // Último ano incompleto não soma ausência: com o histórico até 2022, Velho tem só 2021 (2022 incompleto).
  assert.deepEqual(cemiterio({ ...d, fim: '2022-05-01T00:00:00', anos: anos.slice(0, 4) }), []);
  assert.deepEqual(cemiterio({ anos }), []); // sem datas, nada
});

test('cemitério: pico no top 10, empate no ano mais recente, último ano completo conta, corte em 3', async () => {
  const { cemiterio } = await import('../../site/app/js/stories/logica.js');
  const top = (...xs) => xs.map(([nome, plays]) => ({ nome, plays }));
  const enche = (n) => Array.from({ length: n }, (_, k) => [`Enche ${k}`, 20]); // abaixo de 30: não são obsessão
  const anos = [
    { ano: 2019, top_artistas_era: top(['Ana', 40], ['Bia', 50], ['Cris', 60], ['Duda', 70], ['Edu', 80]) },
    { ano: 2020, top_artistas_era: top(...enche(5), ['Ana', 120], ['Bia', 50], ['Só Sexto', 900]) }, // Ana: pico em 6º
    { ano: 2021, top_artistas_era: top(['Novo', 10]) },
    { ano: 2022, top_artistas_era: top(['Novo', 10]) }, // completo: conta como 2º ano de ausência
  ];
  const d = { inicio: '2019-01-02T00:00:00', fim: '2022-12-31T00:00:00', anos };
  const r = cemiterio(d);
  assert.deepEqual(r.map((m) => m.nome), ['Ana', 'Edu', 'Duda']); // corte em 3, pelos plays do pico
  assert.deepEqual(r[0].pico, { ano: 2020, plays: 120 });
  const bia = cemiterio({ ...d, anos: [anos[0], anos[1], anos[2], anos[3]].map((a) => ({ ...a, top_artistas_era: a.top_artistas_era.filter((x) => ['Bia', 'Novo'].includes(x.nome)) })) });
  assert.deepEqual(bia[0].pico, { ano: 2020, plays: 50 }); // empate: o ano mais recente
  assert.ok(!r.some((m) => m.nome === 'Só Sexto')); // nunca esteve no top 5
});
