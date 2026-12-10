// Servidor del piloto: sirve la web (carpeta web/), la API del chat, la del panel y la de huecos libres.
// Uso: node server.mjs   (variables: PORT, ANTHROPIC_API_KEY, PANEL_PIN)
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import Anthropic from "@anthropic-ai/sdk";
import * as S from "./store.mjs";
import { chat, PROVIDER, AGENT_LABEL } from "./agent.mjs";
import { whatsappRoute, whatsappEnabled } from "./whatsapp.mjs";
import { vozRoute, vozEnabled } from "./voz.mjs";

const PORT = +process.env.PORT || 5173;
const PIN = process.env.PANEL_PIN || "1234";
const PUBLIC = process.env.NODE_ENV === "production" || !!process.env.RENDER; // servidor en internet

/* ---------- Límites de uso (el servidor público gasta saldo de IA y protege el PIN) ---------- */
// IP real del cliente detrás del proxy del hosting
const clientIp = (req) => String(req.headers["x-forwarded-for"] || req.socket.remoteAddress || "").split(",")[0].trim();
const hits = new Map(); // clave -> marcas de tiempo
setInterval(() => { const lim = Date.now() - 3600e3; for (const [k, v] of hits) { const f = v.filter((t) => t > lim); f.length ? hits.set(k, f) : hits.delete(k); } }, 600e3).unref();
// true si ya se superó "max" usos de "key" en los últimos "ms"
function overLimit(key, max, ms, count = false) {
  const now = Date.now(), list = (hits.get(key) || []).filter((t) => t > now - ms);
  const over = list.length >= max;
  if (count) { list.push(now); }
  hits.set(key, list);
  return over;
}
const CHAT_PER_IP = +process.env.CHAT_LIMIT_PER_IP || 40;        // mensajes por IP cada 10 min
const CHAT_PER_DAY = +process.env.CHAT_LIMIT_PER_DAY || 1000;    // mensajes en total cada 24 h (tope de gasto)
const pinEq = (a, b) => { const x = Buffer.from(String(a || "")), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };
const MIME = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "application/javascript; charset=utf-8", ".json": "application/json",
  ".xml": "application/xml", ".txt": "text/plain; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".ico": "image/x-icon" };

S.load();

const send = (res, code, obj) => { res.writeHead(code, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }); res.end(JSON.stringify(obj)); };
const body = (req) => new Promise((ok, ko) => {
  // setEncoding evita romper letras con tilde si un carácter llega partido entre dos trozos
  let b = ""; req.setEncoding("utf8"); req.on("data", (c) => { b += c; if (b.length > 1e5) { ko(new Error("too big")); req.destroy(); } });
  req.on("end", () => { try { ok(b ? JSON.parse(b) : {}); } catch (e) { ko(e); } });
});

/* ---------- Validación de citas manuales ---------- */
const ESTADOS = ["confirmada", "pendiente", "en_curso", "completada", "cancelada", "no_presentado"];
const INACTIVE = ["cancelada", "no_presentado", "completada"];
function validateCita(b, partial) {
  const e = [];
  if ((!partial || b.fecha !== undefined) && !S.isDate(b.fecha)) e.push("fecha");
  if ((!partial || b.hora !== undefined) && !S.isTime(b.hora)) e.push("hora");
  if ((!partial || b.servicios !== undefined) && (!Array.isArray(b.servicios) || !b.servicios.length || b.servicios.some((id) => !S.svc(id)))) e.push("servicios");
  if (b.duracion != null && !(+b.duracion >= 5 && +b.duracion <= 600)) e.push("duración (5–600 min)");
  if ((!partial || b.nombre !== undefined) && !S.validName(b.nombre)) e.push("nombre y al menos un apellido");
  if ((!partial || b.telefono !== undefined) && !S.validPhone(b.telefono)) e.push("teléfono (9 dígitos o más)");
  if (b.estado !== undefined && !ESTADOS.includes(b.estado)) e.push("estado");
  if (b.profesional != null && b.profesional !== "auto" && !S.load().profesionales.some((p) => p.id === b.profesional)) e.push("profesional");
  return e;
}

// Resuelve el profesional de una cita manual. Devuelve { profesional } o { error, code } (409, se puede forzar)
function resolveStaff(b, excludeId) {
  const d = S.load(), dur = +b.duracion || S.summarize(b.servicios).min;
  if (INACTIVE.includes(b.estado)) return { profesional: b.profesional && b.profesional !== "auto" ? b.profesional : null };
  if (b.profesional && b.profesional !== "auto") {
    // profesional elegido a mano: avisar si está ocupado, libra o no hace el servicio
    const p = d.profesionales.find((x) => x.id === b.profesional), t = S.toMin(b.hora), warn = [];
    const clash = d.citas.filter((r) => r.id !== excludeId && r.fecha === b.fecha && r.profesional === p.id && S.ACTIVE.includes(r.estado) &&
      t < S.toMin(r.hora) + r.duracion + d.ajustes.margenMin && S.toMin(r.hora) < t + dur + d.ajustes.margenMin);
    if (clash.length) warn.push(`${p.nombre} ya tiene cita: ` + clash.map((r) => `${r.hora} ${r.nombre}`).join("; ") + ".");
    if (p.libre.includes(S.weekday(b.fecha))) warn.push(`${p.nombre} libra ese día.`);
    if (!p.activo) warn.push(`${p.nombre} está desactivado/a.`);
    const cats = S.summarize(b.servicios).cats.filter((c) => !p.cats.includes(c));
    if (cats.length) warn.push(`${p.nombre} no tiene marcada la especialidad: ${cats.join(", ")}.`);
    if (warn.length && !b.forzar) return { error: warn.join(" "), code: "conflicto" };
    return { profesional: p.id };
  }
  if (b.estado === "pendiente") return { profesional: null };
  const a = S.assignStaff(d, b.fecha, b.hora, b.servicios, null, excludeId, dur);
  if (a) return { profesional: a.profesional };
  if (!b.forzar) return { error: `Nadie del equipo que haga esos servicios está libre a las ${b.hora}. Puedes elegir a alguien a mano o guardarla sin asignar.`, code: "sin_profesional" };
  return { profesional: null };
}
function hoursWarning(b) {
  if (b.forzar) return null;
  const dur = +b.duracion || S.summarize(b.servicios).min;
  if (!S.windowsFor(b.fecha).length) return "Ese día el estudio está cerrado.";
  if (!S.startTimes(b.fecha, dur).includes(b.hora)) return `A las ${b.hora} esa cita (${dur} min) queda fuera del horario de ese día (${S.windowsFor(b.fecha).join(", ")}).`;
  return null;
}

/* ---------- API ---------- */
const huecosCache = { t: 0, v: null };
async function api(req, res, url) {
  const p = url.pathname, m = req.method;

  if (p === "/api/chat" && m === "POST") {
    const ip = clientIp(req);
    if (overLimit("chat:" + ip, CHAT_PER_IP, 600e3, true)) return send(res, 429, { error: "Has enviado muchos mensajes seguidos. Espera unos minutos o llámanos." });
    if (overLimit("chat:total", CHAT_PER_DAY, 86400e3, true)) return send(res, 429, { error: "El asistente ha alcanzado su límite de hoy. Llámanos o escríbenos por WhatsApp." });
    const b = await body(req);
    if (!b.sessionId || !String(b.mensaje || "").trim()) return send(res, 400, { error: "Falta el mensaje" });
    try { return send(res, 200, await chat("web:" + String(b.sessionId).slice(0, 64), b.mensaje, { canal: "web" })); }
    catch (e) {
      console.error("chat:", e?.status || "", e?.message);
      if (e instanceof Anthropic.AuthenticationError || e?.status === 401 || e?.status === 403 || /api.?key|credential|auth/i.test(e?.message || ""))
        return send(res, 503, { error: "El asistente no está configurado: falta o no es válida la clave de la IA (" + (PROVIDER === "gemini" ? "GEMINI_API_KEY" : "ANTHROPIC_API_KEY") + ") en server/.env." });
      if (e instanceof Anthropic.RateLimitError || e?.status === 429) return send(res, 503, { error: "Hay mucha demanda ahora mismo. Prueba en unos segundos." });
      return send(res, 502, { error: "El asistente no está disponible ahora mismo. Inténtalo de nuevo o llámanos." });
    }
  }

  // Público: próximo hueco libre para un corte (lo muestra la portada). Se cachea 60 s.
  if (p === "/api/huecos" && m === "GET") {
    if (Date.now() - huecosCache.t > 60e3) {
      const days = S.nextDays(S.nowLocal().date, ["corte-largo"], null, 1);
      huecosCache.v = days.length ? { fecha: days[0].fecha, hora: days[0].primeras[0], hoy: days[0].fecha === S.nowLocal().date } : null;
      huecosCache.t = Date.now();
    }
    return send(res, 200, { proximo: huecosCache.v });
  }

  if (!p.startsWith("/api/panel/")) return send(res, 404, { error: "No existe" });
  const ipKey = "pin:" + clientIp(req);
  if (overLimit(ipKey, 8, 15 * 60e3)) return send(res, 429, { error: "Demasiados intentos con PIN incorrecto. Espera 15 minutos." });
  if (!pinEq(req.headers["x-panel-pin"], PIN)) { overLimit(ipKey, 8, 15 * 60e3, true); return send(res, 401, { error: "PIN incorrecto" }); }
  const d = S.load(), r = p.slice("/api/panel/".length).split("/");

  if (r[0] === "login") return send(res, 200, { ok: true });

  if (r[0] === "estado" && m === "GET") {
    const today = S.nowLocal().date;
    // sin fecha: hoy, o el próximo día que abre si hoy está cerrado
    let fecha = S.isDate(url.searchParams.get("fecha")) ? url.searchParams.get("fecha") : today;
    if (!url.searchParams.get("fecha")) for (let i = 0; i < 7 && !S.windowsFor(fecha).length; i++) fecha = S.addDays(fecha, 1);
    const live = (x) => S.ACTIVE.includes(x.estado) || x.estado === "completada";
    return send(res, 200, {
      hoy: today, ahora: S.nowLocal().time, fecha, dia: S.fmtDate(fecha), franjas: S.windowsFor(fecha), horas: S.startTimes(fecha, 0),
      profesionales: d.profesionales, ajustes: d.ajustes,
      citas: d.citas.filter((x) => x.fecha === fecha).sort((a, b) => a.hora.localeCompare(b.hora)),
      recientes: d.citas.filter((x) => Date.now() - Date.parse(x.actualizada) < 15 * 60e3).map((x) => ({ id: x.id, actualizada: x.actualizada, creada: x.creada, origen: x.origen, canal: x.canal, nombre: x.nombre, fecha: x.fecha, hora: x.hora, servicios: x.servicios, estado: x.estado })),
      pendientes: d.citas.filter((x) => x.estado === "pendiente" && x.fecha >= today).sort((a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora)),
      // semana (lunes a domingo) del día que se está viendo
      proximos: Array.from({ length: 7 }, (_, i) => { const f = S.addDays(S.addDays(fecha, -((S.weekday(fecha) + 6) % 7)), i); const l = d.citas.filter((x) => x.fecha === f && live(x) && x.estado !== "pendiente");
        return { fecha: f, citas: l.length, importe: l.reduce((s, x) => s + x.precio, 0), cerrado: !S.windowsFor(f).length }; })
    });
  }

  if (r[0] === "sugerir" && m === "POST") {
    const b = await body(req);
    if (!S.isDate(b.fecha) || !S.isTime(b.hora) || !Array.isArray(b.servicios) || !b.servicios.length) return send(res, 400, { error: "Datos incompletos" });
    const dur = +b.duracion || S.summarize(b.servicios).min;
    const a = S.assignStaff(d, b.fecha, b.hora, b.servicios, null, b.excluir, dur);
    // quién está libre a esa hora (para marcar en el formulario)
    const libres = d.profesionales.filter((x) => S.assignStaff(d, b.fecha, b.hora, b.servicios, x.id, b.excluir, dur)).map((x) => x.id);
    return send(res, 200, { asignacion: a, libres, duracion: dur, fin: S.toHHMM(S.toMin(b.hora) + dur) });
  }

  if (r[0] === "citas") {
    if (m === "POST" && !r[1]) {
      const b = await body(req), errs = validateCita(b);
      if (errs.length) return send(res, 400, { error: "Revisa: " + errs.join(", ") });
      const hw = hoursWarning(b); if (hw) return send(res, 409, { error: hw, code: "fuera_horario" });
      const t = resolveStaff(b); if (t.error) return send(res, 409, t);
      return send(res, 201, S.createCita({ ...b, profesional: t.profesional, elegido: !!(b.profesional && b.profesional !== "auto"), origen: "manual" }));
    }
    const cur = d.citas.find((x) => x.id === r[1]);
    if (!cur) return send(res, 404, { error: "Cita no encontrada" });
    if (m === "PUT") {
      const b = await body(req), errs = validateCita(b, true);
      if (errs.length) return send(res, 400, { error: "Revisa: " + errs.join(", ") });
      const merged = { ...cur, ...b };
      const moved = ["fecha", "hora", "servicios", "duracion", "profesional", "estado"].some((k) => b[k] !== undefined && JSON.stringify(b[k]) !== JSON.stringify(cur[k]));
      const ch = { ...b }; delete ch.forzar;
      if (moved) {
        if (merged.fecha !== cur.fecha || merged.hora !== cur.hora || merged.duracion !== cur.duracion) { const hw = hoursWarning(merged); if (hw) return send(res, 409, { error: hw, code: "fuera_horario" }); }
        // "auto" = reasignar; si no se envía profesional se comprueba el actual
        const t = resolveStaff({ ...merged, profesional: b.profesional === "auto" ? null : merged.profesional }, cur.id);
        if (t.error) return send(res, 409, t);
        ch.profesional = t.profesional;
        if (b.profesional !== undefined) ch.elegido = b.profesional !== "auto";
      }
      return send(res, 200, S.updateCita(cur.id, ch));
    }
    if (m === "DELETE") { d.citas = d.citas.filter((x) => x.id !== cur.id); S.save(); return send(res, 200, { ok: true }); }
  }

  if (r[0] === "profesionales") {
    const cats = S.SITE_DATA.SERVICES.map((c) => c.id);
    const clean = (b, base = {}) => ({ ...base, nombre: String(b.nombre ?? base.nombre ?? "").trim().slice(0, 60), rol: String(b.rol ?? base.rol ?? "").trim().slice(0, 60),
      cats: (Array.isArray(b.cats) ? b.cats : base.cats || []).filter((c) => cats.includes(c)),
      libre: (Array.isArray(b.libre) ? b.libre : base.libre || []).map(Number).filter((x) => x >= 0 && x <= 6), activo: b.activo ?? base.activo ?? true });
    if (m === "POST" && !r[1]) {
      const b = await body(req), t = clean(b);
      if (!t.nombre || !t.cats.length) return send(res, 400, { error: "Nombre y al menos una especialidad son obligatorios" });
      if (d.profesionales.some((x) => x.nombre.toLowerCase() === t.nombre.toLowerCase())) return send(res, 409, { error: "Ya hay alguien con ese nombre" });
      const nt = { id: S.newId("p"), ...t }; d.profesionales.push(nt); S.save(); return send(res, 201, nt);
    }
    const t = d.profesionales.find((x) => x.id === r[1]);
    if (!t) return send(res, 404, { error: "Profesional no encontrado" });
    if (m === "PUT") {
      const b = await body(req), n = clean(b, t);
      if (!n.nombre || !n.cats.length) return send(res, 400, { error: "Nombre y al menos una especialidad son obligatorios" });
      if (d.profesionales.some((x) => x.id !== t.id && x.nombre.toLowerCase() === n.nombre.toLowerCase())) return send(res, 409, { error: "Ya hay alguien con ese nombre" });
      Object.assign(t, n); S.save(); return send(res, 200, t);
    }
    if (m === "DELETE") {
      const today = S.nowLocal().date;
      const fut = d.citas.filter((x) => x.fecha >= today && S.ACTIVE.includes(x.estado) && x.profesional === t.id);
      if (fut.length) return send(res, 409, { error: `${t.nombre} tiene ${fut.length} cita(s) futuras. Reasígnalas o desactívale en vez de borrar.` });
      d.profesionales = d.profesionales.filter((x) => x.id !== t.id); S.save(); return send(res, 200, { ok: true });
    }
  }

  if (r[0] === "ajustes" && m === "PUT") {
    const b = await body(req), a = d.ajustes;
    for (const [k, lo, hi] of [["intervaloMin", 5, 60], ["margenMin", 0, 60], ["antelacionMinMin", 0, 1440], ["duracionMaxAgenteMin", 30, 600]])
      if (b[k] !== undefined) { const v = parseInt(b[k], 10); if (isNaN(v) || v < lo || v > hi) return send(res, 400, { error: `${k} debe estar entre ${lo} y ${hi}` }); a[k] = v; }
    S.save(); return send(res, 200, a);
  }

  if (r[0] === "reset-demo" && m === "POST") { S.resetDemo(); return send(res, 200, { ok: true }); }

  return send(res, 404, { error: "No existe" });
}

/* ---------- Estáticos ---------- */
function serveStatic(req, res, url) {
  let rel = decodeURIComponent(url.pathname);
  if (rel === "/") rel = "/index.html";
  if (rel === "/panel" || rel === "/panel/") rel = "/panel.html";
  if (rel === "/servicios") rel = "/servicios.html";
  const file = path.resolve(S.WEB_DIR, "." + rel);
  if (!file.startsWith(S.WEB_DIR + path.sep)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }); return res.end("No encontrado"); }
    res.writeHead(200, { "Content-Type": MIME[path.extname(file).toLowerCase()] || "application/octet-stream", "Cache-Control": "no-cache" });
    res.end(data);
  });
}

http.createServer(async (req, res) => {
  // rutas raras ("//", "//x") no deben tumbar el servidor: se tratan como relativas y, si aun así fallan, 400
  let url;
  try { url = new URL(String(req.url || "/").replace(/^\/{2,}/, "/"), "http://localhost"); }
  catch { res.writeHead(400, { "Content-Type": "text/plain; charset=utf-8" }); return res.end("Petición no válida"); }
  if (url.pathname === "/healthz") { res.writeHead(200, { "Content-Type": "text/plain" }); return res.end("ok"); } // para el control de salud del hosting
  try {
    if (await whatsappRoute(req, res, url)) return;
    if (await vozRoute(req, res, url)) return;
    if (url.pathname.startsWith("/api/")) return await api(req, res, url);
    serveStatic(req, res, url);
  } catch (e) {
    console.error(e);
    if (!res.headersSent) send(res, e instanceof SyntaxError ? 400 : 500, { error: e instanceof SyntaxError ? "JSON no válido" : "Error interno" });
  }
}).listen(PORT, () => {
  console.log(`Raíz · piloto en http://localhost:${PORT}  (panel: http://localhost:${PORT}/panel, PIN ${PIN === "1234" ? "1234 (cámbialo con PANEL_PIN)" : "configurado"})`);
  if (PUBLIC && PIN === "1234") console.log("⚠️  AVISO: servidor público con el PIN de demostración (1234). Define PANEL_PIN antes de compartir el enlace.");
  console.log("Agente: " + AGENT_LABEL);
  console.log("Teléfono (ElevenLabs): " + (vozEnabled() ? "herramientas activas en /api/voz/*" : "desactivado (falta VOICE_TOOLS_KEY en .env)"));
  console.log("WhatsApp: " + (whatsappEnabled() ? "activo (webhook en /webhook/whatsapp)" : "desactivado (faltan WHATSAPP_* en .env)"));
  const hasKey = PROVIDER === "gemini" ? process.env.GEMINI_API_KEY : process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN;
  if (!hasKey) console.log("Aviso: sin clave de IA en server/.env el chat no responderá (el panel sí funciona). Mira server/.env.example.");
});
