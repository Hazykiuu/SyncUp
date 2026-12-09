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
    apagarTudo: () => cache.apagarTudo(),
  };
}
