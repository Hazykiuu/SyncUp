// Tela do Match: ZIPs e convites colados, o Worker e os pares que mais combinam (com os motivos).
import { html, useEffect, useMemo, useRef, useState } from 'preact-htm';
import { CORES } from './batalha.js';
import { chegarPouco, mostrarResultado } from './chegada.js';
import { ESPERA_LEITURA, Pessoa, Processando, useLeituras, useLimparErro } from './envio.js';
import { Opcoes, PADRAO } from './opcoes.js';
import { AMOSTRA_MINIMA, chave, duetos, fatosMatch, MAXIMO_PESSOAS, melhorPar, TOPO_DA_ESCALA, trilhaMatch } from './match.js';
import { iaDoApp } from './ia.js';
import { FraseCtx } from './stories/slides.js';
import { avisoPoster, compartilhar, desenharPosterMatch } from './poster.js';
import { capasESom, destravarSom, ICONE, SomStories, TRILHA_EXEMPLO } from './som.js';
import { Dock } from './stories/dock.js';
import { SalvarStory } from './stories/foto.js';
import { Palco } from './stories/palco.js';
import { Faixas, Nomes, slidesDoMatch } from './stories/match.js';
import { Player } from './stories/player.js';
import { fmtNum } from './stories/logica.js';
import { abrirWorker } from './worker.js';
import { codigoDoEndereco, linkDoConvite, separarConvites } from './convite.js';

const SEM_RESPOSTA = 'o SyncUp parou de responder, provavelmente por falta de memória. Recarregue a página e tente com menos pessoas.';
const DEMO = [['demo-wrapped.zip', 'Rafa'], ['demo-bruno.zip', 'Lu'], ['demo-carla.zip', 'Teo'], ['demo-davi.zip', 'Nina']];
const NOTA_SOM = 'Para o som, o SyncUp envia à Apple (iTunes) os nomes dos artistas em comum de cada par, além do seu endereço IP. Para a frase final, o nível, a %, quantos artistas em comum (até 3 nomes) vão para a IA do Google (Gemini), por um servidor do SyncUp que não guarda nada, sem os nomes de vocês. Os históricos e os nomes de vocês não saem do aparelho. Trechos: iTunes.';
const AVISO = 'O Match compara só os rankings de artistas e músicas. As faixas são provisórias.';
const EXEMPLOS = ['Mari', 'Juca', 'Bel', 'Zé', 'Pri', 'Dani'];
const cor = (i) => CORES[i % CORES.length];
const pct = (v) => `${fmtNum(v, 1)}%`;

// Um dueto por grupo (dupla ou trio): linha editorial com os nomes, a nota de cada par, as faixas, o refrão e o Lado B.
const LIMITE_TELA = 5; // sem "+N": as listas já chegam cortadas em 8 pelo cálculo
const lista = (l) => l.slice(0, LIMITE_TELA).join(' · ');

function Dueto({ d, cor }) {
  const trio = d.nomes.length === 3;
  return html`<li class="dueto">
    <${Nomes} nomes=${d.nomes} cor=${cor} />
    ${d.linhas.map((l) => html`<div class="dueto-par">
      ${trio && html`<p class="dueto-subpar">${l.x} × ${l.y}</p>`}
      <p class="dueto-nota"><b>${pct(l.pontuacao)}</b><span>${l.nivel}</span></p>
      <p class="dueto-escala">Nesta escala, ${TOPO_DA_ESCALA}% já é sintonia rara.</p>
      <p class="dueto-frase">${l.descricao}</p>
      <${Faixas} l=${l} cor=${cor} />
    </div>`)}
    <dl class="dueto-texto">
      <dt>Refrão em comum${trio ? ' aos três' : ''}</dt>
      <dd>${d.refrao.length ? lista(d.refrao) : 'Nenhum artista em comum nos rankings.'}${!trio && d.linhas[0].musicas_comuns > 0 ? html` <small>(e ${d.linhas[0].musicas_comuns === 1 ? 'uma música favorita' : `${d.linhas[0].musicas_comuns} músicas favoritas`} em comum)</small>` : ''}</dd>
      ${d.ladoB.map((p) => html`<dt>Lado B de ${p.para}</dt>
        ${p.origens.map((o) => html`<dd>${trio && html`<span class="dueto-de">de ${o.de}: </span>`}${o.artistas.length ? lista(o.artistas) : 'Nada de novo para indicar: vocês já ouvem os mesmos artistas.'}</dd>`)}`)}
    </dl>
  </li>`;
}

function ResultadoMatch({ dados: { r, fontes, fora, exemplo } }) {
  const pequena = (x, y) => r.detalhes[chave(x, y)]?.amostra_pequena; // aviso da auditoria: a nota diz pouco
  const cores = Object.fromEntries(r.nomes.map((n, i) => [n, cor(i)]));
  const stories = useRef(null);
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState('');
  const slides = useMemo(() => slidesDoMatch(r), [r]);
  const trilha = useMemo(() => (exemplo ? TRILHA_EXEMPLO : trilhaMatch(r)), [r, exemplo]);
  // Frase da IA: só fora do exemplo e com o aviso de privacidade na tela (ele mora no SomStories, que só monta com trilha).
  const [frase, setFrase] = useState(null);
  const pedida = useRef(null), atual = useRef(r);
  atual.current = r;
  const pedirFrase = () => {
    if (exemplo || !trilha.fila.length || pedida.current === r) return;
    const meu = (pedida.current = r);
    iaDoApp().frase(fatosMatch(r), melhorPar(r)).then((f) => { if (meu === atual.current) setFrase(f); });
  };
  useEffect(() => { setFrase(null); if (capasESom()) pedirFrase(); }, [r, exemplo]);
  const poster = async () => {
    setOcupado(true); setAviso('');
    try {
      const inicio = performance.now();
      const blob = await desenharPosterMatch(r, ...melhorPar(r), cores);
      const ms = performance.now() - inicio;
      const como = await compartilhar(blob, 'syncup-match.png', 'Match no SyncUp');
      setAviso(avisoPoster(como, ms, 'syncup-match.png'));
    } catch (e) { setAviso(`Não deu certo: ${e.message}`); } finally { setOcupado(false); }
  };
  return html`<section class="resultado" aria-labelledby="titulo-match">
    <header class="resultado-topo">
      <h2 id="titulo-match" class="dueto-titulo">Os duetos do grupo</h2>
      <p class="periodo">${r.nomes.length} pessoas · ${slides.length} stories</p>
    </header>
    <${Palco} alvo=${stories} slides=${slides} comSom=${trilha.fila.length > 0} lado=${html`
    <div class="compartilhar"><div class="acoes">
      <button type="button" class="btn btn-verde" onClick=${poster} disabled=${ocupado}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11" /><path d="m7 10 5 5 5-5" /><path d="M5 20h14" /></svg>${ocupado ? 'Gerando…' : 'Baixar pôster'}</button>
      <button type="button" class="btn btn-borda superficie" onClick=${() => stories.current?.querySelector('.st-player')?.dispatchEvent(new Event('st-replay'))}>${ICONE.repetir}Ver de novo</button><${SalvarStory} alvo=${stories} />
    </div>${aviso && html`<p ref=${chegarPouco} class="nota" role="status">${aviso}</p>`}
    <${Dock} alvo=${stories} comSom=${!!trilha.fila.length} /></div>
    ${trilha.fila.length > 0 && html`<${SomStories} key=${r} trilha=${trilha} alvo=${stories} aoLigar=${pedirFrase} nota=${NOTA_SOM} />`}`}>
      <${FraseCtx.Provider} value=${frase}><${Player} key=${r} slides=${slides} rotulo=${`Match de ${r.nomes.join(', ')}`} /><//>
    <//>
    <p class="batalha-resumo"><strong class="media-pares">${pct(r.pontuacao_media_pares)} <small>média dos pares</small></strong> Os pares somam a maior compatibilidade possível do grupo${r.nomes.length % 2 ? '; com número ímpar, uma pessoa entra no par onde mais combina e vira trio' : ''}.</p>
    <ul class="duetos">${duetos(r).map((d) => html`<${Dueto} d=${d} cor=${(n) => cores[n]} />`)}</ul>
    <details class="superficie detalhe"><summary>Como a nota é calculada</summary>
      <p>É o cosseno entre os rankings de artistas das duas pessoas, em que as primeiras posições pesam mais. Rankings de 50 artistas se repetem pouco, mesmo entre amigos, por isso a escala é baixa. A barra de cada par mede outra coisa: os artistas que as duas listas têm em comum.</p></details>
    <details class="superficie detalhe"><summary>Com quem cada um mais combina</summary>
      <div class="tabela-rolagem" role="region" aria-label="Com quem cada um mais combina" tabindex="0">
        <table class="placar"><thead><tr><th scope="col">Pessoa</th><th scope="col">Fonte</th><th scope="col">1º match</th><th scope="col">2º match</th></tr></thead>
          <tbody>${r.nomes.map((n) => html`<tr><th scope="row"><span class="lut-ponto" style=${{ '--lut': cores[n] }} aria-hidden="true"></span>${n}</th>
            <td>${fontes[n]}</td>${[0, 1].map((k) => { const m = r.melhores[n][k]; return html`<td>${m ? `${m[0]} (${pct(m[1])})${pequena(n, m[0]) ? ' *' : ''}` : '—'}</td>`; })}</tr>`)}</tbody></table></div>
      ${r.nomes.some((n) => r.melhores[n].slice(0, 2).some(([o]) => pequena(n, o))) && html`<p class="nota">* Amostra pequena: menos de ${AMOSTRA_MINIMA} artistas em um dos rankings, a nota pode mudar muito com mais dados.</p>`}</details>
    ${fora.length > 0 && html`<p class="nota">Ficaram de fora: ${fora.join(' · ')}</p>`}
    <p class="nota">${AVISO}</p>
  </section>`;
}

// Gera o código para mandar a um amigo: ZIP + nome → "SYNCUP1.…". Só os rankings viajam.
function MeuConvite({ opcoes, rodar, ocupado }) {
  const [nome, setNome] = useState('');
  const [arquivos, setArquivos] = useState([]);
  const [codigo, setCodigo] = useState('');
  const [lendo, avisarLeitura] = useLeituras();
  const [aviso, setAviso] = useState('');
  const gerar = async () => {
    setAviso(''); setCodigo('');
    try { setCodigo(await rodar({ tipo: 'convite', arquivos, nome: nome.trim() || 'Eu', opcoes })); } catch (e) { if (e.name !== 'AbortError') setAviso(`Não deu certo: ${e.message}`); }
  };
  const copiar = async (texto, ok) => {
    try { await navigator.clipboard.writeText(texto); setAviso(ok); } catch { setAviso('Não deu para copiar sozinho: selecione o código e copie.'); }
  };
  return html`<details class="superficie detalhe match-convite"><summary>Gerar o meu convite</summary>
    <p class="nota">Quem não está com você manda um código em vez do ZIP. O código leva só os rankings (top artistas e músicas): o histórico, os horários e o resto ficam no seu aparelho.</p>
    <${Pessoa} rotulo="Eu" titulo="Seu histórico" cor="lut" exemplo="Seu nome" nome=${nome} aoMudarNome=${setNome} arquivos=${arquivos} aoMudarArquivos=${setArquivos} desabilitado=${ocupado} aoEstado=${avisarLeitura(0)} />
    <button type="button" class="btn btn-borda superficie" onClick=${gerar} disabled=${ocupado || lendo || !arquivos.length}>Gerar o código</button>
    ${codigo && html`<label class="match-codigo"><span>Seu convite</span><textarea readonly rows="3" onFocus=${(e) => e.target.select()}>${codigo}</textarea></label>
      <div class="acoes-convite">
        <button type="button" class="btn btn-verde" onClick=${() => copiar(linkDoConvite(codigo), 'Link copiado. Quem abrir cai no Match com o seu convite já colado.')}>Copiar link do convite</button>
        <button type="button" class="btn btn-borda superficie" onClick=${() => copiar(codigo, 'Código copiado. Mande para quem vai fazer o Match.')}>Copiar o código</button>
      </div>`}
    ${aviso && html`<p class="nota" role="status">${aviso}</p>`}
  </details>`;
}

export function Match() {
  const [nomes, setNomes] = useState(['', '']);
  const [arquivos, setArquivos] = useState([[], []]);
  const [convites, setConvites] = useState('');
  const [opcoes, setOpcoes] = useState(PADRAO);
  const [fase, setFase] = useState({ tipo: 'parado' });
  useLimparErro(setFase, [nomes, arquivos, convites]);
  const ocupado = fase.tipo === 'processando';
  const comArquivo = arquivos.filter((a) => a.length).length;
  const [lendo, avisarLeitura] = useLeituras();
  const pode = !ocupado && !lendo && (comArquivo + separarConvites(convites).length) >= 2 && arquivos.every((a, i) => a.length || !nomes[i].trim());
  const worker = useRef(null);
  const rodada = useRef(0);
  const ultima = useRef(null);

  const cancelar = () => { worker.current?.cancelar(); worker.current = null; rodada.current++; };
  useEffect(() => {
    const sair = () => {
      if (location.hash === '#match' || !worker.current) return;
      cancelar();
      setFase({ tipo: 'erro', mensagem: 'O Match parou quando você trocou de modo. É só começar de novo.' });
    };
    addEventListener('hashchange', sair);
    // Link de convite: o código entra na caixa (sem repetir) e sai do endereço, para não ficar no histórico.
    const doLink = () => {
      const codigo = codigoDoEndereco(location.hash);
      if (!location.hash.startsWith('#match/')) return;
      history.replaceState(null, '', `${location.pathname}${location.search}#match`);
      if (codigo) setConvites((atual) => (separarConvites(atual).includes(codigo) ? atual : [atual.trim(), codigo].filter(Boolean).join('\n')));
    };
    doLink();
    addEventListener('hashchange', doLink);
    return () => { removeEventListener('hashchange', sair); removeEventListener('hashchange', doLink); cancelar(); };
  }, []);

  // Uma requisição num Worker só dela (o navegador devolve a memória ao fechar).
  const pedir = async (mensagem, aoEtapa) => {
    cancelar();
    const minha = rodada.current;
    const w = (worker.current = abrirWorker('match-worker.js', { semResposta: SEM_RESPOSTA, aoProgresso: (etapa) => minha === rodada.current && aoEtapa?.(etapa) }));
    try { return (await w.pedir(mensagem)).dados; } finally { if (worker.current === w) { w.cancelar(); worker.current = null; } }
  };

  const rodar = async (ler, nomesUsados, textoConvites, exemplo = false) => {
    setFase({ tipo: 'processando', etapa: 'Preparando o Match…' });
    cancelar();
    let minha = rodada.current;
    try {
      const lista = await ler();
      if (minha !== rodada.current) return; // cancelado enquanto lia: não abre o Worker
      const pedido = pedir({ tipo: 'match', arquivos: lista, nomes: nomesUsados, convites: textoConvites, opcoes }, (etapa) => setFase({ tipo: 'processando', etapa }));
      minha = rodada.current; // pedir() abre uma rodada nova antes de esperar o Worker
      const dados = await pedido;
      mostrarResultado(() => setFase({ tipo: 'resultado', dados: { ...dados, exemplo } }), 'resultado-match');
    } catch (e) {
      if (e.name === 'AbortError' || minha !== rodada.current) return;
      setFase({ tipo: 'erro', mensagem: e.message });
    }
  };
  const combinar = () => {
    ultima.current = 'combinar';
    destravarSom();
    const usados = arquivos.map((a, i) => [a, (nomes[i] || '').trim() || `Pessoa ${i + 1}`]).filter(([a]) => a.length);
    rodar(async () => usados.map(([a]) => a), usados.map(([, n]) => n), convites);
  };
  const demo = () => {
    ultima.current = 'demo';
    destravarSom();
    rodar(() => Promise.all(DEMO.map(async ([arquivo]) => {
      const resposta = await fetch(arquivo).catch(() => null);
      if (!resposta?.ok) throw new Error('Não deu para baixar o exemplo. Confira a internet e tente de novo.');
      return [new File([await resposta.blob()], arquivo)];
    })), DEMO.map(([, n]) => n), '', true);
  };
  const mudar = (lista, i, v) => lista.map((x, j) => (j === i ? v : x));
  const adicionar = () => { setNomes((n) => [...n, '']); setArquivos((a) => [...a, []]); };
  const tirar = (i) => { setNomes((n) => n.filter((_, j) => j !== i)); setArquivos((a) => a.filter((_, j) => j !== i)); };

  return html`<div class="match-area">
    <div class="pessoas">
      ${nomes.map((nome, i) => html`
        <div class="lutador" style=${{ '--lut': cor(i) }}>
          <${Pessoa} modo="match-" rotulo=${String(i + 1)} cor="lut" exemplo=${EXEMPLOS[i % EXEMPLOS.length]} nome=${nome} aoMudarNome=${(v) => setNomes((n) => mudar(n, i, v))}
            arquivos=${arquivos[i]} aoMudarArquivos=${(v) => setArquivos((a) => mudar(a, i, v))} desabilitado=${ocupado} aoEstado=${avisarLeitura(i)}
            extra=${i >= 1 && html`<button type="button" class="tirar tirar-lutador" aria-label=${`Tirar a pessoa ${i + 1}`} onClick=${() => tirar(i)} disabled=${ocupado}>×</button>`} />
        </div>`)}
    </div>
    ${nomes.length < MAXIMO_PESSOAS && html`<button type="button" class="btn btn-borda superficie mais-lutador" onClick=${adicionar} disabled=${ocupado}>+ Adicionar pessoa</button>`}
    <label class="superficie match-colar"><span><b>Convites recebidos</b> <small>(opcional) Cole os códigos que começam com SYNCUP1., um por linha.</small></span>
      <textarea rows="3" value=${convites} onInput=${(e) => setConvites(e.target.value)} disabled=${ocupado} spellcheck="false" autocomplete="off"></textarea></label>
    <${MeuConvite} opcoes=${opcoes} rodar=${(m) => pedir(m)} ocupado=${ocupado} />
    <${Opcoes} valor=${opcoes} aoMudar=${setOpcoes} desabilitado=${ocupado} comPonderacao=${false} />
    <div class="barra-acao">
      <button type="button" class="btn btn-verde" onClick=${combinar} disabled=${!pode} aria-describedby="dica-match">
        ${ocupado ? 'Combinando…' : 'Ver quem combina'}<span class="seta" aria-hidden="true">→</span></button>
      <button type="button" class="btn btn-borda superficie" onClick=${demo} disabled=${ocupado}>Ver um exemplo</button>
      <small id="dica-match">${lendo && !ocupado ? ESPERA_LEITURA : pode || ocupado || fase.tipo === 'resultado' ? '' : 'Junte pelo menos duas pessoas, com ZIP ou convite. Quem tem nome precisa de arquivo.'}</small>
    </div>
    <div aria-live="polite">
      ${fase.tipo === 'processando' && html`<${Processando} etapa=${fase.etapa} aoCancelar=${() => { cancelar(); setFase({ tipo: 'parado' }); }} aoMontar=${chegarPouco} />`}
      ${fase.tipo === 'erro' && html`<div ref=${chegarPouco} class="erro superficie" role="alert"><p><b>Não deu certo.</b> ${fase.mensagem}</p>
        ${ultima.current && html`<button type="button" class="btn btn-borda superficie" onClick=${ultima.current === 'demo' ? demo : combinar}>Tentar de novo</button>`}</div>`}
      ${fase.tipo === 'resultado' && html`<p class="sr-only">Resultado do Match pronto, logo abaixo.</p>`}
    </div>
    <div id="resultado-match">${fase.tipo === 'resultado' && html`<${ResultadoMatch} dados=${fase.dados} />`}</div></div>`;
}
