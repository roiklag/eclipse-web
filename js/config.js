/* ECLIPSE — configuración de la web
   Este es el único archivo que necesitas tocar para poner la web "en marcha". */
window.ECLIPSE_CONFIG = {
  // Fecha y hora de inicio del evento (con zona horaria). Ejemplo: "2027-01-10T18:00:00+01:00"
  // Mientras sea null, la web muestra "fecha por anunciar" y todas las semanas siguen bloqueadas.
  startDate: null,

  // Duración del evento en días.
  totalDays: 35,

  // Año del evento mientras no haya fecha exacta.
  year: 2027,

  // URL de la aplicación web de Google Apps Script que recibe las inscripciones (ver apps-script/README.md).
  // Mientras esté vacío, el formulario se muestra pero no se puede enviar.
  endpoint: "",

  // Jugadores vivos y totales. Si usas el endpoint, se leen de la hoja "Estado" y esto se ignora.
  // Si no lo usas, puedes escribirlos aquí a mano. Ejemplo: alive: 87, total: 142
  alive: null,
  total: null,

  // Número de puntos que se dibujan en "Jugadores vivos" antes de saber cuántos hay en total.
  placeholderDots: 150,

  // Permite probar la web con ?semana=3 o ?dia=12 y ?demo en la dirección.
  // En tu ordenador (localhost) siempre funciona. En la web pública déjalo en false.
  allowPreview: false
};
