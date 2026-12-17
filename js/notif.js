// Avisos: navegador (service worker) y, si estamos dentro del APK, notificaciones nativas de Capacitor.
import { proximoCumple, diasHasta, formatearFecha } from './fechas.js';

const CLAVE = 'cumples-avisos';
const PREF = 'cumples-prefs';

export function leerPrefs() {
  try { return { week: true, day: true, hour: '09:00', theme: 'auto', ...JSON.parse(localStorage.getItem(PREF) || '{}') }; }
  catch { return { week: true, day: true, hour: '09:00', theme: 'auto' }; }
}

export function guardarPrefs(prefs) {
  localStorage.setItem(PREF, JSON.stringify(prefs));
}

export async function permiso() {
  if (!('Notification' in window)) return 'sin-soporte';
  if (Notification.permission === 'granted') return 'granted';
  const r = await Notification.requestPermission();
  return r;
}

function cuerpo(title, body, tag) {
  if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
    navigator.serviceWorker.controller.postMessage({ tipo: 'notificar', title, body, tag });
  } else if ('Notification' in window && Notification.permission === 'granted') {
    new Notification(title, { body, tag, icon: 'icons/icon-192.png' });
  }
}

export async function probar() {
  const p = await permiso();
  if (p !== 'granted') return p;
  cuerpo('🎂 Cumples', 'Las notificaciones funcionan correctamente.', 'cumples-prueba');
  const cap = window.Capacitor?.Plugins?.LocalNotifications;
  if (cap) {
    try {
      await cap.schedule({ notifications: [{ id: 999, title: '🎂 Cumples', body: 'Las notificaciones funcionan correctamente.', schedule: { at: new Date(Date.now() + 2000) } }] });
    } catch { /* ignoramos fallos nativos */ }
  }
  return p;
}

export async function programar(personas) {
  const prefs = leerPrefs();
  const cap = window.Capacitor?.Plugins?.LocalNotifications;
  if (cap) {
    try { await cap.removeAll(); } catch { /* noop */ }
  }
  const avisos = [];
  const ahora = new Date();
  personas.filter(p => !p.silenciado).forEach(p => {
    const f = proximoCumple(p, ahora);
    const dias = diasHasta(f, ahora);
    const [h, m] = (prefs.hour || '09:00').split(':').map(Number);
    const base = new Date(f.getFullYear(), f.getMonth(), f.getDate(), h || 9, m || 0);
    const horaAviso = new Date(base);
    horaAviso.setDate(horaAviso.getDate() - 7);
    const nombre = p.apodo || p.nombre;
    if (prefs.week && dias > 7) avisos.push({ persona: p, fecha: horaAviso, texto: `Faltan 7 días para el cumple de ${nombre} (${formatearFecha(f)}).` });
    if (prefs.day && dias > 0) avisos.push({ persona: p, fecha: base, texto: `¡Hoy cumple ${nombre}! 🎉` });
  });
  if (cap && avisos.length) {
    try {
      await cap.schedule({ notifications: avisos.slice(0, 100).map((a, i) => ({
        id: 1000 + i,
        title: '🎂 Cumples',
        body: a.texto,
        schedule: { at: a.fecha }
      })) });
    } catch { /* ignoramos fallos nativos */ }
  }
  // Aviso al abrir: una vez al día, para avisos que el sistema no pudo programar.
  const hoyISO = ahora.toISOString().slice(0, 10);
  try {
    const ya = JSON.parse(localStorage.getItem(CLAVE) || '{}');
    if (ya.dia !== hoyISO) {
      const proximos = personas.filter(p => !p.silenciado).map(p => ({ p, d: diasHasta(proximoCumple(p, ahora), ahora) }));
      const siete = proximos.find(x => x.d === 7);
      const hoy = proximos.find(x => x.d === 0);
      if (hoy || siete) {
        const p = await permiso();
        if (p === 'granted') {
          const x = hoy || siete;
          cuerpo('🎂 Cumples', hoy ? `¡Hoy cumple ${x.p.apodo || x.p.nombre}!` : `En 7 días cumple ${x.p.apodo || x.p.nombre}.`, `cumples-${hoyISO}`);
          ya.dia = hoyISO;
          localStorage.setItem(CLAVE, JSON.stringify(ya));
        }
      }
    }
  } catch { /* almacenamiento no disponible */ }
  return avisos.length;
}
