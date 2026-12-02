# Charla con David

Sitio web de Charla con David (clases de español en Toronto y online).
Publicado en Netlify: https://charlacondavid.netlify.app

## Estructura

```
index.html            Contenido de la página (textos, secciones, precios, FAQ)
assets/css/styles.css Colores, tipografías y diseño
assets/js/main.js     Menú móvil, calendario de reservas y envío del formulario
assets/img/           Logo y foto
```

## Cambios habituales

- **Textos, precios o preguntas frecuentes:** `index.html`.
- **Colores de marca:** variables al inicio de `assets/css/styles.css` (`--blue` es el azul del logo, `#0034D3`).
- **Paleta de tarjetas:** `--pink`, `--red`, `--mustard`, `--teal`, `--lavender` en las mismas variables.
- **Doodles (personajes de línea):** definidos una vez al inicio de `index.html` (`<symbol id="ch-…">`) y reutilizados con `<use href="#ch-…">`. Sus colores se cambian con `--head` y `--line` en el CSS.
- **Horarios disponibles:** `SCHEDULE` al inicio de `assets/js/main.js`.
- **Email que recibe las reservas:** `TUTOR_EMAIL` en `assets/js/main.js` (se envía con formsubmit.co).

## Publicar cambios

Netlify está conectado a este repositorio: cada `git push` a `main` publica la web automáticamente en uno o dos minutos.

```bash
git add -A
git commit -m "Describe el cambio"
git push
```
