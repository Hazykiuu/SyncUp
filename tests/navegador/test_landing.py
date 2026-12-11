"""Página inicial aberta no navegador: seções novas, caminho para o app e celular."""

import pytest
from playwright.sync_api import expect

pytestmark = pytest.mark.navegador


def test_pagina_inicial_leva_ao_app(page, site_url):
    page.goto(f'{site_url}/')
    expect(page.locator('#jornada')).to_be_visible()
    expect(page.locator('section.respiro')).to_be_visible()
    page.locator('.rodape-cta').get_by_role('link', name='Comparar com um amigo').click()
    expect(page).to_have_url(f'{site_url}/app/#dupla')
    expect(page.locator('nav.nav-app')).to_be_visible()


def test_pagina_inicial_sem_rolagem_lateral_no_celular(nova_pagina, site_url):
    pagina = nova_pagina(viewport={'width': 375, 'height': 812})
    pagina.goto(f'{site_url}/')
    pagina.mouse.wheel(0, 4000)  # passa pela jornada presa na tela
    largura = pagina.evaluate('document.documentElement.scrollWidth - innerWidth')
    assert largura <= 0, f'rola {largura}px para o lado'


@pytest.mark.parametrize('largura', [1319, 1024, 800])
def test_notas_da_pauta_nao_cobrem_o_texto_do_rodape(nova_pagina, site_url, largura):
    pagina = nova_pagina(viewport={'width': largura, 'height': 900}, reduced_motion='reduce')
    pagina.goto(f'{site_url}/')
    texto = pagina.locator('.rodape-cta .lado').bounding_box()
    for nota in pagina.locator('.pauta i').all():
        n = nota.bounding_box()
        if not n:
            continue
        cruza = n['x'] < texto['x'] + texto['width'] and n['x'] + n['width'] > texto['x']
        assert not (
            cruza and n['y'] < texto['y'] + texto['height'] and n['y'] + n['height'] > texto['y']
        )


SEMEAR_CAPAS = """() => new Promise((ok) => {
  const p = indexedDB.open('syncup-capas', 1);
  p.onupgradeneeded = () => p.result.createObjectStore('capas');
  p.onsuccess = () => {
    const t = p.result.transaction('capas', 'readwrite');
    for (let i = 0; i < 10; i++) t.objectStore('capas').put({ url: `https://i.scdn.co/image/t${i}`, quando: Date.now() }, `k${i}`);
    t.oncomplete = () => { p.result.close(); ok(); };
  };
})"""


def test_anel_de_capas_usa_as_guardadas_no_aparelho(page, site_url):
    page.route('https://i.scdn.co/**', lambda r: r.fulfill(status=204))
    page.goto(f'{site_url}/')
    # Visitante novo: capas do exemplo, sem logo do Spotify e sem criar banco no aparelho.
    expect(page.locator('.respiro-fonte')).to_be_hidden()
    assert 'fixtures/capas' in page.locator('.respiro-giro img').first.get_attribute('src')
    assert 'syncup-capas' not in page.evaluate(
        'indexedDB.databases().then((d) => d.map((x) => x.name))'
    )
    page.evaluate(SEMEAR_CAPAS)
    page.reload()
    expect(page.locator('.respiro-fonte')).to_be_visible()
    expect(page.locator('.respiro-giro img').first).to_have_attribute(
        'src', 'https://i.scdn.co/image/t0'
    )


def test_pagina_404_leva_ao_app_e_ao_inicio(page, site_url):
    """QA-21: a 404 é autônoma e os links saem da raiz do site, mesmo num endereço aninhado."""
    page.goto(f'{site_url}/404.html')
    expect(page.get_by_role('link', name='Página inicial')).to_have_attribute('href', '/')
    page.get_by_role('link', name='Abrir o app').click()
    expect(page).to_have_url(f'{site_url}/app/')


def test_menu_do_celular_tem_o_github(page, site_url):
    """QA-19: o menu do celular tem o mesmo GitHub do topo."""
    page.goto(site_url)
    expect(
        page.locator('#menu nav').get_by_role('link', name='GitHub', include_hidden=True)
    ).to_have_count(1)
