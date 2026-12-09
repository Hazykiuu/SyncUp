"""Easter egg do Wrapped: digitar "jhoncafe" abre o Aurômetro; em outro lugar nada muda."""

import re

import pytest
from playwright.sync_api import expect

pytestmark = pytest.mark.navegador


def _aurometro(pagina):
    return pagina.locator('dialog.aurometro')


def test_codigo_no_wrapped_abre_o_aurometro_e_esc_fecha(page, site_url):
    page.goto(f'{site_url}/app/#wrapped')
    expect(page.get_by_role('button', name='Ver um exemplo').first).to_be_visible(
        timeout=20_000
    )  # o htm vem do unpkg
    page.keyboard.type('xjhoncafe')
    dialogo = _aurometro(page)
    expect(dialogo).to_be_visible()
    expect(dialogo).to_contain_text('Pura brincadeira')
    # Introdução de "segredo" com o aviso de fotossensibilidade: some sozinha em 5,4 s e só então pisca.
    alerta = dialogo.get_by_role('alert')
    expect(alerta).to_contain_text('fotossensibilidade')
    expect(alerta).to_be_hidden(timeout=9000)
    expect(dialogo.locator('.aurometro-pontos .sr-only')).to_have_text(re.compile(r'^\+\d'))
    # O teste corta a rede: os trechos do Spotify não carregam e a tela diz isso em vez de ficar carregando.
    expect(dialogo).to_contain_text('Sem som')
    page.keyboard.press('Escape')
    expect(dialogo).to_be_hidden()


def test_codigo_nao_abre_fora_do_wrapped_nem_num_campo(page, site_url):
    page.goto(f'{site_url}/app/#dupla')
    expect(page.get_by_role('button', name='Ver um exemplo').first).to_be_visible(
        timeout=20_000
    )  # o htm vem do unpkg
    page.keyboard.type('jhoncafe')
    expect(
        _aurometro(page)
    ).to_be_hidden()  # o Wrapped fica montado, escondido, mas só ouve com a aba aberta
    page.goto(f'{site_url}/app/#wrapped')
    expect(page.get_by_role('heading', name='Seu Wrapped da vida toda')).to_be_visible()
    campo = page.locator('input.entrada:visible').first
    campo.click()
    campo.type('jhoncafe')
    expect(_aurometro(page)).to_be_hidden()


def test_digitar_67_com_a_tela_aberta_chama_o_six_seven(page, site_url):
    page.goto(f'{site_url}/app/#wrapped')
    expect(page.get_by_role('button', name='Ver um exemplo').first).to_be_visible(timeout=20_000)
    page.keyboard.type('jhoncafe')
    dialogo = _aurometro(page)
    expect(dialogo.get_by_role('alert')).to_be_hidden(timeout=9000)
    page.keyboard.type('67')
    expect(dialogo.locator('.aurometro-67')).to_contain_text('SIX SEVEN')
    expect(dialogo.locator('.aurometro-pontos .sr-only')).to_have_text('+67.067')
    dialogo.get_by_role('button', name='Farmar aura').click(
        force=True
    )  # a tela treme de propósito: nunca fica "parada"
    expect(dialogo.locator('.aurometro-pontos .sr-only')).not_to_have_text('+67.067')
