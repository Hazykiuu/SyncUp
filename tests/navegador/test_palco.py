"""Palco no celular: o resultado em tela cheia, a segunda tela e o "voltar" do aparelho."""

import base64
import json
import re
from pathlib import Path

import pytest
from playwright.sync_api import expect

pytestmark = pytest.mark.navegador

TEMPO = 45_000  # o cálculo roda no Worker; o CI é mais lento que o PC
CELULAR = {'width': 390, 'height': 844}


def _exemplo(pagina):
    pagina.get_by_role('button', name='Ver um exemplo').locator('visible=true').click()
    expect(pagina.locator('dialog.pc[open] .st-player')).to_be_visible(timeout=TEMPO)


def _abrir(nova_pagina, url, modo='dupla', **opcoes):
    pagina = nova_pagina(**{'viewport': CELULAR, 'reduced_motion': 'reduce', **opcoes})
    pagina.goto(f'{url}/app/?capas=teste#{modo}')
    _exemplo(pagina)
    return pagina


def _tela(pagina):
    return pagina.locator('dialog.pc[open]')


def _reabrir(pagina):
    return pagina.get_by_role('button', name='Abrir o resultado').locator('visible=true')


def test_voltar_fecha_uma_tela_por_vez(nova_pagina, site_url):
    pagina = _abrir(nova_pagina, site_url)
    player = pagina.locator('dialog.pc .st-player')
    expect(player).to_be_focused()
    player.press('End')
    pagina.get_by_role('button', name='Rankings e gráficos').locator('visible=true').click()
    expect(_tela(pagina)).to_have_attribute('data-tela', 'verso')
    expect(pagina.get_by_role('button', name='Voltar aos stories')).to_be_focused()
    pagina.go_back()
    expect(_tela(pagina)).to_have_attribute('data-tela', 'stories')
    expect(player).to_be_focused()
    pagina.go_back()
    expect(_tela(pagina)).to_have_count(0)
    expect(_reabrir(pagina)).to_be_focused()
    assert pagina.evaluate('history.state') is None
    _reabrir(pagina).click()
    expect(_tela(pagina)).to_have_attribute('data-tela', 'stories')


def test_voltar_nao_mexe_em_outro_modo(nova_pagina, site_url):
    """Os quatro modos ficam montados: cada passo do histórico só vale para o dono dele."""
    pagina = _abrir(nova_pagina, site_url)
    pagina.keyboard.press('Escape')
    expect(_tela(pagina)).to_have_count(0)
    pagina.locator('.nav-app a[href="#wrapped"]').click()
    expect(_reabrir(pagina)).to_be_hidden()  # a Dupla saiu da tela
    _exemplo(pagina)
    aberto = '[...document.querySelectorAll("dialog.pc[open]")].map((d) => d.parentElement.closest("[id^=resultado]").id)'
    assert pagina.evaluate(aberto) == ['resultado-wrapped']
    pagina.go_back()
    expect(_tela(pagina)).to_have_count(0)
    pagina.go_forward()
    expect(_tela(pagina)).to_be_visible()
    assert pagina.evaluate(aberto) == ['resultado-wrapped']


def test_recarregar_com_o_palco_aberto(nova_pagina, site_url):
    """O passo antigo continua no histórico depois de recarregar: um "voltar" só ainda chega ao formulário."""
    pagina = _abrir(nova_pagina, site_url)
    pagina.locator('dialog.pc .st-player').press('End')
    pagina.get_by_role('button', name='Rankings e gráficos').locator('visible=true').click()
    expect(_tela(pagina)).to_have_attribute('data-tela', 'verso')
    pagina.reload()
    _exemplo(pagina)
    expect(_tela(pagina)).to_have_attribute('data-tela', 'stories')
    pagina.wait_for_function('history.state?.palco?.n === 1')
    pagina.go_back()
    expect(_tela(pagina)).to_have_count(0)
    assert pagina.evaluate('history.state') is None


def test_fechamento_do_navegador(nova_pagina, site_url):
    """O Android pode fechar o <dialog> sem avisar antes (sem "cancel"): tela e histórico continuam de acordo."""
    pagina = _abrir(nova_pagina, site_url)
    pagina.evaluate('document.querySelector("dialog.pc").close()')
    expect(_reabrir(pagina)).to_be_visible()
    pagina.wait_for_function('history.state === null')


def test_fora_dos_stories_o_story_para(nova_pagina, site_url):
    pagina = _abrir(nova_pagina, site_url, reduced_motion='no-preference')
    player = pagina.locator('dialog.pc .st-player')
    pagina.wait_for_function(
        '!document.querySelector("dialog.pc .st-player").classList.contains("pausado")'
    )
    pagina.keyboard.press('Escape')
    expect(_tela(pagina)).to_have_count(0)
    expect(player).to_have_class(re.compile(r'\bpausado\b'))
    _reabrir(pagina).click()
    pagina.wait_for_function(
        '!document.querySelector("dialog.pc .st-player").classList.contains("pausado")'
    )


@pytest.mark.parametrize('tamanho', [(1280, 800), (844, 390)])
def test_pc_e_celular_deitado_sem_palco(nova_pagina, site_url, tamanho):
    pagina = nova_pagina(
        viewport={'width': tamanho[0], 'height': tamanho[1]}, reduced_motion='reduce'
    )
    pagina.goto(f'{site_url}/app/#dupla')
    pagina.get_by_role('button', name='Ver um exemplo').locator('visible=true').click()
    expect(pagina.locator('section.resultado .st-player:visible')).to_be_visible(timeout=TEMPO)
    expect(pagina.locator('dialog.pc')).to_have_count(0)
    assert pagina.evaluate('history.state') is None


@pytest.mark.parametrize('tamanho', [(360, 640), (390, 664), (390, 844)])
def test_nada_sob_os_botoes(nova_pagina, site_url, tamanho):
    pagina = _abrir(nova_pagina, site_url, viewport={'width': tamanho[0], 'height': tamanho[1]})
    player = pagina.locator('dialog.pc .st-player')
    total = int(player.locator('.st-contador').inner_text().split('/')[1])
    medir = Path(__file__).with_name('medir_textos.js').read_text(encoding='utf-8')
    ruins = []
    for k in range(total):
        player.press('Home')
        for _ in range(k):
            player.press('ArrowRight')
        toque = player.locator('.st-slot.ativo .mn-toque')
        if toque.count():
            toque.click()
        pagina.wait_for_timeout(120)
        ruins += [f'{k + 1}: {r}' for r in player.evaluate(medir, 'controles')]
    assert ruins == []


def test_alvos_de_toque(nova_pagina, site_url):
    """Todo botão do palco tem 44 px ou mais. As setas são só para o teclado (o toque nas laterais já faz isso)."""
    pagina = _abrir(nova_pagina, site_url, viewport={'width': 360, 'height': 640})
    pequenos = """() => [...document.querySelectorAll('dialog.pc :is(.st-controles, .pc-faixa, .pc-lista) button:not(.st-passo)')]
      .map((b) => [b.ariaLabel || b.innerText, b.getBoundingClientRect()]).filter(([, r]) => r.width && (r.width < 43.5 || r.height < 43.5))
      .map(([nome, r]) => `${nome}: ${r.width} x ${r.height}`)"""
    assert pagina.evaluate(pequenos) == []
    pagina.locator('dialog.pc .st-contador').click()
    expect(pagina.locator('.pc-lista')).to_be_visible()
    assert pagina.evaluate(pequenos) == []
    pagina.keyboard.press('Escape')
    pagina.locator('dialog.pc .st-player').press('End')
    expect(pagina.get_by_role('button', name='Mandar o pôster')).to_be_visible()
    assert pagina.evaluate(pequenos) == []


def test_lista_leva_ao_story(nova_pagina, site_url):
    pagina = _abrir(nova_pagina, site_url)
    contador = pagina.locator('dialog.pc .st-contador')
    contador.click()
    itens = pagina.locator('.pc-lista li button')
    expect(itens.first).to_be_focused()
    expect(itens.first).to_have_attribute('aria-current', 'step')
    assert pagina.evaluate(
        "['.st-palco', '.pc-faixa'].every((c) => document.querySelector(`dialog.pc[open] ${c}`).inert)"
    )
    expect(pagina.locator('dialog.pc .st-player')).to_have_class(re.compile(r'\bpausado\b'))
    itens.nth(2).click()
    expect(pagina.locator('.pc-lista')).to_have_count(0)
    expect(contador).to_have_text(re.compile(r'^3/\d+$'))
    contador.click()
    expect(itens.nth(2)).to_be_focused()
    pagina.keyboard.press('Escape')  # fecha só a lista
    expect(pagina.locator('.pc-lista')).to_have_count(0)
    expect(_tela(pagina)).to_have_attribute('data-tela', 'stories')
    expect(contador).to_be_focused()


def test_ligar_som_pela_faixa(nova_pagina, site_url):
    """Com "Capas e som" desligado, dá para ligar sem sair dos stories."""
    pagina = nova_pagina(viewport=CELULAR, reduced_motion='reduce')
    pagina.add_init_script("localStorage.setItem('syncup-capas-e-som', '0')")
    pagina.route(
        '**/itunes.apple.com/**', lambda rota: None
    )  # a busca fica no ar: dá para ver que começou
    pagina.goto(f'{site_url}/app/#dupla')
    _exemplo(pagina)
    ligar = pagina.locator('.pc-faixa').get_by_role('button', name='Ligar capas e som')
    ligar.click()
    expect(ligar).to_have_count(0)
    expect(pagina.locator('.pc-faixa')).to_contain_text('Preparando o som')


def test_privacidade_pela_lista(nova_pagina, site_url):
    pagina = _abrir(nova_pagina, site_url)
    pagina.locator('dialog.pc .st-contador').click()
    pagina.locator('.pc-lista').get_by_role('button', name='Privacidade e créditos').click()
    expect(_tela(pagina)).to_have_attribute('data-tela', 'verso')
    texto = pagina.locator('dialog.pc .som-dados p')
    expect(texto).to_be_visible()
    expect(texto).to_be_in_viewport()
    expect(pagina.locator('dialog.pc .som-dados summary')).to_be_focused()
    expect(pagina.locator('dialog.pc .st-player')).to_have_class(re.compile(r'\bpausado\b'))


def test_nomes_longos(nova_pagina, site_url, tmp_path):
    """Em 360 px, nomes longos cortam com reticências: nada alarga a faixa, a lista, a segunda tela ou a barra."""
    pagina = nova_pagina(viewport={'width': 360, 'height': 640}, reduced_motion='reduce')
    pagina.goto(f'{site_url}/app/#dupla')
    pessoas = pagina.locator('#principal section.pessoa:visible')
    nomes = ['Maria Eduarda Albuquerque Figueiredo dos Santos', 'Anticonstitucionalissimamente']
    for j, nome in enumerate(nomes):
        eventos = [
            {'ts': f'2023-{1 + i % 12:02d}-{1 + i % 27:02d}T{i % 24:02d}:00:00Z', 'ms_played': 200_000,
             'master_metadata_track_name': f'Faixa {(i * (j + 3)) % 30}', 'spotify_track_uri': f'spotify:track:{i % 40}',
             'master_metadata_album_artist_name': f'Banda {(i * (j + 5)) % 12}'}
            for i in range(400)
        ]  # fmt: skip
        caminho = tmp_path / f'{j}.json'
        caminho.write_text(json.dumps(eventos), encoding='utf-8')
        pessoas.nth(j).locator('input.entrada').first.fill(nome)
        pessoas.nth(j).locator('input[type=file]').first.set_input_files(caminho)
    pagina.get_by_role('button', name=re.compile('Comparar hist')).first.click()
    expect(_tela(pagina)).to_be_visible(timeout=TEMPO)
    largo = """() => [...document.querySelectorAll('dialog.pc[open], .pc-faixa, .pc-lista nav, .pc-reabrir')].filter((e) => {
      if (!e.getBoundingClientRect().width) return false;
      e.scrollLeft = 99; const rola = e.scrollLeft > 0; e.scrollLeft = 0;
      return rola || e.getBoundingClientRect().right > innerWidth + 1 || [...e.querySelectorAll(':scope > .btn, :scope > button')].some((b) => b.getBoundingClientRect().right > innerWidth); }).map((e) => e.className)"""
    assert pagina.evaluate(largo) == []
    pagina.locator('dialog.pc .st-contador').click()
    assert pagina.evaluate(largo) == []
    pagina.locator('.pc-lista').get_by_role('button', name='Rankings e gráficos').click()
    expect(_tela(pagina)).to_have_attribute('data-tela', 'verso')
    assert pagina.evaluate(largo) == []
    pagina.keyboard.press('Escape')
    pagina.keyboard.press('Escape')
    expect(_reabrir(pagina)).to_be_in_viewport()
    assert pagina.evaluate(largo) == []
    assert pagina.evaluate('document.documentElement.scrollWidth <= innerWidth')


def test_girar_nao_remonta(nova_pagina, site_url):
    """Girar o celular com o palco aberto mantém o mesmo player: a música e o story não recomeçam."""
    pagina = _abrir(nova_pagina, site_url)
    player = pagina.locator('dialog.pc .st-player')
    player.press('ArrowRight')
    player.evaluate('(p) => { p.dataset.marca = "1"; }')
    pagina.set_viewport_size({'width': 844, 'height': 390})
    expect(player).to_have_attribute('data-marca', '1')
    expect(player.locator('.st-contador')).to_have_text(re.compile(r'^2/'))
    assert player.bounding_box()['width'] >= 360  # deitado, o story continua legível e a tela rola
    assert pagina.evaluate(
        "(() => { const p = document.querySelector('dialog.pc .st-palco'); return p.scrollHeight > p.clientHeight; })()"
    )


def test_segunda_tela_so_mostra_o_que_vale_nela(nova_pagina, site_url):
    """ "Ver de novo", "Salvar este story" e o som são do story: somem na segunda tela. As outras ações ficam."""
    pagina = _abrir(nova_pagina, site_url)
    pagina.locator('dialog.pc .st-player').press('End')
    pagina.get_by_role('button', name='Rankings e gráficos').locator('visible=true').click()
    tela = _tela(pagina)
    for nome in ('Baixar pôster', 'Playlist comum · CSV'):
        expect(tela.get_by_role('button', name=nome)).to_be_visible()
    for nome in ('Ver de novo', 'Salvar este story'):
        expect(tela.get_by_role('button', name=nome).locator('visible=true')).to_have_count(0)
    expect(tela.locator('.dock:visible')).to_have_count(0)


SEGUNDA_TELA = {
    'dupla': ('Rankings e gráficos', '.sub-abas', 'Rafa e Lu'),
    'wrapped': ('Ver os números', '.wrapped-balanco', 'Wrapped de Rafa'),
    'batalha': ('Rodadas e placar', '.rodadas', 'Resultado da batalha'),
    'match': ('Ver os duetos', '.duetos', 'Os duetos do grupo'),
}


@pytest.mark.parametrize('modo', list(SEGUNDA_TELA))
def test_palco_nos_quatro_modos(nova_pagina, site_url, modo):
    botao, conteudo, titulo = SEGUNDA_TELA[modo]
    pagina = _abrir(nova_pagina, site_url, modo)
    tela = _tela(pagina)
    expect(tela.locator(conteudo)).to_be_hidden()
    tela.locator('.st-player').press('End')
    expect(tela.get_by_role('button', name='Mandar o pôster')).to_be_visible()
    tela.locator('.pc-faixa').get_by_role('button', name=botao).click()
    expect(tela.locator(conteudo).first).to_be_visible()
    for nome in ('Ver de novo', 'Salvar este story'):
        expect(tela.get_by_role('button', name=nome).locator('visible=true')).to_have_count(0)
    tela.get_by_role('button', name='Voltar aos stories').click()
    expect(tela).to_have_attribute('data-tela', 'stories')
    tela.get_by_role('button', name='Fechar o resultado').click()
    expect(pagina.locator('.pc-reabrir:visible')).to_contain_text(titulo)


def test_wrapped_segue_o_player_novo(nova_pagina, site_url):
    """No Wrapped o player remonta quando as capas chegam: contador, lista e faixa seguem o novo."""
    pagina = _abrir(nova_pagina, site_url, 'wrapped')
    pagina.wait_for_timeout(1_500)  # as capas do exemplo chegam e o player remonta
    player = pagina.locator('dialog.pc .st-player')
    expect(player).to_be_focused()
    player.press('Home')
    player.press('ArrowRight')
    player.press('ArrowRight')
    contador = player.locator('.st-contador')
    expect(contador).to_have_text(re.compile(r'^3/'))
    contador.click()
    expect(pagina.locator('.pc-lista li button').nth(2)).to_have_attribute('aria-current', 'step')
    pagina.keyboard.press('Escape')
    player.press('End')
    expect(pagina.locator('dialog.pc .pc-faixa.fim')).to_be_visible()


ROXO = pytest.approx([0x2A, 0x1D, 0x63], abs=2)


def _parar_em(pagina, ms):
    """Congela todas as animações do story ativo no instante `ms` (um tempo por animação, com o atraso dela)."""
    pagina.evaluate(
        """(ms) => { for (const a of document.querySelector('.resultado .st-slot.ativo').getAnimations({ subtree: true })) { a.pause(); a.currentTime = ms; } }""",
        ms,
    )


def _pixel(pagina, x, y):
    """Cor de um ponto da tela, lida da captura (sem biblioteca de imagem: o próprio navegador abre o PNG)."""
    return pagina.evaluate(
        """async ([png, x, y]) => {
          const img = new Image(); img.src = `data:image/png;base64,${png}`; await img.decode();
          const c = new OffscreenCanvas(1, 1).getContext('2d'); c.drawImage(img, -x, -y);
          return [...c.getImageData(0, 0, 1, 1).data].slice(0, 3); }""",
        [base64.b64encode(pagina.screenshot()).decode(), x, y],
    )


def test_troca_de_story_sem_clarao_preto(nova_pagina, site_url):
    """No primeiro quadro do story novo, o fundo dele já está inteiro: nada de preto entre um e outro."""
    pagina = _abrir(nova_pagina, site_url, reduced_motion='no-preference')
    # a chegada do palco (fade da tela inteira) termina antes
    pagina.wait_for_function(
        "document.querySelector('dialog.pc').getAnimations().every((a) => a.playState === 'finished')"
    )
    pagina.locator('dialog.pc .st-player').press('End')
    expect(pagina.locator('.st-slot.ativo .s-poster')).to_have_count(1)  # o pôster, de fundo roxo
    _parar_em(pagina, 0)
    assert _pixel(pagina, 4, 300) == ROXO


def _ir_ao_artista(player):
    # O Wrapped remonta quando chegam as capas. A trilha identifica o player definitivo.
    expect(player.locator('.s-trilha')).to_have_count(1, timeout=TEMPO)
    player.evaluate("(p) => p.dispatchEvent(new CustomEvent('st-ir', { detail: 2 }))")
    artista = player.locator('.st-slot.ativo .s-artista')
    expect(artista.locator('.mn-toque')).to_be_visible()
    return artista


@pytest.mark.parametrize('modo', ['wrapped', 'dupla'])
@pytest.mark.parametrize('tamanho', [(1280, 800), (390, 844), (390, 664)])
def test_revelar_sem_barra_preta_em_cima(nova_pagina, site_url, tamanho, modo):
    """Na revelação do artista e na abertura da Dupla, não sobra uma faixa preta em volta da barra de progresso,
    nem no computador, onde o quadro é justo, nem no palco, onde a cor enche a tela."""
    pagina = nova_pagina(viewport={'width': tamanho[0], 'height': tamanho[1]})
    pagina.goto(f'{site_url}/app/?capas=teste#{modo}')
    pagina.get_by_role('button', name='Ver um exemplo').locator('visible=true').click()
    player = pagina.locator('.resultado .st-player:visible')
    expect(player).to_be_visible(timeout=TEMPO)
    pagina.wait_for_timeout(1_200)  # a página termina de rolar até o resultado
    if modo == 'wrapped':
        artista = _ir_ao_artista(player)
        artista.locator('.mn-toque').click()
        expect(artista).to_have_class(re.compile(r'\bmn-revelado\b'))
    else:
        expect(player.locator('.st-slot.ativo .sv-abertura')).to_be_visible()
    # O campo do Wrapped ainda está subindo. Na Dupla a cortina termina de abrir em 1,5 s.
    _parar_em(pagina, 250 if modo == 'wrapped' else 1_600)
    caixa = player.bounding_box()
    assert _pixel(pagina, int(caixa['x'] + 60), int(caixa['y'] + 3)) == ROXO
    if tamanho[0] < 900:
        assert _pixel(pagina, 2, 2) == ROXO  # e o canto da tela, fora do quadro


def test_desfile_de_artistas_sem_buraco(nova_pagina, site_url):
    """No top 5 do Wrapped, um artista empurra o outro: a faixa de cor nunca fica vazia no meio da troca."""
    pagina = _abrir(nova_pagina, site_url, 'wrapped', reduced_motion='no-preference')
    pagina.wait_for_timeout(1_500)
    pagina.locator('dialog.pc .st-player').evaluate(
        "(p) => p.dispatchEvent(new CustomEvent('st-ir', { detail: 3 }))"
    )
    expect(pagina.locator('.st-slot.ativo .mn-desfile')).to_be_visible()
    buracos = pagina.evaluate("""() => {
      const d = document.querySelector('.st-slot.ativo .mn-desfile'), c = d.getBoundingClientRect(), ruins = [];
      const as = d.getAnimations({ subtree: true }); as.forEach((a) => a.pause());
      for (let ms = 400; ms <= 7000; ms += 50) {
        as.forEach((a) => { a.currentTime = ms; });
        let ate = c.top;
        const itens = [...d.children].filter((e) => getComputedStyle(e).visibility === 'visible').map((e) => e.getBoundingClientRect()).sort((a, b) => a.top - b.top);
        for (const r of itens) if (r.top <= ate + 1) ate = Math.max(ate, r.bottom);
        if (ate < c.bottom - 1) ruins.push(ms);
      }
      return ruins; }""")
    assert buracos == []


@pytest.mark.parametrize('modo', list(SEGUNDA_TELA))
@pytest.mark.parametrize('tamanho', [(390, 664), (412, 780)])
def test_cor_ate_a_borda(nova_pagina, site_url, modo, tamanho):
    """A cor do story continua para fora do quadro 9:16: nenhuma emenda, antes e depois de revelar."""
    pagina = _abrir(
        nova_pagina,
        site_url,
        modo,
        viewport={'width': tamanho[0], 'height': tamanho[1]},
    )
    player = pagina.locator('dialog.pc .st-player')
    total = int(player.locator('.st-contador').inner_text().split('/')[1])
    caixa = player.bounding_box()
    lateral = caixa['x'] > 4  # tela baixa: sobra dos lados; tela alta: sobra embaixo
    ruins = []

    def medir(rotulo, altura=0.93):
        y, x = int(caixa['y'] + caixa['height'] * altura), int(caixa['x'] + 2)
        dentro = (x, y) if lateral else (3, int(caixa['y'] + caixa['height']) - 3)
        fora = (int(caixa['x']) - 3, y) if lateral else (3, int(caixa['y'] + caixa['height']) + 3)
        a, b = _pixel(pagina, *dentro), _pixel(pagina, *fora)
        if max(abs(m - n) for m, n in zip(a, b, strict=True)) > 12:
            ruins.append(f'{rotulo}: dentro {a}, fora {b}')

    for k in range(total):
        player.evaluate("(p, i) => p.dispatchEvent(new CustomEvent('st-ir', { detail: i }))", k)
        expect(player.locator('.st-contador')).to_have_text(f'{k + 1}/{total}')
        medir(f'{k + 1}')
        if lateral and player.locator('.st-slot.ativo .mn-discos').count():
            medir(f'{k + 1} halo', 0.34)
        faixa = player.locator('.st-slot.ativo .mn-desfile')
        if lateral and faixa.count():
            medir(
                f'{k + 1} desfile', (faixa.bounding_box()['y'] + 5 - caixa['y']) / caixa['height']
            )
        toque = player.locator('.st-slot.ativo .mn-dois-tempos .mn-toque')
        if toque.count() and toque.is_visible():
            toque.click()
            expect(player.locator('.st-slot.ativo .mn-revelado')).to_have_count(1)
            medir(f'{k + 1} revelado')
    assert ruins == []


def test_dois_voltar_seguidos_nao_saem_do_app(nova_pagina, site_url):
    """Sem toque entre um e outro, o navegador fecha o <dialog> à força no segundo: o histórico anda um passo só."""
    pagina = nova_pagina(viewport=CELULAR, reduced_motion='reduce')
    pagina.goto(f'{site_url}/')  # a página inicial antes: sair do app seria cair nela
    pagina.goto(f'{site_url}/app/?capas=teste#dupla')
    _exemplo(pagina)
    pagina.locator('dialog.pc .st-player').press('End')
    pagina.locator('.pc-faixa').get_by_role('button', name='Rankings e gráficos').click()
    pagina.keyboard.press('Escape')
    pagina.wait_for_timeout(400)
    pagina.keyboard.press('Escape')
    pagina.wait_for_timeout(600)
    assert '/app/' in pagina.url
    expect(_reabrir(pagina)).to_be_visible()


def test_toque_duplo_no_fechar_nao_sai_do_app(nova_pagina, site_url):
    pagina = nova_pagina(viewport=CELULAR, reduced_motion='reduce')
    pagina.goto(f'{site_url}/')
    pagina.goto(f'{site_url}/app/?capas=teste#dupla')
    _exemplo(pagina)
    pagina.evaluate(
        "(() => { const b = document.querySelector('dialog.pc .pc-fechar'); b.click(); b.click(); })()"
    )
    pagina.wait_for_timeout(600)
    assert '/app/' in pagina.url
    expect(_reabrir(pagina)).to_be_visible()


def test_resultado_que_chega_com_outro_modo_na_tela(nova_pagina, site_url):
    """Trocou de modo durante o cálculo: o resultado espera fechado, sem um <dialog> invisível travando a página."""
    pagina = nova_pagina(viewport=CELULAR, reduced_motion='reduce')
    presas = []
    pagina.route('**/demo-*.zip', lambda rota: presas.append(rota))
    pagina.goto(f'{site_url}/app/?capas=teste#dupla')
    pagina.get_by_role('button', name='Ver um exemplo').locator('visible=true').click()
    pagina.wait_for_timeout(500)
    pagina.locator('.nav-app a[href="#wrapped"]').click()
    pagina.unroute('**/demo-*.zip')
    for rota in presas:
        rota.continue_()
    expect(pagina.locator('dialog.pc')).to_have_count(1, timeout=TEMPO)
    expect(pagina.locator('dialog.pc[open]')).to_have_count(0)
    assert pagina.evaluate('history.state') is None
    pagina.locator('.nav-app a[href="#dupla"]').click()
    _reabrir(pagina).click()
    expect(_tela(pagina)).to_be_visible()


def test_ligar_o_som_no_meio_do_wrapped(nova_pagina, site_url):
    """Ligar capas e som remonta o player: a faixa e a lista passam a seguir o novo."""
    pagina = nova_pagina(viewport=CELULAR, reduced_motion='reduce')
    pagina.add_init_script("localStorage.setItem('syncup-capas-e-som', '0')")
    pagina.route('**/itunes.apple.com/**', lambda rota: rota.abort())
    pagina.goto(f'{site_url}/app/#wrapped')
    _exemplo(pagina)
    player = pagina.locator('dialog.pc .st-player')
    player.press('ArrowRight')
    pagina.locator('.pc-faixa').get_by_role('button', name='Ligar capas e som').click()
    expect(player.locator('.st-contador')).to_have_text(re.compile(r'^1/'))
    player.press('End')
    expect(pagina.locator('dialog.pc .pc-faixa.fim')).to_be_visible()


def test_som_que_falha_diz_o_que_houve(nova_pagina, site_url):
    pagina = nova_pagina(viewport={'width': 360, 'height': 640}, reduced_motion='reduce')
    pagina.route('**/itunes.apple.com/**', lambda rota: rota.abort())
    pagina.goto(f'{site_url}/app/#dupla')
    _exemplo(pagina)
    botao = pagina.locator('.pc-faixa').get_by_role('button', name='Sem som agora. Tentar de novo')
    expect(botao).to_be_visible(timeout=TEMPO)


@pytest.mark.parametrize('modo', ['wrapped', 'dupla'])
@pytest.mark.parametrize(
    'tamanho, ponto',
    [((390, 844), (300, 765)), ((390, 664), (387, 300)), ((768, 1024), (760, 500))],
)
def test_a_tela_inteira_responde_ao_toque(nova_pagina, site_url, tamanho, ponto, modo):
    """A cor cobre a tela toda, então o toque também: fora do quadro 9:16 avança e revela como dentro."""
    pagina = _abrir(
        nova_pagina, site_url, modo, viewport={'width': tamanho[0], 'height': tamanho[1]}
    )
    player = pagina.locator('dialog.pc .st-player')
    caixa = player.bounding_box()
    assert ponto[0] > caixa['x'] + caixa['width'] or ponto[1] > caixa['y'] + caixa['height']
    contador = player.locator('.st-contador')
    if modo == 'wrapped':
        artista = _ir_ao_artista(player)
        pagina.mouse.click(*ponto)
        expect(artista).to_have_class(re.compile(r'\bmn-revelado\b'))
        expect(contador).to_have_text(re.compile(r'^3/'))
        pagina.mouse.click(*ponto)
        expect(contador).to_have_text(re.compile(r'^4/'))
    else:
        expect(player.locator('.st-slot.ativo .sv-abertura')).to_be_visible()
        expect(contador).to_have_text('1/7')
        pagina.mouse.click(*ponto)
        expect(contador).to_have_text('2/7')
        expect(player.locator('.st-slot.ativo .s-em_comum')).to_be_visible()


def test_avisos_nao_ficam_sobre_o_story(nova_pagina, site_url):
    pagina = _abrir(nova_pagina, site_url, 'wrapped')
    pagina.wait_for_timeout(1_500)
    player, aviso = pagina.locator('dialog.pc .st-player'), pagina.locator('dialog.pc .pc-aviso')
    player.press('Home')
    pagina.locator('.pc-faixa').get_by_role('button', name='Salvar este story').click()
    expect(aviso).to_be_visible(timeout=TEMPO)
    player.press('ArrowRight')
    expect(aviso).to_have_count(0, timeout=1_000)
    player.press('End')
    pagina.get_by_role('button', name='Mandar o pôster').click()
    expect(aviso).to_be_visible(timeout=TEMPO)
    expect(aviso).to_have_count(0, timeout=7_000)


def test_foco_visivel_no_poster_e_na_segunda_tela(nova_pagina, site_url):
    """No pôster limpo, o anel do teclado continua; na segunda tela, nada focado fica atrás da barra de voltar."""
    pagina = _abrir(nova_pagina, site_url)
    player = pagina.locator('dialog.pc .st-player')
    player.press('End')
    expect(player).to_have_class(re.compile(r'\blimpo\b'), timeout=5_000)
    pagina.wait_for_timeout(500)
    assert player.locator('.st-barra').evaluate('(b) => getComputedStyle(b).opacity') == '1'
    pagina.locator('.pc-faixa').get_by_role('button', name='Rankings e gráficos').click()
    for _ in range(25):
        pagina.keyboard.press('Tab')
    escondidos = []
    for _ in range(25):
        pagina.keyboard.press('Shift+Tab')
        escondido = pagina.evaluate("""() => { const e = document.activeElement, v = document.querySelector('dialog.pc[open] .pc-voltar');
          return e.closest('dialog') && e !== v && e.getBoundingClientRect().bottom <= v.getBoundingClientRect().bottom ? e.innerText.slice(0, 30) || e.className : null; }""")
        if escondido:
            escondidos.append(escondido)
    assert escondidos == []


def test_deitado_respeita_o_recorte_da_camera(nova_pagina, site_url):
    pagina = _abrir(nova_pagina, site_url)
    pagina.set_viewport_size({'width': 844, 'height': 390})
    cdp = pagina.context.new_cdp_session(pagina)
    cdp.send('Emulation.setSafeAreaInsetsOverride', {'insets': {'left': 59, 'right': 59}})
    fora = """(sel) => [...document.querySelectorAll(sel)].map((e) => [e.className.baseVal ?? e.className, e.getBoundingClientRect()])
      .filter(([, r]) => r.width && (r.left < 59 || r.right > innerWidth - 59)).map(([c, r]) => `${c} ${r.left}-${r.right}`)"""
    pagina.locator('dialog.pc .st-player').press('End')
    assert pagina.evaluate(fora, 'dialog.pc .pc-faixa button') == []
    pagina.locator('.pc-faixa').get_by_role('button', name='Rankings e gráficos').click()
    assert (
        pagina.evaluate(
            fora, 'dialog.pc .pc-voltar svg, dialog.pc .sub-abas button, dialog.pc .btn'
        )
        == []
    )
