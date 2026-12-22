// Palco no celular: o resultado abre num <dialog> de tela cheia, só com o story; o resto fica numa segunda tela.
// A tela mora no histórico do navegador (0 fechado, 1 stories, 2 segunda tela): "voltar" fecha uma por vez.
// No computador e com o celular deitado, continua a <section> de sempre.
import { createContext, html, useContext, useEffect, useLayoutEffect, useRef, useState } from 'preact-htm';
import { chegar } from '../chegada.js';
import { avisoPoster, compartilhar } from '../poster.js';
import { telaDoEstado } from './logica.js';
import { TelaAtiva } from './player.js';

// null fora do palco. Dentro: { tela, ir(n), lista, abrirLista(bool), verPrivacidade(), rotulo, rotuloVerso, poster }.
export const PalcoCtx = createContext(null);

const TELAS = ['fechado', 'stories', 'verso'];
const EM_PE = '(max-width: 899px) and (orientation: portrait)';

// Pôster em PNG das quatro telas: `desenhar` devolve o Blob; compartilha no celular, baixa no computador.
export function usePoster(desenhar, arquivo, texto) {
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState('');
  const mandar = async () => {
    setOcupado(true); setAviso('');
    try {
      const inicio = performance.now();
      const blob = await desenhar();
      const ms = performance.now() - inicio;
      setAviso(avisoPoster(await compartilhar(blob, arquivo, texto), ms, arquivo));
    } catch (e) { setAviso(`Não deu certo: ${e.message}`); } finally { setOcupado(false); }
  };
  return { mandar, ocupado, aviso, limpar: () => setAviso('') };
}

// Botão do topo da segunda tela.
const Voltar = ({ ir }) => html`<button type="button" class="pc-voltar" onClick=${() => ir(1)}>
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7" /></svg>Voltar aos stories</button>`;

export function TelaCheia({ modo, rotulo, rotuloVerso, poster, classe = '', attrs, children }) {
  // Medido uma vez: girar ou redimensionar não troca <dialog> por <section>, o que reiniciaria a música.
  const [cheio] = useState(() => matchMedia(EM_PE).matches);
  // Trocou de modo durante o cálculo: o resultado espera fechado, sem um <dialog> invisível travando a página.
  const naTela = useContext(TelaAtiva);
  const [n, setN] = useState(cheio && naTela ? 1 : 0);
  const [lista, abrirLista] = useState(false);
  const caixa = useRef(null), reabrir = useRef(null);
  const agora = useRef(n); agora.current = n;
  const voltando = useRef(false); // history.go é assíncrono: um segundo toque antes do popstate voltaria demais

  const ir = (k) => {
    abrirLista(false);
    if (voltando.current) return;
    if (k < agora.current) { voltando.current = true; history.go(k - agora.current); return; }
    history.pushState({ palco: { modo, n: k } }, '');
    setN(k);
  };

  useLayoutEffect(() => { chegar(caixa.current); }, []);
  useEffect(() => {
    if (!cheio) return undefined;
    // Página recarregada com o palco aberto: o passo antigo ainda está no histórico e é reaproveitado.
    const antigo = telaDoEstado(history.state, modo);
    if (antigo === 2) history.back();
    else if (!antigo && n) history.pushState({ palco: { modo, n: 1 } }, '');
    const aoVoltar = (e) => { voltando.current = false; abrirLista(false); setN(telaDoEstado(e.state, modo)); };
    addEventListener('popstate', aoVoltar);
    return () => removeEventListener('popstate', aoVoltar);
  }, []);

  const primeira = useRef(true); // ao nascer, quem foca o player é o mostrarResultado
  useLayoutEffect(() => {
    if (!cheio) return;
    const el = caixa.current;
    if (n && !el.open) el.showModal();
    if (!n && el.open) el.close();
    if (primeira.current) { primeira.current = false; return; }
    if (n === 2) { el.scrollTop = 0; el.querySelector('.pc-voltar').focus(); }
    if (n === 1) el.querySelector('.st-player')?.focus({ preventScroll: true });
    if (!n) {
      reabrir.current?.focus({ preventScroll: true });
      setTimeout(() => reabrir.current?.scrollIntoView({ block: 'center' }), 60); // depois de o navegador repor a rolagem do passo
    }
  }, [n]);

  // Fechar a lista devolve o foco ao contador que a abriu.
  const listaAntes = useRef(false);
  useEffect(() => {
    if (listaAntes.current && !lista && n === 1) caixa.current.querySelector('.st-contador')?.focus({ preventScroll: true });
    listaAntes.current = lista;
  }, [lista]);

  if (!cheio) return html`<section ref=${caixa} class=${`resultado ${classe}`} ...${attrs}>${children}</section>`;

  const verPrivacidade = () => {
    const dados = caixa.current.querySelector('.som-dados');
    ir(2);
    setTimeout(() => { if (dados) { dados.open = true; dados.querySelector('summary').focus({ preventScroll: true }); dados.scrollIntoView({ block: 'center' }); } });
  };
  // Esc e o "voltar" do Android pedem para fechar: sai uma camada por vez. Sem um toque desde o último pedido,
  // o navegador fecha de qualquer jeito (cancelable falso): aí quem anda no histórico é só o aoFechar.
  const aoCancelar = (e) => { if (!e.cancelable) return; e.preventDefault(); if (lista) abrirLista(false); else ir(n - 1); };
  // O navegador também pode fechar sem pedir: o histórico acompanha.
  const aoFechar = () => { if (agora.current) ir(0); };
  const ctx = { tela: n, ir, lista, abrirLista, verPrivacidade, rotulo, rotuloVerso, poster };
  return html`
    ${!n && html`<div class="pc-reabrir"><b>${rotulo}</b><button ref=${reabrir} type="button" class="btn btn-borda" onClick=${() => ir(1)}>Abrir o resultado</button></div>`}
    <dialog ref=${caixa} class=${`resultado pc ${classe}`} data-tela=${TELAS[n]} ...${attrs} onCancel=${aoCancelar} onClose=${aoFechar}>
      ${n === 2 && html`<${Voltar} ir=${ir} />`}
      <${PalcoCtx.Provider} value=${ctx}>${children}<//>
    </dialog>`;
}

export const usePalco = () => useContext(PalcoCtx);
