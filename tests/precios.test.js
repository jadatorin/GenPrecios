'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { parsePrecio, formatearPrecio } = require('../precios.js');

function valor(raw) {
  const resultado = parsePrecio(raw);
  assert.equal(resultado.ok, true, `se esperaba un precio válido para "${raw}"`);
  return resultado.value;
}

test('acepta enteros y decimales simples', () => {
  assert.equal(valor('985'), 985);
  assert.equal(valor('985,00'), 985);
  assert.equal(valor('0,5'), 0.5);
  assert.equal(valor('.5'), 0.5);
  assert.equal(valor('2,50'), 2.5);
});

test('interpreta el punto como separador de miles cuando hay tres dígitos', () => {
  assert.equal(valor('12.500'), 12500);
  assert.equal(valor('1.234.567'), 1234567);
});

test('interpreta el punto como decimal cuando no agrupa miles', () => {
  assert.equal(valor('2.50'), 2.5);
  assert.equal(valor('12.75'), 12.75);
});

test('con ambos separadores, el último define el decimal', () => {
  assert.equal(valor('1.234,56'), 1234.56);
  assert.equal(valor('1.234.567,89'), 1234567.89);
  assert.equal(valor('1,234.56'), 1234.56);
  assert.equal(valor('1,234,567.89'), 1234567.89);
});

test('ignora el símbolo de moneda', () => {
  assert.equal(valor('Bs. 985'), 985);
  assert.equal(valor('Bs.1.234,56'), 1234.56);
  assert.equal(valor('  bss 12.500  '), 12500);
  assert.equal(valor('985 Bs.'), 985);
});

test('rechaza texto que no es un precio', () => {
  for (const raw of ['abc', '12abc', '1.2.3,4.5', '1,2,3', '1.234.56', '-5', 'Bs.']) {
    assert.equal(parsePrecio(raw).ok, false, `"${raw}" debería ser inválido`);
  }
});

test('distingue vacío de inválido', () => {
  assert.deepEqual(parsePrecio(''), { ok: false, reason: 'vacio' });
  assert.deepEqual(parsePrecio('   '), { ok: false, reason: 'vacio' });
  assert.deepEqual(parsePrecio(null), { ok: false, reason: 'vacio' });
  assert.equal(parsePrecio('abc').reason, 'no-numerico');
});

test('formatea con separadores de es-VE', () => {
  assert.equal(formatearPrecio('985'), 'Bs. 985,00');
  assert.equal(formatearPrecio('1.234,56'), 'Bs. 1.234,56');
  assert.equal(formatearPrecio('12.500'), 'Bs. 12.500,00');
  assert.equal(formatearPrecio('1.234.567,89'), 'Bs. 1.234.567,89');
});

test('un precio inválido no se imprime', () => {
  assert.equal(formatearPrecio('abc'), '');
  assert.equal(formatearPrecio('1.2.3,4.5'), '');
  assert.equal(formatearPrecio(''), '');
});

// Regresión del bug original: Bs. 12.500 se imprimía como Bs. 12,50.
test('regresión: los miles no se pierden al formatear', () => {
  assert.equal(formatearPrecio('12.500'), 'Bs. 12.500,00');
  assert.equal(formatearPrecio('1.234,56'), 'Bs. 1.234,56');
});
