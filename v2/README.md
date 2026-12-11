# English Activities — Colegio Sebastián Elcano

Sitio estático en HTML, CSS y JavaScript, sin frameworks ni compilación.

## Estructura

- `index.html`: estructura general y carga de recursos.
- `styles.css`: variables de marca, componentes y reglas responsive.
- `app.js`: navegación, carga de datos, búsqueda, filtros y renderizado.
- `logo.png`: identidad institucional.
- `data/menu.json`: configuración del sitio y menú de cursos.
- `data/*.json`: contenidos por curso o área.

## Puesta en marcha

Abrir `index.html` directamente o publicar la carpeta completa en un hosting estático. Para que la carga de JSON funcione de forma fiable, se recomienda un servidor web (por ejemplo, GitHub Pages, Netlify o el hosting institucional).

## Edición de contenidos

1. Para agregar o quitar un curso, editar `data/menu.json`. Cada entrada requiere `slug`, `label`, `levelGroup` y `file`; `cefr` y `highlighted` son opcionales.
2. Para modificar un curso, editar el archivo indicado en `file`.
3. Los cursos organizados por unidades usan `units`; cada unidad contiene `slug`, `shortTitle` y `sections`.
4. Las áreas sin unidades usan `sections` directamente en el objeto del curso.
5. Cada sección puede tener `heading` e `items`. Los tipos admitidos son `exercise`, `game`, `video`, `summary`, `link` y `note`.
6. Los recursos normales usan `title` y `url`. Las notas usan `title` y `lines`. Los videos deben incluir una URL de YouTube válida.
7. Mantener JSON válido: comillas dobles, comas entre propiedades y sin coma después del último elemento.

## Personalización visual

Los colores principales están definidos al inicio de `styles.css` en `:root`. Las reglas responsive están agrupadas al final del archivo, con puntos de quiebre de 900 px y 600 px.

## Mantenimiento recomendado

- Cambiar contenidos en JSON; no tocar `app.js` para actualizaciones de recursos habituales.
- Validar los JSON antes de publicar.
- Probar navegación, búsqueda, filtros, videos y enlaces externos después de cada actualización.
- Revisar escritorio, tablet y móvil.
- Mantener los `slug` y rutas de archivo consistentes: los enlaces internos dependen de ellos.

## Alcance de esta actualización

Se mejoró la adaptación a móviles y tablets, la jerarquía visual, los espacios, las tarjetas, la navegación táctil por unidades, el foco de teclado y el acceso directo al contenido. Se retiró la referencia a `data/offline-bundle.js`, archivo que no estaba incluido en el proyecto. Los contenidos JSON originales se conservaron.

La edición sigue realizándose mediante archivos JSON; no se incorporó un panel administrativo, con el fin de mantener el proyecto ligero, portable y sencillo de alojar.
