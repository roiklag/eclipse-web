# Inscripciones de ECLIPSE con Google Sheets

La web está en GitHub Pages y no tiene servidor propio. Para recibir solicitudes y contarlas se usa una hoja de cálculo de Google con un pequeño script. Es gratis y no necesitas nada más que tu cuenta de Google.

## Pasos (unos 5 minutos)

1. Crea una hoja de cálculo nueva en Google Sheets. Ponle de nombre "ECLIPSE inscripciones".
2. Abre **Extensiones → Apps Script**.
3. Borra lo que haya y pega el contenido de `Code.gs`. Guarda.
4. En la barra superior elige la función `preparar` y pulsa **Ejecutar**. Google te pedirá permisos la primera vez. Acéptalos. Esto crea las hojas `Solicitudes` y `Estado`.
5. Pulsa **Implementar → Nueva implementación**.
   - Tipo: **Aplicación web**.
   - Ejecutar como: **Yo**.
   - Quién tiene acceso: **Cualquier usuario**.
6. Copia la URL que termina en `/exec`.
7. Pégala en `js/config.js`, en `endpoint: ""`, y sube el cambio a GitHub.

Si cambias `Code.gs` más adelante, tienes que hacer **Implementar → Administrar implementaciones → Editar → Nueva versión** para que los cambios se apliquen. La URL no cambia.

## Qué hace

- **Solicitudes:** cada envío del formulario añade una fila en la hoja `Solicitudes` con el estado `Pendiente`. Puedes cambiar ese texto a mano (por ejemplo `Aceptado`).
- **Contador público:** la web muestra cuántas filas hay. Solo se publica el número, nunca datos personales.
- **Jugadores vivos:** escribe los números en la hoja `Estado` (celda `B1` vivos, `B2` totales). La web los lee sola cada minuto. Más adelante un plugin del servidor podría rellenarlos automáticamente.
- **Duplicados:** no se aceptan dos solicitudes con el mismo nombre de Minecraft.
- **Bots:** el formulario lleva un campo oculto que solo rellenan los bots. Si lo rellenan, la solicitud se descarta.

## Importante

- Los datos de las solicitudes (Discord, edad, motivo…) quedan solo en tu hoja de Google, que es privada. No compartas la hoja con enlace público.
- Si aceptas a menores de edad, revisa lo que exige la ley de protección de datos de tu país (en España, por ejemplo, el consentimiento de los padres hasta los 14 años).
