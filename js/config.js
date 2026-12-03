// =====================================================================
//  Configuración central de las Invitaciones Web (Presencial y Zoom)
//  Edita fotos, música o datos de Zoom aquí y ambas webs se actualizan.
// =====================================================================

export const SITE_CONFIG = {
  couple: {
    names: 'Freddy & Priscila',
    groom: 'Freddy Giovanny Peñafiel Contreras',
    bride: 'Priscila Dumancela',
    mothers: {
      groom: 'María Peñafiel',
      bride: 'Lucrecia Cajamarca',
    },
    whatsapp: '593998952547',
    whatsappDisplay: '0998 952 547',
  },

  date: {
    isoStart: '2027-02-26T16:00:00-05:00', // 4:00 p. m. hora de Ecuador (UTC-5)
    isoEnd: '2027-02-27T01:30:00-05:00',
    labelFull: 'Viernes 26 de febrero de 2027',
    labelShort: '26 · Febrero · 2027',
    arrivalTime: '3:30 p. m.',
    ceremonyTime: '4:00 p. m. (16:00)',
    receptionTime: '6:00 p. m. a 1:30 a. m.',
  },

  ceremony: {
    title: 'Consejo Bíblico de Boda',
    name: 'Salón del Reino de los Testigos de Jehová',
    address: 'Calle Galo Plaza Lasso, Azogues, Cañar',
    chairman: 'Hermano Max Ciobotaru',
    speaker: 'Hermano Luis Carangui',
    mapsUrl: 'https://maps.app.goo.gl/49Cx1ckLxB5snGxj6',
    arrivalHint: 'Te sugerimos llegar desde las 3:30 p. m. para tomar asiento con tranquilidad.',
  },

  reception: {
    name: 'Quinta Casa de Piedra',
    subtitle: 'Recepción y Eventos',
    address: 'Autopista Cuenca–Azogues Km 19.6 (sector Chuquipata)',
    mc: 'Alfonso Carangui',
    foodPrayer: 'Marco Carangui',
    parking: 'Parqueadero privado gratuito para 50 vehículos',
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Quinta+Casa+de+Piedra+Autopista+Cuenca+Azogues+Chuquipata+Ecuador',
  },

  zoom: {
    enabled: true,
    joinUrl: 'https://zoom.us/j/9735332006',
    meetingId: '973 533 2006',
    passcode: '999888',
  },

  bank: {
    bankName: 'Banco Pichincha',
    accountType: 'Cuenta de Ahorros',
    accountNumber: '2210811947',
    holder: 'Freddy Giovanny Peñafiel Contreras',
    idNumber: '0302886403',
    phrase: 'Nuestro mayor regalo es contar con su cariño, sus oraciones y su presencia en este día tan especial para honrar a Jehová. Si además desean tener un detalle económico con nosotros al iniciar nuestro hogar, agradecemos de todo corazón cualquier muestra de generosidad.',
  },

  // Plantillas breves de confirmación directa por WhatsApp (solo Presencial)
  whatsappTemplates: {
    rsvpYes: [
      '¡Hola Freddy y Priscila! 🌿💍',
      'Con mucha alegría confirmo nuestra asistencia a su boda (viernes 26 de febrero de 2027):',
      '',
      '• Nombre / Familia: ',
      '• Total de personas (incluidos niños): ',
      '• Mensaje o texto bíblico (opcional): ',
    ].join('\n'),
    rsvpNo: [
      '¡Hola Freddy y Priscila! 💌',
      'Lamentablemente no podremos asistir en persona a su boda, pero les enviamos todo nuestro cariño y mejores deseos:',
      '',
      '• Nombre / Familia: ',
      '• Mensaje o texto bíblico (opcional): ',
    ].join('\n'),
  },

  // -----------------------------------------------------------------
  //  GALERÍA DE FOTOS Y MÚSICA (carpeta: galeria_medios/)
  //  Cuando agregues más fotos a `galeria_medios/fotos/`, solo añádelas
  //  a `gallery` y aparecerán automáticamente en AMBAS páginas web.
  // -----------------------------------------------------------------
  media: {
    audio: {
      src: 'galeria_medios/audio/sjjm_S_132.mp3',
      title: 'Cántico 132 · Ahora ya somos uno',
      defaultVolume: 0.92,
    },
    heroPhoto: 'galeria_medios/fotos/portada.jpg',
    kingdomHallPhoto: 'galeria_medios/fotos/salon_reino.jpg',
    venuePhotos: [
      { src: 'galeria_medios/fotos/quinta_exterior.jpg', caption: 'Quinta Casa de Piedra — Exterior iluminado' },
      { src: 'galeria_medios/fotos/quinta_salon.jpg', caption: 'Salón de Recepción — Quinta Casa de Piedra' },
    ],
    gallery: [
      { src: 'galeria_medios/fotos/portada.jpg', caption: 'Freddy & Priscila · Camino a nuestro gran día' },
      // Cuando agregues más fotos en galeria_medios/fotos/, añádelas así:
      // { src: 'galeria_medios/fotos/foto2.jpg', caption: 'Nuestra historia juntos' },
    ],
  },
};
