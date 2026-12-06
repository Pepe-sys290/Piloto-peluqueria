# Publicar el servidor (web + asistente + panel) en Render

La web estática de GitHub Pages **no tiene chat ni panel**: necesitan un servidor Node. Con esta guía publicas todo en un solo servicio de Render, con una dirección `https://….onrender.com` que sirve la web, el asistente de citas y el panel.

> Lo que necesitas: una cuenta en [render.com](https://render.com) (puedes entrar con GitHub) y una clave de IA. Todo lo demás ya está preparado en el repositorio (`render.yaml`).

## 1. Conseguir la clave de IA
Elige **una** (la clave solo se pega en Render, nunca en el repositorio):
- **Claude (producción):** `ANTHROPIC_API_KEY` en [console.anthropic.com](https://console.anthropic.com) → *API Keys*. De pago y prepago: carga un saldo pequeño (con 5 € hay para cientos de citas).
- **Gemini gratis (solo demo con datos inventados):** `GEMINI_API_KEY` en [aistudio.google.com/apikey](https://aistudio.google.com/apikey). En el nivel gratuito Google puede usar los datos. Si usas esta, añade también la variable `AGENT_PROVIDER` = `gemini`.

## 2. Crear el servicio en Render
1. En Render: **New +** → **Blueprint**.
2. Conecta tu cuenta de GitHub y elige el repositorio **Piloto-peluqueria** (rama `main`).
3. Render detecta `render.yaml` y te pide los valores secretos:
   - `PANEL_PIN`: el PIN del panel. **Elige uno tuyo** (no el `1234` de la demo), porque el enlace será público.
   - `ANTHROPIC_API_KEY`: la clave del paso 1 (o deja esta vacía y añade `GEMINI_API_KEY` y `AGENT_PROVIDER` después, en *Environment*).
4. Pulsa **Apply**. La primera publicación tarda 2-3 minutos.

## 3. Direcciones
Cuando termine, Render te da la dirección del servicio, por ejemplo `https://raiz-peluqueria.onrender.com`:
- **Web con el asistente:** `https://raiz-peluqueria.onrender.com`
- **Servicios y precios:** `…/servicios.html`
- **Panel:** `…/panel` (PIN: el que elegiste en `PANEL_PIN`)

## 4. Qué tener en cuenta
- **Plan gratuito:** si nadie entra en 15 minutos, el servicio se duerme y la primera visita tarda ~1 minuto en despertar. Antes de una presentación, abre la web 2 minutos antes. El plan *Starter* (unos 7 €/mes) lo mantiene siempre despierto.
- **La base de datos es temporal:** las citas viven en un archivo del servidor y se pierden cuando el servicio se reinicia o se duerme (se vuelve a cargar la agenda de ejemplo). Para una demo es lo deseable; para uso real hace falta una base de datos de verdad.
- **Gasto controlado:** el chat limita a 40 mensajes por persona cada 10 minutos y 1.000 al día en total (cambia `CHAT_LIMIT_PER_IP` y `CHAT_LIMIT_PER_DAY` en *Environment*). El panel se bloquea 15 minutos tras 8 PIN incorrectos seguidos.
- **Actualizaciones:** cada cambio que subas a `main` se publica solo (`autoDeploy`).
- **Buscadores:** el panel ya lleva `noindex`. La web de la peluquería es indexable: mientras sea una demo, conviene añadir `noindex` también a `index.html` y `servicios.html`.
- **WhatsApp y teléfono:** con la dirección pública ya no necesitas el túnel de Cloudflare. En Meta, el webhook es `https://TU-SERVICIO.onrender.com/webhook/whatsapp`. En ElevenLabs, las herramientas usan `https://TU-SERVICIO.onrender.com/api/voz/…` (ver `docs/elevenlabs.md`). Sus claves (`WHATSAPP_*`, `VOICE_TOOLS_KEY`) se añaden en *Environment* de Render.
- **Comprobación rápida:** `…/healthz` debe responder `ok`.

## Otras opciones de alojamiento
El servidor es un programa Node 20+ sin dependencias raras: `cd server && npm ci && node server.mjs`, con las mismas variables de entorno. Sirve en Railway, Fly.io o un VPS. Detrás de un proxy, el servidor lee la IP real de la cabecera `X-Forwarded-For` para los límites.
