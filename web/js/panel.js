/* Panel de la peluquería: agenda por profesional, citas manuales, equipo y ajustes. */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var toMin = function (t) { var p = t.split(":"); return +p[0] * 60 + +p[1]; };
  var toHHMM = function (m) { m = ((m % 1440) + 1440) % 1440; return String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"); };
  var addDays = function (f, n) { var d = new Date(f + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  var dayName = function (f, opt) { return new Date(f + "T12:00:00Z").toLocaleDateString("es-ES", Object.assign({ timeZone: "UTC" }, opt)); };
  var weekday = function (f) { return new Date(f + "T12:00:00Z").getUTCDay(); };
  var money = function (n) { return n.toLocaleString("es-ES", { maximumFractionDigits: 2 }) + " €"; };
  var dur = function (m) { var h = Math.floor(m / 60), r = m % 60; return h ? h + " h" + (r ? " " + String(r).padStart(2, "0") : "") : m + " min"; };

  // Catálogo de servicios (de web/js/data.js)
  var CATS = window.SERVICES, SVC = {};
  CATS.forEach(function (c) { c.items.forEach(function (i) { SVC[i.id] = Object.assign({ cat: c.id }, i); }); });
  var catTitle = function (id) { var c = CATS.find(function (x) { return x.id === id; }); return c ? c.title.es : id; };
  var svcNames = function (ids) { return ids.map(function (id) { return SVC[id] ? SVC[id].n.es : id; }).join(" + "); };
  var DAYS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"], DAYS_L = ["domingos", "lunes", "martes", "miércoles", "jueves", "viernes", "sábados"];

  var ACTIVE = ["confirmada", "en_curso", "pendiente"];
  var ESTADO = { confirmada: "Confirmada", pendiente: "Pendiente", en_curso: "En curso", completada: "Completada", cancelada: "Cancelada", no_presentado: "No vino" };
  var ALERT = /alerg|al[eè]rg|allerg|sensib|irrita|primera vez|first time|embaraz|pregnan|picor|dermat/i;
  var CANAL = { whatsapp: "💬 WhatsApp", telefono: "📞 Teléfono", web: "🤖 Web" };

  var pin = sessionStorage.getItem("panelPin") || "";
  var st = { tab: "agenda", fecha: null, data: null, seen: null, dayCache: {} };

  /* ---------- API ---------- */
  function api(method, url, body) {
    return fetch(url, { method: method, headers: { "Content-Type": "application/json", "X-Panel-Pin": pin }, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (j) {
          if (r.status === 401) { logout(); throw j; }
          if (!r.ok) { j.status = r.status; throw j; }
          return j;
        });
      });
  }
  function toast(msg, cls) {
    var t = document.createElement("div"); t.className = "toast " + (cls || ""); t.textContent = msg;
    $("#toasts").appendChild(t); setTimeout(function () { t.remove(); }, 5000);
  }

  /* ---------- Acceso ---------- */
  function logout() { pin = ""; sessionStorage.removeItem("panelPin"); $("#app").hidden = true; $("#login").hidden = false; }
  $("#loginForm").addEventListener("submit", function (e) {
    e.preventDefault(); pin = e.target.pin.value.trim();
    api("POST", "/api/panel/login").then(function () { sessionStorage.setItem("panelPin", pin); start(); })
      .catch(function () { var x = $("#loginErr"); x.textContent = "PIN incorrecto."; x.hidden = false; });
  });
  function start() { $("#login").hidden = true; $("#app").hidden = false; load(); }

  /* ---------- Carga y refresco ---------- */
  function load(silent) {
    return api("GET", "/api/panel/estado" + (st.fecha ? "?fecha=" + st.fecha : "")).then(function (d) {
      notifyChanges(d, silent);
      st.data = d; st.fecha = d.fecha; st.dayCache[d.fecha] = d.citas;
      $("#live").classList.remove("off");
      render();
    }).catch(function (e) { if (e && e.status !== 401) $("#live").classList.add("off"); });
  }
  // Avisos de citas nuevas o cambiadas por el asistente desde el último refresco
  function notifyChanges(d, silent) {
    var prev = st.seen; st.seen = {}; st.fresh = {};
    d.recientes.forEach(function (r) { st.seen[r.id] = r.actualizada; });
    if (!prev || silent) return;
    d.recientes.forEach(function (r) {
      if (prev[r.id] === r.actualizada || r.origen !== "agente") return;
      st.fresh[r.id] = 1;
      var cuando = dayName(r.fecha, { weekday: "short", day: "numeric", month: "short" }) + " " + r.hora;
      var txt = !(r.id in prev) && r.creada === r.actualizada
        ? (r.estado === "pendiente" ? "Solicitud para confirmar" : "Nueva cita") + " (" + (CANAL[r.canal] || "asistente") + "): " + r.nombre + " · " + svcNames(r.servicios) + " · " + cuando
        : (r.estado === "cancelada" ? "El asistente ha cancelado: " : "El asistente ha cambiado: ") + r.nombre + " · " + cuando;
      toast(txt, "agent");
    });
  }
  setInterval(function () { if (pin && !$("#app").hidden && !$("#resDlg").open && !document.hidden) load(); }, 8000);

  /* ---------- Pestañas ---------- */
  $$(".tabs button").forEach(function (b) {
    b.onclick = function () {
      st.tab = b.dataset.tab;
      $$(".tabs button").forEach(function (x) { x.setAttribute("aria-selected", x === b); });
      $$(".tab-panel").forEach(function (p) { p.hidden = p.id !== "tab-" + st.tab; });
      render();
    };
  });
  function render() { if (!st.data) return; renderAgenda(); renderStaff(); renderSettings(); }

  /* ---------- Agenda ---------- */
  $("#dayPick").onchange = function (e) { if (e.target.value) { st.fecha = e.target.value; load(true); } };
  $("#prevDay").onclick = function () { st.fecha = addDays(st.fecha, -1); load(true); };
  $("#nextDay").onclick = function () { st.fecha = addDays(st.fecha, 1); load(true); };
  $("#todayBtn").onclick = function () { st.fecha = st.data.hoy; load(true); };
  $("#q").oninput = renderList; $("#showCancelled").onchange = renderList; $("#staffFilter").onchange = renderList;

  function staff(id) { return st.data.profesionales.find(function (x) { return x.id === id; }); }
  function sName(id) { var p = staff(id); return p ? p.nombre : "Sin asignar"; }
  // Minutos de trabajo del día (horario del estudio) de cada profesional que trabaja
  function openMinutes(d) { return d.franjas.reduce(function (s, w) { var p = w.split(/[–-]/), a = toMin(p[0].trim()), b = toMin(p[1].trim()); return s + (b > a ? b - a : b + 1440 - a); }, 0); }
  function working(d) { var wd = weekday(d.fecha); return d.profesionales.filter(function (p) { return p.activo && p.libre.indexOf(wd) < 0; }); }

  function renderAgenda() {
    var d = st.data;
    $("#dayPick").value = d.fecha;
    $("#dayTitle").textContent = dayName(d.fecha, { weekday: "long", day: "numeric", month: "long" }) + (d.fecha === d.hoy ? " · hoy" : "") + (d.franjas.length ? "" : " · cerrado");
    $("#week").innerHTML = d.proximos.map(function (p) {
      return '<button type="button" data-f="' + p.fecha + '"' + (p.fecha === d.fecha ? ' aria-current="true"' : "") + ' class="' + (p.cerrado ? "closed" : "") + (p.fecha < d.hoy ? " past" : "") + (p.fecha === d.hoy ? " today" : "") + '"><b>' +
        esc(dayName(p.fecha, { weekday: "short", day: "numeric" }) + (p.fecha === d.hoy ? " · hoy" : "")) + "</b><span>" + (p.cerrado ? "Cerrado" : p.citas + " citas · " + money(p.importe)) + "</span></button>";
    }).join("");
    $$("#week button").forEach(function (b) { b.onclick = function () { st.fecha = b.dataset.f; load(true); }; });

    var act = d.citas.filter(function (r) { return ACTIVE.indexOf(r.estado) > -1; });
    var done = d.citas.filter(function (r) { return r.estado === "completada"; });
    var booked = act.concat(done).filter(function (r) { return r.profesional; }).reduce(function (s, r) { return s + r.duracion; }, 0);
    var cap = working(d).length * openMinutes(d), occ = cap ? Math.round(booked / cap * 100) : 0;
    var importe = act.concat(done).filter(function (r) { return r.estado !== "pendiente"; }).reduce(function (s, r) { return s + r.precio; }, 0);
    var byAgent = act.concat(done).filter(function (r) { return r.origen === "agente"; }).length, total = act.length + done.length;
    var alerts = act.filter(function (r) { return ALERT.test(r.observaciones) || r.servicios.some(function (s) { return SVC[s] && SVC[s].tags.indexOf("test") > -1; }) && /primera/i.test(r.observaciones); }).length;
    $("#kpis").innerHTML =
      kpi("Citas", total, (done.length ? done.length + " hechas · " : "") + (d.citas.length - total ? (d.citas.length - total) + " canceladas / no vinieron" : "sin cancelaciones")) +
      kpi("Facturación prevista", money(importe), "según la lista de precios") +
      kpi("Ocupación del equipo", occ + "%", dur(booked) + " de " + dur(cap) + " disponibles", occ) +
      kpi("Gestionadas por el asistente", total ? Math.round(byAgent / total * 100) + "%" : "—", byAgent + " de " + total + " citas") +
      kpi("Avisos", alerts, alerts ? "alergias, sensibilidad o primera vez" : "sin avisos");

    var pb = $("#pendingBox");
    if (d.pendientes.length) {
      pb.hidden = false;
      pb.innerHTML = "<h4>⏳ " + d.pendientes.length + " solicitud(es) para confirmar por teléfono</h4><ul>" + d.pendientes.slice(0, 6).map(function (r) {
        return '<li><button type="button" data-id="' + r.id + '"><b>' + esc(dayName(r.fecha, { weekday: "short", day: "numeric", month: "short" })) + " " + r.hora + "</b> · " + esc(r.nombre) + " · " + esc(svcNames(r.servicios)) + " · 📞 " + esc(r.telefono) + (r.observaciones ? " — " + esc(r.observaciones) : "") + "</button></li>";
      }).join("") + "</ul>";
      $$("button", pb).forEach(function (b) { b.onclick = function () { openRes(d.pendientes.find(function (x) { return x.id === b.dataset.id; })); }; });
    } else pb.hidden = true;

    var sf = $("#staffFilter"), cur = sf.value;
    sf.innerHTML = '<option value="">Todo el equipo</option>' + d.profesionales.map(function (p) { return '<option value="' + p.id + '">' + esc(p.nombre) + "</option>"; }).join("") + '<option value="_none">Sin asignar</option>';
    sf.value = cur;
    renderList(); renderOcc();
  }
  function kpi(label, val, sub, pct) {
    return '<div class="kpi"><span>' + label + "</span><b>" + val + "</b><small>" + esc(sub) + "</small>" + (pct != null ? '<div class="bar"><i style="width:' + Math.min(100, pct) + '%"></i></div>' : "") + "</div>";
  }

  function renderList() {
    var d = st.data; if (!d) return;
    var q = $("#q").value.trim().toLowerCase(), showC = $("#showCancelled").checked, sf = $("#staffFilter").value;
    var list = d.citas.filter(function (r) {
      if (!showC && (r.estado === "cancelada" || r.estado === "no_presentado")) return false;
      if (sf && (sf === "_none" ? r.profesional : r.profesional !== sf)) return false;
      return !q || (r.nombre + " " + r.telefono + " " + r.codigo + " " + r.observaciones + " " + svcNames(r.servicios) + " " + sName(r.profesional)).toLowerCase().indexOf(q) > -1;
    });
    if (!list.length) { $("#resList").innerHTML = '<p class="empty">' + (d.franjas.length ? "No hay citas" + (q || sf ? " que coincidan" : " este día") + "." : "El estudio cierra este día.") + "</p>"; return; }
    var groups = [["Mañana", function (r) { return toMin(r.hora) < 14 * 60; }], ["Tarde", function (r) { return toMin(r.hora) >= 14 * 60; }]];
    $("#resList").innerHTML = groups.map(function (g) {
      var l = list.filter(g[1]); if (!l.length) return "";
      var sum = l.filter(function (r) { return r.estado !== "cancelada" && r.estado !== "no_presentado"; }).reduce(function (s, r) { return s + r.precio; }, 0);
      return '<div class="service"><span>' + g[0] + "</span><span>" + l.length + " citas · " + money(sum) + "</span></div>" + l.map(resRow).join("");
    }).join("");
    $$("#resList .res").forEach(function (el) {
      el.onclick = function (e) {
        var r = d.citas.find(function (x) { return x.id === el.dataset.id; });
        if (e.target.dataset.quick) { e.stopPropagation(); quickStatus(r, e.target.dataset.quick); } else openRes(r);
      };
    });
  }
  function resRow(r) {
    var p = staff(r.profesional);
    var quick = r.estado === "confirmada" ? '<button type="button" class="quick" data-quick="en_curso">Empezar</button>'
      : r.estado === "en_curso" ? '<button type="button" class="quick" data-quick="completada">Terminar</button>' : "";
    return '<div class="res st-' + r.estado + (st.fresh && st.fresh[r.id] ? " fresh" : "") + '" data-id="' + r.id + '" tabindex="0">' +
      '<div class="time">' + r.hora + "<small>" + toHHMM(toMin(r.hora) + r.duracion) + "</small></div>" +
      '<div><div class="who">' + esc(r.nombre) + "<small>" + esc(svcNames(r.servicios)) + "</small></div>" +
      '<div class="line"><span class="who-staff"><i style="background:' + staffColor(r.profesional) + '"></i>' + esc(p ? p.nombre.split(" ")[0] : "Sin asignar") + (r.elegido ? " ★" : "") + "</span><span>⏱ " + dur(r.duracion) + "</span><span>" + (r.desde ? "desde " : "") + money(r.precio) + "</span>" + (r.telefono ? "<span>📞 " + esc(r.telefono) + "</span>" : "") + "</div></div>" +
      '<div class="tags"><span class="tag ' + r.estado + '">' + ESTADO[r.estado] + "</span>" + (r.origen === "agente" ? '<span class="tag agente">' + (CANAL[r.canal] || "🤖 Asistente") + "</span>" : '<span class="tag">✍️ Manual</span>') + quick + "</div>" +
      (r.observaciones ? '<div class="obs' + (ALERT.test(r.observaciones) ? " alg" : "") + '">💬 ' + esc(r.observaciones) + "</div>" : "") +
      (r.notasInternas ? '<div class="obs">📝 ' + esc(r.notasInternas) + "</div>" : "") + "</div>";
  }
  function quickStatus(r, estado) {
    api("PUT", "/api/panel/citas/" + r.id, { estado: estado, forzar: true }).then(function () { toast(r.nombre + ": " + ESTADO[estado].toLowerCase()); load(true); })
      .catch(function (e) { toast(e.error || "No se pudo cambiar"); });
  }
  $("#resList").addEventListener("keydown", function (e) { if (e.key === "Enter" && e.target.classList.contains("res")) e.target.click(); });

  // Color fijo por profesional (para la lista y la agenda)
  var PALETTE = ["#a24d64", "#6f8569", "#b38b5e", "#4f6d8f", "#8a5a9e", "#c0704f", "#3f8a86"];
  function staffColor(id) { var i = st.data.profesionales.findIndex(function (p) { return p.id === id; }); return i < 0 ? "#b9adb6" : PALETTE[i % PALETTE.length]; }

  /* Agenda por profesional: filas = profesionales, columnas = 30 min; cada cita ocupa su duración */
  function renderOcc() {
    var d = st.data, box = $("#occ");
    if (!d.franjas.length) { box.innerHTML = '<p class="empty">Cerrado.</p>'; $("#occLegend").innerHTML = ""; return; }
    var cols = [];
    d.franjas.forEach(function (w, i) {
      var p = w.split(/[–-]/), a = toMin(p[0].trim()), b = toMin(p[1].trim()); if (b <= a) b += 1440;
      if (i) cols.push({ gap: true });
      for (var t = a; t < b; t += 30) cols.push({ t: t });
    });
    var wd = weekday(d.fecha), live = d.citas.filter(function (r) { return ACTIVE.indexOf(r.estado) > -1 || r.estado === "completada"; });
    var rows = d.profesionales.filter(function (p) { return p.activo || live.some(function (r) { return r.profesional === p.id; }); }).map(function (p) { return { id: p.id, p: p }; });
    if (live.some(function (r) { return !r.profesional; })) rows.push({ id: null });
    var now = d.fecha === d.hoy ? toMin(d.ahora) : null;
    var html = '<table class="occ" style="table-layout:fixed"><colgroup><col style="width:132px">' + cols.map(function (c) { return '<col style="width:' + (c.gap ? 14 : 44) + 'px">'; }).join("") + "</colgroup><thead><tr><th></th>" +
      cols.map(function (c) { return c.gap ? "<th></th>" : "<th>" + (c.t % 60 === 0 ? toHHMM(c.t).replace(":00", "h") : "") + "</th>"; }).join("") + "</tr></thead><tbody>";
    rows.forEach(function (row) {
      var off = row.p && row.p.libre.indexOf(wd) > -1;
      html += '<tr class="' + (off ? "off" : "") + '"><th class="tname"><i style="background:' + staffColor(row.id) + '"></i>' + esc(row.p ? row.p.nombre.split(" ")[0] : "Sin asignar") + (off ? "<small>libra</small>" : row.p ? "<small>" + esc(row.p.rol.split(/[·,]/)[0]) + "</small>" : "") + "</th>";
      cols.forEach(function (c) {
        if (c.gap) { html += '<td class="gap"></td>'; return; }
        var inner = "";
        live.forEach(function (r) {
          var t = toMin(r.hora);
          if (r.profesional !== row.id || t < c.t || t >= c.t + 30) return;
          var span = r.duracion / 30, offp = (t - c.t) / 30;
          var cls = r.estado === "completada" ? "completada" : r.estado === "pendiente" ? "pendiente" : r.estado === "en_curso" ? "en_curso" : r.origen === "agente" ? "agente" : "confirmada";
          inner += '<div class="blk ' + cls + '" data-id="' + r.id + '" style="left:calc(' + offp * 100 + '% + 1px);width:calc(' + span * 100 + '% - 3px)" title="' +
            esc(r.hora + "–" + toHHMM(t + r.duracion) + " · " + r.nombre + " · " + svcNames(r.servicios) + (r.observaciones ? " · " + r.observaciones : "")) + '"><b>' + esc(r.nombre.split(" ")[0]) + "</b> " + esc(svcNames(r.servicios)) + "</div>";
        });
        if (now != null && now >= c.t && now < c.t + 30) inner += '<div class="now" style="left:' + ((now - c.t) / 30 * 100) + '%"></div>';
        html += '<td class="' + (c.t % 60 === 0 ? "hour" : "") + '">' + inner + "</td>";
      });
      html += "</tr>";
    });
    box.innerHTML = html + "</tbody></table>";
    $$(".blk", box).forEach(function (b) { b.onclick = function () { openRes(d.citas.find(function (x) { return x.id === b.dataset.id; })); }; });
    $("#occLegend").innerHTML = '<span class="legend"><span><i class="lg agente"></i>Asistente</span><span><i class="lg confirmada"></i>Manual</span><span><i class="lg en_curso"></i>En curso</span><span><i class="lg completada"></i>Hecha</span><span><i class="lg pendiente"></i>Pendiente</span></span>';
  }

  /* ---------- Modal de cita ---------- */
  var dlg = $("#resDlg"), F = $("#resForm"), editing = null, sugTimer = null, durTouched = false;
  $$("[data-close]", dlg).forEach(function (b) { b.onclick = function () { dlg.close(); }; });
  dlg.addEventListener("close", function () { load(true); });
  $("#newRes").onclick = function () { openRes(null); };

  // Selector de servicios agrupado por categoría
  $("#svcPick").innerHTML = CATS.map(function (c) {
    var items = c.items.filter(function (i) { return i.reservable !== false; }); if (!items.length) return "";
    return '<div class="svc-col"><span class="zl">' + esc(c.title.es) + "</span>" + items.map(function (i) {
      return '<label><input type="checkbox" value="' + i.id + '"> <span>' + esc(i.n.es) + "</span><small>" + dur(i.min) + " · " + (i.desde ? "desde " : "") + money(i.p) + "</small></label>";
    }).join("") + "</div>";
  }).join("");
  function selectedSvc() { return $$("#svcPick input:checked").map(function (i) { return i.value; }); }
  function svcSum(ids) { return ids.reduce(function (a, id) { var s = SVC[id]; a.min += s.min; a.p += s.p; a.desde = a.desde || !!s.desde; return a; }, { min: 0, p: 0, desde: false }); }

  function openRes(r) {
    editing = r || null; durTouched = false;
    var d = st.data;
    F.reset(); $("#resWarn").hidden = true; $("#resErr").hidden = true;
    $("#resTitle").textContent = r ? "Cita " + r.codigo : "Nueva cita";
    $("#resMeta").textContent = r ? (r.origen === "agente" ? "Pedida al asistente por " + ({ whatsapp: "WhatsApp", telefono: "teléfono", web: "la web" }[r.canal] || "la web") : "✍️ Creada a mano") + " el " + new Date(r.creada).toLocaleString("es-ES", { dateStyle: "short", timeStyle: "short" }) +
      (r.actualizada !== r.creada ? " · última modificación " + new Date(r.actualizada).toLocaleString("es-ES", { dateStyle: "short", timeStyle: "short" }) : "") + (r.elegido ? " · el cliente eligió profesional ★" : "") : "Cita tomada por teléfono, en el mostrador o por otro canal.";
    $("select[name=profesional]", F).innerHTML = '<option value="auto">Automático (quien esté libre)</option>' + d.profesionales.map(function (p) { return '<option value="' + p.id + '">' + esc(p.nombre) + (p.activo ? "" : " (inactivo)") + "</option>"; }).join("");
    var v = r || { fecha: d.fecha < d.hoy ? d.hoy : d.fecha, hora: "", servicios: [], duracion: "", nombre: "", telefono: "", estado: "confirmada", observaciones: "", notasInternas: "", profesional: null };
    ["fecha", "hora", "duracion", "nombre", "telefono", "estado", "observaciones", "notasInternas"].forEach(function (k) { F.elements[k].value = v[k] == null ? "" : v[k]; });
    F.elements.profesional.value = r && r.profesional ? r.profesional : "auto";
    $$("#svcPick input").forEach(function (i) { i.checked = v.servicios.indexOf(i.value) > -1; });
    if (r) durTouched = r.duracion !== svcSum(r.servicios).min;
    $("#resDelete").hidden = !r;
    dlg.showModal(); $("#timeList").dataset.f = ""; fillTimes();
    refresh();
  }
  // Recalcula total, duración y quién está libre
  function refresh() {
    var ids = selectedSvc(), sum = svcSum(ids);
    if (!durTouched) F.elements.duracion.value = sum.min || "";
    var dm = +F.elements.duracion.value || sum.min;
    $("#svcTotal").innerHTML = ids.length ? "<b>" + ids.length + " servicio(s)</b> · " + dur(sum.min) + (dm !== sum.min ? " (ajustada a " + dur(dm) + ")" : "") + " · " + (sum.desde ? "desde " : "") + money(sum.p) +
      (F.elements.hora.value && dm ? " · termina a las " + toHHMM(toMin(F.elements.hora.value) + dm) : "") : "Marca uno o varios servicios.";
    var f = F.elements.fecha.value, h = F.elements.hora.value, sug = $("#suggest");
    if (!f || !h || !ids.length) { sug.textContent = "Indica fecha, hora y servicios para ver quién está libre."; markStaff(null); return; }
    if (F.elements.estado.value === "pendiente") { sug.textContent = "Las citas pendientes se pueden guardar sin profesional hasta confirmarlas."; }
    clearTimeout(sugTimer);
    sugTimer = setTimeout(function () {
      api("POST", "/api/panel/sugerir", { fecha: f, hora: h, servicios: ids, duracion: dm, excluir: editing && editing.id }).then(function (x) {
        markStaff(x.libres);
        if (F.elements.estado.value === "pendiente") return;
        var sel = F.elements.profesional.value;
        sug.textContent = sel === "auto"
          ? (x.asignacion ? "Se asignará a " + x.asignacion.nombre + " (" + h + "–" + x.fin + ")." : "⚠️ Nadie que haga esos servicios está libre a esa hora: elige a alguien a mano o guárdala sin asignar.")
          : (x.libres.indexOf(sel) > -1 ? "✓ " + sName(sel) + " está libre de " + h + " a " + x.fin + "." : "⚠️ " + sName(sel) + " no está libre, libra ese día o no hace esos servicios.");
      }).catch(function () {});
    }, 250);
  }
  function markStaff(libres) {
    $$("select[name=profesional] option", F).forEach(function (o) {
      if (o.value === "auto") return;
      var p = staff(o.value);
      o.textContent = p.nombre + (p.activo ? "" : " (inactivo)") + (libres ? (libres.indexOf(o.value) > -1 ? " · libre" : " · no disponible") : "");
    });
  }
  ["fecha", "hora", "estado", "profesional"].forEach(function (k) { F.elements[k].addEventListener("change", function () { refresh(); if (k === "fecha") fillTimes(); }); });
  F.elements.duracion.addEventListener("input", function () { durTouched = true; refresh(); });
  $("#svcPick").addEventListener("change", function () { durTouched = false; refresh(); });
  function fillTimes() {
    var f = F.elements.fecha.value, tl = $("#timeList"); if (!f || tl.dataset.f === f) return; tl.dataset.f = f;
    api("GET", "/api/panel/estado?fecha=" + f).then(function (x) { st.dayCache[f] = x.citas; tl.innerHTML = x.horas.map(function (h) { return "<option>" + h + "</option>"; }).join(""); });
  }

  F.addEventListener("submit", function (e) { e.preventDefault(); saveRes(false); });
  function saveRes(forzar) {
    var el = F.elements, err = $("#resErr"), ids = selectedSvc();
    if (!el.fecha.value || !el.hora.value) { err.textContent = "Completa fecha y hora."; err.hidden = false; return; }
    if (!ids.length) { err.textContent = "Marca al menos un servicio."; err.hidden = false; return; }
    if (el.nombre.value.trim().split(/\s+/).length < 2) { err.textContent = "Pon el nombre y al menos un apellido."; err.hidden = false; return; }
    if (el.telefono.value.replace(/\D/g, "").length < 9) { err.textContent = "El teléfono es obligatorio (9 dígitos o más)."; err.hidden = false; return; }
    err.hidden = true;
    var body = { fecha: el.fecha.value, hora: el.hora.value, servicios: ids, duracion: +el.duracion.value || svcSum(ids).min, nombre: el.nombre.value.trim(), telefono: el.telefono.value.trim(),
      estado: el.estado.value, profesional: el.profesional.value, observaciones: el.observaciones.value.trim(), notasInternas: el.notasInternas.value.trim(), forzar: forzar };
    // al editar sin tocar nada del hueco, se mantiene el profesional actual
    if (editing && body.profesional === "auto" && editing.profesional && ["fecha", "hora", "duracion"].every(function (k) { return String(body[k]) === String(editing[k]); }) && JSON.stringify(ids) === JSON.stringify(editing.servicios)) body.profesional = editing.profesional;
    var req = editing ? api("PUT", "/api/panel/citas/" + editing.id, body) : api("POST", "/api/panel/citas", body);
    $("#resSave").disabled = true;
    req.then(function (r) {
      toast((editing ? "Cita actualizada: " : "Cita creada: ") + r.nombre + " · " + r.hora + " · " + sName(r.profesional));
      st.dayCache = {}; st.fecha = r.fecha; dlg.close();
    }).catch(function (x) {
      if (x.status === 409 && x.code) {
        var w = $("#resWarn"); w.hidden = false;
        w.innerHTML = "⚠️ " + esc(x.error) + '<br><button type="button" class="btn sm" id="forceSave">' + (x.code === "sin_profesional" ? "Guardar sin asignar" : "Guardar igualmente") + "</button>";
        $("#forceSave").onclick = function () { w.hidden = true; saveRes(true); };
      } else { err.textContent = x.error || "No se pudo guardar."; err.hidden = false; }
    }).then(function () { $("#resSave").disabled = false; });
  }
  $("#resDelete").onclick = function () {
    if (!editing || !confirm("¿Eliminar definitivamente la cita de " + editing.nombre + "? Si solo quieres anularla, cambia el estado a Cancelada.")) return;
    api("DELETE", "/api/panel/citas/" + editing.id).then(function () { toast("Cita eliminada"); st.dayCache = {}; dlg.close(); }).catch(function (x) { toast(x.error || "No se pudo eliminar"); });
  };

  /* ---------- Equipo ---------- */
  var SF = $("#staffForm");
  $("#catChecks").innerHTML = CATS.filter(function (c) { return c.items.some(function (i) { return i.reservable !== false; }); }).map(function (c) {
    return '<label class="chk"><input type="checkbox" name="cats" value="' + c.id + '"> ' + esc(c.title.es) + "</label>";
  }).join("");
  $("#dayChecks").innerHTML = [1, 2, 3, 4, 5, 6, 0].map(function (i) { return '<label class="chk"><input type="checkbox" name="libre" value="' + i + '"> ' + DAYS[i] + "</label>"; }).join("");
  function renderStaff() {
    var d = st.data, act = d.profesionales.filter(function (p) { return p.activo; });
    var today = d.hoy;
    $("#staffSum").innerHTML = kpi("Equipo activo", act.length + (act.length === 1 ? " persona" : " personas"), d.profesionales.length - act.length ? (d.profesionales.length - act.length) + " inactivas" : "todas activas") +
      CATS.filter(function (c) { return c.items.some(function (i) { return i.reservable !== false; }); }).map(function (c) {
        var n = act.filter(function (p) { return p.cats.indexOf(c.id) > -1; }).length;
        return kpi(c.title.es, n, n === 1 ? "persona lo hace" : "personas lo hacen");
      }).join("");
    $("#staffList").innerHTML = d.profesionales.length ? '<div class="tgrid">' + d.profesionales.map(function (p) {
      var hoy = (st.dayCache[today] || []).filter(function (r) { return r.profesional === p.id && ACTIVE.indexOf(r.estado) > -1; }).length;
      return '<div class="tcard' + (p.activo ? "" : " off") + '"><div class="tn"><span><i style="background:' + staffColor(p.id) + '"></i>' + esc(p.nombre) + "</span>" + (p.activo ? "" : '<span class="tag">inactivo</span>') + '</div><div class="seats">' + esc(p.rol || "—") +
        (p.libre.length ? " · libra los " + p.libre.map(function (x) { return DAYS_L[x]; }).join(" y ") : "") + (st.dayCache[today] ? " · " + hoy + " citas hoy" : "") + "</div>" +
        '<div class="chips">' + p.cats.map(function (c) { return "<span>" + esc(catTitle(c)) + "</span>"; }).join("") + "</div>" +
        '<div class="acts"><button type="button" data-a="edit" data-id="' + p.id + '">Editar</button><button type="button" data-a="toggle" data-id="' + p.id + '">' + (p.activo ? "Desactivar" : "Activar") + '</button><button type="button" class="del" data-a="del" data-id="' + p.id + '">Borrar</button></div></div>';
    }).join("") + "</div>" : '<p class="empty">Aún no hay nadie en el equipo. Añade la primera persona.</p>';
    $$("#staffList button").forEach(function (b) {
      b.onclick = function () {
        var p = staff(b.dataset.id);
        if (b.dataset.a === "edit") editStaff(p);
        else if (b.dataset.a === "toggle") api("PUT", "/api/panel/profesionales/" + p.id, { activo: !p.activo }).then(function () { load(true); });
        else if (confirm("¿Borrar a " + p.nombre + " del equipo?")) api("DELETE", "/api/panel/profesionales/" + p.id).then(function () { toast(p.nombre + " borrado/a"); load(true); }).catch(function (x) { toast(x.error || "No se pudo borrar"); });
      };
    });
  }
  function editStaff(p) {
    SF.reset(); $("#staffErr").hidden = true;
    $("#staffFormTitle").textContent = p ? "Editar a " + p.nombre.split(" ")[0] : "Añadir profesional";
    $("#staffCancel").hidden = !p;
    SF.elements.id.value = p ? p.id : "";
    if (p) {
      SF.elements.nombre.value = p.nombre; SF.elements.rol.value = p.rol || ""; SF.elements.activo.checked = p.activo;
      $$("input[name=cats]", SF).forEach(function (i) { i.checked = p.cats.indexOf(i.value) > -1; });
      $$("input[name=libre]", SF).forEach(function (i) { i.checked = p.libre.indexOf(+i.value) > -1; });
      SF.elements.nombre.focus();
    }
  }
  $("#staffCancel").onclick = function () { editStaff(null); };
  SF.addEventListener("submit", function (e) {
    e.preventDefault();
    var body = { nombre: SF.elements.nombre.value, rol: SF.elements.rol.value, activo: SF.elements.activo.checked,
      cats: $$("input[name=cats]:checked", SF).map(function (i) { return i.value; }), libre: $$("input[name=libre]:checked", SF).map(function (i) { return +i.value; }) }, id = SF.elements.id.value;
    (id ? api("PUT", "/api/panel/profesionales/" + id, body) : api("POST", "/api/panel/profesionales", body)).then(function (p) { toast((id ? "Datos guardados: " : "Añadido/a al equipo: ") + p.nombre); editStaff(null); load(true); })
      .catch(function (x) { var er = $("#staffErr"); er.textContent = x.error || "No se pudo guardar"; er.hidden = false; });
  });

  /* ---------- Ajustes ---------- */
  var SETF = $("#settingsForm"), settingsDirty = false;
  SETF.addEventListener("input", function () { settingsDirty = true; });
  function renderSettings() { if (settingsDirty) return; Object.keys(st.data.ajustes).forEach(function (k) { if (SETF.elements[k]) SETF.elements[k].value = st.data.ajustes[k]; }); }
  SETF.addEventListener("submit", function (e) {
    e.preventDefault(); var b = {};
    Object.keys(st.data.ajustes).forEach(function (k) { if (SETF.elements[k]) b[k] = +SETF.elements[k].value; });
    api("PUT", "/api/panel/ajustes", b).then(function () { settingsDirty = false; $("#settingsErr").hidden = true; toast("Ajustes guardados"); load(true); })
      .catch(function (x) { var er = $("#settingsErr"); er.textContent = x.error || "No se pudo guardar"; er.hidden = false; });
  });
  $("#resetDemo").onclick = function () {
    if (!confirm("Se borrarán todas las citas y el equipo actuales y se cargarán los datos de ejemplo. ¿Continuar?")) return;
    api("POST", "/api/panel/reset-demo").then(function () { toast("Datos de demo restablecidos"); st.dayCache = {}; settingsDirty = false; st.fecha = null; load(true); });
  };

  /* ---------- Inicio ---------- */
  if (pin) api("POST", "/api/panel/login").then(start).catch(logout); else logout();
})();
