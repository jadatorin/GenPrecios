'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  CLAVE,
  POR_HOJA,
  MAX_FILAS,
  contarPaginas,
  recortarVacias,
  serializar,
  deserializar,
} = require('../datos.js');

function fila(nombre, precio) {
  return { nombre: nombre || '', precio: precio || '' };
}

test('cada hoja lleva 12 etiquetas', () => {
  assert.equal(POR_HOJA, 12);
});

test('siempre hay al menos una hoja', () => {
  assert.equal(contarPaginas(0, POR_HOJA), 1);
  assert.equal(contarPaginas(1, POR_HOJA), 1);
  assert.equal(contarPaginas(12, POR_HOJA), 1);
});

test('agrega una hoja por cada 12 filas', () => {
  assert.equal(contarPaginas(13, POR_HOJA), 2);
  assert.equal(contarPaginas(24, POR_HOJA), 2);
  assert.equal(contarPaginas(25, POR_HOJA), 3);
  assert.equal(contarPaginas(48, POR_HOJA), 4);
});

test('recorta solo las filas vacías del final', () => {
  const filas = [fila('ARROZ', '985'), fila('', ''), fila('CAFÉ', '12.500')];
  assert.deepEqual(recortarVacias(filas, 12), filas);
});

test('respeta el mínimo de filas', () => {
  assert.equal(recortarVacias([], 12).length, 0);
  assert.equal(recortarVacias(Array.from({ length: 36 }, () => fila('', '')), 12).length, 12);
});

test('conserva huecos intermedios', () => {
  const filas = [fila('A', '1'), fila('', ''), fila('C', '3')];
  assert.deepEqual(recortarVacias(filas, 0).length, 3);
});

test('serializa y deserializa sin perder datos', () => {
  const original = [fila('ARROZ PRIMOR 1 KG', '1.234,56'), fila('CAFÉ', '985')];
  const copia = deserializar(serializar(original));
  assert.deepEqual(copia, original);
});

test('el guardado conserva la clave estable', () => {
  const guardado = JSON.parse(serializar([fila('X', '1')]));
  assert.equal(guardado.version, 1);
  assert.equal(CLAVE, 'habladores.v1');
});

test('rechaza guardados corruptos o ajenos', () => {
  assert.equal(deserializar(''), null);
  assert.equal(deserializar(null), null);
  assert.equal(deserializar('no es json'), null);
  assert.equal(deserializar('{"version":1}'), null);
  assert.equal(deserializar('{"productos":"nada"}'), null);
});

test('sanea entradas de guardado incompletas', () => {
  const copia = deserializar('{"version":1,"productos":[null,{"nombre":"A"},"x",{"precio":2}]}');
  assert.deepEqual(copia, [
    { nombre: 'A', precio: '' },
    { nombre: '', precio: '' },
  ]);
});

test('limita un guardado absurdo', () => {
  const enorme = JSON.stringify({
    version: 1,
    productos: Array.from({ length: MAX_FILAS + 50 }, () => ({ nombre: 'X', precio: '1' })),
  });
  assert.equal(deserializar(enorme).length, MAX_FILAS);
});
