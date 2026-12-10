// Gênero dos artistas pela IA (Gemini), pelo proxy do SyncUp (worker/gemini.js): a chave nunca chega ao navegador.
// Só roda com "Capas e som" ligado (quem chama decide). Tudo aqui tem plano B: qualquer falha devolve "sem gênero",
// e as eras usam o nome do artista. Um pedido por resultado, só com os artistas que ainda não estão no cache.
import { cacheIndexedDB } from './capas.js';

// Endereço do Worker publicado (não é segredo). Vazio: IA desligada, tudo pelo plano B.
export const ENDERECO_IA = 'https://syncup-ia.syncup.workers.dev';
const DIA = 86_400_000;
const VALIDADE = 30 * DIA;
const VERSAO = 'v1:'; // muda quando o pedido ao Gemini mudar, para não misturar respostas antigas
export const MAX_ARTISTAS = 40; // o mesmo teto do Worker
const TEMPO_LIMITE_MS = 20_000; // o Gemini varia de 3 a 13 s; o story das eras vem no meio da sequência
const ESPERA_503_MS = 1500;

export const chaveArtista = (nome) => VERSAO + String(nome).normalize('NFKC').trim().toLowerCase();

const MAX_FRASE = 140;

// Números dos fatos como podem aparecer na frase: 42, 24.6 / 24,6, 1200 / 1.200 (e os números dentro dos nomes).
function numerosDos(fatos) {
  const saida = new Set();
  const juntar = (v) => {
    if (typeof v === 'number') {
      saida.add(String(v)).add(String(v).replace('.', ',')).add(v.toLocaleString('pt-BR')).add(v.toLocaleString('pt-BR', { maximumFractionDigits: 0 }));
    } else if (typeof v === 'string') for (const n of v.match(/\d+(?:[.,]\d+)*/g) || []) saida.add(n);
    else if (Array.isArray(v)) v.forEach(juntar);
  };
  Object.values(fatos).forEach(juntar);
  return saida;
}

// A frase da IA só passa se cada número dela estiver nos fatos e se ela citar só P1 e P2 (trocados pelos nomes).
// Devolve a frase com os nomes, ou null (fica a frase fixa de sempre).
// Títulos das eras: um por era, na mesma ordem. Cada título ruim vira null (a era fica com o rótulo de sempre).
const ASPAS_PONTAS = /^["'“”‘’«»\s]+|["'“”‘’«»\s.]+$/g;
export function validarTitulos(titulos, eras) {
  if (!Array.isArray(titulos) || titulos.length !== eras.length) return null;
  const vistos = new Set();
  return titulos.map((t, k) => {
    const limpo = typeof t === 'string' ? t.replace(ASPAS_PONTAS, '').trim() : '';
    const chave = limpo.toLowerCase(), rotulo = eras[k].rotulo.toLowerCase();
    const ruim = !limpo || limpo.length > 28 || /[\d#*_`"\n\p{Extended_Pictographic}]/u.test(limpo)
      || chave === rotulo || chave === `a era ${rotulo}` || vistos.has(chave);
    vistos.add(chave);
    return ruim ? null : limpo;
  });
}

export function validarFrase(frase, fatos, nomes) {
  if (typeof frase !== 'string') return null;
  const limpa = frase.replace(/\s+/g, ' ').trim();
  if (!limpa || /[\p{Extended_Pictographic}#"“”]/u.test(limpa)) return null;
  const semPessoas = limpa.replace(/\bP[12]\b/g, '');
  if (/p\d/i.test(semPessoas)) return null; // p1 minúsculo, P3, P1s: não troca direito, então não usa
  if ([...limpa.matchAll(/\bP([12])\b/g)].some(([, k]) => !nomes[k - 1])) return null; // cita quem não veio (Batalha sem último, Wrapped)
  const numeros = numerosDos(fatos);
  if ((semPessoas.match(/\d+(?:[.,]\d+)*/g) || []).some((n) => !numeros.has(n))) return null;
  const comNomes = limpa.replace(/\bP([12])\b/g, (_, k) => nomes[k - 1]);
  return comNomes.length <= MAX_FRASE ? comNomes : null;
}

const dormir = (ms) => new Promise((ok) => setTimeout(ok, ms));

export function criarIA({ fetch = globalThis.fetch?.bind(globalThis), cache = cacheIndexedDB('syncup-ia'), agora = Date.now, esperar = dormir, endereco = ENDERECO_IA } = {}) {
  cache.limpar(agora() - VALIDADE);

  // Um pedido ao Worker; null em qualquer falha. Nova tentativa só no 503 (alta demanda); 429 é cota acabada.
  async function pedir(rota, corpo) {
    if (!endereco || !fetch) return null;
    for (let tentativa = 0; tentativa < 2; tentativa++) {
      let resp;
      try {
        resp = await fetch(`${endereco}${rota}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(corpo),
          signal: AbortSignal.timeout(TEMPO_LIMITE_MS),
        });
      } catch { return null; }
      if (resp.status === 503 && tentativa === 0) { await esperar(ESPERA_503_MS); continue; }
      if (!resp.ok) return null;
      try { return await resp.json(); } catch { return null; }
    }
    return null;
  }

  return {
    // Map(nome → gênero | null) para os nomes pedidos. Confiança média ou baixa conta como sem gênero.
    async generos(nomes) {
      const unicos = [...new Set(nomes.filter((n) => typeof n === 'string' && n.trim()))];
      const resultado = new Map();
      const faltam = [];
      for (const nome of unicos) {
        const salvo = await cache.ler(chaveArtista(nome));
        if (salvo && agora() - salvo.quando < VALIDADE) resultado.set(nome, salvo.valor);
        else faltam.push(nome);
      }
      const pedir40 = faltam.slice(0, MAX_ARTISTAS); // quem chama manda em ordem de plays: os mais ouvidos primeiro
      const resposta = pedir40.length ? await pedir('/generos', { artistas: pedir40 }) : null;
      const lista = Array.isArray(resposta?.generos) ? resposta.generos : null;
      if (lista) {
        const porNome = new Map(lista.filter((x) => typeof x?.artista === 'string').map((x) => [x.artista, x]));
        for (const nome of pedir40) {
          const x = porNome.get(nome);
          if (!x) continue; // o modelo pulou este: fica sem gênero agora, sem ir para o cache
          const texto = typeof x.genero === 'string' ? x.genero.trim().toLowerCase().slice(0, 40) : '';
          const genero = x.confianca === 'alta' && texto && texto !== 'desconhecido' ? texto : null;
          resultado.set(nome, genero);
          // Sem gênero também fica guardado (o artista não vai ficar conhecido amanhã); falha de rede, não.
          await cache.gravar(chaveArtista(nome), { valor: genero, quando: agora() });
        }
      }
      for (const nome of unicos) if (!resultado.has(nome)) resultado.set(nome, null);
      return resultado;
    },
    // Frase do fim da Dupla/Match: fatos já calculados e anônimos (P1, P2); null em qualquer falha.
    // `rota`: '/frase' (Dupla/Match) ou '/frase-batalha' (pódio da Batalha).
    async frase(fatos, nomes, rota = '/frase') {
      const chave = `${rota.slice(1)}-${VERSAO}${JSON.stringify(fatos)}`;
      const salvo = await cache.ler(chave);
      if (salvo && agora() - salvo.quando < VALIDADE) return validarFrase(salvo.valor, fatos, nomes);
      const resposta = await pedir(rota, { fatos });
      const valida = validarFrase(resposta?.frase, fatos, nomes);
      if (valida) await cache.gravar(chave, { valor: resposta.frase, quando: agora() }); // guarda anônima
      return valida;
    },
    // Títulos das eras do Wrapped (lista de eras() → títulos | null por era); null se a IA falhar.
    async titulosEras(eras) {
      const pedido = eras.slice(0, 20).map(({ rotulo, tipo, artistas }) => ({ rotulo, tipo, artistas: artistas.slice(0, 2) }));
      if (!pedido.length || pedido.length !== eras.length) return null;
      const chave = `titulos-eras-${VERSAO}${JSON.stringify(pedido)}`;
      const salvo = await cache.ler(chave);
      if (salvo && agora() - salvo.quando < VALIDADE) return validarTitulos(salvo.valor, pedido);
      const resposta = await pedir('/titulos-eras', { eras: pedido });
      const validos = validarTitulos(resposta?.titulos, pedido);
      if (validos) await cache.gravar(chave, { valor: resposta.titulos, quando: agora() });
      return validos;
    },
    apagarTudo: () => cache.apagarTudo(),
  };
}

// Uma IA só para o app inteiro (o mesmo cache e o mesmo "Apagar dados guardados").
let unica = null;
export const iaDoApp = () => (unica ??= criarIA());
