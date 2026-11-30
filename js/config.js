// =====================================================================
//  Configuración central de las Invitaciones Web (Presencial y Zoom)
//  Edita fotos, video o enlace de Zoom aquí y ambas webs se actualizan.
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
    whatsapp: '593998952547', // WhatsApp de Freddy para recibir confirmaciones Sí y No
    whatsappDisplay: '0998 952 547',
  },

  date: {
    isoStart: '2027-02-26T16:00:00-05:00', // 4:00 p. m. hora de Ecuador (UTC-5)
    isoEnd: '2027-02-27T01:30:00-05:00',
    labelFull: 'Viernes 26 de febrero de 2027',
    labelShort: '26 · Febrero · 2027',
    ceremonyTime: '4:00 p. m. (16:00)',
    receptionTime: '6:00 p. m. a 1:30 a. m.',
  },

  ceremony: {
    name: 'Salón del Reino de los Testigos de Jehová',
    address: 'Calle Galo Plaza Lasso, Azogues, Cañar',
    speaker: 'Hermano Luis Carangui',
    mapsUrl: 'https://maps.app.goo.gl/49Cx1ckLxB5snGxj6',
    arrivalHint: 'Te sugerimos llegar 15 minutos antes para tomar asiento con tranquilidad.',
  },

  reception: {
    name: 'Quinta Casa de Piedra',
    subtitle: 'Recepción y Eventos',
    address: 'Autopista Cuenca–Azogues Km 19.6 (sector Chuquipata)',
    parking: 'Parqueadero privado para 50 vehículos',
    mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Quinta+Casa+de+Piedra+Autopista+Cuenca+Azogues+Chuquipata+Ecuador',
  },

  zoom: {
    // Cuando tengas el enlace, ID y código de Zoom, solo colócalos aquí:
    enabled: false,
    joinUrl: '',      // Ej: 'https://us02web.zoom.us/j/1234567890?pwd=...'
    meetingId: '',    // Ej: '123 4567 8901'
    passcode: '',     // Ej: '260227'
    pendingNote: 'El enlace directo, ID y código de acceso de Zoom se habilitarán aquí unos días antes de la boda. ¡Guarda este enlace y agrega el recordatorio a tu calendario!',
  },

  bank: {
    bankName: 'Banco Pichincha',
    accountType: 'Cuenta de Ahorros',
    accountNumber: '2210811947',
    holder: 'Freddy Giovanny Peñafiel Contreras',
    idNumber: '0302886403',
    phrase: 'Nuestro mayor regalo es contar con su cariño, sus oraciones y su presencia en este día tan especial para honrar a Jehová. Si además desean tener un detalle con nosotros al iniciar nuestro hogar, agradecemos de todo corazón cualquier muestra de generosidad.',
  },

  // Conexión segura a tu mismo Supabase SOLO para sincronizar RSVP presencial en `guests`
  supabase: {
    url: 'https://ldnoztkpkjyvpvimbrrs.supabase.co',
    key: 'sb_publishable__f6wdbyIGwAYBQGLLHUV2w_pJWQibjm',
    cdn: 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm',
  },

  // -----------------------------------------------------------------
  //  GALERÍA DE FOTOS Y VIDEO (carpeta: galeria_medios/)
  //  Cuando agregues más fotos a `galeria_medios/fotos/`, solo añádelas
  //  a esta lista y aparecerán automáticamente en AMBAS páginas web.
  // -----------------------------------------------------------------
  media: {
    heroPhoto: 'galeria_medios/fotos/portada.jpg',
    venuePhotos: [
      { src: 'galeria_medios/fotos/quinta_exterior.jpg', caption: 'Quinta Casa de Piedra — Exterior iluminado' },
      { src: 'galeria_medios/fotos/quinta_salon.jpg', caption: 'Salón de Recepción — Quinta Casa de Piedra' },
    ],
    gallery: [
      { src: 'galeria_medios/fotos/portada.jpg', caption: 'Freddy & Priscila · Camino a nuestro gran día' },
      // Ejemplos listos para cuando agregues más fotos en galeria_medios/fotos/:
      // { src: 'galeria_medios/fotos/foto2.jpg', caption: 'Nuestra historia juntos' },
      // { src: 'galeria_medios/fotos/foto3.jpg', caption: 'Compromiso' },
    ],
    video: {
      // Puedes poner un enlace de YouTube (youtubeUrl) O un archivo en galeria_medios/videos/mi_video.mp4 (localSrc)
      youtubeUrl: '',
      localSrc: '',
      title: 'Nuestro Video Pre-Boda',
      caption: 'Muy pronto compartiremos aquí un video especial de nuestra historia para celebrarlo juntos.',
    },
  },
};
