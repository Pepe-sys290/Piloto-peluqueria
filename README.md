# Raíz · Piloto de agente de citas con IA para peluquerías

Demo comercial para peluquerías, barberías y salones de belleza. Es la adaptación del piloto del restaurante (*Sal y Brasa*) a una peluquería ficticia de Ruzafa (Valencia). Tiene cuatro partes:

1. **La web de la peluquería** (`web/`): portada, página de **servicios y precios**, equipo, trabajos, preguntas frecuentes y contacto. Todos los datos son de ejemplo.
2. **El asistente de citas** (chat en la sección *Pide cita*): da, consulta, cambia y cancela citas. Sabe qué servicios hace cada estilista, cuánto dura cada servicio (y la suma si se combinan), qué día libra cada uno y la agenda real de todos. Respeta un margen entre citas. Las novias, la keratina, el color fantasía y las citas muy largas las deja como *solicitud* para que el equipo llame. Usa Claude (`claude-haiku-5-5` por defecto).
3. **El mismo asistente por WhatsApp y por teléfono** (WhatsApp Cloud API de Meta y ElevenLabs).
4. **El panel de la peluquería** (`/panel`, PIN 1234): agenda por profesional, citas del día con estado (confirmada, en curso, hecha…), KPIs (facturación prevista, ocupación del equipo, % gestionado por el asistente, avisos de alergias o primera vez), citas a mano con aviso de choques, gestión del equipo (especialidades y días libres) y reglas de las citas. Se actualiza solo y avisa cuando el asistente crea o cambia una cita.

## Arrancar la demo

Hace falta Node 20 o superior y una clave de IA.

1. Copia `server/.env.example` como `server/.env` y pon **una** clave:
   - **Claude (producción):** `ANTHROPIC_API_KEY` (de pago, en console.anthropic.com). Modelo por defecto: Claude Haiku 5.5 con esfuerzo bajo.
   - **Gemini gratis (solo pruebas):** `GEMINI_API_KEY` (gratis en aistudio.google.com/apikey). En el nivel gratuito Google puede usar los datos: úsalo solo con datos inventados.
2. Arranca:
   ```powershell
   cd server
   npm install
   npm start
   ```

- Web con el asistente: http://localhost:5173 · Servicios y precios: http://localhost:5173/servicios.html
- Panel: http://localhost:5173/panel (PIN 1234)

**Para presentar:** abre la web y el panel lado a lado. Pulsa «Reservar» en un servicio o «Pedir cita con…» en un estilista, completa la cita por el chat y en el panel aparecerá al momento, con un aviso. Antes de cada reunión, en *Ajustes → Restablecer datos de demo* vuelves a la agenda de ejemplo (una semana de citas y una solicitud de novia).

Sin clave de IA, la web y el panel funcionan igual; solo el chat responde con un aviso de que falta la clave.

Variables opcionales en `.env`: `AGENT_PROVIDER` (`anthropic`/`gemini`), `AGENT_MODEL`, `AGENT_EFFORT` (`low`), `PANEL_PIN`, `PORT`.

## Qué editar (todo en `web/js/data.js`)
| Qué | Dónde |
|---|---|
| Nombre, teléfono, **WhatsApp del asistente**, email, dirección, redes | objeto `SITE` |
| Horario (también alimenta «Abierto ahora» y la agenda) | `SITE.hours` (`dias`: 0 = domingo … 6 = sábado) |
| Preguntas frecuentes y políticas (las usa también el asistente) | `SITE.policies` |
| **Servicios**: precio, «desde», duración, etiquetas, foto, si requiere consulta o no se reserva | `SERVICES` |
| Etiquetas de los servicios (prueba de sensibilidad, vegano, sin amoníaco…) | `TAGS` |
| **Equipo**: nombre, puesto, foto, especialidades y días libres | `TEAM` (es el equipo inicial; después se gestiona en el panel) |
| Galería, foto principal, foto del estudio | `GALLERY`, `HERO_IMG`, `STUDIO_IMG` (ahora Unsplash; pon la ruta de tus fotos, p. ej. `img/salon.webp`) |
| Reseñas | `REVIEWS` (pon reseñas reales) |

- Los `id` de servicios y profesionales los usan las citas guardadas: no los cambies si ya hay citas.
- Textos fijos (historia, títulos…) están en `web/index.html` y `web/servicios.html`; la versión inglesa va en el atributo `data-en`.
- En los HTML hay datos repetidos a mano (teléfono en `tel:`, dirección, título y descripción SEO, canonical): búscalos y cámbialos al poner los reales (`raizestudio.example`, `961 00 00 00`, `Carrer de Sueca`).

## Cómo funcionan las citas
- **Duración:** la suma de los servicios (p. ej. corte 60 min + hidratación 30 min = 90 min). En el panel se puede ajustar a mano.
- **Asignación:** si el cliente pide a alguien, se comprueba que hace ese servicio, que no libra y que está libre. Si le da igual, se asigna a quien esté libre, haga esos servicios y tenga menos carga ese día. Una cita de varios servicios (corte + color) la hace una sola persona que tenga ambas especialidades.
- **Reglas** (panel → Ajustes): intervalo de horas ofrecidas (15 min), margen entre citas del mismo profesional (10 min), antelación mínima (60 min) y duración máxima que confirma el asistente (240 min).
- **Cambiar o cancelar:** por el nombre con el que se hizo la cita (y el día si tiene varias).

Herramientas del asistente: `consultar_disponibilidad`, `crear_cita`, `buscar_cita`, `modificar_cita`, `cancelar_cita`, `solicitud_consulta`.

## WhatsApp

El mismo asistente atiende por WhatsApp con la API oficial de Meta (WhatsApp Cloud API). Las citas aparecen en el panel con la etiqueta 💬 WhatsApp.

**1. Crear la app en Meta (gratis para probar)**
1. Entra en developers.facebook.com → *Mis apps* → *Crear app* → tipo *Empresa* (Business).
2. Añade el producto **WhatsApp** → *Configuración de la API*. Meta te da un **número de prueba**.
3. En esa pantalla copia:
   - el **token de acceso temporal** (dura 24 h) → `WHATSAPP_TOKEN`
   - el **Identificador del número de teléfono** → `WHATSAPP_PHONE_NUMBER_ID`
4. En *Para*, añade tu móvil y confírmalo con el código que te llega (con el número de prueba solo se puede hablar con hasta 5 números añadidos así).
5. En *Configuración de la app → Básica*, copia la **clave secreta de la app** → `WHATSAPP_APP_SECRET`.
6. Inventa un texto largo para `WHATSAPP_VERIFY_TOKEN`.

**2. Hacer visible tu servidor local (Meta necesita una URL pública https)**
```powershell
winget install --id Cloudflare.cloudflared
```
```powershell
cloudflared tunnel --url http://localhost:5173
```
Te da una dirección tipo `https://algo-aleatorio.trycloudflare.com` (cambia cada vez que lo arrancas).

**3. Configurar el webhook en Meta**
En *WhatsApp → Configuración*: URL de devolución de llamada `https://…trycloudflare.com/webhook/whatsapp` y el mismo token de verificación. Pulsa *Verificar y guardar* y suscríbete al campo **messages**.

**4.** Reinicia el servidor (`npm start`): en consola debe salir `WhatsApp: activo`. Escribe al número de prueba desde tu móvil.

**Para producción:** número propio de la peluquería verificado en el Business Manager, token permanente (usuario del sistema) y el servidor publicado en un hosting con https. Cambia también `SITE.whatsapp` en `web/js/data.js` por ese número.
Coste de Meta: las respuestas dentro de las 24 h desde que escribe el cliente no se cobran. Los avisos que inicie la peluquería (p. ej. recordatorios de cita) usan plantillas y sí tienen coste.

## Teléfono
Guía paso a paso en [docs/elevenlabs.md](docs/elevenlabs.md). El texto del agente de voz se genera solo en `/api/voz/prompt` con los servicios y el equipo al día.

## Cómo está hecho
| Archivo | Qué hace |
|---|---|
| `server/server.mjs` | Servidor HTTP sin dependencias extra: sirve `web/`, la API del chat (`/api/chat`), el próximo hueco libre (`/api/huecos`) y la del panel (`/api/panel/*`, protegida con PIN) |
| `server/store.mjs` | Datos (JSON en `server/data/db.json`), horario, duración de servicios, disponibilidad y asignación de profesional |
| `server/agent.mjs` | Asistente: prompt del sistema (sale de `web/js/data.js`), herramientas y bucle con Claude o con Gemini (pruebas) |
| `server/whatsapp.mjs` · `server/voz.mjs` | Canales de WhatsApp y de teléfono (ElevenLabs) |
| `web/index.html` · `js/app.js` · `js/chat.js` | Portada y chat del asistente |
| `web/servicios.html` · `js/servicios.js` | Servicios y precios, filtros y lista de precios en PDF |
| `web/panel.html` · `js/panel.js` · `css/panel.css` | Panel de la peluquería |
| `web/js/common.js` · `css/styles.css` | Idioma ES/EN, cabecera, pie y estilos de la web |

**Limitaciones de esta versión preliminar:** el PIN del panel no es un sistema de usuarios real; las conversaciones del chat y de WhatsApp viven en memoria y se pierden al reiniciar el servidor; la base de datos es un JSON (vale para la demo, no para producción); no envía recordatorios automáticos de cita.

## Desplegar
El chat, el panel y WhatsApp necesitan el servidor Node. Guía paso a paso para publicarlo en **Render** (con `render.yaml` ya preparado): [docs/despliegue.md](docs/despliegue.md). La clave de la IA va solo en el servidor, nunca en la web. En servidor público el chat tiene límites de uso (por persona y diarios) y el panel se bloquea tras varios PIN incorrectos. Después cambia el dominio en `web/index.html`, `web/servicios.html`, `web/robots.txt` y `web/sitemap.xml`.

## Pendiente antes de publicar
- [ ] Fotos reales del salón, del equipo y de trabajos (mínimo 1600 px, optimizadas a WebP) y logo.
- [ ] Datos reales (teléfono, WhatsApp, dirección, horario, coordenadas `geo`).
- [ ] Servicios, precios y duraciones reales; especialidades y días libres del equipo.
- [ ] Completar y revisar con un profesional las páginas legales. Ahora el chat envía datos (nombre, teléfono y, si el cliente los cuenta, alergias, que son datos de salud) al servidor y al proveedor de IA.
- [ ] Reseñas reales y enlace correcto a la ficha de Google.
- [ ] Idioma: el inglés se cambia con JS (la URL es única). Si quieres SEO en inglés, crea `/en/` con `hreflang`.
- [ ] Revisar a mano webs de la competencia (ver `docs/analisis-competencia.md`).
- [ ] Pasar Lighthouse tras sustituir las imágenes.

## Estructura del proyecto
```
proyecto-peluqueria/
├── README.md                  ← este archivo
├── docs/
│   ├── analisis-competencia.md
│   └── elevenlabs.md          ← agente telefónico
├── server/                    ← servidor: asistente, API y datos
│   ├── server.mjs · agent.mjs · store.mjs · whatsapp.mjs · voz.mjs
│   ├── .env.example           ← cópialo como .env (no va a git)
│   └── data/db.json           ← se crea solo (no va a git)
├── web/
│   ├── index.html, servicios.html, panel.html, aviso-legal.html, privacidad.html, cookies.html
│   ├── css/styles.css · css/panel.css
│   ├── js/data.js (datos editables) · common.js · app.js · chat.js · servicios.js · panel.js
│   └── robots.txt, sitemap.xml
└── .claude/                   ← configuración de arranque (launch.json)
```
