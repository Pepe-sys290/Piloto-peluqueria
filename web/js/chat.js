/* Chat con el agente de citas (sección #cita). Habla con /api/chat. Expone window.RZChat.prefill(). */
(function () {
  "use strict";
  var $ = function (s) { return document.querySelector(s); };
  var log = $("#chatLog"), form = $("#chatForm"), input = $("#chatInput"), quick = $("#chatQuick");
  if (!log) return;
  var KEY = "chatRZ";
  var lang = function () { return document.documentElement.lang === "en" ? "en" : "es"; };
  var T = {
    es: { hi: "¡Hola! 👋 Soy el asistente de Raíz. Puedo darte cita, cambiarla o cancelarla y resolver dudas sobre servicios, precios y el equipo. ¿Qué te gustaría hacerte?",
      q: ["Quiero cortarme el pelo", "¿Qué hueco tenéis para un balayage?", "Cambiar o cancelar mi cita", "¿Cuánto cuesta un corte de caballero?"],
      ph: "Escribe un mensaje…", err: "No he podido conectar. Inténtalo de nuevo o llámanos.", ok: "Cita confirmada", mod: "Cita modificada", can: "Cita cancelada", sol: "Solicitud enviada · te llamamos para confirmar",
      with: "con", typing: "escribiendo…" },
    en: { hi: "Hi! 👋 I'm Raíz's assistant. I can book, change or cancel your appointment and answer questions about services, prices and the team. What would you like done?",
      q: ["I'd like a haircut", "When can I get a balayage?", "Change or cancel my appointment", "How much is a men's cut?"],
      ph: "Type a message…", err: "I couldn't connect. Please try again or give us a call.", ok: "Appointment confirmed", mod: "Appointment updated", can: "Appointment cancelled", sol: "Request sent · we'll call you to confirm",
      with: "with", typing: "typing…" }
  };
  var t = function (k) { return T[lang()][k]; };

  var state;
  try { state = JSON.parse(sessionStorage.getItem(KEY)); } catch (e) { state = null; }
  if (!state || !state.sid) state = { sid: newSid(), items: [] };
  function newSid() { return (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random()).replace(/-/g, ""); }
  function persist() { try { sessionStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }

  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  function fmt(s) { return esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/\n/g, "<br>"); }
  var hhmm = function () { return new Date().toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" }); };

  // Tarjeta de cita creada / cambiada / cancelada / solicitud (eventos que devuelve el servidor)
  function card(ev) {
    var r = ev.cita || ev.reserva || {}, title = { creada: t("ok"), modificada: t("mod"), cancelada: t("can"), solicitud: t("sol") }[ev.tipo];
    var d = new Date(r.fecha + "T12:00:00").toLocaleDateString(lang() === "en" ? "en-GB" : "es-ES", { weekday: "long", day: "numeric", month: "long" });
    var icon = ev.tipo === "cancelada" ? "✕" : ev.tipo === "solicitud" ? "⏳" : "✓";
    return '<div class="chat-card ' + ev.tipo + '"><b><i aria-hidden="true">' + icon + "</i> " + esc(title) + "</b>" +
      '<span class="cc-when">' + esc(d) + " · " + esc(r.hora) + (r.hasta ? "–" + esc(r.hasta) : "") + "</span>" +
      "<span>" + esc((r.servicios || []).join(" + ")) + "</span>" +
      '<span class="cc-meta">' + (r.profesional && r.profesional !== "por asignar" ? t("with") + " " + esc(r.profesional) + " · " : "") + esc(r.precio || "") + "</span>" +
      "<span class=\"cc-name\">" + esc(r.nombre || "") + "</span>" +
      (r.observaciones ? "<span>💬 " + esc(r.observaciones) + "</span>" : "") + "</div>";
  }
  function draw(it) {
    var el = document.createElement("div");
    if (it.card) { el.className = "msg bot has-card"; el.innerHTML = card(it.card); }
    else { el.className = "msg " + it.who + (it.error ? " error" : ""); el.innerHTML = fmt(it.text) + "<time>" + it.time + "</time>"; }
    log.appendChild(el);
    log.scrollTop = log.scrollHeight;
  }
  function add(it) { state.items.push(it); persist(); draw(it); }
  function renderAll() {
    log.innerHTML = "";
    draw({ who: "bot", text: t("hi"), time: "" });
    state.items.forEach(draw);
    renderQuick();
    input.placeholder = t("ph");
  }
  function renderQuick() {
    quick.innerHTML = "";
    if (state.items.length) return;
    t("q").forEach(function (q) {
      var b = document.createElement("button"); b.type = "button"; b.textContent = q;
      b.onclick = function () { send(q); }; quick.appendChild(b);
    });
  }

  var busy = false;
  function send(text) {
    text = text.trim(); if (!text || busy) return;
    busy = true; form.classList.add("busy");
    add({ who: "me", text: text, time: hhmm() }); quick.innerHTML = "";
    var typing = document.createElement("div"); typing.className = "msg bot typing"; typing.innerHTML = "<i></i><i></i><i></i><span class='sr'>" + t("typing") + "</span>";
    log.appendChild(typing); log.scrollTop = log.scrollHeight;
    fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sessionId: state.sid, mensaje: text }) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok) throw j; return j; }); })
      .then(function (j) {
        typing.remove();
        (j.eventos || []).forEach(function (ev) { add({ card: ev }); });
        add({ who: "bot", text: j.texto, time: hhmm() });
      })
      .catch(function (e) { typing.remove(); add({ who: "bot", text: (e && e.error) || t("err"), time: hhmm(), error: true }); })
      .then(function () { busy = false; form.classList.remove("busy"); input.focus({ preventScroll: true }); });
  }

  form.addEventListener("submit", function (e) { e.preventDefault(); var v = input.value; input.value = ""; autosize(); send(v); });
  input.addEventListener("keydown", function (e) { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); form.requestSubmit(); } });
  function autosize() { input.style.height = "auto"; input.style.height = Math.min(input.scrollHeight, 120) + "px"; }
  input.addEventListener("input", autosize);
  $("#chatReset").onclick = function () { state = { sid: newSid(), items: [] }; persist(); renderAll(); input.focus(); };
  document.addEventListener("langchange", renderAll);

  // Mensaje preparado desde otro botón (servicio, estilista, novias…): lo deja escrito para que el cliente lo complete
  window.RZChat = {
    prefill: function (text, autoSend, instant) {
      $("#cita").scrollIntoView({ behavior: instant ? "instant" : "smooth" }); // "auto" heredaría el scroll suave del CSS
      if (autoSend) { send(text); return; }
      input.value = text; autosize();
      setTimeout(function () { input.focus({ preventScroll: true }); input.setSelectionRange(input.value.length, input.value.length); }, 500);
    }
  };
  renderAll();
  // Viene de otra página (p. ej. "Reservar" en servicios.html)
  try {
    var pf = JSON.parse(sessionStorage.getItem("chatPrefill") || "null");
    if (pf) {
      sessionStorage.removeItem("chatPrefill");
      // tras cargar (imágenes incluidas) se coloca en el chat sin animación, para que nada lo desplace
      window.addEventListener("load", function () { setTimeout(function () { window.RZChat.prefill(pf.text, pf.send, true); }, 150); });
    }
  } catch (e) {}
})();
