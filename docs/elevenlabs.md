# Agente telefónico con ElevenLabs (demo)

ElevenLabs pone la voz, entiende al cliente y decide qué decir. Para consultar y gestionar citas llama a las **herramientas** de nuestro servidor (`/api/voz/*`), que usan el mismo sistema que la web, WhatsApp y el panel. Las citas hechas por teléfono aparecen en el panel con la etiqueta **📞 Teléfono**.

## Antes de empezar
1. El servidor tiene que estar en marcha (`npm start` en `server/`) y accesible desde internet con el túnel:
   ```powershell
   cloudflared tunnel --url http://localhost:5173
   ```
   Apunta la dirección `https://….trycloudflare.com` (la llamaremos **BASE**). Cambia cada vez que se reinicia el túnel: entonces hay que actualizar la URL de cada herramienta en ElevenLabs.
2. En `server/.env` está `VOICE_TOOLS_KEY`: es la clave que ElevenLabs enviará en la cabecera `X-Agent-Key`. Cópiala de ahí (no la compartas).
3. El texto del agente está siempre actualizado (con los servicios, el equipo y las políticas de `web/js/data.js`) en: **BASE/api/voz/prompt**. Ábrelo en el navegador y cópialo entero.

## 1. Crear el agente
1. Crea una cuenta en **elevenlabs.io** (el plan gratuito permite probar).
2. Menú izquierdo → **Agents** → **Create agent** → plantilla en blanco (*Blank*).
3. Nombre: `Raíz · Citas`.
4. En la pestaña **Agent**:
   - **Agent language:** Spanish (Español).
   - **First message:** `Raíz, estudio de peluquería, buenas. Soy el asistente de citas. ¿En qué te puedo ayudar?`
   - **System prompt:** pega el texto de BASE/api/voz/prompt.
   - **LLM:** uno rápido (p. ej. un modelo *Flash/Haiku/mini*). Por teléfono importa más la rapidez que en el chat.
5. En **Voice:** elige una voz en **español de España**. Pruébala con el botón de reproducir.
6. **Herramientas de sistema:** activa **End call** (colgar al terminar).

## 2. Añadir las herramientas
En el agente → **Tools** → **Add tool** → **Webhook**, una por cada fila de abajo. En todas:
- **Method:** `POST`
- **URL:** `BASE/api/voz/<nombre>` (por ejemplo `https://xxx.trycloudflare.com/api/voz/crear_cita`)
- **Headers:** `X-Agent-Key` = el valor de `VOICE_TOOLS_KEY` (mejor guardado como *secret* de ElevenLabs)
- **Body parameters:** los de la tabla, con el tipo, la descripción y si es obligatorio. Los valores los rellena el agente (*LLM prompt*).

`servicios` es una lista de ids de servicio (los que aparecen entre corchetes en el prompt, p. ej. `corte-largo`). Si ElevenLabs no permite listas, decláralo como *string* con la descripción "ids separados por comas": el servidor acepta las dos formas.

| Herramienta (name) | Descripción (description) | Parámetros del cuerpo |
|---|---|---|
| `fecha_actual` | Devuelve la fecha y hora actuales en Valencia y un calendario de los próximos días. Úsala antes de gestionar cualquier cita. | (ninguno) |
| `consultar_disponibilidad` | Comprueba si hay hueco. Sin hora, devuelve todas las horas libres de ese día y, si no hay, los próximos días con hueco. | `fecha` string oblig. "YYYY-MM-DD" · `servicios` lista oblig. · `hora` string opc. "HH:MM" · `profesional` string opc. "nombre del estilista o vacío" |
| `crear_cita` | Crea una cita confirmada, solo tras comprobar disponibilidad y con el sí del cliente. | `fecha` string oblig. · `hora` string oblig. · `servicios` lista oblig. · `nombre` string oblig. "Nombre y al menos un apellido" · `telefono` string oblig. · `profesional` string opc. · `observaciones` string opc. |
| `buscar_cita` | Busca las citas futuras activas a nombre de un cliente. | `nombre` string oblig. · `fecha` string opc. |
| `modificar_cita` | Cambia una cita localizada por nombre. Solo enviar lo que cambia. | `nombre` string oblig. · `fecha_actual` string opc. · `hora_actual` string opc. · `fecha` string opc. · `hora` string opc. · `servicios` lista opc. "lista completa nueva" · `profesional` string opc. · `observaciones` string opc. |
| `cancelar_cita` | Cancela una cita localizada por nombre (y día/hora si tiene varias). | `nombre` string oblig. · `fecha` string opc. · `hora` string opc. |
| `solicitud_consulta` | Registra una solicitud pendiente (novias, keratina, color fantasía o citas muy largas); el equipo llamará para confirmar. | `fecha` string oblig. · `hora` string oblig. · `servicios` lista oblig. · `nombre` string oblig. · `telefono` string oblig. · `observaciones` string opc. |

Las herramientas responden siempre con JSON. Si algo no es posible, devuelven `{"error": "..."}` con el motivo, y alternativas cuando las hay (`horasLibresEseDia`, `proximosDiasConHueco`), para que el agente se lo explique al cliente.

## 3. Probar sin número de teléfono
En el agente, pulsa **Test AI agent**: hablas con él por el micrófono del navegador. Pide una cita completa (por ejemplo, "corte y peinado con Irene el viernes por la tarde") y comprueba que aparece en el panel (`/panel`) con la etiqueta 📞 Teléfono. En la consola del servidor verás cada herramienta que usa (`voz: crear_cita → ok`).

## 4. Número de teléfono (cuando la demo funcione)
- **Prueba:** en ElevenLabs → **Phone numbers** → importar un número de **Twilio** (cuenta de prueba con número de EE. UU.).
- **Peluquería real:** número español (+34) en Twilio o por SIP, y en la operadora del salón un **desvío** al número del agente (por ejemplo, "si no se contesta en 15 segundos", ideal cuando todo el equipo está con clientes).
