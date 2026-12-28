"""App web de ponta a ponta: exemplo dos quatro modos, pré-leitura e "menos movimento"."""

import json
import re
import zipfile
from pathlib import Path

import pytest
from playwright.sync_api import expect

SITE = Path(__file__).resolve().parents[2] / 'site'

pytestmark = pytest.mark.navegador

TEMPO = 45_000  # a Dupla e a Batalha montam no Worker; o CI é mais lento que o PC


def _abrir_exemplo(pagina, url, modo):
    pagina.goto(f'{url}/app/#{modo}')
    # Os quatro modos ficam montados; só o visível aparece para o get_by_role.
    pagina.get_by_role('button', name='Ver um exemplo').click()
    player = pagina.locator('.resultado .st-player:visible').first
    expect(player).to_be_visible(timeout=TEMPO)
    return player


@pytest.mark.parametrize('modo', ['wrapped', 'dupla', 'batalha', 'match'])
def test_exemplo_chega_aos_stories_e_avanca(page, site_url, modo):
    player = _abrir_exemplo(page, site_url, modo)
    contador = player.locator('.st-contador')
    expect(contador).to_have_text(re.compile(r'^\d+/\d+$'))
    player.focus()
    player.press(' ')  # pausa: o relógio não avança sozinho no meio do teste
    expect(player).to_have_class(re.compile(r'\bpausado\b'))
    atual, total = map(int, contador.inner_text().split('/'))
    assert total > 1
    player.press('ArrowRight')
    expect(contador).to_have_text(f'{min(atual + 1, total)}/{total}')


def test_batalha_com_semente_repete_o_sorteio(nova_pagina, site_url):
    """Batalha v2: ?semente=N fixa os 10 temas sorteados; "Ficaram fora" só diz o que faltou, agrupado."""
    sorteios = []
    for _ in range(2):
        pagina = nova_pagina()
        pagina.goto(f'{site_url}/app/?semente=7#batalha')
        pagina.get_by_role('button', name='Ver um exemplo').click()
        rodadas = pagina.locator('#resultado-batalha .rodadas > li h3')
        expect(rodadas).to_have_count(10, timeout=TEMPO)
        sorteios.append(rodadas.all_inner_texts())
        # Com as noites na demo, às vezes nenhum tema fica fora: a nota só é conferida quando aparece.
        nota = pagina.locator('#resultado-batalha .nota', has_text='Ficaram fora do sorteio')
        if nota.count():
            expect(nota).to_contain_text('porque')
            expect(nota).not_to_contain_text('empataram')
    assert sorteios[0] == sorteios[1]


def test_pre_leitura_mostra_periodo_e_reproducoes(page, site_url):
    page.goto(f'{site_url}/app/#wrapped')
    # Os quatro modos ficam montados: o cartão certo é o da tela visível.
    tela = page.get_by_role('region', name='Seu histórico')
    tela.locator('input[type=file]').first.set_input_files(SITE / 'app' / 'demo-wrapped.zip')
    painel = tela.locator('dl.telemetria')
    expect(painel).to_be_visible(timeout=TEMPO)
    expect(painel.locator('.tl-periodo dd')).to_have_text(re.compile(r'.+ → .+'))
    expect(painel).to_contain_text('Reproduções')
    expect(tela.get_by_text('Lido neste aparelho')).to_be_visible()


def test_menos_movimento_troca_direto(nova_pagina, site_url):
    pagina = nova_pagina(reduced_motion='reduce')
    player = _abrir_exemplo(pagina, site_url, 'wrapped')
    expect(player).to_be_focused()  # sem a transição, o foco vai direto para o player


CENAS_WRAPPED = {
    'intro': '.sv-in-horas',
    'primeira': '.sv-pr-titulo',
    'top_artistas': '.sv-ta-lista li:first-child',
    'artista': '.sv-ar-nome',
    'relogio': '.sv-rl-pico-hora',
    'top_musicas': '.sv-tm-um-nome',
    'recorde': '.sv-rc-vezes',
}


REVELACOES = {
    'wrapped': ['arquetipo'],
    'match': ['dueto'],
    'batalha': ['medalhas'],
}


@pytest.mark.parametrize('movimento', ['no-preference', 'reduce'])
@pytest.mark.parametrize('modo', list(REVELACOES))
def test_revela_em_dois_tempos(nova_pagina, site_url, modo, movimento):
    """Suspense no preto e sem spoiler, o toque revela sem trocar de story e tudo cabe (Wrapped, Match e Batalha)."""
    pagina = nova_pagina(viewport={'width': 360, 'height': 740}, reduced_motion=movimento)
    player = _abrir_exemplo(pagina, site_url, modo)
    if modo == 'wrapped':
        expect(player.locator('.s-trilha')).to_have_count(1, timeout=TEMPO)
    player.focus()
    player.press(' ')  # pausa: o story não troca sozinho no meio do teste
    tipos = pagina.eval_on_selector_all(
        '.resultado .st-player:visible .st-slot section',
        'ss => ss.map(s => [...s.classList].find(c => c.startsWith("s-")).slice(2))',
    )
    contador = player.locator('.st-contador')
    for tipo in REVELACOES[modo]:
        player.press('Home')
        for _ in range(tipos.index(tipo)):
            player.press('ArrowRight')
        story = player.locator(f'.st-slot.ativo .s-{tipo}')
        expect(story).to_have_class(re.compile(r'\bmn-dois-tempos\b'))
        expect(story).not_to_have_class(re.compile(r'\bmn-revelado\b'))
        expect(story.locator('.mn-revela')).to_be_hidden()  # sem spoiler, nem para o leitor de tela
        pagina.wait_for_timeout(400)
        # Nada da revelação vaza no suspense: o campo ainda fechado, o fundo do story no preto e a pergunta à vista.
        suspense = story.evaluate("""s => [s.querySelector('.mn-campo').getBoundingClientRect().height, getComputedStyle(s).backgroundColor,
          getComputedStyle(s.querySelector('.mn-pergunta')).visibility]""")
        assert (
            suspense[0] == 0
            and suspense[1] in ('rgb(12, 11, 16)', 'rgba(0, 0, 0, 0)')
            and suspense[2] == 'visible'
        ), (tipo, suspense)
        antes = contador.inner_text()
        story.get_by_role('button', name='Toque para revelar').click()
        expect(story).to_have_class(re.compile(r'\bmn-revelado\b'))
        expect(contador).to_have_text(antes)
        pagina.wait_for_timeout(1800)  # campo, barras e conteúdo assentam
        fora = story.evaluate("""s => { const c = s.getBoundingClientRect();
          return [...s.querySelectorAll('.mn-revela > *')].flatMap(b => {
            const r = b.getBoundingClientRect(), erros = [];
            if (b.scrollHeight > b.clientHeight + 1 || b.scrollWidth > b.clientWidth + 1) erros.push(b.className + ' transborda');
            if (r.bottom > c.bottom + 1 || r.top < c.top - 1) erros.push(b.className + ' fora do story');
            return erros; }); }""")
        assert fora == [], (tipo, fora)


def test_app_sem_rolagem_lateral_no_celular(nova_pagina, site_url):
    pagina = nova_pagina(viewport={'width': 375, 'height': 812})
    _abrir_exemplo(pagina, site_url, 'wrapped')
    largura = pagina.evaluate('document.documentElement.scrollWidth - innerWidth')
    assert largura <= 0, f'rola {largura}px para o lado'


def _chegar_da_pagina_inicial(pagina, url):
    pagina.add_init_script("try { sessionStorage.setItem('syncup-entrada', '1') } catch {}")
    pagina.goto(f'{url}/app/#wrapped')


def test_chegada_logo_pousa_e_some(page, site_url):
    _chegar_da_pagina_inicial(page, site_url)
    expect(page.locator('.pouso')).to_be_attached()
    expect(page.locator('.pouso')).to_have_count(0, timeout=5_000)  # entrou em sintonia e pousou
    expect(page.locator('body')).to_have_class(re.compile('sintonizado'))
    # a logo de verdade volta quando a cópia pousa em cima dela
    expect(page.locator('#app .marca .logo:visible').first).to_have_css('opacity', '1')


def test_chegada_com_menos_movimento_sem_logo_grande(nova_pagina, site_url):
    pagina = nova_pagina(reduced_motion='reduce')
    _chegar_da_pagina_inicial(pagina, site_url)
    expect(pagina.locator('.pouso')).to_have_count(0)
    expect(pagina.locator('#principal .app-cabeca:visible')).to_be_visible()


def test_abrir_o_app_direto_sem_entrada(page, site_url):
    page.goto(f'{site_url}/app/#wrapped')
    expect(page.locator('.pouso')).to_have_count(0)


def test_wrapped_com_historico_curto_avisa_em_vez_dos_stories(page, site_url, tmp_path):
    curto = tmp_path / 'curto.json'
    curto.write_text(
        '[{"ts": "2023-12-29T03:00:00Z", "ms_played": 200000,'
        ' "master_metadata_track_name": "Faixa", "master_metadata_album_artist_name": "Banda"}]',
        encoding='utf-8',
    )
    page.goto(f'{site_url}/app/#wrapped')
    tela = page.get_by_role('region', name='Seu histórico')
    tela.locator('input[type=file]').first.set_input_files(curto)
    expect(tela.get_by_text('Lido neste aparelho')).to_be_visible(timeout=TEMPO)
    page.get_by_role('button', name='Montar meu Wrapped').click()
    expect(page.locator('[role=alert]:visible')).to_contain_text(
        'Histórico curto demais', timeout=TEMPO
    )
    expect(page.locator('.resultado .st-player:visible')).to_have_count(0)


def test_app_abre_sem_o_unpkg(page, site_url):
    page.route('https://unpkg.com/**', lambda rota: rota.abort())
    page.goto(f'{site_url}/app/#wrapped')
    expect(page.get_by_role('button', name='Montar meu Wrapped')).to_be_attached(timeout=TEMPO)


def test_foco_do_teclado_nao_fica_sob_a_barra_no_celular(nova_pagina, site_url):
    """R2-02 (WCAG 2.4.11): nenhum elemento focado fica inteiro atrás da barra de modos."""
    pagina = nova_pagina(viewport={'width': 390, 'height': 844}, reduced_motion='reduce')
    _abrir_exemplo(pagina, site_url, 'dupla').focus()
    # Com o palco aberto, o Tab não sai dele (a página de trás está coberta); fechado, vale a regra da barra.
    for _ in range(12):
        pagina.keyboard.press('Tab')
        assert pagina.evaluate(
            "document.activeElement === document.body || !!document.activeElement.closest('dialog[open]')"
        )
    pagina.get_by_role('button', name='Fechar o resultado').click()
    expect(pagina.get_by_role('button', name='Abrir o resultado')).to_be_focused()
    coberto = """() => { const e = document.activeElement;
      if (!e || e === document.body || e.closest('.nav-app')) return null;
      const r = e.getBoundingClientRect(), n = document.querySelector('.nav-app').getBoundingClientRect();
      return r.top >= n.top - 1 && r.bottom <= n.bottom + 1 ? e.innerText.slice(0, 40) : null; }"""
    cobertos = []
    for _ in range(80):
        pagina.keyboard.press('Tab')
        pagina.wait_for_timeout(60)
        if texto := pagina.evaluate(coberto):
            cobertos.append(texto)
    assert cobertos == []


@pytest.mark.parametrize('nome, mensagem', [
    ('quebrado.zip', 'inválido ou incompleto'),
    ('grande.zip', 'grande demais para abrir no navegador'),
    ('outro.json', 'Use o histórico estendido de áudio do Spotify'),
])  # fmt: skip
def test_erro_de_entrada_aparece_na_tela(page, site_url, tmp_path, nome, mensagem):
    """R1-06: os erros de leitura do arquivo chegam à tela, num alerta."""
    arquivo = tmp_path / nome
    if nome == 'quebrado.zip':
        arquivo.write_bytes(b'PK\x03\x04isto nao e um zip')
    elif nome == 'outro.json':
        arquivo.write_text('[{"x": 1}]', encoding='utf-8')
    else:
        with zipfile.ZipFile(arquivo, 'w', zipfile.ZIP_DEFLATED) as pacote:
            pacote.writestr('Streaming_History_Audio_2023.json', '[]' + ' ' * (65 * 2**20))
    page.goto(f'{site_url}/app/#wrapped')
    tela = page.get_by_role('region', name='Seu histórico')
    tela.locator('input[type=file]').first.set_input_files(arquivo)
    expect(tela.get_by_role('alert').first).to_contain_text(mensagem, timeout=TEMPO)


def _historico(pasta, nome, semente):
    """Plays fictícios (cada pessoa com um total diferente, para a Batalha não empatar em tudo), com IDs de 22 caracteres como os do Spotify."""
    eventos = [
        {'ts': f'2023-12-{1 + i % 28:02d}T{i % 24:02d}:{i % 60:02d}:00Z', 'ms_played': 200_000,
         'master_metadata_track_name': f'Faixa {(i + semente) % 7}',
         'master_metadata_album_artist_name': f'Banda {(i + semente) % 5}',
         'spotify_track_uri': 'spotify:track:' + chr(65 + i % 7) * 22}
        for i in range(300 + 60 * semente)
    ]  # fmt: skip
    caminho = pasta / f'{nome}.json'
    caminho.write_text(json.dumps(eventos), encoding='utf-8')
    return caminho


@pytest.mark.parametrize('ligado', [True, False])
@pytest.mark.parametrize('modo, pessoas, botao', [
    ('wrapped', 1, 'Montar meu Wrapped'),
    ('dupla', 2, 'Comparar históricos'),
    ('match', 2, 'Ver quem combina'),
    ('batalha', 3, 'Começar a batalha'),
])  # fmt: skip
def test_capas_e_som_decide_o_que_sai_do_aparelho(
    page, site_url, tmp_path, modo, pessoas, botao, ligado
):
    """R3-05: com a opção desligada, mostrar um resultado não pede nada para fora."""
    pedidos = []
    page.on(
        'request',
        lambda r: r.url.startswith((site_url, 'blob:', 'data:', 'https://unpkg.com'))
        or pedidos.append(r.url),
    )
    page.goto(f'{site_url}/app/#{modo}')
    opcao = page.get_by_role('checkbox', name=re.compile('^Capas e som'))
    # a 1ª carga do app passa de 5 s com a máquina ocupada
    expect(opcao).to_be_checked(timeout=TEMPO)
    if not ligado:
        opcao.uncheck()
        page.reload()  # a escolha fica guardada neste navegador
        expect(opcao).not_to_be_checked(timeout=TEMPO)
    if modo == 'wrapped':
        cartoes = page.get_by_role('region', name='Seu histórico')
    else:
        cartoes = page.locator('#principal section.pessoa:visible')
    for i in range(pessoas):
        cartao = cartoes if modo == 'wrapped' else cartoes.nth(i)
        if modo != 'wrapped':
            cartao.locator('input.entrada').first.fill(f'Pessoa {i}')
        cartao.locator('input[type=file]').first.set_input_files(_historico(tmp_path, f'p{i}', i))
    page.wait_for_timeout(1_500)  # a pré-leitura libera o botão
    page.get_by_role('button', name=re.compile(botao)).locator('visible=true').last.click()
    expect(page.locator('.resultado .st-player:visible').first).to_be_visible(timeout=TEMPO)
    page.wait_for_timeout(2_000)
    assert bool(pedidos) is ligado, pedidos[:3]


def _dupla_completa(pagina, site_url, tmp_path, pessoa_a, pessoa_b, artista):
    # As escutas iguais geram a sintonia. Os multiplicadores diferentes geram artistas exclusivos dos dois lados.
    pagina.goto(f'{site_url}/app/#dupla')
    pessoas = pagina.locator('#principal section.pessoa:visible')
    for j, nome in enumerate([pessoa_a, pessoa_b]):
        eventos = [
            {'ts': f'2023-{1 + i % 12:02d}-{1 + i % 27:02d}T{i % 24:02d}:00:00Z', 'ms_played': 200_000,
             'master_metadata_track_name': f'Faixa {(i * (j + 3)) % 30}', 'spotify_track_uri': f'spotify:track:{i % 40}',
             'master_metadata_album_artist_name': artista if i % 3 == 0 else f'Banda {(i * (j + 5)) % 12}'}
            for i in range(400)
        ]  # fmt: skip
        caminho = tmp_path / f'{j}.json'
        caminho.write_text(json.dumps(eventos), encoding='utf-8')
        pessoas.nth(j).locator('input.entrada').first.fill(nome)
        pessoas.nth(j).locator('input[type=file]').first.set_input_files(caminho)
    pagina.get_by_role('button', name=re.compile('Comparar hist')).first.click()
    player = pagina.locator('.resultado .st-player:visible').first
    expect(player).to_be_visible(timeout=TEMPO)
    expect(player.locator('.st-contador')).to_have_text('1/8')
    return player


@pytest.mark.parametrize('pessoa_a, pessoa_b, artista', [
    ('Rafa', 'Lu', 'Orquestra Filarmonica Imaginaria de Instrumentos Antigos e Sintetizadores'),
    ('Maria Eduarda Albuquerque Figueiredo dos Santos', 'Ana Clara Vasconcelos Bittencourt', 'Banda Longa'),
])  # fmt: skip
def test_stories_da_dupla_cabem_com_nomes_longos(
    nova_pagina, site_url, tmp_path, pessoa_a, pessoa_b, artista
):
    """R2-04: nenhum texto sai da moldura do story."""
    pagina = nova_pagina(viewport={'width': 390, 'height': 844}, reduced_motion='reduce')
    player = _dupla_completa(pagina, site_url, tmp_path, pessoa_a, pessoa_b, artista)
    player.focus()
    player.press(' ')
    medir = Path(__file__).with_name('medir_textos.js').read_text(encoding='utf-8')
    ruins = []
    for _ in range(int(player.locator('.st-contador').inner_text().split('/')[1])):
        pagina.wait_for_timeout(250)
        ruins += player.evaluate(medir, 'moldura')
        # A caixa pode estar dentro da moldura e ainda cortar o próprio texto.
        ruins += player.locator('.st-slot.ativo .sv-cabe:visible').evaluate_all("""caixas => caixas
          .filter(e => e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1)
          .map(e => e.className + ': ' + e.textContent)""")
        player.press('ArrowRight')
    assert ruins == []


def test_sem_rede_o_painel_do_som_nao_fica_preparando(nova_pagina, site_url):
    """R2-05: quando os trechos não vêm, o painel e o aviso dizem a mesma coisa."""
    pagina = nova_pagina(viewport={'width': 1280, 'height': 900})
    _abrir_exemplo(pagina, site_url, 'wrapped')
    expect(pagina.get_by_text(re.compile('buscar os trechos')).first).to_be_visible(timeout=TEMPO)
    painel = pagina.locator('.palco-agora:visible .palco-faixa small').first
    expect(painel).to_have_text('Stories sem som')


@pytest.mark.parametrize('modo', ['wrapped', 'dupla', 'batalha', 'match'])
def test_da_para_cancelar_o_calculo(page, site_url, modo):
    """R2-06: um Worker que não responde deixa o cálculo parado; "Cancelar" volta à tela de envio."""
    rota = '**/*-worker.js'
    page.route(rota, lambda r: r.fulfill(body='', content_type='text/javascript'))
    page.goto(f'{site_url}/app/#{modo}')
    exemplo = page.get_by_role('button', name='Ver um exemplo').locator('visible=true')
    exemplo.click()
    processando = page.locator('.processando:visible')
    expect(processando).to_be_visible(timeout=TEMPO)
    processando.get_by_role('button', name='Cancelar').click()
    expect(processando).to_have_count(0)
    expect(page.locator('[role=alert]:visible')).to_have_count(0)
    expect(exemplo).to_be_enabled()
    page.unroute(rota)
    exemplo.click()  # o envio seguinte funciona
    expect(page.locator('.resultado .st-player:visible').first).to_be_visible(timeout=TEMPO)


def test_match_diz_em_que_escala_esta_a_nota(page, site_url):
    """R2-07: 7% pode ser "Boa": cada par diz onde fica o topo da escala."""
    page.goto(f'{site_url}/app/#match')
    page.get_by_role('button', name='Ver um exemplo').locator('visible=true').click()
    expect(page.locator('.dueto:visible').first).to_be_visible(timeout=TEMPO)
    pares = page.locator('.dueto-par:visible').all()
    assert pares
    for par in pares:
        expect(par.locator('.dueto-escala')).to_contain_text('25% já é sintonia rara')
    expect(page.get_by_text('Como a nota é calculada').first).to_be_visible()


def test_transparencia_reduzida_tira_todo_o_vidro(page, site_url):
    """R2-08: com "transparência reduzida" no sistema, nada na tela fica borrado, nem o dock."""
    page.context.new_cdp_session(page).send(
        'Emulation.setEmulatedMedia',
        {'features': [{'name': 'prefers-reduced-transparency', 'value': 'reduce'}]},
    )
    page.set_viewport_size({'width': 390, 'height': 844})
    _abrir_exemplo(page, site_url, 'wrapped')
    page.wait_for_timeout(1_500)  # a transição para o resultado troca os elementos
    expect(page.locator('.dock.visivel')).to_be_visible()
    borrados = page.evaluate("""() => [...document.querySelectorAll('*')].filter((e) => {
      const c = getComputedStyle(e), r = e.getBoundingClientRect();
      return c.backdropFilter !== 'none' && r.width && r.bottom > 0 && r.top < innerHeight && c.visibility !== 'hidden' && +c.opacity > 0;
    }).map((e) => String(e.className))""")
    assert borrados == []


def test_match_nao_fica_preso_quando_o_exemplo_nao_baixa(page, site_url):
    """Revisão da v1.28: a falha vira alerta; depois de cancelar, nada aparece."""
    page.route('**/demo-*.zip', lambda r: r.fulfill(status=500))
    page.goto(f'{site_url}/app/#match')
    exemplo = page.get_by_role('button', name='Ver um exemplo').locator('visible=true')
    exemplo.click()
    expect(page.locator('[role=alert]:visible')).to_be_visible(timeout=TEMPO)
    expect(page.locator('.processando:visible')).to_have_count(0)
    page.unroute('**/demo-*.zip')
    page.evaluate("""() => { const real = window.fetch; window.fetch = (u, o) => String(u).includes('demo-')
      ? new Promise((ok) => setTimeout(() => ok(new Response('', { status: 500 })), 1500)) : real(u, o); }""")
    exemplo.click()
    page.locator('.processando:visible').get_by_role('button', name='Cancelar').click()
    page.wait_for_timeout(2_500)
    expect(page.locator('[role=alert]:visible')).to_have_count(0)


def test_sem_armazenamento_a_caixa_desligada_ainda_vale(page, site_url, tmp_path):
    """Revisão da v1.28: se o navegador não deixa guardar a escolha, ela vale nesta visita."""
    page.add_init_script(
        "Storage.prototype.setItem = Storage.prototype.getItem = () => { throw new Error('bloqueado'); };"
    )
    pedidos = []
    page.on(
        'request', lambda r: r.url.startswith((site_url, 'blob:', 'data:')) or pedidos.append(r.url)
    )
    page.goto(f'{site_url}/app/#wrapped')
    page.get_by_role('checkbox', name=re.compile('^Capas e som')).uncheck()
    tela = page.get_by_role('region', name='Seu histórico')
    tela.locator('input[type=file]').first.set_input_files(_historico(tmp_path, 'p', 0))
    page.wait_for_timeout(1_500)
    page.get_by_role('button', name='Montar meu Wrapped').click()
    expect(page.locator('.resultado .st-player:visible').first).to_be_visible(timeout=TEMPO)
    page.wait_for_timeout(2_000)
    assert pedidos == []


def test_painel_do_som_de_um_modo_nao_muda_o_de_outro(nova_pagina, site_url):
    """Revisão da v1.28: os quatro modos ficam montados; "sem som" é de cada um."""
    pagina = nova_pagina(viewport={'width': 1280, 'height': 900})
    _abrir_exemplo(pagina, site_url, 'wrapped')
    painel = pagina.locator('.palco-agora:visible .palco-faixa small').first
    expect(painel).to_have_text('Stories sem som', timeout=TEMPO)
    pagina.route(re.compile('apple[.]com'), lambda r: None)  # a busca da Dupla fica no ar
    pagina.locator('.nav-item[href="#dupla"]').click()
    expect(pagina.locator('.app-corpo')).to_have_attribute('data-modo', 'dupla')
    pagina.wait_for_timeout(1_000)  # a troca de modo ainda mostra os dois lados por um instante
    pagina.get_by_role('button', name='Ver um exemplo').locator('visible=true').click()
    expect(pagina.locator('.resultado .st-player:visible').first).to_be_visible(timeout=TEMPO)
    pagina.wait_for_timeout(1_000)
    pagina.locator('.nav-item[href="#wrapped"]').click()
    expect(painel).to_have_text('Stories sem som')


@pytest.mark.parametrize('modo', ['wrapped', 'dupla', 'batalha', 'match'])
def test_salvar_este_story_baixa_png_1080x1920(page, site_url, modo):
    player = _abrir_exemplo(page, site_url, modo)
    player.focus()
    player.press(' ')  # pausado no 1º story: as animações paradas no começo precisam ser terminadas
    botao = page.get_by_role('button', name='Salvar este story').locator('visible=true').first
    with page.expect_download(timeout=TEMPO) as baixou:
        botao.click()
    png = Path(baixou.value.path()).read_bytes()
    assert png[:8] == b'\x89PNG\r\n\x1a\n'
    largura, altura = int.from_bytes(png[16:20], 'big'), int.from_bytes(png[20:24], 'big')
    assert largura == 1080 and abs(altura - 1920) <= 2, (largura, altura)
    assert re.fullmatch(r'syncup-story-[\w-]+\.png', baixou.value.suggested_filename)


@pytest.mark.parametrize(
    'modo, tipo',
    [
        ('dupla', 'abertura'),
        ('dupla', 'em_comum'),
        ('dupla', 'frente'),
        ('dupla', 'apresentar'),
        ('dupla', 'relogios'),
        ('dupla', 'sintonia'),
        ('dupla', 'sintonia_musica'),
        ('wrapped', 'eras'),
        *(('wrapped', tipo) for tipo in CENAS_WRAPPED),
    ],
)
def test_foto_da_cena_no_celular(nova_pagina, site_url, tmp_path, modo, tipo):
    pagina = nova_pagina(viewport={'width': 390, 'height': 844})
    if tipo == 'apresentar':
        player = _dupla_completa(pagina, site_url, tmp_path, 'Rafa', 'Lu', 'Banda comum')
    else:
        player = _abrir_exemplo(pagina, site_url, modo)
    if modo == 'wrapped':
        # As capas do exemplo acrescentam a trilha e remontam o player. Pause o definitivo.
        expect(player.locator('.st-slot .s-trilha')).to_have_count(1, timeout=TEMPO)
    player.press(' ')
    expect(player).to_have_class(re.compile(r'\bpausado\b'))
    indice = player.locator(f'.s-{tipo}').evaluate(
        "s => [...s.closest('.st-player').querySelectorAll('.st-slot')].indexOf(s.closest('.st-slot'))"
    )
    player.press('Home')
    for _ in range(indice):
        player.press('ArrowRight')
    story = player.locator(f'.st-slot.ativo .s-{tipo}')
    expect(story.locator('.sv-cena')).to_be_visible()
    if tipo == 'apresentar':
        expect(story.locator('a.sv-ap-link')).to_have_count(4)
        artistas = story.locator('.sv-ap-artista').all_inner_texts()
        assert len(artistas) == 4 and all(artistas)
    # Inspeciona a cópia usada no PNG e detecta até mutações temporárias no original.
    foto = story.evaluate("""async original => {
      const { fotoDoStory } = await import('/app/js/stories/foto.js');
      await document.fonts.ready;
      await new Promise(ok => requestAnimationFrame(() => requestAnimationFrame(ok)));
      let mudou = false;
      const observador = new MutationObserver(() => { mudou = true; });
      observador.observe(original, { subtree: true, attributes: true, childList: true, characterData: true });
      const promessa = fotoDoStory(original);
      const copia = document.querySelector('.sv-foto .st-slot.ativo.quieto section');
      const controles = copia.querySelectorAll('button, a, [data-interativo], .st-controles, .pc-faixa').length;
      const artistas = [...copia.querySelectorAll('.sv-ap-artista')].map(e => e.innerText);
      const png = await promessa;
      observador.disconnect();
      const imagem = await createImageBitmap(png);
      const assinatura = [...new Uint8Array(await png.slice(0, 8).arrayBuffer())];
      const resultado = { assinatura, largura: imagem.width, altura: imagem.height, controles, artistas, mudou,
        ativo: original.isConnected && original.matches('.st-slot.ativo section') };
      imagem.close();
      return resultado;
    }""")
    assert bytes(foto['assinatura']) == b'\x89PNG\r\n\x1a\n'
    assert (foto['largura'], foto['altura']) == (1080, 1920)
    assert foto['controles'] == 0
    if tipo == 'apresentar':
        assert foto['artistas'] == artistas
    assert foto['ativo'] and not foto['mudou']
    expect(story).to_be_visible()
    expect(pagina.locator('.sv-foto')).to_have_count(0)


def test_dupla_copia_a_playlist_comum(page, site_url):
    page.context.grant_permissions(['clipboard-read', 'clipboard-write'])
    _abrir_exemplo(page, site_url, 'dupla')
    page.get_by_role('button', name='Copiar playlist').click()
    expect(page.get_by_text('Playlist copiada')).to_be_visible()
    texto = page.evaluate('navigator.clipboard.readText()')
    linhas = texto.split('\n')
    assert linhas[0].startswith('Nossa playlist em comum (') and linhas[1].startswith('1. ')
    assert 2 <= len(linhas) <= 31 and ' — ' in linhas[1]


def _convites(pagina, *nomes):
    """Gera convites no próprio navegador, com rankings sintéticos."""
    return pagina.evaluate(
        """async (nomes) => { const { gerarConvite } = await import('./js/convite.js');
        const artistas = ['Zé', 'Lia', 'Banda Azul', 'Coro', 'Trio Sol', 'Duo Mar', 'Ana Voz', 'Rio', 'Céu', 'Nó'];
        const p = (nome, k) => ({ nome, top_artistas: { short_term: artistas.slice(k), medium_term: artistas.slice(k), long_term: artistas.slice(k) },
          top_musicas: { short_term: [{ musica: 'Uma', artista: 'Zé' }], medium_term: [], long_term: [] } });
        return Promise.all(nomes.map((n, k) => gerarConvite(p(n, k)))); }""",
        list(nomes),
    )


def test_match_so_com_convites_e_erro_some_ao_editar(page, site_url, erros):
    """QA-04 e QA-05a: dois convites sem ZIP bastam; o nome repetido avisa e o aviso some ao editar."""
    page.goto(f'{site_url}/app/#match')
    caixa = page.locator('.match-colar textarea')
    botao = page.get_by_role('button', name='Ver quem combina')
    repetidos = _convites(page, 'Ana', 'ana')
    caixa.fill('\n'.join(repetidos))
    expect(botao).to_be_enabled()
    botao.click()
    alerta = page.locator('[role=alert]:visible')
    expect(alerta).to_contain_text('nome diferente', timeout=TEMPO)
    erros[:] = [
        e for e in erros if 'nome diferente' not in e
    ]  # o Worker registra o erro esperado no console
    caixa.fill('\n'.join(_convites(page, 'Ana', 'Bia')))
    expect(alerta).to_have_count(0)
    botao.click()
    expect(page.locator('.resultado .st-player:visible').first).to_be_visible(timeout=TEMPO)


def test_trocar_de_modo_volta_ao_topo(page, site_url):
    """QA-18: o modo novo começa do topo."""
    page.goto(f'{site_url}/app/#dupla')
    page.evaluate('scrollTo(0, 600)')
    page.goto(f'{site_url}/app/#wrapped')
    page.wait_for_function('scrollY === 0', timeout=5_000)


def test_dupla_em_360px_abas_e_diagnostico_cabem(page, site_url):
    """QA-10: em 360 px as três abas cabem e o Diagnóstico não alarga a página nem a caixa."""
    page.set_viewport_size({'width': 360, 'height': 800})
    _abrir_exemplo(page, site_url, 'dupla').press('End')
    page.locator('.pc-faixa').get_by_role('button', name='Rankings e gráficos').click()
    abas = page.locator('.sub-abas:visible')
    fim = abas.evaluate(
        'a => Math.max(...[...a.children].map((b) => b.getBoundingClientRect().right))'
    )
    assert fim <= abas.bounding_box()['x'] + abas.bounding_box()['width']
    page.get_by_role('tab', name='Detalhes técnicos').locator('visible=true').click()
    diag = page.get_by_role('region', name='Diagnóstico dos arquivos').locator('visible=true')
    assert diag.evaluate('d => d.scrollWidth <= d.clientWidth')
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')


def test_arquivo_que_nao_abre_trava_o_botao(page, site_url, tmp_path):
    """QA-05b: com um arquivo que não abriu, o botão principal espera; tirar o arquivo destrava."""
    ruim = tmp_path / 'outro.json'
    ruim.write_text('[{"x": 1}]', encoding='utf-8')
    page.goto(f'{site_url}/app/#dupla')
    page.locator('#nome-A').fill('Ana')
    lado_a = page.get_by_role('region', name='Lado A')
    lado_a.locator('input[type=file]').set_input_files(ruim)
    expect(lado_a.get_by_role('alert').first).to_be_visible(timeout=TEMPO)
    page.get_by_role('region', name='Lado B').locator('input[type=file]').set_input_files(
        SITE / 'app' / 'demo-bruno.zip'
    )
    botao = page.get_by_role('button', name='Comparar').locator('visible=true')
    expect(botao).to_be_disabled()
    expect(page.locator('#dica-comparar')).to_contain_text('não abriu')
    lado_a.get_by_role('button', name='Tirar outro.json').click()
    lado_a.locator('input[type=file]').set_input_files(SITE / 'app' / 'demo-wrapped.zip')
    expect(botao).to_be_enabled(timeout=TEMPO)


def test_exemplo_nao_apaga_o_formulario_e_nome_perde_espacos(page, site_url):
    """QA-20: "Ver um exemplo" deixa o que a pessoa digitou; o nome perde os espaços das pontas ao sair do campo."""
    page.goto(f'{site_url}/app/#dupla')
    campo = page.locator('#nome-A')
    campo.fill('  Ana  ')
    campo.blur()
    expect(campo).to_have_value('Ana')
    page.get_by_role('button', name='Ver um exemplo').locator('visible=true').click()
    expect(page.locator('.resultado .st-player:visible').first).to_be_visible(timeout=TEMPO)
    expect(campo).to_have_value('Ana')


def test_fila_do_palco_segue_o_player_depois_das_capas(page, site_url):
    """QA-06: no Wrapped o player remonta quando as capas chegam; a fila do palco segue o player novo."""
    page.set_viewport_size({'width': 1300, 'height': 900})
    _abrir_exemplo(page, site_url, 'wrapped')
    page.wait_for_timeout(1_500)  # as capas do exemplo chegam e o player remonta
    player = page.locator('.resultado .st-player:visible').first
    player.focus()
    player.press(' ')
    expect(player).to_have_class(re.compile(r'\bpausado\b'))
    player.press('ArrowRight')
    player.press('ArrowRight')
    atual = int(player.locator('.st-contador').inner_text().split('/')[0])
    expect(page.locator('.palco-fila:visible [aria-current=step] .palco-titulo')).to_have_count(1)
    fila = page.locator('.palco-fila:visible li')
    expect(fila.nth(atual - 1).locator('button')).to_have_attribute('aria-current', 'step')


def test_story_aberto_pausado_mostra_o_quadro_final(page, site_url):
    """Ao trocar de cena em pausa, o dado principal já aparece no quadro final."""
    player = _abrir_exemplo(page, site_url, 'wrapped')
    expect(player.locator('.s-trilha')).to_have_count(1, timeout=TEMPO)
    player.press(' ')
    expect(player).to_have_class(re.compile(r'\bpausado\b'))
    # Volte à abertura já em pausa, sem congelar sua animação no meio.
    player.press('End')
    player.press('Home')
    cenas = {**CENAS_WRAPPED, 'trilha': '.mn-titulo'}
    for tipo, seletor in cenas.items():
        alvo = player.locator(f'.s-{tipo}')
        alvo.evaluate("""s => {
          const p = s.closest('.st-player');
          const detail = [...p.querySelectorAll('.st-slot')].indexOf(s.closest('.st-slot'));
          p.dispatchEvent(new CustomEvent('st-ir', { detail }));
        }""")
        dado = player.locator(f'.st-slot.ativo.quieto .s-{tipo} {seletor}')
        expect(dado).to_be_visible()
        expect(dado).to_have_css('opacity', '1')
        assert dado.inner_text().strip(), tipo
        assert dado.evaluate("""e => {
          for (; !e.classList.contains('st-slot'); e = e.parentElement)
            if (getComputedStyle(e).opacity !== '1') return false;
          return true;
        }"""), tipo


def test_intro_lastfm_em_quadro_estreito(page, site_url):
    """A cena pode ser conferida mesmo com a importação do Last.fm desativada."""
    page.goto(f'{site_url}/app/')
    page.evaluate("""async () => {
      const { html, render } = await import('preact-htm');
      const { Intro } = await import('/app/js/stories/cenas/intro.js');
      const host = document.createElement('div');
      host.style.cssText = 'position:fixed;inset:0;z-index:9999';
      document.body.append(host);
      const d = { nome: 'Rafa', aproximado: true, horas: 20123, dias_com_musica: 3000 };
      render(html`<div class="su-stories su-js st-player" style="width:285px">
        <div class="su-stories-frame"><div class="st-slot ativo quieto">
          <${Intro} d=${d} i=${0} />
        </div></div>
      </div>`, host);
      await document.fonts.ready;
    }""")
    intro = page.locator('.st-slot.ativo .sv-intro')
    expect(intro.locator('.sv-in-aprox')).to_have_text('≈')
    expect(intro.locator('.sv-in-aprox')).to_be_in_viewport()
    horas = intro.locator('.sv-in-rolo b:last-child')
    expect(horas).to_have_text('20.123')
    expect(horas).to_be_in_viewport()
    nota = intro.locator('.sv-nota')
    expect(nota).to_contain_text('Minutos estimados pelas durações das músicas no Last.fm')
    expect(nota).to_be_in_viewport()
    rodape = intro.locator('.sv-in-rodape').bounding_box()
    assert rodape['y'] + rodape['height'] <= nota.bounding_box()['y']


def test_link_do_convite_abre_o_match_com_o_codigo(page, site_url):
    """Fase 6: convite/#SYNCUP1.… cai no Match com o código na caixa, e o código sai do endereço."""
    page.goto(f'{site_url}/app/')
    ana, bia = _convites(page, 'Ana', 'Bia')
    page.goto(f'{site_url}/convite/#{ana}')
    expect(page).to_have_url(f'{site_url}/app/#match')
    caixa = page.locator('.match-colar textarea')
    expect(caixa).to_have_value(ana)
    page.evaluate(
        '(c) => { location.hash = `#match/${c}`; }', bia
    )  # outro convite com o app aberto soma, sem apagar
    expect(caixa).to_have_value(f'{ana}\n{bia}')
    page.get_by_role('button', name='Ver quem combina').click()
    expect(page.locator('.resultado .st-player:visible').first).to_be_visible(timeout=TEMPO)


def test_link_de_convite_estragado_so_abre_o_match(page, site_url):
    """Fase 6: um endereço #match/ sem convite válido abre o Match vazio, sem erro."""
    page.goto(f'{site_url}/app/#match/oi%E0%A4')
    expect(page).to_have_url(f'{site_url}/app/#match')
    expect(page.locator('.match-colar textarea')).to_have_value('')


def test_botao_copia_o_link_do_convite(page, site_url):
    """Fase 6: "Copiar link do convite" copia .../convite/#SYNCUP1.…"""
    page.context.grant_permissions(['clipboard-read', 'clipboard-write'])
    page.goto(f'{site_url}/app/#match')
    convite = page.locator('.match-convite')
    convite.locator('summary').click()
    convite.locator('input[type=file]').set_input_files(SITE / 'app' / 'demo-bruno.zip')
    convite.get_by_role('button', name='Gerar o código').click()
    convite.get_by_role('button', name='Copiar link do convite').click(timeout=TEMPO)
    link = page.evaluate('navigator.clipboard.readText()')
    assert re.match(rf'^{re.escape(site_url)}/convite/#SYNCUP1\.[\w-]+$', link), link
