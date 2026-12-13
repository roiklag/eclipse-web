# Progreso del rediseño de ECLIPSE (rama rediseno-wip)

Rama `main` = web publicada (no tocar hasta aprobar el diseño).

## Hecho (20%)
- Pantalla de carga con eclipse que se aparta, una vez por sesión.
- Portada: eclipse en canvas (corona, rayos, partículas, anillo de diamante), titular letra a letra, parallax de estrellas.
- Cabecera que se oculta al bajar, menú móvil a pantalla completa, barra de progreso.
- Cinta animada que acelera con el scroll.
- Tarjetas "El evento" con trazos animados, inclinación 3D, foco de luz y ventana de detalle que sale desde la tarjeta.
- Semanas: sección fija con disco que cambia de fase según el scroll; semanas futuras bloqueadas.

## Pendiente (80%)
- [ ] Estado: odómetros, anillo del día, puntos que crecen con el cursor (revisar en capturas).
- [ ] FAQ con acordeón (revisar).
- [ ] Formulario por pasos: validación por paso, ficha en directo, éxito animado (probar envío demo y errores).
- [ ] Pie: palabra que se ilumina bajo el cursor (revisar).
- [ ] Pulir: cursor sobre texto, tamaño del texto de las tarjetas en móvil, contraste.
- [ ] Probar en móvil (390 px): sin scroll horizontal, menú, semanas.
- [ ] Rendimiento: comprobar que no hay caídas de fotogramas al hacer scroll.
- [ ] Lenis (scroll suave) opcional, si cuadra con el scroll de las semanas.

## Comprobaciones
- Sin errores de consola en escritorio (1440 px).
- Modo demo: `?semana=3&demo` en localhost.
