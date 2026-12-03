// Motor interactivo compartido para las Invitaciones Web (Presencial y Zoom)
// Incluye: sobre animado, reproducción real de Cántico 132 (sjjm_S_132) con control de volumen,
// cuenta regresiva, hora local automática (Zoom), galería ampliable, calendario, copia 1-toque
// y confirmación directa a WhatsApp (Presencial).
import { SITE_CONFIG } from './config.js';

function esc(v) {
  return String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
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

  audio.addEventListener('play', notify);
  audio.addEventListener('pause', notify);
  audio.addEventListener('volumechange', notify);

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
  };
}

function initAudioDock(player) {
  const toggleBtn = document.getElementById('btn-audio-toggle');
  const muteBtn = document.getElementById('btn-audio-mute');
  const slider = document.getElementById('audio-volume');
  const lbl = toggleBtn?.querySelector('.aud-lbl');

  const syncUI = () => {
    const playing = player.isPlaying();
    const vol = Math.round(player.getVolume() * 100);
    if (toggleBtn) {
      toggleBtn.classList.toggle('playing', playing);
      toggleBtn.setAttribute('aria-pressed', String(playing));
    }
    if (lbl) lbl.textContent = playing ? 'Pausar' : 'Escuchar';
    if (slider && Number(slider.value) !== vol) slider.value = String(vol);
    if (muteBtn) {
      muteBtn.textContent = vol === 0 ? '🔇' : vol < 45 ? '🔉' : '🔊';
      muteBtn.setAttribute('aria-label', vol === 0 ? 'Activar sonido' : 'Silenciar');
    }
  };

  player.onChange(syncUI);
  syncUI();

  toggleBtn?.addEventListener('click', () => { player.toggle(); });
  muteBtn?.addEventListener('click', () => { player.toggleMute(); });
  slider?.addEventListener('input', (e) => {
    const pct = Number(e.target.value);
    player.setVolume(pct / 100);
    if (pct > 0 && !player.isPlaying()) player.start();
  });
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
    // Reproducir música de fondo (Cántico 132) inmediatamente dentro del gesto del usuario
    player.start();
    setTimeout(() => {
      screen.classList.add('opened');
      document.body.classList.remove('envelope-locked');
      setTimeout(() => screen.remove(), 750);
    }, 520);
  };

  screen.querySelector('#env-box')?.addEventListener('click', open);
  screen.querySelector('#btn-open-env')?.addEventListener('click', open);
}

/* ---------------- Cuenta Regresiva + Hora Local (Zoom) ---------------- */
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

/* ---------------- Calendario (.ics y Google Calendar) ---------------- */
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
    ? `Consejo Bíblico de Boda de Freddy Peñafiel y Priscila Dumancela (4:00 p. m. hora de Ecuador). Zoom ID: ${SITE_CONFIG.zoom.meetingId} · Código: ${SITE_CONFIG.zoom.passcode}. “Una cuerda triple no se rompe fácilmente” (Eclesiastés 4:12).`
    : '3:30 p. m. Llegada al Salón del Reino · 4:00 p. m. Consejo Bíblico de Boda (Presidencia: Hno. Max Ciobotaru · Orador: Hno. Luis Carangui) · 6:00 p. m. Recepción en Quinta Casa de Piedra. “Una cuerda triple no se rompe fácilmente” (Eclesiastés 4:12).';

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

/* ---------------- Galería de Fotos Ampliable (sin video pre-boda) ---------------- */
function initMedia(basePath) {
  const galEl = document.getElementById('gallery-grid');
  if (!galEl) return;
  const photos = SITE_CONFIG.media.gallery || [];
  galEl.innerHTML = photos.map((ph, i) => `
    <figure class="gal-item" data-idx="${i}" tabindex="0" role="button" aria-label="Ampliar foto: ${esc(ph.caption || 'Freddy & Priscila')}">
      <img src="${esc(basePath + ph.src)}" alt="${esc(ph.caption || 'Freddy & Priscila')}" loading="lazy">
      ${ph.caption ? `<figcaption class="gal-cap">${esc(ph.caption)}</figcaption>` : ''}
    </figure>`).join('');

  const lb = document.getElementById('lightbox');
  const lbImg = document.getElementById('lb-img');
  const lbCap = document.getElementById('lb-cap');
  const closeLb = () => lb?.classList.remove('open');
  lb?.querySelector('#lb-close')?.addEventListener('click', closeLb);
  lb?.addEventListener('click', (e) => { if (e.target === lb) closeLb(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeLb(); });

  const openPhoto = (idx) => {
    const ph = photos[idx];
    if (!ph || !lb) return;
    lbImg.src = basePath + ph.src;
    lbImg.alt = ph.caption || 'Freddy & Priscila';
    lbCap.textContent = ph.caption || '';
    lb.classList.add('open');
  };

  galEl.querySelectorAll('.gal-item').forEach((card) => {
    card.addEventListener('click', () => openPhoto(Number(card.dataset.idx)));
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openPhoto(Number(card.dataset.idx));
      }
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
        <a class="btn btn-sage" href="${esc(z.joinUrl)}" target="_blank" rel="noopener">💻 Unirse al Consejo Bíblico por Zoom</a>
        <p class="zoom-join-hint">Si Zoom solicita el código al entrar, ingresa <strong>${esc(z.passcode)}</strong>.</p>
      </div>`;
    mount.querySelectorAll('[data-copy]').forEach((btn) => {
      btn.addEventListener('click', () => copyText(btn.dataset.copy, btn.dataset.copyLabel || 'Dato'));
    });
  }
}

/* ---------------- Animaciones al hacer scroll ---------------- */
function initReveal() {
  const sections = document.querySelectorAll('.section');
  if (!('IntersectionObserver' in window)) {
    sections.forEach((s) => s.classList.add('visible'));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (en.isIntersecting) {
        en.target.classList.add('visible');
        io.unobserve(en.target);
      }
    });
  }, { threshold: 0.06 });
  sections.forEach((s) => io.observe(s));
}

/* ---------------- Arranque ---------------- */
export function bootInvitation({ mode = 'presencial', basePath = './' } = {}) {
  const player = createSongPlayer(basePath);
  initAudioDock(player);
  initEnvelope(player);
  initCountdown(mode);
  initCalendar(mode);
  initMedia(basePath);
  initBankAndCopy();
  if (mode === 'presencial') initWhatsappRsvp();
  if (mode === 'zoom') initZoomCard();
  initReveal();
}
