"""Frase da IA no fim da Dupla e do Match: proxy interceptado (sem rede), nomes anônimos no pedido e plano B."""

import json
import re

import pytest
from playwright.sync_api import expect
from test_app import _historico

pytestmark = pytest.mark.navegador

TEMPO = 30_000
PROXY = 'https://syncup-ia.syncup.workers.dev/frase'


def _abrir(page, site_url, tmp_path, modo, pessoas, botao, frase):
    pedidos = []

    def responder(rota):
        pedidos.append(json.loads(rota.request.post_data))
        if frase is None:
            rota.fulfill(status=503, body='{}')
        else:
            rota.fulfill(
                status=200, content_type='application/json', body=json.dumps({'frase': frase})
            )

    page.route(PROXY, responder)
    page.goto(f'{site_url}/app/#{modo}')
    expect(page.get_by_role('checkbox', name=re.compile('^Capas e som'))).to_be_checked(
        timeout=TEMPO
    )
    cartoes = page.locator('#principal section.pessoa:visible')
    for i in range(pessoas):
        cartoes.nth(i).locator('input.entrada').first.fill(f'Pessoa {i}')
        cartoes.nth(i).locator('input[type=file]').first.set_input_files(
            _historico(tmp_path, f'p{i}', i)
        )
    page.wait_for_timeout(1_500)  # a pré-leitura libera o botão
    page.get_by_role('button', name=re.compile(botao)).locator('visible=true').last.click()
    player = page.locator('.resultado .st-player:visible').first
    expect(player).to_be_visible(timeout=TEMPO)
    player.focus()
    player.press(' ')  # pausa
    page.wait_for_timeout(
        2_000
    )  # capas ligadas e a resposta (interceptada) chegam antes de ir ao fim
    player.press('End')
    return player.locator('.st-slot.ativo'), pedidos


@pytest.mark.parametrize('modo, pessoas, botao', [
    ('dupla', 2, 'Comparar históricos'),
    ('match', 2, 'Ver quem combina'),
])  # fmt: skip
def test_frase_da_ia_no_fim(page, site_url, tmp_path, modo, pessoas, botao):
    final, pedidos = _abrir(
        page, site_url, tmp_path, modo, pessoas, botao, 'P1 e P2 dividem a mesma playlist.'
    )
    final.evaluate("s => s.querySelector('.mn-toque')?.click()")  # o Match revela em dois tempos
    expect(final.locator('.mn-poster-ia')).to_have_text(
        re.compile(r'^Pessoa \d e Pessoa \d dividem a mesma playlist\.$')
    )
    assert len(pedidos) == 1
    assert 'Pessoa' not in json.dumps(
        pedidos[0], ensure_ascii=False
    )  # os nomes não saem do aparelho


def test_frase_sem_ia_fica_so_a_fixa(page, site_url, tmp_path):
    final, pedidos = _abrir(page, site_url, tmp_path, 'dupla', 2, 'Comparar históricos', None)
    expect(final.locator('.mn-poster-frase')).to_be_visible()
    expect(final.locator('.mn-poster-ia')).to_have_count(0)
    assert pedidos  # pediu e caiu no plano B
