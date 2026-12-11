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
- **Colores de marca:** variables al inicio de `assets/css/styles.css`: `--navy` (azul marino `#13284A`), `--white` (`#FFFFFF`) y `--sun` (amarillo sol `#FFC61A`, solo para acentos). El logo es un PNG azul; la web lo pinta con la paleta mediante un filtro SVG (`tint-navy` / `tint-white` en `index.html`).
- **Personaje (mascota):** un globo de diálogo amarillo con cascos, en 3D. Cada pose es una imagen en `assets/img/mascot/` (`mascot-front`, `mascot-hi`, `mascot-wave`, `mascot-point`, `mascot-turn`, en WebP con fondo transparente) y se coloca con `<img class="ch" …>`.
- **Horarios disponibles:** `SCHEDULE` al inicio de `assets/js/main.js`.
- **Email que recibe las reservas:** `TUTOR_EMAIL` en `assets/js/main.js` (se envía con formsubmit.co).

## Publicar cambios

Netlify está conectado a este repositorio: cada `git push` a `main` publica la web automáticamente en uno o dos minutos.

```bash
git add -A
git commit -m "Describe el cambio"
git push
```
