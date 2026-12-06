// Almacén de datos del piloto: profesionales, citas y ajustes en un JSON local.
// Toda la lógica de horarios, duración de servicios, disponibilidad y asignación de profesional vive aquí,
// y la usan el agente (web, WhatsApp y teléfono) y el panel.
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
export const WEB_DIR = path.resolve(here, "../web");
const DATA_DIR = path.join(here, "data");
const DB_FILE = path.join(DATA_DIR, "db.json");
export const TZ = "Europe/Madrid";

/* ---------- Datos de la peluquería (misma fuente que la web: web/js/data.js) ---------- */
export function loadSite() {
  const ctx = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(WEB_DIR, "js/data.js"), "utf8"), ctx);
  return ctx.window;
}
export const SITE_DATA = loadSite();

// Catálogo plano de servicios (cada uno sabe su categoría)
export const SERVICE_LIST = SITE_DATA.SERVICES.flatMap((c) => c.items.map((i) => ({ ...i, cat: c.id, catTitle: c.title })));
export const BOOKABLE = SERVICE_LIST.filter((s) => s.reservable !== false);
export const svc = (id) => SERVICE_LIST.find((s) => s.id === id);

/* ---------- Utilidades de fecha/hora ---------- */
export const toMin = (t) => { const [h, m] = String(t).split(":").map(Number); return h * 60 + m; };
export const toHHMM = (m) => { m = ((m % 1440) + 1440) % 1440; return String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"); };
export const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || "") && !isNaN(new Date(s + "T12:00:00Z"));
export const isTime = (s) => /^([01]\d|2[0-3]):[0-5]\d$/.test(s || "");
export function nowLocal() {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
    .formatToParts(new Date()).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}` };
}
export function addDays(date, n) { const d = new Date(date + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
export const weekday = (date) => new Date(date + "T12:00:00Z").getUTCDay();
export const fmtDate = (date) => new Date(date + "T12:00:00Z").toLocaleDateString("es-ES", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" });
export const normPhone = (s) => String(s || "").replace(/\D/g, "").slice(-9);
const norm = (x) => String(x || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();

// Franjas de apertura de un día (["10:00–20:00"]) y su versión en minutos
export function windowsFor(date) {
  const wd = weekday(date);
  const row = SITE_DATA.SITE.hours.find((h) => h.dias.includes(wd));
  return row ? row.slots : [];
}
const parseWin = (w) => { const [a, b] = w.split(/[–-]/).map((x) => toMin(x.trim())); return [a, b <= a ? b + 1440 : b]; };

/* ---------- Base de datos ---------- */
const DEFAULT_SETTINGS = {
  intervaloMin: 15,           // cada cuántos minutos se ofrecen horas de inicio
  margenMin: 10,              // tiempo libre entre una cita y la siguiente del mismo profesional (limpieza, cobro)
  antelacionMinMin: 60,       // no se reserva para dentro de menos de X min
  duracionMaxAgenteMin: 240   // citas más largas: el agente crea una solicitud y el equipo confirma
};
const defaultStaff = () => SITE_DATA.TEAM.map((t) => ({ id: t.id, nombre: t.name, rol: t.role.es, cats: [...t.cats], libre: [...(t.libre || [])], activo: true }));

let db = null;
export const newId = (p) => p + crypto.randomBytes(4).toString("hex");
function newCode() {
  const A = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let c; do { c = "RZ-" + Array.from(crypto.randomBytes(4), (b) => A[b % A.length]).join(""); } while (db && db.citas.some((r) => r.codigo === c));
  return c;
}

// Duración, precio y categorías de una lista de servicios
export function summarize(ids) {
  const l = (ids || []).map(svc).filter(Boolean);
  return { min: l.reduce((s, x) => s + x.min, 0), precio: l.reduce((s, x) => s + x.p, 0), desde: l.some((x) => x.desde),
    cats: [...new Set(l.map((x) => x.cat))], nombres: l.map((x) => x.n.es), consulta: l.some((x) => x.consulta) };
}

function seedCitas(d) {
  const today = nowLocal().date, now = toMin(nowLocal().time);
  // Clientes de ejemplo (nombre, teléfono) y observaciones típicas según el servicio
  const women = [["Laura Martínez", "611223344"], ["Carmen Ruiz", "633445566"], ["Ana Soler", "655667788"], ["Sofía Navarro", "677889900"], ["Elena Vidal", "699001122"],
    ["Marta Llopis", "612345678"], ["Julia Benet", "623456789"], ["Paula Sanz", "634567890"], ["Irene Mas", "645678901"], ["Rosa Climent", "656789012"]];
  const men = [["Jordi Puig", "622334455"], ["Miguel Ortega", "666778899"], ["Tom Becker", "644556677"], ["David Gil", "688990011"], ["Pau Ferrer", "600112233"], ["Hugo Ribes", "667890123"]];
  const notes = { "tinte-raiz": "Primera vez que se tiñe aquí: prueba de sensibilidad hecha el martes.", "canas-natural": "Cuero cabelludo sensible.", balayage: "Trae foto de referencia: rubio miel.",
    "corte-rizos": "Rizo 3A. No usar plancha.", ondas: "Boda el sábado: quiere probar ondas.", "corte-caballero": "Degradado bajo.", "corte-infantil": "Viene con su hijo de 6 años.", recogido: "Alergia al níquel (horquillas)." };
  const plan = [
    ["09:30", ["corte-caballero"], "agente"], ["10:00", ["balayage"], "agente"], ["10:00", ["corte-caballero"], "manual"], ["10:30", ["corte-largo"], "agente"],
    ["11:00", ["tinte-raiz"], "agente"], ["11:30", ["corte-infantil"], "manual"], ["12:00", ["corte-barba"], "agente"], ["12:30", ["brushing"], "manual"],
    ["13:00", ["contouring"], "agente"], ["13:30", ["corte-rizos"], "agente"], ["16:00", ["corte-corto", "hidratacion"], "agente"], ["16:30", ["barba"], "agente"],
    ["17:00", ["canas-natural"], "manual"], ["17:30", ["corte-caballero"], "agente"], ["18:00", ["ondas"], "agente"], ["18:00", ["reconstruccion"], "agente"],
    ["18:30", ["corte-largo"], "manual"], ["19:00", ["recogido"], "agente"]
  ];
  let kw = 0, km = 0;
  for (let o = 0; o < 8; o++) {
    const date = addDays(today, o);
    if (!windowsFor(date).length) continue;
    plan.forEach(([hora, servicios, origen], i) => {
      if ((i * 3 + o) % 5 === 4) return;              // deja huecos variados cada día
      const sum = summarize(servicios);
      if (!startTimes(date, sum.min, d.ajustes).includes(hora)) return;
      const a = assignStaff(d, date, hora, servicios, null);
      if (!a) return;
      const isMen = sum.cats.includes("barberia") || servicios.includes("corte-caballero");
      const [nombre, telefono] = isMen ? men[km++ % men.length] : women[kw++ % women.length];
      const observaciones = (i + o) % 2 ? notes[servicios[0]] || "" : "";
      const past = date === today && toMin(hora) + sum.min <= now;
      d.citas.push({ id: newId("c"), codigo: newCode(), fecha: date, hora, servicios, duracion: sum.min, precio: sum.precio, desde: sum.desde,
        profesional: a.profesional, elegido: false, nombre, telefono, estado: past ? "completada" : "confirmada", observaciones, notasInternas: "",
        origen, canal: origen === "agente" ? ["web", "whatsapp", "telefono"][(i + o) % 3] : null, creada: new Date().toISOString(), actualizada: new Date().toISOString() });
    });
  }
  // una solicitud de novia pendiente de confirmar
  const f = Array.from({ length: 20 }, (_, i) => addDays(today, 10 + i)).find((x) => weekday(x) === 6);
  d.citas.push({ id: newId("c"), codigo: newCode(), fecha: f, hora: "10:00", servicios: ["novia"], duracion: 90, precio: 220, desde: true, profesional: null, elegido: false,
    nombre: "Marina Escrivà", telefono: "634112233", estado: "pendiente", observaciones: "Boda en Alboraia, 16 personas en el cortejo. Quiere prueba dos semanas antes.", notasInternas: "",
    origen: "agente", canal: "whatsapp", creada: new Date().toISOString(), actualizada: new Date().toISOString() });
}

export function load() {
  if (db) return db;
  try { db = JSON.parse(fs.readFileSync(DB_FILE, "utf8")); }
  catch { db = null; }
  if (!db || !Array.isArray(db.citas) || !Array.isArray(db.profesionales)) resetDemo();
  db.ajustes = { ...DEFAULT_SETTINGS, ...(db.ajustes || {}) };
  return db;
}
export function save() { fs.mkdirSync(DATA_DIR, { recursive: true }); fs.writeFileSync(DB_FILE + ".tmp", JSON.stringify(db, null, 2)); fs.renameSync(DB_FILE + ".tmp", DB_FILE); }
export function resetDemo() {
  db = { profesionales: defaultStaff(), ajustes: { ...DEFAULT_SETTINGS }, citas: [] };
  seedCitas(db);
  save();
  return db;
}

/* ---------- Horarios y disponibilidad ---------- */
export const ACTIVE = ["confirmada", "en_curso", "pendiente"]; // estados que cuentan como cita viva

// Horas en las que puede empezar una cita de "dur" minutos (debe terminar antes del cierre)
export function startTimes(date, dur = 0, s = load().ajustes) {
  const out = [];
  for (const w of windowsFor(date)) {
    const [a, b] = parseWin(w);
    for (let t = a; t + Math.max(dur, s.intervaloMin) <= b && t < 1440; t += s.intervaloMin) out.push(toHHMM(t));
  }
  return out;
}

const staffById = (d, id) => d.profesionales.find((p) => p.id === id);
export const staffName = (id, d = load()) => staffById(d, id)?.nombre || null;
// Encuentra un profesional por id, nombre completo o solo el nombre ("Irene")
export function findStaff(q, d = load()) {
  const n = norm(q); if (!n) return null;
  return d.profesionales.find((p) => p.id === n || norm(p.nombre) === n) || d.profesionales.find((p) => norm(p.nombre).split(" ")[0] === n.split(" ")[0]) || null;
}
export const canDo = (p, cats, date) => p.activo && !(date && p.libre.includes(weekday(date))) && cats.every((c) => p.cats.includes(c));

// ¿Está libre el profesional de start a start+dur, respetando el margen entre citas?
function staffFree(d, staffId, date, start, dur, excludeId) {
  const m = d.ajustes.margenMin, end = start + dur;
  return !d.citas.some((r) => r.id !== excludeId && r.fecha === date && r.profesional === staffId && ACTIVE.includes(r.estado) &&
    start < toMin(r.hora) + r.duracion + m && toMin(r.hora) < end + m);
}
export const bookedMinutes = (d, staffId, date) => d.citas.filter((r) => r.fecha === date && r.profesional === staffId && ACTIVE.includes(r.estado)).reduce((s, r) => s + r.duracion, 0);

// Elige profesional: el pedido si puede, o el que esté libre, haga esos servicios y tenga menos carga ese día
export function assignStaff(d, date, time, ids, prefer, excludeId, dur) {
  const sum = summarize(ids), min = dur || sum.min, start = toMin(time);
  const list = d.profesionales.filter((p) => (!prefer || p.id === prefer) && canDo(p, sum.cats, date) && staffFree(d, p.id, date, start, min, excludeId));
  if (!list.length) return null;
  list.sort((a, b) => bookedMinutes(d, a.id, date) - bookedMinutes(d, b.id, date));
  return { profesional: list[0].id, nombre: list[0].nombre, duracion: min, precio: sum.precio, desde: sum.desde };
}

// Comprueba si se puede dar una cita. Devuelve { ok, motivo?, asignacion? }
export function checkSlot(date, time, ids, prefer, { excludeId, ignoreRules, dur } = {}) {
  const d = load(), s = d.ajustes, now = nowLocal();
  if (!isDate(date)) return { ok: false, motivo: "fecha_invalida" };
  if (!isTime(time)) return { ok: false, motivo: "hora_invalida" };
  if (!Array.isArray(ids) || !ids.length || ids.some((id) => !svc(id))) return { ok: false, motivo: "servicio_inexistente" };
  if (ids.some((id) => svc(id).reservable === false)) return { ok: false, motivo: "servicio_no_reservable" };
  const sum = summarize(ids), min = dur || sum.min;
  if (!ignoreRules) {
    if (date < now.date || (date === now.date && toMin(time) < toMin(now.time) + s.antelacionMinMin)) return { ok: false, motivo: "fecha_pasada_o_muy_proxima" };
    if (!windowsFor(date).length) return { ok: false, motivo: "cerrado_ese_dia" };
    if (!startTimes(date, min).includes(time)) return { ok: false, motivo: "hora_fuera_de_horario" };
  }
  if (prefer) {
    const p = staffById(d, prefer);
    if (!p || !p.activo) return { ok: false, motivo: "profesional_inexistente" };
    if (!sum.cats.every((c) => p.cats.includes(c))) return { ok: false, motivo: "profesional_no_hace_servicio" };
    if (p.libre.includes(weekday(date))) return { ok: false, motivo: "profesional_libra_ese_dia" };
  }
  const a = assignStaff(d, date, time, ids, prefer, excludeId, min);
  if (a) return { ok: true, asignacion: a };
  if (!d.profesionales.some((p) => canDo(p, sum.cats))) return { ok: false, motivo: "nadie_hace_servicio" };
  return { ok: false, motivo: prefer ? "profesional_ocupado" : "sin_hueco" };
}

// Horas libres de un día (para ofrecer alternativas)
export function freeTimes(date, ids, prefer, excludeId) {
  const min = summarize(ids).min;
  return startTimes(date, min).filter((t) => checkSlot(date, t, ids, prefer, { excludeId }).ok);
}
// Próximos días con hueco (fecha y primeras horas libres)
export function nextDays(fromDate, ids, prefer, n = 3, excludeId) {
  const out = [];
  for (let i = 0; i < 30 && out.length < n; i++) {
    const f = addDays(fromDate, i), l = windowsFor(f).length ? freeTimes(f, ids, prefer, excludeId) : [];
    if (l.length) out.push({ fecha: f, dia: fmtDate(f), primeras: l.slice(0, 4) });
  }
  return out;
}

/* ---------- Operaciones sobre citas ---------- */
export function createCita(data) {
  const d = load(), ts = new Date().toISOString(), sum = summarize(data.servicios);
  const r = { id: newId("c"), codigo: newCode(), fecha: data.fecha, hora: data.hora, servicios: [...data.servicios], duracion: +data.duracion || sum.min, precio: sum.precio, desde: sum.desde,
    profesional: data.profesional || null, elegido: !!data.elegido, nombre: String(data.nombre || "").trim(), telefono: String(data.telefono || "").trim(),
    estado: data.estado || "confirmada", observaciones: String(data.observaciones || "").trim(), notasInternas: String(data.notasInternas || "").trim(),
    origen: data.origen || "manual", canal: data.canal || null, creada: ts, actualizada: ts };
  d.citas.push(r); save();
  return r;
}
export function updateCita(id, changes) {
  const d = load(), r = d.citas.find((x) => x.id === id);
  if (!r) return null;
  for (const k of ["fecha", "hora", "servicios", "duracion", "profesional", "elegido", "nombre", "telefono", "estado", "observaciones", "notasInternas"]) if (changes[k] !== undefined) r[k] = changes[k];
  if (changes.servicios) { const sum = summarize(r.servicios); r.precio = sum.precio; r.desde = sum.desde; if (changes.duracion === undefined) r.duracion = sum.min; }
  r.duracion = +r.duracion; r.actualizada = new Date().toISOString(); save();
  return r;
}

// Busca citas futuras activas por nombre (sin distinguir mayúsculas ni acentos).
// "Juan Pedro" encuentra "Juan Pedro García" y al revés. Opcionalmente filtra por fecha y hora.
const normName = (x) => norm(x).replace(/[^a-z0-9ñ ]/g, " ").split(/\s+/).filter(Boolean);
export function findByName(nombre, fecha, hora) {
  const q = normName(nombre), today = nowLocal().date;
  if (!q.length) return [];
  return load().citas.filter((r) => {
    if (r.fecha < today || !ACTIVE.includes(r.estado)) return false;
    if (fecha && r.fecha !== fecha) return false;
    if (hora && r.hora !== hora) return false;
    const n = normName(r.nombre);
    return q.every((w) => n.includes(w)) || n.every((w) => q.includes(w));
  }).sort((a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora));
}

// Reglas de identificación de una cita: nombre + al menos un apellido, y teléfono de 9 dígitos o más
export function validName(n) { return String(n || "").trim().split(/\s+/).filter((w) => /\p{L}{2,}/u.test(w)).length >= 2; }
export function validPhone(t) { return String(t || "").replace(/\D/g, "").length >= 9; }
export const ID_ERROR = "Para la cita hacen falta nombre y al menos un apellido, y un teléfono de contacto (9 dígitos o más). Pídeselos al cliente.";
