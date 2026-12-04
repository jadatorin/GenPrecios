/**
 * Sheet pagination and local persistence helpers for the shelf-talker generator.
 *
 * Kept free of DOM access so it can be unit tested with Node.
 */
(function (global) {
  'use strict';

  const CLAVE = 'habladores.v1';
  const POR_HOJA = 12;
  const MAX_FILAS = 1200; // hard guard against a corrupted storage entry

  /** Number of sheets needed for `total` rows, never less than one. */
  function contarPaginas(total, porHoja) {
    return Math.max(1, Math.ceil(total / porHoja));
  }

  function esVacia(fila) {
    if (!fila) return true;
    return String(fila.nombre || '').trim() === '' && String(fila.precio || '').trim() === '';
  }

  /** Drops trailing empty rows, keeping at least `minimo` rows. */
  function recortarVacias(filas, minimo) {
    const copia = filas.slice();
    while (copia.length > minimo && esVacia(copia[copia.length - 1])) copia.pop();
    return copia;
  }

  function serializar(filas) {
    return JSON.stringify({
      version: 1,
      productos: filas.map((fila) => ({
        nombre: String(fila.nombre || ''),
        precio: String(fila.precio || ''),
      })),
    });
  }

  /**
   * @returns {Array<{nombre: string, precio: string}> | null} null when the text is not a usable save
   */
  function deserializar(texto) {
    if (typeof texto !== 'string' || texto.trim() === '') return null;

    let datos;
    try {
      datos = JSON.parse(texto);
    } catch (error) {
      return null;
    }

    if (!datos || !Array.isArray(datos.productos)) return null;

    const productos = [];
    for (const item of datos.productos) {
      if (!item || typeof item !== 'object') continue;
      productos.push({
        nombre: typeof item.nombre === 'string' ? item.nombre : '',
        precio: typeof item.precio === 'string' ? item.precio : '',
      });
      if (productos.length === MAX_FILAS) break;
    }
    return productos;
  }

  const api = { CLAVE, POR_HOJA, MAX_FILAS, contarPaginas, recortarVacias, serializar, deserializar };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else global.Datos = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
