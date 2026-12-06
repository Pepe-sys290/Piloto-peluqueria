/* ============================================================
   DATOS DE LA PELUQUERÍA — edita SOLO este archivo para cambiar
   contacto, horarios, servicios, equipo, galería y políticas.
   Lo usan la web, el agente de citas (servidor) y el panel.
   TODO: todos los datos son FICTICIOS de ejemplo.
   ============================================================ */
window.SITE = {
  name: "Raíz",
  fullName: "Raíz · Estudio de peluquería",
  tagline: { es: "Estudio de peluquería y color en Ruzafa", en: "Hair & colour studio in Ruzafa" },
  kind: "Peluquería y barbería",
  priceRange: "€€",
  phone: "+34 961 000 000",            // TODO: teléfono real
  phoneDisplay: "961 00 00 00",
  whatsapp: "34611000000",             // TODO: número del agente, sin + ni espacios
  whatsappDisplay: "+34 611 00 00 00",
  email: "hola@raizestudio.example",   // TODO
  address: { street: "Carrer de Sueca, 18", postalCode: "46006", city: "Valencia", region: "Comunitat Valenciana", country: "ES", area: "Ruzafa" },
  geo: { lat: 39.4618, lng: -0.3739 },
  mapQuery: "Carrer de Sueca 18, 46006 Valencia",
  url: "https://www.raizestudio.example",  // TODO: dominio real
  social: { instagram: "https://instagram.com/raizestudio", tiktok: "https://tiktok.com/@raizestudio", facebook: "https://facebook.com/raizestudio" },
  // dias: 0 = domingo ... 6 = sábado. slots vacío = cerrado. Horario continuo.
  hours: [
    { days: { es: "Martes – Viernes", en: "Tuesday – Friday" }, dias: [2, 3, 4, 5], slots: ["10:00–20:00"] },
    { days: { es: "Sábado", en: "Saturday" }, dias: [6], slots: ["09:00–15:00"] },
    { days: { es: "Domingo y lunes", en: "Sunday & Monday" }, dias: [0, 1], slots: [] }
  ],
  // Políticas: las usan el agente (para responder) y la sección de preguntas frecuentes de la web
  policies: [
    { q: { es: "¿Con cuánta antelación puedo cancelar o cambiar mi cita?", en: "How far in advance can I cancel or change my appointment?" },
      a: { es: "Hasta 24 horas antes, sin coste: escríbenos por el chat, por WhatsApp o llámanos. Si no puedes venir, avísanos: ese hueco lo puede aprovechar otra persona.", en: "Up to 24 hours before, free of charge: message us on the chat or WhatsApp, or call. If you can't make it, please let us know so someone else can take the slot." } },
    { q: { es: "Es la primera vez que me tiño con vosotros, ¿necesito algo?", en: "It's my first colour with you. Do I need anything?" },
      a: { es: "Sí: una prueba de sensibilidad 48 horas antes (unos 5 minutos, gratis). Pásate por el estudio cuando te venga bien dentro de nuestro horario. Es por tu seguridad, aunque te hayas teñido antes en otro sitio.", en: "Yes: a skin sensitivity test 48 hours before (about 5 minutes, free). Drop by the studio any time during opening hours. It's for your safety, even if you've coloured your hair elsewhere." } },
    { q: { es: "¿Cuánto cuesta un balayage o unas mechas?", en: "How much is a balayage or highlights?" },
      a: { es: "Depende del largo, la densidad y el punto de partida, por eso indicamos precio «desde». Si quieres un presupuesto cerrado, pide una consulta de color gratuita de 15 minutos.", en: "It depends on length, density and your starting point, so we show a 'from' price. For an exact quote, book a free 15-minute colour consultation." } },
    { q: { es: "¿Puedo elegir a mi estilista?", en: "Can I choose my stylist?" },
      a: { es: "Claro. Dile al asistente con quién quieres la cita. Si te da igual, te asignamos a quien esté libre y sea especialista en ese servicio.", en: "Of course. Tell the assistant who you'd like. If you don't mind, we'll book whoever is free and specialises in that service." } },
    { q: { es: "¿Cómo puedo pagar?", en: "How can I pay?" },
      a: { es: "Tarjeta, Bizum o efectivo. No pedimos depósito para reservar, salvo en servicios de novia.", en: "Card, Bizum or cash. No deposit required to book, except for bridal services." } },
    { q: { es: "¿Qué productos usáis?", en: "What products do you use?" },
      a: { es: "Cosmética profesional vegana y sin sulfatos, y tintes sin amoníaco cuando el resultado lo permite. Pregúntanos si tienes alguna alergia o sensibilidad.", en: "Professional vegan, sulphate-free products, and ammonia-free colour whenever the result allows. Tell us about any allergy or sensitivity." } },
    { q: { es: "¿Cortáis el pelo a niños?", en: "Do you cut children's hair?" },
      a: { es: "Sí, hasta 10 años con el servicio de corte infantil. Con más edad, corte normal.", en: "Yes, up to age 10 with the kids' cut. Older children book a regular cut." } }
  ]
};

/* Etiquetas de los servicios (se muestran en la lista de precios y sirven de filtro) */
window.TAGS = {
  test:         { es: "Prueba de sensibilidad 48 h", en: "48 h skin test", i: "⚠︎", info: true },
  vegano:       { es: "Cosmética vegana", en: "Vegan products", i: "🌿" },
  sin_amoniaco: { es: "Sin amoníaco", en: "Ammonia-free", i: "◌" },
  consulta:     { es: "Con consulta previa", en: "Consultation first", i: "✎" }
};

/* EQUIPO. id: identificador fijo (lo usan el panel y el agente) · cats: categorías de servicios que hace
   img: foto (id de Unsplash o ruta propia) · libre: días que no trabaja (0 = domingo … 6 = sábado)
   TODO: nombres, fotos y especialidades reales */
window.TEAM = [
  { id: "lucia", name: "Lucía Andreu", role: { es: "Directora · colorista", en: "Founder · colourist" }, img: "1580489944761-15a19d654956",
    bio: { es: "Quince años entre Londres y Valencia. Especialista en balayage y rubios.", en: "Fifteen years between London and Valencia. Balayage and blonde specialist." },
    cats: ["corte", "color", "mechas", "tratamientos", "peinados"], libre: [] },
  { id: "irene", name: "Irene Sanchis", role: { es: "Estilista de corte", en: "Cutting stylist" }, img: "1438761681033-6461ffad8d80",
    bio: { es: "Cortes que crecen bien. Bobs, flequillos y pelo rizado.", en: "Cuts that grow out well. Bobs, fringes and curly hair." },
    cats: ["corte", "peinados", "tratamientos"], libre: [6] },
  { id: "nora", name: "Nora Vidal", role: { es: "Colorista", en: "Colourist" }, img: "1524504388940-b1c1722653e1",
    bio: { es: "Color natural, cobertura de canas sin amoníaco y fantasía.", en: "Natural colour, ammonia-free grey coverage and fashion shades." },
    cats: ["color", "mechas", "tratamientos"], libre: [2] },
  { id: "marcos", name: "Marcos Ferri", role: { es: "Barbero", en: "Barber" }, img: "1506794778202-cad84cf45f1d",
    bio: { es: "Degradados, barba y afeitado clásico con toalla caliente.", en: "Fades, beards and classic hot-towel shaves." },
    cats: ["barberia", "corte"], libre: [] },
  { id: "dani", name: "Dani Moreno", role: { es: "Estilista · peinados y novias", en: "Stylist · updos & bridal" }, img: "1507003211169-0a1dd7228f2d",
    bio: { es: "Recogidos, ondas y novias. También el corte de siempre.", en: "Updos, waves and brides. Plus your everyday cut." },
    cats: ["corte", "peinados", "tratamientos"], libre: [3] }
];

// Imágenes de ejemplo (Unsplash). Acepta un id de Unsplash o una ruta propia (p. ej. "img/salon.webp")
window.IMG = (id, w) => /[\/.]/.test(id) ? id : `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&q=75&w=${w || 1200}`;
window.HERO_IMG = "1522337360788-8b13dee7a37e";
window.STUDIO_IMG = "1521590832167-7bcbfaa6381f";
window.GALLERY = [
  { id: "1633681926022-84c23e8cb2d6", alt: { es: "El estudio por dentro", en: "Inside the studio" }, tall: true },
  { id: "1492106087820-71f1a00d2b11", alt: { es: "Color lavanda", en: "Lavender colour" } },
  { id: "1582095133179-bfd08e2fc6b3", alt: { es: "Recogido trenzado", en: "Braided updo" }, tall: true },
  { id: "1500917293891-ef795e70e1f6", alt: { es: "Rizos rubios con movimiento", en: "Blonde curls with movement" }, tall: true },
  { id: "1562322140-8baeececf3df", alt: { es: "Ondas con plancha", en: "Iron waves" } },
  { id: "1622286342621-4bd786c2447c", alt: { es: "Corte de caballero", en: "Men's cut" } },
  { id: "1554519515-242161756769", alt: { es: "Color fantasía", en: "Fashion colour" }, tall: true },
  { id: "1519699047748-de8e457a634e", alt: { es: "Pelo rizado natural", en: "Natural curly hair" } },
  { id: "1595476108010-b4d1f102b1b1", alt: { es: "Lavado con masaje", en: "Wash with scalp massage" } }
];

window.REVIEWS = [  // TODO: sustituir por reseñas reales (con permiso/cita de la fuente)
  { text: { es: "Ejemplo de reseña: por fin un balayage que crece bonito. Lucía te explica todo.", en: "Sample review: finally a balayage that grows out beautifully. Lucía explains everything." }, who: "Clienta de ejemplo", stars: 5 },
  { text: { es: "Ejemplo de reseña: pedí cita por WhatsApp a las 11 de la noche y me la confirmaron al momento.", en: "Sample review: I booked on WhatsApp at 11 pm and got confirmed instantly." }, who: "Cliente de ejemplo", stars: 5 },
  { text: { es: "Ejemplo de reseña: el degradado de Marcos, impecable. Y el café, buenísimo.", en: "Sample review: Marcos's fade, spotless. And great coffee." }, who: "Cliente de ejemplo", stars: 5 }
];

/* SERVICIOS (la "carta" de la peluquería).
   id: identificador fijo (lo usan el agente y el panel; no lo cambies si ya hay citas)
   p: precio en € · desde: true si el precio es "desde" · min: duración en minutos (bloquea al profesional)
   tags: claves de TAGS · img: foto · star: destacado
   consulta: true → el agente no lo confirma solo: crea una solicitud y el equipo llama (novias, keratina…)
   reservable: false → no se reserva (p. ej. tarjetas regalo)
   Cada categoría: id, title, intro, img. TODO: precios y duraciones reales. */
window.SERVICES = [
  { id: "corte", title: { es: "Corte", en: "Cuts" }, img: "1559599101-f09722fb4948",
    intro: { es: "Todos los cortes incluyen diagnóstico, lavado con masaje y peinado. El precio depende del largo.", en: "Every cut includes a consultation, wash with scalp massage and styling. Price depends on length." }, items: [
    { id: "corte-corto", n: { es: "Corte y peinado · pelo corto", en: "Cut & style · short hair" }, d: { es: "Hasta la barbilla. Bob, pixie, garçon.", en: "Up to the chin. Bob, pixie, crop." }, p: 32, min: 45, tags: ["vegano"], img: "1580618672591-eb180b1a973f" },
    { id: "corte-largo", n: { es: "Corte y peinado · pelo medio o largo", en: "Cut & style · medium or long hair" }, d: { es: "Capas, cortinas, cortes que crecen bien.", en: "Layers, curtain bangs, cuts that grow out well." }, p: 38, min: 60, tags: ["vegano"], img: "1559599101-f09722fb4948", star: true },
    { id: "corte-rizos", n: { es: "Corte de rizos en seco", en: "Dry curly cut" }, d: { es: "Rizo a rizo, en seco, y definición con productos para rizos.", en: "Curl by curl, dry, finished with curl-defining products." }, p: 45, min: 75, tags: ["vegano"], img: "1519699047748-de8e457a634e", star: true },
    { id: "flequillo", n: { es: "Retoque de flequillo", en: "Fringe trim" }, d: { es: "Entre cortes. Sin lavado.", en: "Between cuts. No wash." }, p: 8, min: 15, tags: [] },
    { id: "corte-infantil", n: { es: "Corte infantil", en: "Kids' cut" }, d: { es: "Hasta 10 años.", en: "Up to age 10." }, p: 15, min: 30, tags: [] }
  ]},
  { id: "color", title: { es: "Color", en: "Colour" }, img: "1492106087820-71f1a00d2b11",
    intro: { es: "Primera vez con nosotros: prueba de sensibilidad 48 h antes (5 minutos, gratis). Tintes sin amoníaco siempre que el resultado lo permita.", en: "First time with us: skin test 48 h before (5 minutes, free). Ammonia-free colour whenever the result allows." }, items: [
    { id: "tinte-raiz", n: { es: "Tinte de raíz", en: "Root colour" }, d: { es: "Hasta 3 cm de raíz, con peinado.", en: "Up to 3 cm of regrowth, with styling." }, p: 42, min: 90, tags: ["test", "sin_amoniaco"] },
    { id: "color-completo", n: { es: "Color completo", en: "All-over colour" }, d: { es: "De medios a puntas, con peinado.", en: "Roots to ends, with styling." }, p: 55, desde: true, min: 105, tags: ["test", "sin_amoniaco"], img: "1470259078422-826894b933aa" },
    { id: "canas-natural", n: { es: "Cobertura de canas natural", en: "Natural grey coverage" }, d: { es: "Fórmula vegana sin amoníaco, acabado traslúcido.", en: "Vegan, ammonia-free formula with a translucent finish." }, p: 48, min: 90, tags: ["test", "sin_amoniaco", "vegano"], star: true },
    { id: "gloss", n: { es: "Gloss o baño de color", en: "Gloss / colour glaze" }, d: { es: "Brillo y matiz sin cambiar la base. Ideal entre mechas.", en: "Shine and tone without changing your base. Perfect between highlights." }, p: 30, min: 45, tags: ["sin_amoniaco"] },
    { id: "fantasia", n: { es: "Color fantasía", en: "Fashion colour" }, d: { es: "Pasteles, cobrizos intensos, rosas… Suele requerir decoloración previa.", en: "Pastels, bold coppers, pinks… Usually needs pre-lightening." }, p: 90, desde: true, min: 150, tags: ["test", "consulta"], img: "1554519515-242161756769", consulta: true }
  ]},
  { id: "mechas", title: { es: "Mechas y balayage", en: "Highlights & balayage" }, img: "1500917293891-ef795e70e1f6",
    intro: { es: "Precio «desde»: depende del largo y del punto de partida. Si dudas, empieza por la consulta de color gratuita.", en: "'From' prices: they depend on length and your starting point. If unsure, start with the free colour consultation." }, items: [
    { id: "consulta-color", n: { es: "Consulta de color", en: "Colour consultation" }, d: { es: "15 minutos con la colorista: diagnóstico, referencias y presupuesto cerrado.", en: "15 minutes with the colourist: diagnosis, references and an exact quote." }, p: 0, min: 15, tags: [] },
    { id: "balayage", n: { es: "Balayage", en: "Balayage" }, d: { es: "A mano alzada, con matiz y peinado. Raíz difuminada que crece sin marca.", en: "Hand-painted, with toner and styling. Soft root that grows out seamlessly." }, p: 120, desde: true, min: 180, tags: ["test"], img: "1500917293891-ef795e70e1f6", star: true },
    { id: "babylights", n: { es: "Babylights", en: "Babylights" }, d: { es: "Mechas muy finas para iluminar con naturalidad.", en: "Very fine highlights for a natural glow." }, p: 95, desde: true, min: 150, tags: ["test"] },
    { id: "mechas-papel", n: { es: "Mechas con papel", en: "Foil highlights" }, d: { es: "Clásicas, con matiz y peinado.", en: "Classic, with toner and styling." }, p: 80, desde: true, min: 120, tags: ["test"] },
    { id: "contouring", n: { es: "Face framing / contouring", en: "Face framing" }, d: { es: "Luz solo alrededor de la cara. Rápido y favorecedor.", en: "Brightness just around the face. Quick and flattering." }, p: 60, min: 75, tags: ["test"], img: "1594744803329-e58b31de8bf5" }
  ]},
  { id: "tratamientos", title: { es: "Tratamientos", en: "Treatments" }, img: "1595476108010-b4d1f102b1b1",
    intro: { es: "Para pelo seco, dañado o con frizz. Se pueden añadir a cualquier corte o color.", en: "For dry, damaged or frizzy hair. Add them to any cut or colour." }, items: [
    { id: "hidratacion", n: { es: "Hidratación profunda", en: "Deep hydration" }, d: { es: "Mascarilla con calor y sellado de cutícula.", en: "Heat-activated mask and cuticle sealing." }, p: 25, min: 30, tags: ["vegano"] },
    { id: "reconstruccion", n: { es: "Reconstrucción de enlaces", en: "Bond rebuilding" }, d: { es: "Repara la fibra tras decoloraciones o plancha.", en: "Repairs the fibre after bleaching or heat styling." }, p: 38, min: 45, tags: ["vegano"], star: true, img: "1634449571010-02389ed0f9b0" },
    { id: "ritual", n: { es: "Ritual de cuero cabelludo", en: "Scalp ritual" }, d: { es: "Exfoliación, masaje de 15 minutos y mascarilla. Muy relajante.", en: "Exfoliation, 15-minute massage and mask. Deeply relaxing." }, p: 32, min: 40, tags: ["vegano"], img: "1595476108010-b4d1f102b1b1" },
    { id: "keratina", n: { es: "Alisado de keratina", en: "Keratin smoothing" }, d: { es: "Adiós al frizz durante 3–4 meses. Valoramos tu pelo antes.", en: "Frizz-free for 3–4 months. We assess your hair first." }, p: 150, desde: true, min: 180, tags: ["consulta"], consulta: true }
  ]},
  { id: "peinados", title: { es: "Peinados y novias", en: "Styling & bridal" }, img: "1582095133179-bfd08e2fc6b3",
    intro: { es: "Para el día a día o para un gran día. Las novias empiezan con una prueba unas semanas antes.", en: "For every day or for the big day. Brides start with a trial a few weeks before." }, items: [
    { id: "brushing", n: { es: "Lavado y brushing", en: "Wash & blow-dry" }, d: { es: "Liso, con volumen o con movimiento.", en: "Sleek, voluminous or bouncy." }, p: 22, min: 40, tags: ["vegano"], img: "1562322140-8baeececf3df" },
    { id: "ondas", n: { es: "Ondas", en: "Waves" }, d: { es: "Con plancha o tenacilla. Incluye lavado.", en: "With iron or tongs. Wash included." }, p: 28, min: 50, tags: [] },
    { id: "recogido", n: { es: "Recogido", en: "Updo" }, d: { es: "Moño, trenzas o semirrecogido para eventos.", en: "Bun, braids or half-up for events." }, p: 45, min: 60, tags: [], img: "1582095133179-bfd08e2fc6b3", star: true },
    { id: "invitada", n: { es: "Pack invitada", en: "Wedding guest pack" }, d: { es: "Lavado, peinado o recogido y fijación de larga duración.", en: "Wash, style or updo and long-lasting hold." }, p: 55, min: 75, tags: [] },
    { id: "novia", n: { es: "Novia: prueba + día de la boda", en: "Bride: trial + wedding day" }, d: { es: "Prueba en el estudio y peinado el día de la boda (desplazamiento aparte).", en: "Trial at the studio and styling on the day (travel extra)." }, p: 220, desde: true, min: 90, tags: ["consulta"], consulta: true }
  ]},
  { id: "barberia", title: { es: "Barbería", en: "Barbering" }, img: "1622286342621-4bd786c2447c",
    intro: { es: "Con Marcos. Degradados, tijera y barba con toalla caliente.", en: "With Marcos. Fades, scissor cuts and hot-towel beard work." }, items: [
    { id: "corte-caballero", n: { es: "Corte de caballero", en: "Men's cut" }, d: { es: "Máquina o tijera, lavado y peinado.", en: "Clippers or scissors, wash and style." }, p: 19, min: 30, tags: [], img: "1622286342621-4bd786c2447c", star: true },
    { id: "corte-barba", n: { es: "Corte y barba", en: "Cut & beard" }, d: { es: "El combo completo.", en: "The full combo." }, p: 29, min: 45, tags: [] },
    { id: "barba", n: { es: "Arreglo de barba", en: "Beard trim" }, d: { es: "Perfilado con navaja y aceite.", en: "Razor-lined with beard oil." }, p: 14, min: 20, tags: ["vegano"], img: "1503951914875-452162b0f3f1" },
    { id: "afeitado", n: { es: "Afeitado clásico", en: "Classic shave" }, d: { es: "Toalla caliente, navaja y bálsamo.", en: "Hot towel, straight razor and balm." }, p: 22, min: 30, tags: [] }
  ]},
  { id: "regalo", title: { es: "Bonos y regalos", en: "Packs & gifts" }, img: "1608248543803-ba4f8c70ae0b",
    intro: { es: "Se compran en el estudio o por WhatsApp. No hace falta cita.", en: "Buy them at the studio or via WhatsApp. No appointment needed." }, items: [
    { id: "bono-brushing", n: { es: "Bono 5 brushings", en: "5 blow-dry pack" }, d: { es: "Válido 6 meses.", en: "Valid for 6 months." }, p: 95, min: 0, tags: [], reservable: false },
    { id: "tarjeta-regalo", n: { es: "Tarjeta regalo", en: "Gift card" }, d: { es: "Del importe que quieras, para cualquier servicio. Válida 1 año.", en: "Any amount, for any service. Valid for 1 year." }, p: 30, desde: true, min: 0, tags: [], reservable: false, img: "1608248543803-ba4f8c70ae0b" }
  ]}
];
