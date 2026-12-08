// Motor editorial interactivo compartido para las Invitaciones Web (Presencial y Zoom)
// Incluye: sobre animado, reproducción real de Cántico 132 (barra en portada + dock flotante
// sincronizados con volumen), transiciones coreografiadas al hacer scroll, parallax suave,
// barra de progreso dorada, calendario animado, galería lightbox, copia 1-toque y WhatsApp.
import { SITE_CONFIG } from './config.js';

function esc(v) {
  return String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function fmtTime(sec) {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

function showToast(msg) {
  let t = document.getElementById('inv-toast');
  if (!t) {
    t = document.createElement('div');
    t.id = 'inv-toast';
    t.className = 'toast';
    document.body.appendChild(t);
  }
  t.textContent = msg;
  requestAnimationFrame(() => t.classList.add('show'));
  clearTimeout(t._tm);
  t._tm = setTimeout(() => t.classList.remove('show'), 2800);
}

async function copyText(val, label = 'Copiado') {
  try {
    await navigator.clipboard.writeText(val);
    showToast(`✔ ${label} copiado`);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = val;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
    showToast(`✔ ${label} copiado`);
  }
}

/* ---------------- Reproductor Real (Cántico 132 · sjjm_S_132.mp3) ---------------- */
function createSongPlayer(basePath) {
  const cfg = SITE_CONFIG.media.audio;
  const audio = new Audio(basePath + cfg.src);
  audio.loop = true;
  audio.preload = 'auto';
  const initialVol = typeof cfg.defaultVolume === 'number' ? cfg.defaultVolume : 0.92;
  audio.volume = initialVol;

  let lastNonZeroVol = initialVol;
  const listeners = new Set();
  const notify = () => listeners.forEach((fn) => fn());

  ['play', 'pause', 'volumechange', 'timeupdate', 'loadedmetadata'].forEach((ev) => {
    audio.addEventListener(ev, notify);
  });

  return {
    el: audio,
    onChange(fn) { listeners.add(fn); },
    isPlaying: () => !audio.paused && !audio.ended,
    getVolume: () => (audio.muted ? 0 : audio.volume),
    async start() {
      try {
        if (audio.muted || audio.volume === 0) {
          audio.muted = false;
          audio.volume = lastNonZeroVol || 0.92;
        }
        await audio.play();
        notify();
        return true;
      } catch {
        notify();
        return false;
      }
    },
    stop() {
      audio.pause();
      notify();
    },
    async toggle() {
      if (this.isPlaying()) {
        this.stop();
        return false;
      }
      return this.start();
    },
    setVolume(v01) {
      const clamped = Math.max(0, Math.min(1, Number(v01)));
      audio.volume = clamped;
      audio.muted = clamped === 0;
      if (clamped > 0) lastNonZeroVol = clamped;
      notify();
    },
    toggleMute() {
      if (audio.muted || audio.volume === 0) {
        audio.muted = false;
        audio.volume = lastNonZeroVol || 0.92;
      } else {
        lastNonZeroVol = audio.volume;
        audio.muted = true;
      }
      notify();
    },
    seekRatio(ratio) {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        audio.currentTime = Math.max(0, Math.min(audio.duration, ratio * audio.duration));
      }
    },
  };
}

function initAudioControls(player) {
  // Floating dock controls
  const dock = document.getElementById('audio-dock');
  const toggleBtn = document.getElementById('btn-audio-toggle');
  const muteBtn = document.getElementById('btn-audio-mute');
  const slider = document.getElementById('audio-volume');
  const lbl = toggleBtn?.querySelector('.aud-lbl');

  // Hero inline editorial music bar controls
  const heroPlayer = document.getElementById('hero-music-bar');
  const heroPlayBtn = document.getElementById('hero-play-btn');
  const heroProgress = document.getElementById('hero-audio-fill');
  const heroBarTrack = document.getElementById('hero-audio-track');
  const heroTime = document.getElementById('hero-audio-time');
  const heroVolSlider = document.getElementById('hero-audio-vol');

  const syncUI = () => {
    const playing = player.isPlaying();
    const vol = Math.round(player.getVolume() * 100);
    const dur = player.el.duration || 127;
    const cur = player.el.currentTime || 0;
    const pct = dur > 0 ? Math.min(100, (cur / dur) * 100) : 0;

    if (toggleBtn) {
      toggleBtn.classList.toggle('playing', playing);
      toggleBtn.setAttribute('aria-pressed', String(playing));
    }
    if (lbl) lbl.textContent = playing ? 'Pausar' : 'Escuchar';
    if (slider && Number(slider.value) !== vol) slider.value = String(vol);
    if (heroVolSlider && Number(heroVolSlider.value) !== vol) heroVolSlider.value = String(vol);

    const volIco = vol === 0 ? '🔇' : vol < 45 ? '🔉' : '🔊';
    if (muteBtn) {
      muteBtn.textContent = volIco;
      muteBtn.setAttribute('aria-label', vol === 0 ? 'Activar sonido' : 'Silenciar');
    }

    if (heroPlayBtn) {
      heroPlayBtn.classList.toggle('playing', playing);
      heroPlayBtn.setAttribute('aria-label', playing ? 'Pausar música' : 'Reproducir Cántico 132');
      heroPlayBtn.innerHTML = playing ? '❚❚' : '▶';
    }
    if (heroProgress) heroProgress.style.width = `${pct.toFixed(1)}%`;
    if (heroTime) heroTime.textContent = `${fmtTime(cur)} / ${fmtTime(dur)}`;
  };

  player.onChange(syncUI);
  syncUI();

  toggleBtn?.addEventListener('click', () => { player.toggle(); });
  heroPlayBtn?.addEventListener('click', () => { player.toggle(); });
  muteBtn?.addEventListener('click', () => { player.toggleMute(); });

  const onVolInput = (e) => {
    const pct = Number(e.target.value);
    player.setVolume(pct / 100);
    if (pct > 0 && !player.isPlaying()) player.start();
  };
  slider?.addEventListener('input', onVolInput);
  heroVolSlider?.addEventListener('input', onVolInput);

  heroBarTrack?.addEventListener('click', (e) => {
    const rect = heroBarTrack.getBoundingClientRect();
    if (rect.width > 0) player.seekRatio((e.clientX - rect.left) / rect.width);
  });

  // Mostrar dock flotante con suavidad al bajar más allá del reproductor de portada
  if (dock && heroPlayer && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      dock.classList.toggle('dock-compact-hide', entries[0].isIntersecting);
    }, { threshold: 0.25 });
    io.observe(heroPlayer);
  }
}

/* ---------------- Sobre Digital Interactivo ---------------- */
function initEnvelope(player) {
  const screen = document.getElementById('envelope-screen');
  if (!screen) return;
  document.body.classList.add('envelope-locked');

  let opened = false;
  const open = () => {
    if (opened) return;
    opened = true;
    screen.classList.add('opening');
    player.start();
    setTimeout(() => {
      screen.classList.add('opened');
      document.body.classList.remove('envelope-locked');
      document.body.classList.add('page-ready');
      setTimeout(() => screen.remove(), 780);
    }, 560);
  };

  screen.querySelector('#env-box')?.addEventListener('click', open);
  screen.querySelector('#btn-open-env')?.addEventListener('click', open);
}

/* ---------------- Cuenta Regresiva Editorial + Hora Local (Zoom) ---------------- */
function initCountdown(mode) {
  const targetMs = new Date(SITE_CONFIG.date.isoStart).getTime();
  const els = [
    document.getElementById('cd-days'),
    document.getElementById('cd-hours'),
    document.getElementById('cd-mins'),
    document.getElementById('cd-secs'),
  ];

  const tick = () => {
    let diff = Math.max(0, targetMs - Date.now());
    const vals = [86400000, 3600000, 60000, 1000].map((u) => {
      const v = Math.floor(diff / u);
      diff -= v * u;
      return v;
    });
    els.forEach((el, i) => {
      if (el) el.textContent = i === 0 ? String(vals[i]) : String(vals[i]).padStart(2, '0');
    });
  };
  tick();
  setInterval(tick, 1000);

  // Hora automática local para invitados de Zoom en otros países/zonas
  const localEl = document.getElementById('local-time-pill');
  if (localEl && mode === 'zoom') {
    try {
      const d = new Date(SITE_CONFIG.date.isoStart);
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
      const localFmt = new Intl.DateTimeFormat('es', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      }).format(d);
      localEl.innerHTML = `🕒 En tu hora local${tz ? ` (${esc(tz.replace(/_/g, ' '))})` : ''}: <strong>${esc(localFmt)}</strong>`;
      localEl.hidden = false;
    } catch { /* noop */ }
  }
}

/* ---------------- Calendario (.ics y Google Calendar — sin nombres internos) ---------------- */
function initCalendar(mode) {
  const title = mode === 'zoom'
    ? 'Boda Freddy & Priscila (Consejo Bíblico por Zoom)'
    : 'Boda de Freddy & Priscila';
  const startUtc = '20270226T210000Z'; // 16:00 UTC-5 (Ecuador)
  const endUtc = mode === 'zoom' ? '20270226T215000Z' : '20270227T063000Z';
  const loc = mode === 'zoom'
    ? `Zoom — ID: ${SITE_CONFIG.zoom.meetingId} | Código: ${SITE_CONFIG.zoom.passcode} (${SITE_CONFIG.zoom.joinUrl})`
    : `${SITE_CONFIG.ceremony.name} (${SITE_CONFIG.ceremony.address}) y ${SITE_CONFIG.reception.name} (${SITE_CONFIG.reception.address})`;
  const details = mode === 'zoom'
    ? `Consejo Bíblico de Boda de Freddy Peñafiel y Priscila Dumancela (4:00 p. m. hora de Ecuador). Zoom ID: ${SITE_CONFIG.zoom.meetingId} · Código: ${SITE_CONFIG.zoom.passcode}. “Ponme como un sello sobre tu corazón” (El Cantar de los Cantares 8:6).`
    : '3:30 p. m. Llegada al Salón del Reino · 4:00 p. m. Consejo Bíblico de Boda · 6:00 p. m. Recepción en Quinta Casa de Piedra. “Ponme como un sello sobre tu corazón” (El Cantar de los Cantares 8:6).';

  const gcalUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(title)}&dates=${startUtc}/${endUtc}&details=${encodeURIComponent(details)}&location=${encodeURIComponent(loc)}`;
  document.querySelectorAll('[data-gcal]').forEach((a) => { a.href = gcalUrl; });

  document.querySelectorAll('[data-ics]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const ics = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//Boda Freddy y Priscila//ES',
        'BEGIN:VEVENT',
        `DTSTART:${startUtc}`,
        `DTEND:${endUtc}`,
        `SUMMARY:${title}`,
        `DESCRIPTION:${details}`,
        `LOCATION:${loc}`,
        'END:VEVENT',
        'END:VCALENDAR',
      ].join('\r\n');
      const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = mode === 'zoom' ? 'Boda_Freddy_Priscila_Zoom.ics' : 'Boda_Freddy_Priscila.ics';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1200);
      showToast('📅 Recordatorio descargado');
    });
  });
}

/* ---------------- Galería Editorial + Polaroids + Lightbox ---------------- */
function initMedia(basePath) {
  const lb = document.getElementById('lightbox');
  const lbImg = document.getElementById('lb-img');
  const lbCap = document.getElementById('lb-cap');
  const closeLb = () => lb?.classList.remove('open');
  lb?.querySelector('#lb-close')?.addEventListener('click', closeLb);
  lb?.addEventListener('click', (e) => { if (e.target === lb) closeLb(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeLb(); });

  const openLightbox = (src, caption) => {
    if (!lb || !lbImg) return;
    lbImg.src = src;
    lbImg.alt = caption || 'Freddy & Priscila';
    if (lbCap) lbCap.textContent = caption || '';
    lb.classList.add('open');
  };

  // Vincular fotos Polaroid interactivas del collage
  document.querySelectorAll('[data-zoom-img]').forEach((el) => {
    const trigger = () => openLightbox(el.dataset.zoomImg, el.dataset.zoomCap || '');
    el.addEventListener('click', trigger);
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); trigger(); }
    });
  });

  // Renderizar galería principal con sello dorado central cuando hay 2+ fotos
  const galEl = document.getElementById('gallery-grid');
  if (!galEl) return;
  const photos = SITE_CONFIG.media.gallery || [];
  galEl.innerHTML = photos.map((ph, i) => `
    <figure class="gal-item" data-idx="${i}" data-reveal="scale" data-delay="${i * 110}" tabindex="0" role="button" aria-label="Ampliar foto: ${esc(ph.caption || 'Freddy & Priscila')}">
      <div class="gal-frame">
        <img src="${esc(basePath + ph.src)}" alt="${esc(ph.caption || 'Freddy & Priscila')}" loading="lazy">
      </div>
      ${ph.caption ? `<figcaption class="gal-cap">${esc(ph.caption)}</figcaption>` : ''}
    </figure>`).join('');

  galEl.querySelectorAll('.gal-item').forEach((card) => {
    const ph = photos[Number(card.dataset.idx)];
    if (!ph) return;
    const go = () => openLightbox(basePath + ph.src, ph.caption || '');
    card.addEventListener('click', go);
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); }
    });
  });
}

/* ---------------- Toggle Datos Bancarios + Copiar 1-Toque ---------------- */
function initBankAndCopy() {
  const toggleBtn = document.getElementById('btn-toggle-bank');
  const panel = document.getElementById('bank-panel');
  if (toggleBtn && panel) {
    toggleBtn.addEventListener('click', () => {
      const opening = panel.hidden;
      panel.hidden = !opening;
      toggleBtn.textContent = opening ? 'Ocultar datos bancarios' : '💳 Ver datos para transferencia';
      if (opening) {
        panel.classList.remove('bank-anim');
        void panel.offsetWidth;
        panel.classList.add('bank-anim');
      }
    });
  }

  document.querySelectorAll('[data-copy]').forEach((btn) => {
    btn.addEventListener('click', () => copyText(btn.dataset.copy, btn.dataset.copyLabel || 'Dato'));
  });
}

/* ---------------- Enlaces Directos de Confirmación por WhatsApp (Presencial) ---------------- */
function initWhatsappRsvp() {
  const waNum = SITE_CONFIG.couple.whatsapp;
  const yesUrl = `https://wa.me/${waNum}?text=${encodeURIComponent(SITE_CONFIG.whatsappTemplates.rsvpYes)}`;
  const noUrl = `https://wa.me/${waNum}?text=${encodeURIComponent(SITE_CONFIG.whatsappTemplates.rsvpNo)}`;

  document.querySelectorAll('[data-wa-rsvp="si"]').forEach((a) => { a.href = yesUrl; });
  document.querySelectorAll('[data-wa-rsvp="no"]').forEach((a) => { a.href = noUrl; });
}

/* ---------------- Tarjeta de Zoom con ID y Código Activos (Solo en /zoom/) ---------------- */
function initZoomCard() {
  const mount = document.getElementById('zoom-access-mount');
  if (!mount) return;
  const z = SITE_CONFIG.zoom;
  if (z.enabled && (z.joinUrl || z.meetingId)) {
    mount.innerHTML = `
      <div class="zoom-creds">
        <div class="zoom-cred-box">
          <span>ID de reunión</span>
          <strong>${esc(z.meetingId)}</strong>
          <button type="button" class="copy-mini" data-copy="${esc(z.meetingId.replace(/\s/g, ''))}" data-copy-label="ID de Zoom">Copiar ID</button>
        </div>
        <div class="zoom-cred-box">
          <span>Código de acceso</span>
          <strong>${esc(z.passcode)}</strong>
          <button type="button" class="copy-mini" data-copy="${esc(z.passcode)}" data-copy-label="Código de acceso">Copiar código</button>
        </div>
      </div>
      <div class="zoom-join-wrap">
        <a class="btn btn-olive" href="${esc(z.joinUrl)}" target="_blank" rel="noopener">💻 Unirse al Consejo Bíblico por Zoom</a>
        <p class="zoom-join-hint">Si Zoom solicita el código al entrar, ingresa <strong>${esc(z.passcode)}</strong>.</p>
      </div>`;
    mount.querySelectorAll('[data-copy]').forEach((btn) => {
      btn.addEventListener('click', () => copyText(btn.dataset.copy, btn.dataset.copyLabel || 'Dato'));
    });
  }
}

/* ---------------- Coreografía de Scroll (Transiciones + Progreso + Parallax) ---------------- */
function initScrollChoreography() {
  const items = document.querySelectorAll('[data-reveal]');
  items.forEach((el) => {
    const delay = Number(el.dataset.delay || 0);
    if (delay > 0) el.style.transitionDelay = `${delay}ms`;
  });

  if (!('IntersectionObserver' in window)) {
    items.forEach((el) => el.classList.add('is-visible'));
  } else {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          en.target.classList.add('is-visible');
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.02, rootMargin: '0px 0px 45px 0px' });
    items.forEach((el) => io.observe(el));
  }

  // Barra dorada de progreso de lectura + parallax suave en portada
  const progressBar = document.getElementById('scroll-progress');
  const heroBg = document.querySelector('.hero-photo-bg');
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let ticking = false;

  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const scrollTop = window.scrollY || document.documentElement.scrollTop || 0;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (progressBar && docHeight > 0) {
        progressBar.style.transform = `scaleX(${Math.min(1, Math.max(0, scrollTop / docHeight))})`;
      }
      if (heroBg && !reducedMotion && scrollTop < 900) {
        heroBg.style.transform = `translate3d(0, ${(scrollTop * 0.16).toFixed(1)}px, 0) scale(1.04)`;
      }
      ticking = false;
    });
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Resaltar enlace activo en la barra rápida sticky
  const navLinks = [...document.querySelectorAll('.quick-nav a[href^="#"]')];
  if (navLinks.length && 'IntersectionObserver' in window) {
    const map = new Map();
    navLinks.forEach((a) => {
      const sec = document.querySelector(a.getAttribute('href'));
      if (sec) map.set(sec, a);
    });
    const navIo = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          navLinks.forEach((l) => l.classList.remove('active'));
          map.get(en.target)?.classList.add('active');
        }
      });
    }, { rootMargin: '-32% 0px -55% 0px' });
    map.forEach((_, sec) => navIo.observe(sec));
  }
}

/* ---------------- Arranque ---------------- */
export function bootInvitation({ mode = 'presencial', basePath = './' } = {}) {
  const player = createSongPlayer(basePath);
  initAudioControls(player);
  initEnvelope(player);
  initCountdown(mode);
  initCalendar(mode);
  initMedia(basePath);
  initBankAndCopy();
  if (mode === 'presencial') initWhatsappRsvp();
  if (mode === 'zoom') initZoomCard();
  initScrollChoreography();
}
