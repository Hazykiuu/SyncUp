"""App no navegador: as demos empacotadas e as regras de CSS."""

from __future__ import annotations

import re
import zipfile
from pathlib import Path

import pytest

from tools.empacotar_web import empacotar

RAIZ = Path(__file__).resolve().parents[1]


def test_empacotamento_gera_so_as_demos(tmp_path: Path) -> None:
    pasta = empacotar(tmp_path)
    assert sorted(p.name for p in pasta.iterdir()) == [
        'demo-bruno.zip',
        'demo-carla.zip',
        'demo-davi.zip',
        'demo-wrapped.zip',
    ]
    for demo in pasta.iterdir():  # Rafa, Lu, Teo e Nina do "Ver um exemplo"
        with zipfile.ZipFile(demo) as pacote:
            assert any(n.endswith('.json') for n in pacote.namelist())
    assert not (pasta / 'syncup-core.zip').exists()  # sem Python no navegador desde a 1.11


def test_nucleo_css_tem_regra_para_cada_classe_su_do_app() -> None:
    # Nem classe su- usada sem regra no nucleo.css, nem regra sobrando.
    app = RAIZ / 'site' / 'app'
    codigo = [*app.rglob('*.js'), *app.glob('*.html')]
    usadas = {
        c for arq in codigo for c in re.findall(r'\bsu-[a-z0-9-]+', arq.read_text(encoding='utf-8'))
    }
    com_regra = set(
        re.findall(r'\.(su-[a-z0-9-]+)', (app / 'nucleo.css').read_text(encoding='utf-8'))
    )
    assert 'su-race' in usadas and 'su-ripple' in usadas  # a busca enxerga o corrida.js
    assert sorted(usadas - com_regra) == []
    assert sorted(com_regra - usadas) == []


def test_tempo_dos_stories_nao_depende_de_animacao_css() -> None:
    """Com "menos movimento" o CSS zera as animações: o avanço tem de vir do relógio em JS."""
    app = RAIZ / 'site' / 'app'
    player = (app / 'js' / 'stories' / 'player.js').read_text(encoding='utf-8')
    assert 'onAnimationEnd' not in player and 'TEMPO' in player
    regra = re.search(r'\.st-seg i \{([^}]*)\}', (app / 'stories.css').read_text(encoding='utf-8'))
    assert regra and 'animation' not in regra.group(1)


def _tokens(caminho: str) -> dict[str, str]:
    texto = (RAIZ / caminho).read_text(encoding='utf-8')
    return {n: v.strip().lower() for n, v in re.findall(r'(--[\w-]+)\s*:\s*([^;}]+)', texto)}


def test_tokens_do_nucleo_iguais_aos_do_site() -> None:
    """R2-10: o nucleo.css usa nomes su- para os mesmos valores do estilo.css."""
    site, nucleo = _tokens('site/estilo.css'), _tokens('site/app/nucleo.css')
    assert nucleo['--su-card'] == site['--sup-2']
    assert nucleo['--su-sub'] == 'var(--sub)' and nucleo['--su-green'] == 'var(--verde)'


@pytest.mark.parametrize(
    'arquivo',
    [
        'estilo.css',
        'app/app.css',
        'app/nucleo.css',
        'app/stories.css',
        'app/palco.css',
        'app/stories-vivos.css',
    ],
)
def test_todo_hover_do_site_so_vale_com_mouse(arquivo: str) -> None:
    """R2-13: no toque, um :hover solto fica preso até a pessoa tocar em outro lugar."""
    css = re.sub(
        r'/\*.*?\*/', '', (RAIZ / 'site' / arquivo).read_text(encoding='utf-8'), flags=re.S
    )
    pilha, soltos = [], []
    for preludio, abre, fecha in re.findall(r'([^{}]*)(?:(\{)|(\}))', css):
        if fecha:
            pilha.pop()
            continue
        seletor = preludio.split(';')[-1].strip()
        if ':hover' in seletor and not any(
            re.search(r'\(hover:\s*hover\)', p) for p in [*pilha, seletor]
        ):
            soltos.append(seletor)
        pilha.append(seletor)
    assert soltos == []


def test_toque_sem_retangulo_cinza() -> None:
    estilo = (RAIZ / 'site/estilo.css').read_text(encoding='utf-8')
    assert '-webkit-tap-highlight-color: transparent' in estilo and ':active' in estilo


def _fora_de_media(caminho: Path) -> list[str]:
    """Os seletores das regras de topo (fora de @media, @supports e @keyframes), um por regra."""
    css = re.sub(r'/\*.*?\*/', '', caminho.read_text(encoding='utf-8'), flags=re.S)
    pilha, seletores = [], []
    for preludio, abre, fecha in re.findall(r'([^{}]*)(?:(\{)|(\}))', css):
        if fecha:
            pilha.pop()
            continue
        seletor = ' '.join(preludio.split(';')[-1].split())
        if not pilha and not seletor.startswith('@'):
            seletores.append(seletor)
        pilha.append(seletor)
    return seletores


def test_estilos_dos_stories_sem_sobrescrita_no_fim() -> None:
    """R2-11: o valor de uma peça fica na regra dela, não numa segunda regra no fim do arquivo."""
    seletores = _fora_de_media(RAIZ / 'site/app/stories.css')
    alvos = [
        '.st-fundo',
        '.st-veu',
        '.st-vidro',
        '.st-kicker',
        *{s for s in seletores if s.startswith('.s-resumo ')},
    ]
    assert len(alvos) > 20
    assert {s: seletores.count(s) for s in alvos if seletores.count(s) != 1} == {}


@pytest.mark.parametrize('arquivo, seletor', [
    ('estilo.css', '.hero h1'), ('estilo.css', '.titulo-secao'), ('app/app.css', '.dock'),
    ('app/app.css', '.app-cabeca'), ('app/app.css', '.app-cabeca h1'),
    ('app/app.css', '.nav-item[aria-current="page"]'),
])  # fmt: skip
def test_regra_unica_fora_de_media(arquivo: str, seletor: str) -> None:
    assert _fora_de_media(RAIZ / 'site' / arquivo).count(seletor) == 1
