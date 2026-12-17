import * as db from './db.js';
import { parseFecha, aISO, proximoCumple, diasHasta, formatearFecha, edadEn, signo, esHoy, identificador } from './fechas.js';
import * as exportar from './exportar.js';
import * as notif from './notif.js';

const $ = id => document.getElementById(id);
const estado = { personas: [], fotos: [], filtro: 'todos', busqueda: '', mes: new Date().getMonth(), anio: new Date().getFullYear(), actual: null };

function toast(texto) {
  $('toast').textContent = texto;
  $('toast').classList.add('show');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => $('toast').classList.remove('show'), 2600);
}

function avatar(foto, nombre) {
  if (foto) return `<div class="avatar"><img src="${URL.createObjectURL(foto.blob)}" alt=""></div>`;
  return `<div class="avatar">${(nombre || '?').trim().charAt(0).toUpperCase()}</div>`;
}

function aplicarTema(tema) {
  const oscuro = tema === 'oscuro' || (tema === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = oscuro ? 'oscuro' : 'claro';
  $('themeBtn').textContent = oscuro ? '☀️' : '🌙';
}

function filtradas() {
  const q = estado.busqueda.trim().toLowerCase();
  return estado.personas.filter(p => {
    if (estado.filtro !== 'todos' && p.relacion !== estado.filtro) return false;
    if (!q) return true;
    return [p.nombre, p.apodo, p.relacion, p.tel, p.notas].join(' ').toLowerCase().includes(q);
  }).sort((a, b) => diasHasta(proximoCumple(a), new Date()) - diasHasta(proximoCumple(b), new Date()));
}

async function recargar() {
  estado.personas = await db.listarPersonas();
  estado.fotos = [];
  for (const p of estado.personas) estado.fotos.push(...await db.fotosDe(p.id));
  await notif.programar(estado.personas);
  render();
}

function badge(p) {
  const d = diasHasta(proximoCumple(p), new Date());
  if (d === 0) return '<span class="badge hoy">¡Hoy!</span>';
  if (d <= 7) return `<span class="badge pronto">En ${d} días</span>`;
  return `<span class="badge">${d} días</span>`;
}

function renderInicio() {
  const lista = filtradas();
  const hoy = new Date();
  const total = estado.personas.length;
  const prox = total ? estado.personas.map(p => ({ p, d: diasHasta(proximoCumple(p, hoy), hoy) })).sort((a,b)=>a.d-b.d)[0] : null;
  $('saludo').textContent = `Hola ${hoy.getHours() < 13 ? '☀️' : '🌙'}`;
  $('resumen').textContent = total
    ? `${total} ${total === 1 ? 'persona apuntada' : 'personas apuntadas'} · ${prox.d === 0 ? '¡hay cumple hoy!' : `el próximo es en ${prox.d} días`}`
    : 'Aún no hay nadie apuntado. Añade tu primer cumple con el botón +.';
  $('heroCounter').innerHTML = prox
    ? `<strong>${prox.d === 0 ? '🎉' : prox.d}</strong><span>${prox.d === 0 ? 'hoy' : 'días · próximo'}</span>`
    : '<strong>—</strong><span>próximo</span>';

  const c = $('resultados');
  if (!lista.length) {
    c.innerHTML = `<div class="empty"><span class="empty-emoji">${total ? '🔍' : '🎈'}</span><strong>${total ? 'No encontramos a nadie' : 'Tu lista está vacía'}</strong><p>${total ? 'Prueba con otro nombre o quita el filtro.' : 'Añade a tus amigos y familiares para no olvidar sus cumples.'}</p></div>`;
    return;
  }
  c.innerHTML = lista.map(p => {
    const f = proximoCumple(p, hoy), d = diasHasta(f, hoy);
    const foto = estado.fotos.find(x => x.personaId === p.id);
    const edad = edadEn(p, f);
    return `<article class="person-row" data-id="${p.id}" tabindex="0" role="button">
      ${avatar(foto, p.nombre)}
      <div class="person-info">
        <strong>${p.apodo ? `${p.nombre} (${p.apodo})` : p.nombre}</strong>
        <div class="person-meta"><span>${formatearFecha(f)}</span>${edad ? `<span>${edad} años</span>` : ''}<span>${signo(p.mes,p.dia)}</span>${badge(p)}${p.silenciado ? '<span class="badge">🔕</span>' : ''}</div>
      </div>
      <div class="countdown"><strong>${d === 0 ? '🎉' : d}</strong><span>${d === 0 ? 'hoy' : 'días'}</span></div>
    </article>`;
  }).join('');
}

function renderCalendario() {
  $('calTitle').textContent = new Intl.DateTimeFormat('es-ES', { month: 'long', year: 'numeric' }).format(new Date(estado.anio, estado.mes, 1));
  const primero = new Date(estado.anio, estado.mes, 1);
  const dias = new Date(estado.anio, estado.mes + 1, 0).getDate();
  const inicio = (primero.getDay() + 6) % 7;
  const hoy = new Date();
  let html = ['L','M','X','J','V','S','D'].map(d => `<div class="cal-dow">${d}</div>`).join('');
  for (let i = 0; i < inicio; i++) html += '<div></div>';
  for (let d = 1; d <= dias; d++) {
    const personas = estado.personas.filter(p => p.dia === d && p.mes === estado.mes + 1);
    const esHoy = hoy.getFullYear() === estado.anio && hoy.getMonth() === estado.mes && hoy.getDate() === d;
    html += `<button class="cal-day ${personas.length ? 'tiene' : ''} ${esHoy ? 'hoy' : ''}" data-dia="${d}" ${personas.length ? '' : 'disabled'} title="${personas.map(p=>p.nombre).join(', ')}">${d}${personas.length ? '<span class="punto"></span>' : ''}</button>`;
  }
  $('calendar').innerHTML = `<div class="cal-grid">${html}</div>`;
}

function renderPersonas() {
  const g = $('personasGrid');
  const lista = [...estado.personas].sort((a,b) => a.nombre.localeCompare(b.nombre, 'es'));
  if (!lista.length) { g.innerHTML = '<div class="empty">Todavía no hay nadie. Pulsa + para añadir.</div>'; return; }
  g.innerHTML = lista.map(p => {
    const foto = estado.fotos.find(x => x.personaId === p.id);
    const f = proximoCumple(p), d = diasHasta(f);
    return `<article class="person-card" data-id="${p.id}" tabindex="0" role="button">${avatar(foto, p.nombre)}<strong>${p.nombre}</strong><div class="person-meta" style="justify-content:center"><span>${p.mes}/${p.dia}</span>${badge(p)}</div><p class="tiny muted">${d === 0 ? '¡Es hoy! 🎉' : `Faltan ${d} días`}</p></article>`;
  }).join('');
}

function render() {
  document.querySelectorAll('.view').forEach(v => v.classList.toggle('active', v.id === `view-${estado.vista || 'inicio'}`));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.toggle('active', n.dataset.view === (estado.vista || 'inicio')));
  renderInicio(); renderCalendario(); renderPersonas();
}

function abrirFormulario(id = null) {
  estado.actual = id;
  const p = id ? estado.personas.find(x => x.id === id) : null;
  $('dialogTitle').textContent = p ? 'Editar cumple' : 'Nuevo cumple';
  $('pId').value = p?.id || '';
  $('pNombre').value = p?.nombre || '';
  $('pApodo').value = p?.apodo || '';
  $('pFecha').value = p ? aISO(p) : '';
  $('pRelacion').value = p?.relacion || 'amigo';
  $('pTel').value = p?.tel || '';
  $('pNotas').value = p?.notas || '';
  $('pSilenciado').checked = !!p?.silenciado;
  $('deleteBtn').style.display = p ? '' : 'none';
  $('personDialog').showModal();
}

async function abrirDetalle(id) {
  const p = estado.personas.find(x => x.id === id);
  if (!p) return;
  const f = proximoCumple(p), d = diasHasta(f), edad = edadEn(p, f);
  const fotos = estado.fotos.filter(x => x.personaId === id);
  $('detailTitle').textContent = p.apodo || p.nombre;
  $('detailBody').innerHTML = `
    <div class="detail-hero">${avatar(fotos[0], p.nombre)}<div class="detail-info">
      <h3>${p.nombre}</h3><div class="person-meta"><span>${formatearFecha(f)}</span><span>${signo(p.mes,p.dia)}</span>${edad ? `<span>${edad} años</span>` : ''}</div>
      <p style="margin:8px 0 0" class="muted">${d === 0 ? '¡Hoy es su cumple! 🎉' : `Faltan <strong>${d}</strong> días`}</p>
    </div></div>
    <div class="row-btns" style="margin-bottom:16px"><button class="btn" id="editarDetalle">✏️ Editar</button><button class="btn" id="addICS">📅 Añadir al calendario</button></div>
    ${p.notas ? `<div class="nota-box"><strong>📝 Notas</strong>${p.notas.replace(/</g,'&lt;')}</div>` : '<p class="muted tiny">Sin notas todavía. Añade qué le gusta para acertar con el regalo.</p>'}
    <h2>📷 Álbum <span class="muted tiny">(${fotos.length})</span></h2>
    <div class="album">${fotos.map(x => `<figure><img src="${URL.createObjectURL(x.blob)}" alt="Foto de ${p.nombre}"><button data-borrar="${x.id}" aria-label="Borrar foto">✕</button></figure>`).join('')}<label class="album-add" title="Añadir foto">+<input type="file" id="fotoInput" accept="image/*" hidden></label></div>`;
  $('detailDialog').showModal();
  $('editarDetalle').onclick = () => { $('detailDialog').close(); abrirFormulario(id); };
  $('addICS').onclick = () => exportar.exportarICS([p]);
  $('fotoInput').onchange = async e => {
    const archivo = e.target.files[0]; if (!archivo) return;
    const img = new Image(), url = URL.createObjectURL(archivo);
    await new Promise(r => { img.onload = r; img.onerror = r; img.src = url; });
    const max = 1280, escala = Math.min(1, max / Math.max(img.width || max, img.height || max));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round((img.width || max) * escala); canvas.height = Math.round((img.height || max) * escala);
    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise(r => canvas.toBlob(r, 'image/jpeg', 0.8));
    URL.revokeObjectURL(url);
    if (!blob) { toast('No se pudo leer la foto'); return; }
    await db.guardarFoto({ id: identificador(), personaId: id, creado: Date.now(), blob });
    await recargar(); await abrirDetalle(id); toast('Foto añadida al álbum');
  };
  $('detailBody').querySelectorAll('[data-borrar]').forEach(b => b.onclick = async () => {
    await db.borrarFoto(b.dataset.borrar);
    await recargar(); await abrirDetalle(id); toast('Foto borrada');
  });
}

function confeti() {
  const capa = document.createElement('div'); capa.className = 'confetti';
  const colores = ['#e8437c','#ffd166','#5bc0eb','#8ac926','#c77dff'];
  for (let i = 0; i < 70; i++) {
    const p = document.createElement('i');
    p.style.left = `${Math.random()*100}%`;
    p.style.background = colores[i % colores.length];
    p.style.animationDelay = `${Math.random()*0.7}s`;
    p.style.transform = `rotate(${Math.random()*360}deg)`;
    capa.appendChild(p);
  }
  document.body.appendChild(capa);
  setTimeout(() => capa.remove(), 3600);
}

// --- Eventos ---
document.querySelectorAll('.nav-item').forEach(n => n.onclick = () => {
  estado.vista = n.dataset.view; render(); $('sidebar').classList.remove('abierta');
});
$('menuBtn').onclick = () => $('sidebar').classList.toggle('abierta');
['addBtnSide','addBtnPersonas','fab'].forEach(id => $(id).onclick = () => abrirFormulario());
$('closeDialog').onclick = () => $('personDialog').close();
$('cancelBtn').onclick = () => $('personDialog').close();
$('closeDetail').onclick = () => $('detailDialog').close();
$('searchInput').oninput = e => { estado.busqueda = e.target.value; estado.vista = 'inicio'; render(); };
$('filterChips').onclick = e => {
  const chip = e.target.closest('.chip'); if (!chip) return;
  estado.filtro = chip.dataset.filter;
  document.querySelectorAll('.chip').forEach(c => c.classList.toggle('active', c === chip));
  renderInicio();
};
$('calPrev').onclick = () => { estado.mes--; if (estado.mes < 0) { estado.mes = 11; estado.anio--; } renderCalendario(); };
$('calNext').onclick = () => { estado.mes++; if (estado.mes > 11) { estado.mes = 0; estado.anio++; } renderCalendario(); };
$('calendar').onclick = e => {
  const b = e.target.closest('.cal-day'); if (!b) return;
  const personas = estado.personas.filter(p => p.dia === Number(b.dataset.dia) && p.mes === estado.mes + 1);
  if (!personas.length) return;
  toast(personas.map(p => `${p.nombre}${p.anio ? ` (${new Date().getFullYear()-p.anio})` : ''}`).join(' · '));
  if (personas.length === 1) abrirDetalle(personas[0].id);
};
document.addEventListener('click', e => {
  const tarjeta = e.target.closest('[data-id]');
  if (tarjeta && !e.target.closest('button')) abrirDetalle(tarjeta.dataset.id);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.classList?.contains('person-row')) abrirDetalle(e.target.dataset.id);
  if (e.key === '/' && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') {
    e.preventDefault(); estado.vista = 'inicio'; render(); $('searchInput').focus();
  }
});
$('personForm').onsubmit = async e => {
  e.preventDefault();
  const f = parseFecha($('pFecha').value);
  if (!f) { toast('Revisa la fecha'); return; }
  const id = $('pId').value || identificador();
  await db.guardarPersona({
    id, nombre: $('pNombre').value.trim(), apodo: $('pApodo').value.trim(), anio: f.anio,
    mes: f.mes, dia: f.dia, relacion: $('pRelacion').value, tel: $('pTel').value.trim(),
    notas: $('pNotas').value.trim(), silenciado: $('pSilenciado').checked,
    creado: estado.personas.find(p => p.id === id)?.creado || Date.now()
  });
  $('personDialog').close(); await recargar(); toast('Cumple guardado ✅');
};
$('deleteBtn').onclick = async () => {
  const id = $('pId').value; if (!id) return;
  if (!confirm('¿Eliminar a esta persona y su álbum? No se puede deshacer.')) return;
  await db.borrarPersona(id); $('personDialog').close(); await recargar(); toast('Persona eliminada');
};
$('themeBtn').onclick = () => {
  const prefs = notif.leerPrefs();
  prefs.theme = document.documentElement.dataset.theme === 'oscuro' ? 'claro' : 'oscuro';
  notif.guardarPrefs(prefs); aplicarTema(prefs.theme);
};
document.querySelectorAll('[data-theme]').forEach(b => b.onclick = () => {
  const prefs = notif.leerPrefs(); prefs.theme = b.dataset.theme;
  notif.guardarPrefs(prefs); aplicarTema(prefs.theme); toast('Tema guardado');
});
['notifWeek','notifDay','notifHour'].forEach(id => $(id).onchange = () => {
  const prefs = notif.leerPrefs();
  prefs.week = $('notifWeek').checked; prefs.day = $('notifDay').checked; prefs.hour = $('notifHour').value;
  notif.guardarPrefs(prefs); notif.programar(estado.personas); toast('Avisos actualizados');
});
$('testNotif').onclick = async () => {
  const r = await notif.probar();
  $('notifState').textContent = r === 'granted' ? 'Permiso concedido. Prueba enviada.' : 'Permiso denegado o no disponible en este navegador.';
  toast(r === 'granted' ? 'Notificación de prueba enviada' : 'Activa los permisos del sitio para recibir avisos');
};
$('exportJson').onclick = async () => { await exportar.exportarJSON(estado.personas, estado.fotos); toast('Copia descargada'); };
$('exportCsv').onclick = () => { exportar.exportarCSV(estado.personas); toast('CSV descargado'); };
$('exportIcs').onclick = () => { exportar.exportarICS(estado.personas); toast('Archivo .ics descargado'); };
$('importJson').onclick = () => $('importFile').click();
$('importFile').onchange = async e => {
  const archivo = e.target.files[0]; if (!archivo) return;
  try {
    const r = await exportar.importarJSON(archivo);
    await recargar(); toast(`Importados ${r.personas.length} cumples y ${r.fotos.length} fotos`);
  } catch (err) { toast('No se pudo importar: ' + err.message); }
  e.target.value = '';
};

// --- Arranque ---
(async () => {
  const prefs = notif.leerPrefs();
  aplicarTema(prefs.theme);
  $('notifWeek').checked = prefs.week; $('notifDay').checked = prefs.day; $('notifHour').value = prefs.hour;
  $('notifState').textContent = ('Notification' in window) ? `Permiso: ${Notification.permission}` : 'Este navegador no admite notificaciones. Usa el .ics.';
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  await recargar();
  if (estado.personas.some(p => esHoy(p))) setTimeout(confeti, 600);
  if (new URLSearchParams(location.search).has('add')) abrirFormulario();
})();
