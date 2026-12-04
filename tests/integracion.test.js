'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

// jsdom is optional: without it the integration suite is skipped instead of failing.
// Install it with `npm install --no-save jsdom` to run these tests.
let JSDOM = null;
try {
  ({ JSDOM } = require('jsdom'));
} catch (error) {
  JSDOM = null;
}

const raiz = path.join(__dirname, '..');
const htmlOriginal = fs.readFileSync(path.join(raiz, 'generador_habladores.html'), 'utf8');
const preciosFuente = fs.readFileSync(path.join(raiz, 'precios.js'), 'utf8');
const datosFuente = fs.readFileSync(path.join(raiz, 'datos.js'), 'utf8');

const omitir = !JSDOM && 'jsdom no está instalado';

function htmlConModulos() {
  return htmlOriginal
    .replace('<script src="precios.js"></script>', `<script>${preciosFuente}</script>`)
    .replace('<script src="datos.js"></script>', `<script>${datosFuente}</script>`);
}

function abrir(antesDeScripts) {
  const dom = new JSDOM(htmlConModulos(), {
    url: 'http://localhost/',
    runScripts: 'dangerously',
    beforeParse(window) {
      window.print = () => { window.__impreso = true; };
      window.confirm = () => true;
      if (antesDeScripts) antesDeScripts(window);
    },
  });
  return dom;
}

function escribir(dom, i, producto, precio) {
  const doc = dom.window.document;
  const inputProducto = doc.getElementById(`prod-${i}`);
  const inputPrecio = doc.getElementById(`prec-${i}`);
  if (!inputProducto || !inputPrecio) throw new Error(`no existe la fila ${i}`);
  if (producto !== null) {
    inputProducto.value = producto;
    inputProducto.dispatchEvent(new dom.window.Event('input'));
  }
  if (precio !== null) {
    inputPrecio.value = precio;
    inputPrecio.dispatchEvent(new dom.window.Event('input'));
  }
}

function hojas(doc) {
  return Array.from(doc.querySelectorAll('.hoja-carta'));
}

test('arranca con 12 filas y sin hojas visibles', { skip: omitir }, () => {
  const dom = abrir();
  const doc = dom.window.document;

  assert.equal(doc.querySelectorAll('.fila-input').length, 12);
  assert.equal(hojas(doc).length, 1);
  assert.ok(hojas(doc)[0].classList.contains('oculta'));
  assert.notEqual(doc.getElementById('aviso-vacio').style.display, 'none');

  dom.window.close();
});

test('13 productos generan dos hojas con salto solo en la primera', { skip: omitir }, () => {
  const dom = abrir();
  const doc = dom.window.document;

  for (let i = 0; i < 12; i++) escribir(dom, i, `PRODUCTO ${i + 1}`, '985');
  doc.querySelector('.btn-agregar').click();
  escribir(dom, 12, 'PRODUCTO 13', '985');

  const paginas = hojas(doc);
  assert.equal(paginas.length, 2);
  assert.ok(!paginas[0].classList.contains('oculta'));
  assert.ok(!paginas[1].classList.contains('oculta'));
  assert.ok(paginas[0].classList.contains('salto'));
  assert.ok(!paginas[1].classList.contains('salto'));
  assert.equal(paginas[0].querySelectorAll('.etiqueta:not(.oculta)').length, 12);
  assert.equal(paginas[1].querySelectorAll('.etiqueta:not(.oculta)').length, 1);

  dom.window.close();
});

test('la etiqueta muestra el precio ya formateado', { skip: omitir }, () => {
  const dom = abrir();
  const doc = dom.window.document;

  escribir(dom, 0, 'ARROZ PRIMOR 1 KG', '12.500');
  escribir(dom, 1, 'CAFÉ', '1.234,56');

  assert.equal(doc.getElementById('v-prec-0').textContent, 'Bs. 12.500,00');
  assert.equal(doc.getElementById('v-prec-1').textContent, 'Bs. 1.234,56');
  assert.equal(doc.getElementById('v-prod-0').textContent, 'ARROZ PRIMOR 1 KG');

  dom.window.close();
});

test('un precio inválido marca el campo y no imprime número', { skip: omitir }, () => {
  const dom = abrir();
  const doc = dom.window.document;

  escribir(dom, 0, 'ARROZ', 'abc');
  const input = doc.getElementById('prec-0');

  assert.ok(input.classList.contains('invalido'));
  assert.equal(input.getAttribute('aria-invalid'), 'true');
  assert.equal(doc.getElementById('v-prec-0').textContent, '');

  escribir(dom, 0, null, '985');
  assert.ok(!input.classList.contains('invalido'));
  assert.equal(doc.getElementById('v-prec-0').textContent, 'Bs. 985,00');

  dom.window.close();
});

test('una hoja que se queda sin datos se oculta y no deja salto', { skip: omitir }, () => {
  const dom = abrir();
  const doc = dom.window.document;

  for (let i = 0; i < 12; i++) escribir(dom, i, `P${i + 1}`, '1');
  doc.querySelector('.btn-agregar').click();
  escribir(dom, 12, 'P13', '1');

  const paginas = hojas(doc);
  assert.ok(!paginas[1].classList.contains('oculta'));
  assert.ok(paginas[0].classList.contains('salto'));

  escribir(dom, 12, '', '');

  assert.ok(paginas[1].classList.contains('oculta'));
  assert.ok(!paginas[0].classList.contains('salto'));

  dom.window.close();
});

test('guarda en localStorage y restaura al reabrir', { skip: omitir }, async () => {
  const dom = abrir();
  escribir(dom, 0, 'ARROZ', '12.500');
  escribir(dom, 1, 'CAFÉ', '985');

  await new Promise((resolver) => setTimeout(resolver, 450));
  const crudo = dom.window.localStorage.getItem('habladores.v1');
  assert.ok(crudo, 'debería haber guardado algo');

  const guardado = JSON.parse(crudo);
  assert.equal(guardado.productos.length, 12);
  assert.deepEqual(guardado.productos[0], { nombre: 'ARROZ', precio: '12.500' });
  dom.window.close();

  const dom2 = abrir((window) => window.localStorage.setItem('habladores.v1', crudo));
  const doc2 = dom2.window.document;

  assert.equal(doc2.getElementById('prod-0').value, 'ARROZ');
  assert.equal(doc2.getElementById('prod-1').value, 'CAFÉ');
  assert.equal(doc2.getElementById('v-prec-0').textContent, 'Bs. 12.500,00');

  dom2.window.close();
});

test('limpiar todo vuelve al estado vacío', { skip: omitir }, () => {
  const dom = abrir();
  const doc = dom.window.document;

  escribir(dom, 0, 'ARROZ', '985');
  doc.querySelector('.btn-limpiar').click();

  assert.equal(doc.getElementById('prod-0').value, '');
  assert.equal(doc.getElementById('prec-0').value, '');
  assert.notEqual(doc.getElementById('aviso-vacio').style.display, 'none');

  dom.window.close();
});
