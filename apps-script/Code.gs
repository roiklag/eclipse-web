/**
 * ECLIPSE — recepción de inscripciones
 *
 * Se pega en Google Apps Script (Extensiones > Apps Script) dentro de una hoja de cálculo de Google.
 * Pasos completos en apps-script/README.md
 *
 * - doPost: guarda una solicitud nueva en la hoja "Solicitudes".
 * - doGet?action=stats: devuelve cuántas solicitudes hay y los jugadores vivos/totales
 *   (esos dos valores se escriben a mano, o con un plugin, en la hoja "Estado").
 *   Nunca devuelve datos personales.
 */

const HOJA_SOLICITUDES = 'Solicitudes';
const HOJA_ESTADO = 'Estado';
const CABECERAS = [
  'Fecha', 'Minecraft', 'Discord', 'Edad', 'País/zona horaria', 'Experiencia hardcore',
  'Horas por semana', 'Equipo', 'Compañeros', 'Motivo', 'Estado'
];

/** Ejecuta esta función una vez a mano para crear las hojas. */
function preparar() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  let sol = ss.getSheetByName(HOJA_SOLICITUDES);
  if (!sol) sol = ss.insertSheet(HOJA_SOLICITUDES);
  if (sol.getLastRow() === 0) {
    sol.appendRow(CABECERAS);
    sol.setFrozenRows(1);
    sol.getRange(1, 1, 1, CABECERAS.length).setFontWeight('bold');
  }

  let est = ss.getSheetByName(HOJA_ESTADO);
  if (!est) est = ss.insertSheet(HOJA_ESTADO);
  if (est.getLastRow() === 0) {
    est.getRange('A1:B2').setValues([['Jugadores vivos', ''], ['Jugadores totales', '']]);
    est.getRange('A1:A2').setFontWeight('bold');
    est.getRange('D1').setValue('Escribe aquí los números cuando empiece el evento. La web los muestra sola.');
  }
}

function doGet(e) {
  const accion = (e && e.parameter && e.parameter.action) || 'stats';
  if (accion !== 'stats') return json_({ ok: false, error: 'Acción no válida.' });

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sol = ss.getSheetByName(HOJA_SOLICITUDES);
  const est = ss.getSheetByName(HOJA_ESTADO);

  const solicitudes = sol ? Math.max(0, sol.getLastRow() - 1) : 0;
  const vivos = est ? est.getRange('B1').getValue() : '';
  const totales = est ? est.getRange('B2').getValue() : '';

  return json_({
    ok: true,
    applications: solicitudes,
    alive: vivos === '' ? null : Number(vivos),
    total: totales === '' ? null : Number(totales)
  });
}

function doPost(e) {
  let d;
  try {
    d = JSON.parse(e.postData.contents);
  } catch (err) {
    return json_({ ok: false, error: 'Datos no válidos.' });
  }

  // Campo trampa: si un bot lo rellena, fingimos éxito sin guardar nada.
  if (d.website) return json_({ ok: true });

  const error = validar_(d);
  if (error) return json_({ ok: false, error: error });

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sol = ss.getSheetByName(HOJA_SOLICITUDES);
    if (!sol) return json_({ ok: false, error: 'El formulario no está preparado todavía.' });

    // Evita duplicados por nombre de Minecraft.
    const nick = String(d.nick).trim();
    const existentes = sol.getLastRow() > 1
      ? sol.getRange(2, 2, sol.getLastRow() - 1, 1).getValues().flat()
      : [];
    if (existentes.some(n => String(n).toLowerCase() === nick.toLowerCase())) {
      return json_({ ok: false, error: 'Ya existe una solicitud con ese nombre de Minecraft.' });
    }

    sol.appendRow([
      new Date(), nick, clean_(d.discord, 40), clean_(d.age, 20), clean_(d.timezone, 40),
      clean_(d.experience, 30), clean_(d.hours, 20), clean_(d.team, 30), clean_(d.mates, 120),
      clean_(d.why, 400), 'Pendiente'
    ]);
    return json_({ ok: true, applications: sol.getLastRow() - 1 });
  } finally {
    lock.releaseLock();
  }
}

function validar_(d) {
  if (!/^[A-Za-z0-9_]{3,16}$/.test(String(d.nick || ''))) return 'El nombre de Minecraft no es válido.';
  if (String(d.discord || '').trim().length < 2) return 'Falta el usuario de Discord.';
  if (!d.age || !d.timezone || !d.experience || !d.hours || !d.team) return 'Faltan datos por rellenar.';
  if (String(d.why || '').trim().length < 10) return 'Cuéntanos un poco más por qué quieres participar.';
  if (d.rules !== true || d.privacy !== true) return 'Tienes que aceptar las condiciones.';
  return null;
}

// Recorta el texto y evita que una celda se interprete como fórmula en la hoja.
function clean_(valor, max) {
  let t = String(valor == null ? '' : valor).trim().slice(0, max);
  if (/^[=+\-@]/.test(t)) t = "'" + t;
  return t;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
