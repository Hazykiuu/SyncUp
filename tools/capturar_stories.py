"""Gera as imagens dos stories da landing (site/assets/stories/*.jpg) a partir do app de verdade.

Roda o "Ver um exemplo" de cada modo num servidor local, revela os stories em dois tempos e fotografa só o story
(sem os controles do player). Rodar de novo sempre que um story da landing mudar:

    python tools/capturar_stories.py

Precisa do Playwright (requirements-e2e.txt) e das demos (tools/empacotar_web.py, como nos testes de navegador).
"""

import functools
import subprocess
import sys
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import sync_playwright

RAIZ = Path(__file__).resolve().parent.parent
SITE = RAIZ / 'site'
SAIDA = SITE / 'assets' / 'stories'
# modo do app, story (classe s-<tipo>) e nome do arquivo; a Batalha usa sorteio fixo para o pódio não mudar.
STORIES = [
    ('dupla', 'em_comum', 'dupla'),
    ('wrapped', 'artista', 'wrapped'),
    ('batalha', 'podio', 'batalha'),
    ('match', 'dueto', 'match'),
]


class _Silencioso(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


class _Servidor(ThreadingHTTPServer):
    request_queue_size = (
        128  # o Chromium pede os módulos em paralelo (ver tests/navegador/conftest.py)
    )


def main():
    if not list((SITE / 'app').glob('demo-*.zip')):
        subprocess.run(
            [sys.executable, str(RAIZ / 'tools' / 'empacotar_web.py')], check=True, cwd=RAIZ
        )
    servidor = _Servidor(('127.0.0.1', 0), functools.partial(_Silencioso, directory=str(SITE)))
    threading.Thread(target=servidor.serve_forever, daemon=True).start()
    base = f'http://127.0.0.1:{servidor.server_address[1]}'
    SAIDA.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        nav = p.chromium.launch()
        for modo, tipo, nome in STORIES:
            pg = nav.new_page(
                viewport={'width': 412, 'height': 860},
                device_scale_factor=1.5,
                reduced_motion='reduce',
            )
            pg.goto(f'{base}/app/?capas=teste&semente=7#{modo}')
            pg.locator('button:visible', has_text='Ver um exemplo').first.click()
            pg.wait_for_selector('.st-player .st-slot')
            pg.wait_for_timeout(800)
            pg.locator('.st-player button[aria-label="Pausar"]').click()
            tipos = pg.eval_on_selector_all(
                '.st-slot section',
                'ss => ss.map(s => [...s.classList].find(c => c.startsWith("s-")).slice(2))',
            )
            pg.focus('.st-player')
            for _ in range(tipos.index(tipo)):
                pg.keyboard.press('ArrowRight')
            story = pg.locator('.st-slot.ativo section')
            if 'mn-dois-tempos' in (story.get_attribute('class') or ''):
                pg.locator('.st-slot.ativo .mn-toque').click()
            pg.wait_for_timeout(1500)
            # Só o story: sem barra de progresso, contador e botões do player, e sem o contorno do foco.
            pg.evaluate('document.activeElement.blur()')
            pg.add_style_tag(
                content='.st-player :is(.st-barra, .st-controles, button) { visibility: hidden !important; }'
            )
            pg.wait_for_timeout(200)
            story.screenshot(path=str(SAIDA / f'{nome}.jpg'), type='jpeg', quality=84)
            print(nome, 'ok')
            pg.close()
        nav.close()
    servidor.shutdown()


if __name__ == '__main__':
    main()
