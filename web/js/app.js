/* Página de inicio. Idioma, cabecera y pie están en common.js; el chat en chat.js. */
(function () {
  "use strict";
  var SB = window.SB, S = window.SITE, $ = SB.$, $$ = SB.$$, L = SB.L, esc = SB.esc, tr = SB.tr;
  var CATS = window.SERVICES, TEAM = window.TEAM;

  /* ---------- Pedir cita (scroll al chat), preguntas preparadas y WhatsApp ---------- */
  $$(".js-book").forEach(function (a) {
    a.addEventListener("click", function (e) {
      e.preventDefault(); $("#cita").scrollIntoView({ behavior: "smooth" });
      setTimeout(function () { var i = $("#chatInput"); if (i) i.focus({ preventScroll: true }); }, 600);
    });
  });
  document.addEventListener("click", function (e) {
    var b = e.target.closest(".js-ask"); if (!b) return;
    e.preventDefault(); SB.ask(tr(b.dataset.askEs, b.dataset.askEn), !!b.dataset.send);
  });
  function waUrl(text) { return "https://wa.me/" + S.whatsapp + "?text=" + encodeURIComponent(text); }
  function bindWa() {
    var set = function (el, text) { if (!el) return; el.href = waUrl(text); el.target = "_blank"; el.rel = "noopener"; };
    set($(".js-wa-direct"), tr("Hola, me gustaría pedir cita en Raíz.", "Hi, I'd like to book an appointment at Raíz."));
    set($(".js-wa-gift"), tr("Hola, quiero una tarjeta regalo de Raíz.", "Hi, I'd like a Raíz gift card."));
    var f = $(".facts .js-wa"); set(f, tr("Hola, tengo una consulta para Raíz.", "Hi, I have a question for Raíz.")); if (f) f.textContent = S.whatsappDisplay;
  }

  /* ---------- Cinta de servicios ---------- */
  function renderMarquee() {
    var words = tr("Corte · Balayage · Color sin amoníaco · Rizos · Keratina · Recogidos · Novias · Barbería · ", "Cuts · Balayage · Ammonia-free colour · Curls · Keratin · Updos · Bridal · Barbering · ");
    $("#marquee").innerHTML = "<span>" + esc(words) + "</span><span>" + esc(words) + "</span>";
  }

  /* ---------- Servicios: categorías y favoritos ---------- */
  function renderServices() {
    $("#catGrid").innerHTML = CATS.map(function (c) {
      var paid = c.items.filter(function (i) { return i.p > 0; }), min = Math.min.apply(null, paid.map(function (i) { return i.p; }));
      return '<a class="cat-card" href="servicios.html#' + c.id + '"><span class="cat-img"><img loading="lazy" width="480" height="360" src="' + window.IMG(c.img, 600) + '" alt=""></span>' +
        '<span class="cat-body"><b>' + esc(L(c.title)) + "</b><small>" + c.items.length + " " + tr("servicios", "services") + " · " + tr("desde ", "from ") + SB.money(min) + '</small></span><span class="cat-arrow" aria-hidden="true">→</span></a>';
    }).join("");
    var favs = [];
    CATS.forEach(function (c) { c.items.forEach(function (i) { if (i.star) favs.push(i); }); });
    $("#favList").innerHTML = favs.slice(0, 6).map(function (i) {
      return '<div class="fav"><span class="fav-name"><b>' + esc(L(i.n)) + "</b><small>" + esc(SB.dur(i.min)) + "</small></span><span class=\"leader\"></span><em>" + SB.price(i) + "</em>" +
        '<button type="button" class="fav-book" data-svc="' + i.id + '" aria-label="' + esc(tr("Pedir cita: ", "Book: ") + L(i.n)) + '">' + tr("Reservar", "Book") + "</button></div>";
    }).join("");
  }
  $("#favList").addEventListener("click", function (e) {
    var b = e.target.closest("[data-svc]"); if (!b) return;
    var s; CATS.forEach(function (c) { c.items.forEach(function (i) { if (i.id === b.dataset.svc) s = i; }); });
    SB.ask(tr("Quiero cita para: ", "I'd like to book: ") + L(s.n));
  });

  /* ---------- Equipo ---------- */
  function renderTeam() {
    var catName = function (id) { var c = CATS.find(function (x) { return x.id === id; }); return c ? L(c.title) : id; };
    $("#teamGrid").innerHTML = TEAM.map(function (m) {
      var first = m.name.split(" ")[0];
      return '<article class="member"><div class="portrait"><img loading="lazy" width="400" height="500" src="' + window.IMG(m.img, 500) + '" alt="' + esc(m.name) + '"></div>' +
        "<h3>" + esc(m.name) + '</h3><p class="role">' + esc(L(m.role)) + '</p><p class="bio">' + esc(L(m.bio)) + "</p>" +
        '<div class="spec">' + m.cats.map(function (c) { return "<span>" + esc(catName(c)) + "</span>"; }).join("") + "</div>" +
        (m.libre && m.libre.length ? '<p class="off">' + tr("Libra: ", "Day off: ") + m.libre.map(function (d) { return SB.DAYS[SB.lang][d]; }).join(", ") + "</p>" : "") +
        '<button type="button" class="btn btn-sm btn-ghost" data-with="' + esc(first) + '">' + tr("Pedir cita con ", "Book with ") + esc(first) + "</button></article>";
    }).join("");
  }
  $("#teamGrid").addEventListener("click", function (e) {
    var b = e.target.closest("[data-with]"); if (!b) return;
    SB.ask(tr("Quiero cita con " + b.dataset.with + " para ", "I'd like an appointment with " + b.dataset.with + " for "));
  });

  /* ---------- Galería, reseñas, preguntas ---------- */
  function renderGallery() {
    $("#galleryGrid").innerHTML = window.GALLERY.map(function (g, i) {
      return '<button type="button" data-i="' + i + '" aria-label="' + esc(L(g.alt)) + '"><img loading="lazy" width="600" height="' + (g.tall ? 800 : 450) + '" src="' + window.IMG(g.id, 700) + '" alt="' + esc(L(g.alt)) + '"><span>' + esc(L(g.alt)) + "</span></button>";
    }).join("");
  }
  $("#galleryGrid").addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    var g = window.GALLERY[b.dataset.i], lb = $("#lightbox"); $("img", lb).src = window.IMG(g.id, 1800); $("img", lb).alt = L(g.alt); lb.hidden = false; $("#lbClose").focus();
  });
  function closeLb() { $("#lightbox").hidden = true; }
  $("#lbClose").onclick = closeLb;
  $("#lightbox").addEventListener("click", function (e) { if (e.target.tagName !== "IMG") closeLb(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeLb(); });
  function renderReviews() {
    $("#reviews").innerHTML = window.REVIEWS.map(function (r) {
      return '<blockquote class="review"><div class="stars" aria-label="' + r.stars + '/5">' + "★".repeat(r.stars) + "</div><p>" + esc(L(r.text)) + "</p><cite>— " + esc(r.who) + "</cite></blockquote>";
    }).join("");
  }
  function renderFaq() {
    $("#faqList").innerHTML = S.policies.map(function (p, i) {
      return "<details" + (i === 0 ? " open" : "") + "><summary>" + esc(L(p.q)) + "</summary><p>" + esc(L(p.a)) + "</p></details>";
    }).join("");
  }

  /* ---------- Horario y "abierto ahora" ---------- */
  var toMin = function (t) { var p = t.split(":"); return +p[0] * 60 + +p[1]; };
  function rowFor(wd) { return S.hours.find(function (h) { return h.dias.indexOf(wd) > -1; }); }
  function renderHours() {
    var d = new Date().getDay();
    $("#hoursTable").innerHTML = S.hours.map(function (h) {
      return '<tr class="' + (h.dias.indexOf(d) > -1 ? "today" : "") + '"><td>' + esc(L(h.days)) + "</td><td>" + (h.slots.length ? h.slots.join(" · ") : tr("Cerrado", "Closed")) + "</td></tr>";
    }).join("");
  }
  function renderOpenNow() {
    var now = new Date(), m = now.getHours() * 60 + now.getMinutes(), row = rowFor(now.getDay()), slots = row ? row.slots : [], open = null, next = null;
    slots.forEach(function (s) {
      var p = s.split("–"), a = toMin(p[0]), b = toMin(p[1]);
      if (m >= a && m < b) open = p[1]; else if (m < a && !next) next = p[0];
    });
    var nextDay = "";
    if (!open && !next) for (var i = 1; i < 8; i++) { var r = rowFor((now.getDay() + i) % 7); if (r && r.slots.length) { nextDay = (i === 1 ? tr("mañana", "tomorrow") : SB.DAYS[SB.lang][(now.getDay() + i) % 7]) + " " + tr("a las ", "at ") + r.slots[0].split("–")[0]; break; } }
    $("#openNow").innerHTML = open ? '<b class="open">' + tr("Abierto ahora", "Open now") + "</b> · " + tr("hasta las ", "until ") + open
      : '<b class="closed">' + tr("Cerrado ahora", "Closed now") + "</b>" + (next ? " · " + tr("abre hoy a las ", "opens today at ") + next : nextDay ? " · " + tr("abre ", "opens ") + nextDay : "");
  }
  // Próximo hueco libre (solo si el servidor está en marcha)
  var proximo;
  function renderNextSlot() {
    var el = $("#nextSlot");
    if (!proximo) { el.hidden = true; return; }
    var dd = new Date(proximo.fecha + "T12:00:00"), today = new Date(), tom = new Date(); tom.setDate(today.getDate() + 1);
    var when = proximo.hoy ? tr("hoy", "today") : dd.toDateString() === tom.toDateString() ? tr("mañana", "tomorrow") : dd.toLocaleDateString(SB.lang === "en" ? "en-GB" : "es-ES", { weekday: "long", day: "numeric" });
    el.innerHTML = '<span class="pulse" aria-hidden="true"></span>' + tr("Próximo hueco para un corte: ", "Next free slot for a cut: ") + "<b>" + esc(when) + " · " + proximo.hora + "</b>";
    el.hidden = false;
  }
  fetch("/api/huecos").then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { proximo = j && j.proximo; renderNextSlot(); }).catch(function () {});

  /* ---------- Mapa y cookies ---------- */
  var mapUrl = "https://www.google.com/maps?q=" + encodeURIComponent(S.mapQuery) + "&output=embed";
  function loadMap() { $("#mapBox").innerHTML = '<iframe title="Mapa / Map" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="' + mapUrl + '"></iframe>'; }
  $("#loadMap").onclick = loadMap;
  function cookieGet() { try { return localStorage.getItem("cookies"); } catch (e) { return null; } }
  function cookieSet(v) { try { localStorage.setItem("cookies", v); } catch (e) {} $("#cookieBar").hidden = true; if (v === "yes") loadMap(); }
  $$("[data-cookie]").forEach(function (b) { b.onclick = function () { cookieSet(b.dataset.cookie); }; });
  $("#cookieSettings").onclick = function (e) { e.preventDefault(); $("#cookieBar").hidden = false; };
  if (!cookieGet()) $("#cookieBar").hidden = false; else if (cookieGet() === "yes") loadMap();

  /* ---------- Animación al hacer scroll ---------- */
  if ("IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add("in"); io.unobserve(x.target); } }); }, { threshold: .1 });
    $$(".section .wrap > *").forEach(function (el) { el.classList.add("reveal"); io.observe(el); });
  }

  /* ---------- Imágenes y SEO ---------- */
  $("#heroImg").src = window.IMG(window.HERO_IMG, 1100);
  $("#studioImg").src = window.IMG(window.STUDIO_IMG, 900);
  $("#brideImg").src = window.IMG("1582095133179-bfd08e2fc6b3", 800);
  $("#dirBtn").href = "https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent(S.mapQuery);
  var DAYS_EN = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], spec = [];
  S.hours.forEach(function (h) { h.slots.forEach(function (s) { var p = s.split("–"); spec.push({ "@type": "OpeningHoursSpecification", dayOfWeek: h.dias.map(function (d) { return DAYS_EN[d]; }), opens: p[0], closes: p[1] }); }); });
  $("#jsonld").textContent = JSON.stringify({ "@context": "https://schema.org", "@type": "HairSalon", name: S.fullName, priceRange: S.priceRange, telephone: S.phone, email: S.email, url: S.url,
    image: window.IMG(window.HERO_IMG, 1200), address: { "@type": "PostalAddress", streetAddress: S.address.street, postalCode: S.address.postalCode, addressLocality: S.address.city, addressRegion: S.address.region, addressCountry: S.address.country },
    geo: { "@type": "GeoCoordinates", latitude: S.geo.lat, longitude: S.geo.lng }, openingHoursSpecification: spec, sameAs: Object.keys(S.social).map(function (k) { return S.social[k]; }),
    hasOfferCatalog: { "@type": "OfferCatalog", name: "Servicios", itemListElement: CATS.map(function (c) { return { "@type": "OfferCatalog", name: c.title.es, itemListElement: c.items.map(function (i) {
      return { "@type": "Offer", itemOffered: { "@type": "Service", name: i.n.es, description: i.d.es }, price: i.p, priceCurrency: "EUR" }; }) }; }) },
    employee: TEAM.map(function (m) { return { "@type": "Person", name: m.name, jobTitle: m.role.es }; }) });
  $("#jsonldFaq").textContent = JSON.stringify({ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: S.policies.map(function (p) { return { "@type": "Question", name: p.q.es, acceptedAnswer: { "@type": "Answer", text: p.a.es } }; }) });

  function renderAll() { renderMarquee(); renderServices(); renderTeam(); renderGallery(); renderReviews(); renderFaq(); renderHours(); renderOpenNow(); renderNextSlot(); bindWa(); }
  SB.onLang(renderAll);
})();
