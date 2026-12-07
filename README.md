# ECLIPSE

Web del evento hardcore de Minecraft Java ECLIPSE. Es una página estática: no necesita compilar nada.

```
index.html          Estructura de la página
css/style.css       Estilos
js/config.js        Configuración (fecha de inicio, endpoint, jugadores vivos)
js/main.js          Animaciones, semanas, contadores y formulario
assets/             Logo y favicon
apps-script/        Script de Google para recibir las inscripciones
```

## Poner la web en marcha

Todo se controla desde `js/config.js`:

| Ajuste | Para qué sirve |
| --- | --- |
| `startDate` | Fecha de inicio, por ejemplo `"2027-01-10T18:00:00+01:00"`. Con ella la web calcula el día, la semana actual y qué semanas se desbloquean solas. |
| `totalDays` | Duración del evento (35 por defecto). |
| `endpoint` | URL del script de Google que recibe las inscripciones. Ver `apps-script/README.md`. |
| `alive`, `total` | Jugadores vivos y totales, si no usas la hoja `Estado`. |

## Probar sin esperar al evento

En tu ordenador (`localhost`) puedes añadir parámetros a la dirección:

- `?semana=3` simula que estamos en la semana 3.
- `?dia=12` simula el día 12.
- `?demo` rellena el contador de solicitudes y los jugadores vivos con datos de ejemplo, y el formulario se envía en local sin guardar nada.

En la web pública estos parámetros no hacen nada, salvo que pongas `allowPreview: true` en `config.js`.

## Ver la web en tu ordenador

```
python3 -m http.server 8000
```

Y abre `http://localhost:8000`.

## Nota sobre secretos

Este repositorio es público: todo lo que subas aquí, incluido el contenido de semanas futuras, puede leerlo cualquiera. El bloqueo de semanas es visual. No guardes aquí nombres de jefes, objetos ni sorpresas hasta el momento de publicarlos.
