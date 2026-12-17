// Exportaciones e importación. Los datos nunca salen del dispositivo salvo cuando tú lo decides.
import { proximoCumple, diasHasta, aISO, formatearFecha, identificador } from './fechas.js';
import { reemplazarTodo } from './db.js';

function descargar(nombre, contenido, tipo) {
  const url = URL.createObjectURL(new Blob([contenido], { type: tipo }));
  const a = document.createElement('a');
  a.href = url; a.download = nombre; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function esc(s = '') { return String(s).replace(/([,;"\n])/g, '"$1"'); }

export function exportarCSV(personas) {
  const lineas = ['nombre,apodo,fecha,anio,relacion,telefono,notas,silenciado'];
  personas.forEach(p => lineas.push([
    esc(p.nombre), esc(p.apodo || ''), `${String(p.mes).padStart(2,'0')}-${String(p.dia).padStart(2,'0')}`,
    p.anio || '', esc(p.relacion), esc(p.tel || ''), esc(p.notas || ''), p.silenciado ? 'si' : 'no'
  ].join(',')));
  descargar('cumples.csv', '\uFEFF' + lineas.join('\r\n'), 'text/csv;charset=utf-8');
}

function icsFecha(d) { return `${d.getFullYear()}${String(d.getMonth()+1).padStart(2,'0')}${String(d.getDate()).padStart(2,'0')}`; }
function escICS(s = '') { return String(s).replace(/\\/g,'\\\\').replace(/;/g,'\\;').replace(/,/g,'\\,').replace(/\n/g,'\\n'); }

export function exportarICS(personas) {
  const ahora = new Date();
  const stamp = `${icsFecha(ahora)}T${String(ahora.getHours()).padStart(2,'0')}${String(ahora.getMinutes()).padStart(2,'0')}${String(ahora.getSeconds()).padStart(2,'0')}Z`;
  const lineas = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Cumples//ES','CALSCALE:GREGORIAN','METHOD:PUBLISH','X-WR-CALNAME:Cumples'];
  personas.filter(p => !p.silenciado).forEach(p => {
    const f = proximoCumple(p, ahora);
    const cumple = new Date(f.getFullYear(), f.getMonth(), f.getDate());
    const fin = new Date(cumple); fin.setDate(fin.getDate() + 1);
    const descripcion = `Cumpleaños de ${p.nombre}${p.notas ? '\\n' + escICS(p.notas) : ''}`;
    lineas.push('BEGIN:VEVENT', `UID:${p.id}@cumples-local`, `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${icsFecha(cumple)}`, `DTEND;VALUE=DATE:${icsFecha(fin)}`,
      `SUMMARY:${escICS(`🎂 ${p.apodo || p.nombre}`)}`, `DESCRIPTION:${descripcion}`,
      'RRULE:FREQ=YEARLY', 'BEGIN:VALARM', 'TRIGGER:-P7D', 'ACTION:DISPLAY',
      `DESCRIPTION:Faltan 7 días para el cumple de ${escICS(p.nombre)}`, 'END:VALARM',
      'BEGIN:VALARM', 'TRIGGER:-P0D', 'ACTION:DISPLAY', `DESCRIPTION:Hoy cumple ${escICS(p.nombre)}`, 'END:VALARM',
      'END:VEVENT');
  });
  lineas.push('END:VCALENDAR');
  descargar('cumples.ics', lineas.join('\r\n'), 'text/calendar;charset=utf-8');
}

async function blobABase64(blob) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
}

async function base64ABlob(data) {
  const r = await fetch(data);
  return r.blob();
}

export async function exportarJSON(personas, fotos) {
  const conFotos = [];
  for (const f of fotos) conFotos.push({ ...f, datos: await blobABase64(f.blob) });
  descargar('cumples-backup.json', JSON.stringify({ app: 'apuntar-cumples', version: 1, fecha: new Date().toISOString(), personas, fotos: conFotos }, null, 2), 'application/json');
}

export async function importarJSON(archivo, personasActuales, fotosActuales) {
  const datos = JSON.parse(await archivo.text());
  if (datos.app !== 'apuntar-cumples' || !Array.isArray(datos.personas)) throw new Error('No es una copia de Cumples');
  const personas = datos.personas.map(p => ({
    id: p.id || identificador(), nombre: String(p.nombre || '').slice(0, 60),
    apodo: p.apodo || '', anio: p.anio || null, mes: Number(p.mes), dia: Number(p.dia),
    relacion: p.relacion || 'otro', tel: p.tel || '', notas: p.notas || '', silenciado: !!p.silenciado, creado: p.creado || Date.now()
  })).filter(p => p.nombre && p.mes >= 1 && p.mes <= 12 && p.dia >= 1 && p.dia <= 31);
  const fotos = [];
  for (const f of (datos.fotos || [])) {
    if (!f.datos || !f.personaId) continue;
    fotos.push({ id: f.id || identificador(), personaId: f.personaId, creado: f.creado || Date.now(), blob: await base64ABlob(f.datos) });
  }
  await reemplazarTodo(personas, fotos);
  return { personas, fotos };
}
