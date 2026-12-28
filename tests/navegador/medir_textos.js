// Folhas de texto no player ativo. Uma caixa parcialmente recortada ainda precisa ser medida.
(player, alvo) => {
  const slot = player.querySelector('.st-slot.ativo');
  const caixa = (e) => e.getBoundingClientRect();
  const visivel = (e) => {
    let { left, top, right, bottom } = caixa(e);
    for (let p = e; p; p = p.parentElement) {
      const c = getComputedStyle(p);
      if (c.opacity === '0' || c.visibility === 'hidden') return false;
      if (p === e) continue;
      const r = caixa(p);
      if (c.overflowX === 'hidden') {
        left = Math.max(left, r.left);
        right = Math.min(right, r.right);
      }
      if (c.overflowY === 'hidden') {
        top = Math.max(top, r.top);
        bottom = Math.min(bottom, r.bottom);
      }
    }
    return left < right && top < bottom;
  };
  const textos = [...slot.querySelectorAll('*')].filter((e) =>
    !e.childElementCount && e.textContent.trim() && visivel(e));
  if (alvo === 'moldura') {
    const f = caixa(slot), tipo = slot.querySelector('section').className;
    const contador = caixa(player.querySelector('.st-contador'));
    const cabe = slot.querySelector('.st-cabe');
    const ruins = [];
    for (const e of textos) {
      // A caixa original revela até um corte parcial nas bordas.
      const b = caixa(e), texto = e.textContent.trim().slice(0, 20);
      if (!e.closest('.st-avatares') && Math.max(f.top - b.top, b.bottom - f.bottom, f.left - b.left, b.right - f.right) > 1)
        ruins.push(`${tipo}: ${texto}`);
      if (cabe && e.closest('.st-conteudo') && b.top < contador.bottom - 1)
        ruins.push('sob o contador: ' + texto);
    }
    return ruins;
  }

  const palco = player.closest('dialog.pc[open]');
  const controles = [...palco.querySelectorAll('.st-controles button:not(.st-passo), .pc-faixa')].filter((e) => caixa(e).width);
  return textos.flatMap((t) => {
    // Só a altura das letras: a caixa da linha tem folga em cima e embaixo.
    const r = caixa(t), h = Math.min(r.height, parseFloat(getComputedStyle(t).fontSize) * .8), m = (r.height - h) / 2;
    return controles.filter((c) => {
      const b = caixa(c);
      return r.left < b.right - 1 && r.right > b.left + 1 && r.top + m < b.bottom - 1 && r.bottom - m > b.top + 1;
    }).map((c) => `${t.textContent.trim().slice(0, 24)} sob ${c.className}`);
  });
}
