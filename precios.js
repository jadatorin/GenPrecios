/**
 * Price parsing and formatting for the shelf-talker generator.
 *
 * Locale: es-VE -> dot is the thousands separator, comma is the decimal one.
 *
 * Heuristic when only one separator appears (no way to be sure otherwise):
 *   "2.50"    -> decimal   (fewer than 3 digits after the dot)
 *   "12.500"  -> thousands (exactly 3 digits after the dot)
 *   "985,00"  -> decimal   (a comma is always decimal in es-VE)
 *   "1,234"   -> decimal   (same reason)
 * Mixed input such as "1.234,56" or "1,234.56" is decided by the LAST separator.
 */
(function (global) {
  'use strict';

  const MONEDA_PREFIJO = /^(?:bss\.?|bs\.?|\$)/i;
  const MONEDA_SUFIJO = /(?:bss\.?|bs\.?|\$)$/i;

  function validarGrupos(parte, miles) {
    if (!miles) return /^\d+$/.test(parte);
    const grupos = parte.split(miles);
    if (grupos.length === 1) return /^\d+$/.test(grupos[0]);
    if (!/^\d{1,3}$/.test(grupos[0])) return false;
    return grupos.slice(1).every((grupo) => /^\d{3}$/.test(grupo));
  }

  /**
   * @param {string} raw
   * @returns {{ ok: true, value: number } | { ok: false, reason: 'vacio'|'no-numerico'|'formato' }}
   */
  function parsePrecio(raw) {
    if (raw === null || raw === undefined) return { ok: false, reason: 'vacio' };

    let s = String(raw).replace(/[\s\u00A0]/g, '');
    s = s.replace(MONEDA_PREFIJO, '').replace(MONEDA_SUFIJO, '');
    if (!s) return { ok: false, reason: 'vacio' };
    if (!/^[\d.,]+$/.test(s)) return { ok: false, reason: 'no-numerico' };

    const ultimaComa = s.lastIndexOf(',');
    const ultimoPunto = s.lastIndexOf('.');

    let decimal = null;
    if (ultimaComa !== -1 && ultimoPunto !== -1) {
      decimal = ultimaComa > ultimoPunto ? ',' : '.';
    } else if (ultimaComa !== -1) {
      decimal = s.split(',').length > 2 ? null : ',';
    } else if (ultimoPunto !== -1) {
      const grupos = s.split('.');
      decimal = grupos.length > 2 || grupos[1].length === 3 ? null : '.';
    }

    let miles = null;
    if (decimal === ',') miles = '.';
    else if (decimal === '.') miles = ',';
    else if (ultimaComa !== -1) miles = ',';
    else if (ultimoPunto !== -1) miles = '.';

    let enteroCrudo;
    let fraccion = '';
    if (decimal) {
      const corte = s.lastIndexOf(decimal);
      enteroCrudo = s.slice(0, corte) || '0';
      fraccion = s.slice(corte + 1);
    } else {
      enteroCrudo = s;
    }

    if (!validarGrupos(enteroCrudo, miles)) return { ok: false, reason: 'formato' };
    if (fraccion && !/^\d+$/.test(fraccion)) return { ok: false, reason: 'formato' };

    const entero = enteroCrudo.replace(/[.,]/g, '');
    const valor = Number(entero + (fraccion ? '.' + fraccion : ''));
    if (!Number.isFinite(valor)) return { ok: false, reason: 'formato' };

    return { ok: true, value: valor };
  }

  /**
   * @param {string} raw
   * @returns {string} formatted price, or '' when the input cannot be parsed
   */
  function formatearPrecio(raw) {
    const resultado = parsePrecio(raw);
    if (!resultado.ok) return '';
    return (
      'Bs. ' +
      resultado.value.toLocaleString('es-VE', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })
    );
  }

  const api = { parsePrecio, formatearPrecio };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else global.Precios = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
