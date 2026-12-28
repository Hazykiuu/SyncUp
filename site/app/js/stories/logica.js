// Lógica pura dos stories (sem DOM e sem Preact): testada com `node --test tests/js`.
// A seção "Formatação" é também a formatação comum do app (pôster, corrida, Batalha, capas).

/* ---------- Player: máquina de estados ---------- */
// Pausado enquanto houver algum motivo ('usuario', 'segurar', 'interacao', 'oculta', 'escondido'):
// soltar o dedo ("segurar") não retoma o que a pessoa pausou de propósito ("usuario").
// O tempo do slide é o relógio abaixo; o fim dele vira TEMPO.

export function inicial(total, { semMovimento = false } = {}) {
  return { i: 0, total, motivos: semMovimento ? ['usuario'] : [], fim: false, volta: 0 };
}

export function player(estado, acao) {
  const { i, total, motivos } = estado;
  const sem = (m) => motivos.filter((x) => x !== m);
  switch (acao.tipo) {
    case 'AVANCAR':
    case 'TEMPO':
      return i < total - 1 ? { ...estado, i: i + 1, fim: false } : { ...estado, fim: true };
    case 'VOLTAR':
      return { ...estado, i: Math.max(0, i - 1), fim: false, volta: estado.volta + (i === 0 ? 1 : 0) };
    case 'IR': {
      // Mantém tocando/pausado (os motivos não mudam). Ir ao mesmo story recomeça a barra: `volta` muda a chave do relógio.
      const destino = Math.max(0, Math.min(total - 1, Number.isInteger(acao.i) ? acao.i : i));
      return { ...estado, i: destino, fim: false, volta: estado.volta + (destino === i ? 1 : 0) };
    }
    case 'PAUSAR':
      return motivos.includes(acao.motivo) ? estado : { ...estado, motivos: [...motivos, acao.motivo] };
    case 'RETOMAR':
      return { ...estado, motivos: sem(acao.motivo) };
    case 'ALTERNAR':
      return { ...estado, motivos: motivos.length ? [] : ['usuario'] };
    case 'REPLAY':
      return { ...estado, i: 0, fim: false, motivos: sem('usuario'), volta: estado.volta + 1 };
    default:
      return estado;
  }
}

// Histórico do Last.fm: horas e minutos vêm da duração das músicas, não do tempo tocado (lastfm.js).
export const aprox = (sim) => (sim ? '≈ ' : '');
export const NOTA_APROX = 'Minutos estimados pelas durações das músicas no Last.fm.';

// Palco no celular: a tela que um passo do histórico do navegador pede a este modo (0 fechado, 1 stories, 2 segunda tela).
export const telaDoEstado = (estado, modo) => (estado?.palco?.modo === modo && [1, 2].includes(estado.palco.n) ? estado.palco.n : 0);

export const pausado = (estado) => estado.fim || estado.motivos.length > 0;

/* ---------- Luz ambiente: as duas cores vivas de uma capa ---------- */
// Recebe os pixels RGBA (16×16) e devolve [primária, secundária] em [r, g, b]: as matizes mais fortes, pesadas
// pela saturação, separadas por pelo menos 60°. Capa sem cor (cinza, preto, branco): verde e violeta do SyncUp.
export const CORES_PADRAO = [[30, 215, 96], [196, 183, 255]];
export function coresVivas(px) {
  const caixas = Array.from({ length: 12 }, () => ({ peso: 0, r: 0, g: 0, b: 0 }));
  for (let k = 0; k + 3 < px.length; k += 4) {
    const r = px[k] / 255, g = px[k + 1] / 255, b = px[k + 2] / 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2, d = max - min;
    if (d < 0.12 || l < 0.15 || l > 0.88) continue; // quase cinza, preto ou branco
    const s = d / (1 - Math.abs(2 * l - 1));
    const h = (max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60;
    const c = caixas[Math.floor(h / 30) % 12];
    c.peso += s; c.r += px[k] * s; c.g += px[k + 1] * s; c.b += px[k + 2] * s;
  }
  const media = (c) => [c.r, c.g, c.b].map((v) => Math.round(v / c.peso));
  const ordem = caixas.map((c, i) => ({ ...c, i })).filter((c) => c.peso > 0.5).sort((x, y) => y.peso - x.peso);
  if (!ordem.length) return CORES_PADRAO;
  const longe = ordem.find((c) => Math.min(Math.abs(c.i - ordem[0].i), 12 - Math.abs(c.i - ordem[0].i)) >= 2);
  return [media(ordem[0]), longe ? media(longe) : CORES_PADRAO[1]];
}

/* ---------- Relógio do story: a única fonte do tempo (a barra só mostra) ---------- */
// `agora` vem de quem chama (performance.now() no navegador): testável sem DOM.
// --dur-story do CSS: "10s", "13.5s" ou "13000ms"; qualquer outra coisa (ou CSS ausente) vira o padrão.
export function duracaoMs(texto, padrao = 10000) {
  const m = /^\s*(\d+(?:\.\d+)?)\s*(ms|s)\s*$/i.exec(String(texto ?? ''));
  const ms = m ? Number(m[1]) * (m[2].toLowerCase() === 's' ? 1000 : 1) : 0;
  return ms > 0 ? ms : padrao;
}
export const relogio = (dur) => ({ dur, restante: dur, desde: null });
export const restanteEm = (r, agora) => Math.max(0, r.desde === null ? r.restante : r.restante - (agora - r.desde));
export const correr = (r, agora) => (r.desde === null ? { ...r, desde: agora } : r);
export const parar = (r, agora) => (r.desde === null ? r : { ...r, restante: restanteEm(r, agora), desde: null });

/* ---------- Formatação ---------- */
export const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

// Este fmtNum é o do Wrapped (halfEven). O da Dupla (dupla.js) arredonda .5 para
// cima, como o Python da Dupla: são dois de propósito, cada um com a paridade do seu lado.
// Metade vai para o par, como o format do Python (12,25 → 12,2); navegador antigo ignora e arredonda para cima.
export function fmtNum(valor, casas = 0) {
  return Number(valor).toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas, roundingMode: 'halfEven' });
}
export const fmtPct = (fracao, casas = 0) => `${fmtNum(fracao * 100, casas)}%`;

// As datas chegam em ISO local ("2019-12-31T21:00:36"): lidas pelo texto, sem fuso do navegador.
export function mesAno(iso) {
  if (!iso) return '';
  const [ano, mes] = iso.slice(0, 7).split('-');
  return `${MESES[Number(mes) - 1]}/${ano}`;
}
export function periodoTexto(inicio, fim) {
  if (!inicio || !fim) return 'Histórico completo';
  const de = mesAno(inicio), ate = mesAno(fim);
  return de === ate ? de : `${de} → ${ate}`;
}
export function dataBr(iso) {
  const [ano, mes, dia] = iso.slice(0, 10).split('-');
  return `${dia}/${mes}/${ano}`;
}

/* ---------- Cor reativa à capa ---------- */
// Média da capa → cor usável no tinte: saturação ≥ 35% e luminosidade entre 35% e 60%.
export function ajustarCor(r, g, b) {
  const [h, s, l] = paraHsl(r, g, b);
  return deHsl(h, Math.max(s, 0.35), Math.min(0.6, Math.max(0.35, l)));
}
function paraHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min, s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h / 6, s, l];
}
function deHsl(h, s, l) {
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  const canal = (t) => {
    t = (t + 1) % 1;
    const v = t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p;
    return Math.round(v * 255);
  };
  return [canal(h + 1 / 3), canal(h), canal(h - 1 / 3)];
}

// Sem capa: verde e violeta alternando por slide (a mesma ideia dos pares --bg1/--bg2 de hoje).
export const corReserva = (i) => (i % 2 ? [196, 183, 255] : [30, 215, 96]);

// Comparação de nomes vindos de fontes diferentes: sem acento, caixa e pontuação.
export const normalizar = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

// Pôster em Canvas: texto que não cabe na largura termina em "…" (ctx só precisa de measureText).
export function cortar(ctx, texto, largura) {
  if (ctx.measureText(texto).width <= largura) return texto;
  let fim = texto.length;
  while (fim > 0 && ctx.measureText(`${texto.slice(0, fim).trimEnd()}…`).width > largura) fim--;
  return `${texto.slice(0, fim).trimEnd()}…`;
}

// Número estável por nome (capa de teste e matiz da capa tipográfica).
export function hashNome(texto) {
  let h = 0;
  for (const c of texto) h = (h * 31 + c.codePointAt(0)) >>> 0;
  return h;
}

/* ---------- Quais slides entram (mesma ordem do núcleo) ---------- */
export function tiposDoWrapped(d, { capas = false } = {}) {
  const variosAnos = d.anos.length > 1;
  const temHabitos = Object.values(d.habitos || {}).some((v) => v !== null);
  return [
    'intro', 'primeira', 'artista', // artista: suspense e revelação no mesmo story
    'top_artistas', 'top_musicas',
    capas && d.top_musicas.length >= 9 && 'trilha', // mosaico de capas: só com as capas ligadas
    variosAnos && 'anos',
    variosAnos && 'eras', // eras do gosto: suspense e revelação no mesmo story
    duelo(d) && 'duelo', // os dois últimos anos completos, frente a frente
    cemiterio(d).length > 0 && 'cemiterio', // obsessões que saíram do top 10 e não voltaram
    d.quantidade_artistas >= 10 && 'descobertas', // com 1 ano só, entra a versão curta
    'recorde', 'relogio', 'maratona', 'fiel',
    temHabitos && 'habitos',
    'arquetipo', 'resumo', // arquétipo: suspense e revelação no mesmo story
  ].filter(Boolean);
}

/* ---------- Eras do gosto ---------- */
// Artistas que decidem as eras (os 10 de cada ano), dos mais ouvidos para os menos: é a ordem do pedido à IA.
export function artistasDasEras(anos) {
  const soma = new Map();
  for (const a of anos) for (const x of a.top_artistas_era || []) soma.set(x.nome, (soma.get(x.nome) || 0) + x.plays);
  return [...soma].sort(([x, p], [y, q]) => q - p || (x < y ? -1 : x > y ? 1 : 0)).map(([nome]) => nome);
}

export const COBERTURA_MINIMA = 0.5; // abaixo disso o ano não tem gênero confiável e fica com o artista nº 1

// Cada ano ganha um rótulo: o gênero mais tocado entre os seus 10 artistas (pesado pelos plays) ou, sem gênero
// suficiente, o artista nº 1. Anos seguidos com o mesmo rótulo viram uma era. generoDe: Map nome → gênero | null.
export function eras(anos, generoDe = new Map()) {
  const lista = [];
  for (const a of anos) {
    const top = a.top_artistas_era || [];
    if (!top.length) continue;
    const total = top.reduce((s, x) => s + x.plays, 0) || 1;
    const porGenero = new Map();
    let comGenero = 0;
    for (const x of top) {
      const g = generoDe.get(x.nome);
      if (g) { porGenero.set(g, (porGenero.get(g) || 0) + x.plays); comGenero += x.plays; }
    }
    const [genero] = [...porGenero].sort(([x, p], [y, q]) => q - p || (x < y ? -1 : 1))[0] || [];
    const tipo = genero && comGenero / total >= COBERTURA_MINIMA ? 'genero' : 'artista';
    const rotulo = tipo === 'genero' ? genero : top[0].nome;
    const anterior = lista.at(-1);
    if (anterior && anterior.tipo === tipo && anterior.rotulo === rotulo && anterior.ate === a.ano - 1) {
      anterior.ate = a.ano;
      anterior.horas += a.horas || 0;
      for (const x of top) anterior.plays.set(x.nome, (anterior.plays.get(x.nome) || 0) + x.plays);
    } else {
      lista.push({ de: a.ano, ate: a.ano, tipo, rotulo, horas: a.horas || 0, plays: new Map(top.map((x) => [x.nome, x.plays])) });
    }
  }
  const prontas = lista.map(({ plays, ...e }) => ({
    ...e,
    // O rosto da era: os mais ouvidos dela, sem o próprio rótulo (na era de um artista, os seguintes).
    artistas: [...plays].sort(([, p], [, q]) => q - p).map(([n]) => n).filter((n) => n !== e.rotulo).slice(0, 2),
  }));
  const veredito = prontas.length <= 1 ? 'fiel' : prontas.length <= 3 ? 'mudou' : 'camaleao';
  return { lista: prontas, veredito };
}

const nomeEra = (e) => (e.tipo === 'genero' ? e.rotulo : `a era ${e.rotulo}`);
export const VEREDITO_ERAS = {
  fiel: { titulo: 'Fiel ao mesmo som', frase: (l) => `Desde ${l[0].de}, é ${nomeEra(l[0])}.` },
  mudou: { titulo: 'Seu gosto mudou', frase: (l) => `${l.length} eras: de ${l[0].rotulo} a ${l.at(-1).rotulo}.` },
  camaleao: { titulo: 'Camaleão musical', frase: (l) => `${l.length} eras em ${l.at(-1).ate - l[0].de + 1} anos. Nada te prende.` },
};

/* ---------- Frases dinâmicas (texto aprovado no design; neutras em gênero) ---------- */
export function fraseRecorde(horas) {
  if (horas >= 12) return 'Mais horas de música do que de sono.';
  if (horas >= 8) return 'Um expediente inteiro de música.';
  if (horas >= 4) return `Dava para ouvir uns ${Math.floor((horas * 60) / 45)} álbuns inteiros.`;
  return 'Um dia intenso, no seu ritmo.';
}
export function fraseRepeticao(plays) {
  if (plays >= 20) return 'Ouviu até decorar.';
  if (plays >= 10) return 'Virou a trilha daquele dia.';
  return 'Um dia com trilha sonora definida.';
}
export function fraseSequencia(dias) {
  if (dias >= 365) return 'Um ano inteiro sem um dia de silêncio.';
  if (dias >= 100) return `${Math.floor(dias / 30)} meses sem pausa.`;
  if (dias >= 30) return 'Mais de um mês inteiro, todo dia.';
  if (dias >= 7) return `Uma boa sequência de ${dias} dias.`;
  return 'Você ouve no seu ritmo, sem obrigação.';
}
export function fraseConstancia(fracao) {
  if (fracao >= 0.9) return 'Música é rotina.';
  if (fracao >= 0.6) return 'Quase todo dia tem trilha.';
  return 'Você escolhe os momentos.';
}

// Hábito em destaque: o que mais passa do limiar do arquétipo correspondente.
const HABITOS = [
  ['pulos', 0.35, (p) => `Dedo rápido: ${p} das faixas puladas.`],
  ['aleatorio', 0.6, (p) => `Quem escolhe é o aleatório: ${p} das vezes.`],
  ['fim_natural', 0.65, (p) => `Você ouve até o fim: ${p} das faixas.`],
  ['offline', 0.2, (p) => `Sem sinal, com som: ${p} offline.`],
];
export function habitoDestaque(habitos) {
  let melhor = null;
  for (const [chave, limiar, frase] of HABITOS) {
    const v = habitos?.[chave];
    if (v == null || v < limiar) continue;
    if (!melhor || v / limiar > melhor.razao) melhor = { chave, razao: v / limiar, frase: frase(fmtPct(v)) };
  }
  return melhor ? { chave: melhor.chave, frase: melhor.frase } : { chave: null, frase: 'Pula pouco e escolhe o que toca.' };
}

// Story 7 com 1 ano só: "1 artista novo a cada N plays".
export function descobertasCurta(medida) {
  const n = Math.max(1, Math.round(1 / medida));
  return { n, frase: medida >= 0.06 ? 'Você vive caçando som novo.' : 'Você sabe do que gosta.' };
}

/* ---------- Stories da Dupla (dados: `dupla` da ponte) ---------- */
// Quais stories entram, na ordem. A sintonia tem 2 telas quando houve música ao mesmo tempo.
export function tiposDaDupla(d) {
  const s = d.sintonia;
  const temFavoritos = d.favoritos.every(Boolean);
  const temMusica = Boolean(s && s.momentos > 0 && s.musica);
  return [
    'abertura',
    d.em_comum.length > 0 && 'em_comum',
    temFavoritos && 'suspense_frente',
    temFavoritos && 'frente',
    d.apresentar.length > 0 && 'apresentar',
    'relogios',
    s && 'suspense_sintonia',
    s && 'sintonia',
    temMusica && 'suspense_musica',
    temMusica && 'sintonia_musica',
    'poster',
  ].filter(Boolean);
}

// Frases neutras: falam da escuta no período, nunca de afinidade entre as pessoas.
// Sintonia como afinação: 100% de escuta em comum = afinados (0 cents); 0% = −50 cents.
export const centsDe = (match) => -Math.round((1 - match) * 50) || 0; // arredonda o desvio (13,5 → 14); || 0 evita "−0"
export const textoCents = (match) => { const c = centsDe(match); return c === 0 ? 'afinados' : `${String(c).replace('-', '−')} cents`; };

// Cortes 20/30/40%: calibrados na distribuição real de log1p (mediana ~30%, P90 ~41%), para usar todas as faixas.
const FRASES_COMUM = {
  alta: 'Na mesma trilha.',
  boa: 'Bastante coisa em comum.',
  media: 'Alguns pontos em comum.',
  baixa: 'Cada um no seu som.',
};
export function faixaEmComum(match) {
  if (match >= 0.4) return 'alta';
  if (match >= 0.3) return 'boa';
  if (match >= 0.2) return 'media';
  return 'baixa';
}
export const fraseEmComum = (match) => FRASES_COMUM[faixaEmComum(match)];
// Fatos já calculados para a frase da IA no fim da Dupla. Sem nomes de pessoas (P1 = a, P2 = b).
export function fatosDupla(d) {
  const fatos = { nivel: fraseEmComum(d.match), sintonia_pct: Math.round(d.match * 100), total_artistas_em_comum: d.total_comuns };
  const comuns = d.em_comum.map((c) => String(c.nome).trim().slice(0, 100)).filter(Boolean).slice(0, 3); // o teto do Worker
  if (comuns.length) fatos.artistas_em_comum = comuns;
  if (d.sintonia?.momentos > 0) fatos.minutos_ouvindo_juntos = Math.round(d.sintonia.minutos);
  return fatos;
}
// Fatos para a linha da IA no arquétipo do Wrapped: o hábito e os 3 artistas mais ouvidos (sem o nome da pessoa).
export function fatosArquetipo(d) {
  const p = d.arquetipos.principal;
  const artistas = d.top_artistas.map((a) => String(a.nome).trim().slice(0, 100)).filter(Boolean).slice(0, 3);
  return artistas.length ? { arquetipo: p.nome, habito: String(p.explicacao).slice(0, 120), artistas } : null;
}
export function frasePosicao(posicao, nome) {
  if (posicao == null) return `Não aparece no ranking de ${nome}.`;
  if (posicao === 1) return `Também é o nº 1 de ${nome}.`;
  return `No ranking de ${nome}, é o ${posicao}º.`;
}
// Distância entre as horas de pico, dando a volta no relógio (23h e 1h ficam a 2 h).
export function fraseRelogios(picoA, picoB) {
  const distancia = Math.min(Math.abs(picoA - picoB), 24 - Math.abs(picoA - picoB));
  if (distancia <= 1) return 'Vocês ouvem no mesmo horário.';
  if (distancia <= 4) return 'Horários parecidos.';
  return 'Cada um no seu turno.';
}

/* ---------- Batalha: piso dos desenhos ---------- */
// Valor maior que 0 sempre aparece (Sextou com 6% acende uma casa, não zero); 0 não acende nada.
export const acesas = (v, f, n) => (v > 0 ? Math.max(1, Math.round(f * n)) : 0);
export const piso = (v, f, minimo) => (v > 0 ? Math.max(minimo, f) : 0);

/* ---------- Duelo: você de um ano contra o anterior ---------- */
// Ano completo: o histórico cobre de janeiro a dezembro (folga de uma semana em cada ponta).
const anoCompleto = (d, a) => d.inicio.slice(0, 10) <= `${a}-01-07` && d.fim.slice(0, 10) >= `${a}-12-24`;
const lado = (x, y) => (x === y ? 0 : x > y ? 1 : -1); // 1: o ano novo vence
export function duelo(d) {
  const completos = (d.anos || []).filter((a) => d.inicio && d.fim && anoCompleto(d, a.ano));
  if (completos.length < 2) return null;
  const [antes, agora] = completos.slice(-2);
  const rodadas = [
    { quesito: 'horas', antes: Math.round(antes.horas), agora: Math.round(agora.horas) },
    { quesito: 'novos', antes: antes.novos_artistas, agora: agora.novos_artistas },
  ].map((r) => ({ ...r, vence: lado(r.agora, r.antes) }));
  const pontos = (v) => rodadas.filter((r) => r.vence === v).length;
  const variacao = rodadas[0].antes ? Math.round((rodadas[0].agora / rodadas[0].antes - 1) * 100) : null;
  return { antes, agora, rodadas, variacao, placar: [pontos(1), pontos(-1)] };
}

/* ---------- Cemitério de obsessões ---------- */
// Quem foi top 5 de um ano (30 plays ou mais) e ficou fora do top 10 por 2 anos ou mais, contando só anos
// que existem no histórico; o último ano entra na conta só se estiver completo. "Sumiu" = saiu do top 10:
// fora dele o cálculo não guarda plays por ano. Quem voltou ao top 10 no último ano, mesmo incompleto, está vivo.
export const PLAYS_OBSESSAO = 30;
export function cemiterio(d) {
  const anos = d.anos || [];
  if (anos.length < 3 || !d.inicio || !d.fim) return [];
  const ultimo = anos.at(-1), ultimoConta = anoCompleto(d, ultimo.ano);
  const porArtista = new Map();
  for (const a of anos) {
    (a.top_artistas_era || []).slice(0, 10).forEach((x, k) => {
      const r = porArtista.get(x.nome) ?? { nome: x.nome, obsessao: false, pico: null, ultimoTop10: a.ano };
      r.ultimoTop10 = a.ano;
      if (k < 5 && x.plays >= PLAYS_OBSESSAO) r.obsessao = true;
      // O pico é o ano de mais plays no top 10 (pode ter sido em 6º, num ano de mais escuta); empate: o mais recente.
      if (!r.pico || x.plays >= r.pico.plays) r.pico = { ano: a.ano, plays: x.plays };
      porArtista.set(x.nome, r);
    });
  }
  const mortos = [];
  for (const r of porArtista.values()) {
    if (!r.obsessao || r.ultimoTop10 === ultimo.ano) continue;
    const depois = anos.filter((a) => a.ano > r.ultimoTop10);
    const ausencia = depois.filter((a) => a !== ultimo || ultimoConta).length;
    if (ausencia >= 2) mortos.push({ nome: r.nome, pico: r.pico, desde: depois[0].ano });
  }
  return mortos.sort((x, y) => y.pico.plays - x.pico.plays || x.nome.localeCompare(y.nome, 'pt-BR')).slice(0, 3);
}
