# English Hub · Colegio Sebastián Elcano

Portal de recursos de inglés reconstruido con React + Vite. Proyecto estático preparado para GitHub Pages.

## Requisitos
- Node.js 20 o superior
- npm

## Desarrollo local
```bash
npm install
npm run dev
```

## Compilar y previsualizar
```bash
npm run build
npm run preview
```
La versión lista para publicar se genera en `dist/`.

## Publicación en GitHub Pages
1. Crear un repositorio en GitHub y subir el contenido de esta carpeta.
2. En GitHub, abrir **Settings → Pages**.
3. En **Build and deployment**, seleccionar **GitHub Actions** como source.
4. Subir los cambios a la rama `main`. El workflow `.github/workflows/deploy.yml` instalará dependencias, compilará y publicará el sitio automáticamente.
5. La dirección será `https://USUARIO.github.io/NOMBRE-DEL-REPOSITORIO/`.

El workflow configura automáticamente `VITE_BASE_PATH` con el nombre del repositorio. No publicar manualmente la carpeta raíz: GitHub Actions publica `dist/`.

## Organización del proyecto
```text
src/
  App.jsx              # Interfaz, navegación y componentes
  data.js              # Lectura y validación de datos
  index.css            # Sistema visual y responsive
  main.jsx             # Punto de entrada React
  data/                # JSON originales por curso
public/
  logo.png             # Logo institucional
.github/workflows/
  deploy.yml           # Despliegue automático
```

## Editar contenidos sin programar
Los recursos están separados de la interfaz y se mantienen en `src/data/`.

- `menu.json`: nombres, orden, niveles y archivos asociados a las colecciones.
- `6th.json` a `12th.json`: contenidos organizados por unidades y secciones.
- `listening-practice.json`: práctica de listening por nivel.
- `tenses.json`: referencias de tiempos verbales.

Para agregar una actividad, incorporar un objeto dentro del arreglo `items` de la sección correspondiente. Ejemplo:
```json
{
  "type": "exercise",
  "title": "Present Simple · Practice",
  "url": "https://example.com/activity"
}
```
Tipos que se reconocen visualmente: `exercise`, `game`, `video`, `summary`, `link`, `reference`, `pdf` e `image`. Los campos adicionales originales (por ejemplo `lines`, `keywords` y `structure`) se conservan y se muestran cuando corresponde.

Para agregar un curso, crear un JSON dentro de `src/data/` y agregar su entrada en `menu.json`. La importación de datos se realiza automáticamente durante la compilación.

## Funciones incluidas
- Diseño responsive con navegación lateral y menú móvil.
- Navegación por colecciones y unidades, usando hash en la URL.
- Búsqueda global aproximada (Fuse.js) y acceso rápido `Ctrl/Cmd + K`.
- Filtros por tipo de recurso.
- Marcadores y seguimiento de recursos completados, guardados localmente en el navegador.
- Notas desplegables y enlaces externos seguros.
- Animaciones sutiles con Framer Motion y componentes de diálogo/tooltip accesibles de Radix UI.
- Validación de estructura de datos con Zod.

## Consideraciones
- Los marcadores y el progreso se guardan en el navegador de cada dispositivo; no se sincronizan entre usuarios ni equipos.
- El proyecto no incluye autenticación, edición desde el navegador ni backend.
- Los archivos multimedia referenciados por rutas relativas (por ejemplo `assets/...`) deben estar presentes en la carpeta pública con la misma estructura si se desea mostrarlos desde GitHub Pages.
- El contenido de los JSON se trasladó sin reescribirlo. El menú visible respeta los cursos que estaban declarados en el `menu.json` original.
