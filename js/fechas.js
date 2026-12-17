// Utilidades de fechas. Todo se calcula en hora local del dispositivo.

const MESES = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];

export function parseFecha(iso) {
  if (!iso) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return null;
  const anio = parseInt(m[1], 10), mes = parseInt(m[2], 10), dia = parseInt(m[3], 10);
  if (mes < 1 || mes > 12 || dia < 1 || dia > 31) return null;
  return { anio: anio > 1 ? anio : null, mes, dia };
}

export function aISO({ anio, mes, dia }) {
  return `${String(anio || 1).padStart(4,'0')}-${String(mes).padStart(2,'0')}-${String(dia).padStart(2,'0')}`;
}

function diaDeCumple(anio, mes, dia) {
  // 29 de febrero: si el año no es bisiesto se celebra el 1 de marzo.
  if (mes === 2 && dia === 29 && !esBisiesto(anio)) return new Date(anio, 2, 1);
  return new Date(anio, mes - 1, dia);
}

export function esBisiesto(anio) {
  return (anio % 4 === 0 && anio % 100 !== 0) || anio % 400 === 0;
}

export function proximoCumple(persona, desde = new Date()) {
  const hoy = new Date(desde.getFullYear(), desde.getMonth(), desde.getDate());
  let fecha = diaDeCumple(hoy.getFullYear(), persona.mes, persona.dia);
  if (fecha < hoy) fecha = diaDeCumple(hoy.getFullYear() + 1, persona.mes, persona.dia);
  return fecha;
}

export function diasHasta(fecha, desde = new Date()) {
  const hoy = new Date(desde.getFullYear(), desde.getMonth(), desde.getDate());
  return Math.round((fecha - hoy) / 86400000);
}

export function edadEn(persona, fecha) {
  if (!persona.anio) return null;
  return fecha.getFullYear() - persona.anio;
}

export function esHoy(persona, desde = new Date()) {
  return diasHasta(proximoCumple(persona, desde), desde) === 0;
}

export function formatearFecha(fecha) {
  return `${fecha.getDate()} de ${MESES[fecha.getMonth()]}`;
}

export function signo(mes, dia) {
  const cortes = [[1,20,'Acuario'],[2,19,'Piscis'],[3,21,'Aries'],[4,20,'Tauro'],[5,21,'Géminis'],[6,21,'Cáncer'],[7,23,'Leo'],[8,23,'Virgo'],[9,23,'Libra'],[10,23,'Escorpio'],[11,22,'Sagitario'],[12,22,'Capricornio']];
  for (const [m, d, s] of cortes) if (mes < m || (mes === m && dia < d)) return s;
  return 'Capricornio';
}

export function textoCumple(persona, desde = new Date()) {
  const f = proximoCumple(persona, desde);
  const d = diasHasta(f, desde);
  const base = `${persona.nombre} · ${formatearFecha(f)}`;
  if (d === 0) return `${base} · ¡HOY! 🎉`;
  if (d === 1) return `${base} · mañana`;
  return `${base} · en ${d} días`;
}

export function identificador() {
  return (globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`);
}
