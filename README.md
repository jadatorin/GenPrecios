# GenPrecios — Generador de Habladores

Herramienta web estática para armar e imprimir habladores de precio (shelf talkers) de la
Cooperativa 5 de Julio R.L.

Se abre directamente en el navegador: no necesita servidor ni build.

**Versión en línea:** https://jadatorin.github.io/GenPrecios/

## Uso

1. Abrir `generador_habladores.html` en el navegador (doble clic alcanza).
2. Cargar producto y precio en cada fila. Los precios se interpretan con formato es-VE
   (`1.234,56`), aceptando también `2.50`, `12.500` o `985,00`.
3. Pegar filas desde Excel con el botón **Pegar filas de Excel** (producto y precio por línea).
4. **Agregar 12 filas** suma una hoja más (12 etiquetas por hoja).
5. **Imprimir / Guardar PDF** usa la impresión del navegador; **Limpiar todo** borra la grilla.

Cada hoja es tamaño carta horizontal con 12 etiquetas de 6,7 cm × 6,7 cm, con el logo de la
cooperativa en el encabezado. Los datos se guardan automáticamente en `localStorage` del
navegador, así que al reabrir la página la grilla se restaura.

## Estructura

| Archivo | Rol |
| --- | --- |
| `generador_habladores.html` | Interfaz, estilos de impresión y lógica de la página. |
| `precios.js` | Parseo y formateo de precios es-VE (sin DOM, testeable). |
| `datos.js` | Paginación de hojas y serialización del guardado local (sin DOM, testeable). |
| `logo.png` | Logo impreso en cada etiqueta. |
| `tests/` | Tests unitarios y de integración. |

## Tests

Requiere Node.js 18 o superior.

```bash
node --test "tests/*.test.js"
```

Los tests de integración que renderizan el HTML usan `jsdom`. Si no está instalado, esos
casos se marcan como omitidos (`# jsdom no está instalado`) y el resto corre igual:

```bash
npm install --no-save jsdom
node --test "tests/*.test.js"
```
