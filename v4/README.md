# English Hub v3 — Colegio Sebastián Elcano

Versión estática del portal English Hub. Está preparada para publicarse directamente en GitHub Pages **sin React, Node.js, Vite, compilación ni GitHub Actions**.

## Publicar en GitHub Pages

1. En el repositorio `CSE-Activities`, abre la carpeta `v3`.
2. Sube y reemplaza los archivos de esta carpeta manteniendo su estructura.
3. Comprueba que `v3/index.html` y `v3/data/menu.json` estén publicados.
4. Abre `https://lizardoflores.github.io/CSE-Activities/v3/`.

GitHub Pages debe estar configurado para publicar desde la rama y carpeta que ya utiliza el repositorio (habitualmente `main` / `/(root)`). No cambies esa configuración si la versión original ya funciona.

## Estructura

```text
v3/
├── index.html
├── styles.css
├── app.js
├── logo.png
├── README.md
└── data/
    ├── menu.json
    ├── 6th.json
    ├── 7th.json
    ├── 8th.json
    ├── 9th.json
    ├── 10th.json
    ├── 11th.json
    ├── 12th.json
    ├── listening-practice.json
    └── tenses.json
```

## Editar contenidos

- **Agregar o quitar cursos del menú:** editar `data/menu.json`.
- **Editar recursos de un curso:** editar el archivo JSON que indica la propiedad `file` en `menu.json`.
- **Agregar unidades:** añadir elementos a `units` en el JSON del curso.
- **Agregar recursos:** añadir objetos a `items` dentro de la sección correspondiente.
- **Tipos usados:** `exercise`, `game`, `video`, `summary`, `link`, `reference`, `pdf`, `image` y `note`.
- Los elementos `note` pueden contener `title` y `lines`. El resto utiliza normalmente `title` y `url`.

Conservar la sintaxis JSON: comillas dobles, comas entre propiedades y sin coma final.

## Diseño y funcionamiento

- `styles.css`: colores, tipografía, tarjetas, distribución y responsive.
- `app.js`: navegación, búsqueda, filtros, favoritos y actividades completadas.
- Los favoritos y el progreso se guardan en el almacenamiento local del navegador.
- La búsqueda se abre con el botón superior o con `Ctrl + K` / `Cmd + K`.
- La navegación entre cursos y unidades usa el hash de la URL.

## Dependencias externas

La interfaz no requiere paquetes ni instalación. Lucide Icons y la fuente IBM Plex Sans se cargan desde CDN. Si esos servicios externos no están disponibles, el contenido y la navegación siguen funcionando; algunos iconos o fuentes pueden no mostrarse con su estilo preferido.

## Prueba local

Para probarlo localmente, abrir un servidor estático en esta carpeta. Por ejemplo, con Python:

```bash
python -m http.server 8000
```

Luego abrir `http://localhost:8000`. No se recomienda abrir `index.html` mediante `file://`, porque los navegadores bloquean la lectura de archivos JSON con `fetch`.


## Ajustes de legibilidad y buscador

- Tipografía IBM Plex Sans aplicada a toda la interfaz, con alternativas locales.
- Tamaños mínimos de texto ajustados para mejorar lectura en escritorio y móvil.
- Los elementos con atributo `hidden` permanecen ocultos incluso cuando tienen estilos de visualización propios.
- El buscador solo se abre al pulsar el botón o usar `Ctrl + K` / `Cmd + K`; se cierra con Escape o al pulsar fuera del cuadro.
