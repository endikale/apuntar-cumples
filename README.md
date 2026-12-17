# 🎂 Cumples — amigos y familia

Un calendario **solo de cumpleaños**. Sin eventos, sin nube, sin cuentas: todo se guarda en tu dispositivo.

[![Versión](https://img.shields.io/badge/version-1.0.0-e8437c)](https://github.com/endikale/apuntar-cumples/releases)
[![Licencia: MIT](https://img.shields.io/badge/licencia-MIT-blue)](LICENSE)

**Enlace para usarla ya:** <https://endikale.github.io/apuntar-cumples/>

## Qué hace

- 📝 Apunta cumpleaños con **nombre, apodo, relación y teléfono**.
- 🔎 **Buscador** por nombre, apodo, notas o relación (atajo: `/`).
- 📅 **Calendario mensual** con puntos en los días que hay cumple.
- 📝 **Notas por persona**: qué le gusta, qué no, ideas de regalo, alergias…
- 📷 **Álbum de fotos** por persona (se comprimen a 1280 px antes de guardarse).
- ⏳ Cuenta atrás, edad, signo del zodiaco y confeti si hoy cumple alguien.
- 🔔 **Avisos**: 7 días antes y el mismo día a la hora que elijas.
- 💾 Copia de seguridad JSON (con fotos), CSV y exportación `.ics` para Google/Apple Calendar.
- 🌙 Tema claro, oscuro o automático. 100 % offline tras la primera carga.

## Privacidad

No hay servidor, analytics ni publicidad. Los datos viven en **IndexedDB** en tu navegador o en el almacenamiento de tu APK. Si borras los datos del navegador o desinstalas la app, se pierden: exporta una copia JSON de vez en cuando. Las fotos se guardan localmente sin cifrar; no subas nada que no quieras tener en tu dispositivo.

## Instalar

### Opción A — PWA (Android, iPhone y PC)

1. Abre <https://endikale.github.io/apuntar-cumples/>.
2. Menú del navegador → **Añadir a pantalla de inicio** / **Instalar aplicación**.
3. En iPhone, permite notificaciones tras instalarla (iOS 16.4+).

### Opción B — APK Android

Descarga el `.apk` de la [pestaña Releases](https://github.com/endikale/apuntar-cumples/releases) e instálalo. En Android, activa las notificaciones para la app y desactiva la optimización de batería si tu móvil (Xiaomi, Samsung, etc.) mata las apps en segundo plano.

> En iPhone una web no puede programar avisos en segundo plano: usa el botón **Añadir al calendario (.ics)** para que el calendario del sistema te avise. En el APK Android los avisos son nativos y funcionan con la app cerrada.

## Desarrollo

No necesita `npm install` para la web: es HTML, CSS y JavaScript nativo.

```powershell
python -m http.server 8000
# abre http://localhost:8000
```

Estructura:

```
index.html            interfaz
css/estilos.css       diseño y temas
js/db.js              IndexedDB (personas y fotos)
js/fechas.js          cálculo del próximo cumple, edad, signo
js/notif.js           notificaciones web y Capacitor
js/exportar.js        JSON / CSV / ICS
js/app.js             lógica de la interfaz
sw.js                 caché offline y notificaciones
generar-iconos.py     regenera los PNG de los iconos
```

## Roadmap

- [x] CRUD, buscador, notas, álbum, avisos, exportaciones
- [x] PWA instalable y despliegue en GitHub Pages
- [ ] APK firmado publicado en Releases
- [ ] Importar cumpleaños desde contactos del móvil
- [ ] PIN opcional de apertura

## Licencia

[MIT](LICENSE) — úsala, cámbiala y compártela.
