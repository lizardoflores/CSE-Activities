# Portal de Inglés · Colegio Sebastián Elcano de San Bernardo

Plataforma web estática, rápida y 100% libre de dependencias externas de CMS, diseñada para ser editada fácilmente modificando archivos `.json` sin necesidad de editar HTML ni CSS.

## Estructura de carpetas

- `index.html`: Estructura principal del portal.
- `styles.css`: Estilos institucionales (Azul Marino, Verde Esmeralda y Dorado).
- `app.js`: Motor de navegación, filtros por tipo de recurso y buscador global.
- `logo.png`: Insignia oficial del Colegio Sebastián Elcano.
- `data/menu.json`: Configuración general del portal, texto de bienvenida de portada y botones del menú superior.
- `data/6th.json` … `data/12th.json`: Unidades y actividades de cada nivel (6° Básico a IV° Medio).
- `data/listening-practice.json`: Actividades transversales de comprensión auditiva (A1 a B2).

## Cómo editar el portal (sin tocar HTML)

### 1. Editar la bienvenida o agregar un nuevo botón al menú (`data/menu.json`)
Abra `data/menu.json` con cualquier editor de texto (Bloc de notas, VS Code, etc.):
- En `"home"` -> `"welcomeParagraphs"`, puede editar los párrafos de bienvenida de la página principal.
- En `"menu"`, cada bloque representa una pestaña del menú superior y una tarjeta en el inicio. Para agregar una nueva sección (por ejemplo, *Irregular Verbs*), agregue un objeto al arreglo `"menu"` apuntando a `"file": "data/irregular-verbs.json"` y cree ese archivo en `data/`.

### 2. Agregar o editar actividades en un curso (`data/6th.json`, `data/9th.json`, etc.)
Cada archivo de curso contiene un arreglo `"units"`. Dentro de cada unidad hay `"sections"` (temas gramaticales o de vocabulario) y dentro de cada tema un arreglo `"items"`:

```json
{
  "heading": "Present Simple",
  "items": [
    {
      "type": "video",
      "title": "Explicación Present Simple",
      "url": "https://www.youtube.com/watch?v=CODIGO_VIDEO"
    },
    {
      "type": "exercise",
      "title": "Present Simple - Exercise 1",
      "url": "https://test-english.com/..."
    },
    {
      "type": "game",
      "title": "Present Simple - Wordwall",
      "url": "https://wordwall.net/..."
    }
  ]
}
```

Tipos de recurso disponibles en `"type"`:
- `"video"`: Inserta automáticamente el reproductor de YouTube y su enlace directo.
- `"exercise"`: Tarjeta con etiqueta verde **Ejercicios**.
- `"game"`: Tarjeta con etiqueta dorada **Juegos**.
- `"summary"`: Tarjeta con etiqueta celeste **Guías / Resumen**.
- `"link"`: Tarjeta con etiqueta **Recursos**.
