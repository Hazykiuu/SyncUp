"""Eras do gosto no Wrapped: gêneros pela IA (proxy interceptado, sem rede) e o plano B pelo nome do artista."""

import json
import re

import pytest
from playwright.sync_api import expect

pytestmark = pytest.mark.navegador

TEMPO = 30_000
PROXY = 'https://syncup-ia.syncup.workers.dev/**'
GENEROS = {'Banda Trap': 'trap', 'Outra Trap': 'trap', 'Banda Dream': 'dream pop'}


def _historico(pasta):
    """Três anos: 2019 e 2020 no trap, 2021 no dream pop (150 plays por ano)."""
    eventos = []
    for ano, artistas in (
        (2019, ['Banda Trap', 'Outra Trap']),
        (2020, ['Banda Trap']),
        (2021, ['Banda Dream']),
    ):
        for i in range(150):
            eventos.append({
                'ts': f'{ano}-{1 + i % 12:02d}-{1 + i % 28:02d}T{i % 24:02d}:00:00Z', 'ms_played': 200_000,
                'master_metadata_track_name': f'Faixa {i % 9}',
                'master_metadata_album_artist_name': artistas[i % len(artistas)],
                'spotify_track_uri': 'spotify:track:' + chr(65 + i % 9) * 22,
            })  # fmt: skip
    caminho = pasta / 'eras.json'
    caminho.write_text(json.dumps(eventos), encoding='utf-8')
    return caminho


def _story_das_eras(page, site_url, tmp_path):
    page.goto(f'{site_url}/app/#wrapped')
    expect(page.get_by_role('checkbox', name=re.compile('^Capas e som'))).to_be_checked(
        timeout=TEMPO
    )
    page.get_by_role('region', name='Seu histórico').locator(
        'input[type=file]'
    ).first.set_input_files(_historico(tmp_path))
    page.wait_for_timeout(1_500)  # a pré-leitura libera o botão
    page.get_by_role('button', name=re.compile('Montar meu Wrapped')).locator(
        'visible=true'
    ).last.click()
    player = page.locator('.resultado .st-player:visible').first
    expect(player).to_be_visible(timeout=TEMPO)
    # Com as capas ligadas entra o mosaico 'Sua trilha' e o player é remontado: contar os stories só depois.
    expect(player.locator('.st-slot section.s-trilha')).to_have_count(1, timeout=TEMPO)
    player.focus()
    player.press(' ')  # pausa
    page.wait_for_timeout(1_000)  # a resposta da IA (interceptada) chega antes de abrir o story
    tipos = page.eval_on_selector_all(
        '.resultado .st-player:visible .st-slot section',
        'ss => ss.map(s => [...s.classList].find(c => c.startsWith("s-")).slice(2))',
    )
    player.press('Home')
    for _ in range(tipos.index('eras')):
        player.press('ArrowRight')
    cena = player.locator('.st-slot.ativo .s-eras .sv-eras')
    expect(cena).to_be_visible()
    return cena


def test_eras_com_generos_da_ia(page, site_url, tmp_path):
    pedidos = []
    rotas = []

    def responder(rota):
        caminho = rota.request.url.rsplit('/', 1)[-1]
        if caminho != 'frase-arquetipo':
            rotas.append(caminho)
        if caminho != 'generos':
            rota.fulfill(status=503, body='{}')
            return
        artistas = json.loads(rota.request.post_data)['artistas']
        pedidos.append(artistas)
        generos = [
            {'artista': a, 'genero': GENEROS[a], 'confianca': 'alta'}
            for a in artistas
            if a in GENEROS
        ]
        rota.fulfill(
            status=200, content_type='application/json', body=json.dumps({'generos': generos})
        )

    page.route(PROXY, responder)
    story = _story_das_eras(page, site_url, tmp_path)
    expect(story.locator('.sv-fica-cor')).to_have_text('dream pop')
    expect(story.locator('.sv-pilha li')).to_contain_text('trap')
    expect(story.locator('.sv-veredito')).to_contain_text('Seu gosto mudou')
    expect(story.locator('.sv-nota')).to_contain_text('Gêneros estimados por IA')
    assert rotas == ['generos']  # nenhuma chamada a /titulos-eras
    assert pedidos[0][0] == 'Banda Trap'  # os mais ouvidos primeiro


def test_eras_sem_ia_usam_o_artista(page, site_url, tmp_path):
    page.route(PROXY, lambda rota: rota.fulfill(status=503, body='{}'))
    story = _story_das_eras(page, site_url, tmp_path)
    expect(story.locator('.sv-fica-cor')).to_have_text('Banda Dream')
    expect(story.locator('.sv-pilha li')).to_contain_text('Banda Trap')
    expect(story).not_to_contain_text('Gêneros estimados por IA')
