// Palco no celular: que tela (0 fechado, 1 stories, 2 segunda tela) um passo do histórico do navegador pede.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { telaDoEstado } from '../../site/app/js/stories/logica.js';

test('telaDoEstado só obedece ao passo do próprio modo', () => {
  const estado = { palco: { modo: 'dupla', n: 2 } };
  assert.equal(telaDoEstado(estado, 'dupla'), 2);
  assert.equal(telaDoEstado(estado, 'wrapped'), 0);
});

test('telaDoEstado devolve fechado para estado vazio ou inválido', () => {
  assert.equal(telaDoEstado(null, 'dupla'), 0);
  assert.equal(telaDoEstado({}, 'dupla'), 0);
  assert.equal(telaDoEstado({ palco: { modo: 'dupla', n: 7 } }, 'dupla'), 0);
});
