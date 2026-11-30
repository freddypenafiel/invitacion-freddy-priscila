// Motor interactivo compartido para las Invitaciones Web (Presencial y Zoom)
// Incluye: sobre animado, melodía acústica opcional (Web Audio), cuenta regresiva,
// galería + video, calendario, copia 1-toque, RSVP en vivo con Supabase y aviso por WhatsApp.
import { SITE_CONFIG } from './config.js';

let sbClient = null;
async function getSupabase() {
  if (sbClient) return sbClient;
  const { createClient } = await import(SITE_CONFIG.supabase.cdn);
  sbClient = createClient(SITE_CONFIG.supabase.url, SITE_CONFIG.supabase.key);
  return sbClient;
}

function esc(v) {
  return String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function normalizePhone(raw) {
  let d = String(raw || '').replace(/\D/g, '');
  if (!d) return '';
  if (d.startsWith('0') && d.length === 10) d = '593' + d.slice(1);
  return d;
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

/* ---------------- Melodía instrumental suave (Web Audio, sin derechos ni links rotos) ---------------- */
function createAmbientPlayer() {
  let ctx = null;
  let playing = false;
  let timer = null;
  let step = 0;
  // Progresión cálida de arpa/piano en Re mayor (D - A - Bm - G)
  const chords = [
    [293.66, 369.99, 440.00, 587.33], // D
    [220.00, 329.63, 440.00, 554.37], // A
    [246.94, 369.99, 493.88, 587.33], // Bm
    [196.00, 293.66, 392.00, 493.88], // G
  ];

  function playNote(freq) {
    if (!ctx || !playing) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc2.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    osc2.frequency.setValueAtTime(freq * 2, now);

    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.08, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.045, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);

    osc.connect(gain);
    osc2.connect(g2);
    g2.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc2.start(now);
    osc.stop(now + 2.5);
    osc2.stop(now + 2.5);
  }

  return {
    isPlaying: () => playing,
    start() {
      if (playing) return;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!ctx) ctx = new AC();
      if (ctx.state === 'suspended') ctx.resume();
      playing = true;
      const tick = () => {
        if (!playing) return;
        const chord = chords[Math.floor(step / 4) % chords.length];
        playNote(chord[step % 4]);
        step++;
        timer = setTimeout(tick, 680);
      };
      tick();
    },
    stop() {
      playing = false;
      clearTimeout(timer);
    },
    toggle() {
      if (playing) this.stop();
      else this.start();
      return playing;
    },
  };
}

/* ---------------- Sobre Digital Interactivo ---------------- */
function initEnvelope(audioBtn, player) {
  const screen = document.getElementById('envelope-screen');
  if (!screen) return;
  document.body.classList.add('envelope-locked');

  let opened = false;
  const open = () => {
    if (opened) return;
    opened = true;
    screen.classList.add('opening');
    try {
      player.start();
      if (audioBtn) {
        audioBtn.classList.add('playing');
        audioBtn.querySelector('.aud-lbl').textContent = 'Pausar música';
      }
    } catch { /* autoplay policy fallback */ }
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
    ? 'Boda Freddy & Priscila (Discurso Bíblico por Zoom)'
    : 'Boda de Freddy & Priscila';
  const startUtc = '20270226T210000Z'; // 16:00 UTC-5
  const endUtc = mode === 'zoom' ? '20270226T220000Z' : '20270227T063000Z';
  const loc = mode === 'zoom'
    ? 'Transmisión en vivo por Zoom (ver enlace en la invitación)'
    : `${SITE_CONFIG.ceremony.name} (${SITE_CONFIG.ceremony.address}) y ${SITE_CONFIG.reception.name} (${SITE_CONFIG.reception.address})`;
  const details = mode === 'zoom'
    ? 'Discurso bíblico de la boda de Freddy Peñafiel y Priscila Dumancela (4:00 p. m. hora de Ecuador). “Una cuerda triple no se rompe fácilmente” (Eclesiastés 4:12).'
    : '4:00 p. m. Discurso bíblico en el Salón del Reino · 6:00 p. m. Recepción en Quinta Casa de Piedra. “Una cuerda triple no se rompe fácilmente” (Eclesiastés 4:12).';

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

/* ---------------- Galería de Fotos + Video ---------------- */
function youtubeEmbed(url) {
  if (!url) return '';
  const m = String(url).match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([a-zA-Z0-9_-]{11})/);
  return m ? `https://www.youtube.com/embed/${m[1]}?rel=0` : '';
}

function initMedia(basePath) {
  const galEl = document.getElementById('gallery-grid');
  if (galEl) {
    const photos = SITE_CONFIG.media.gallery || [];
    galEl.innerHTML = photos.map((ph, i) => `
      <figure class="gal-item" data-idx="${i}">
        <img src="${esc(basePath + ph.src)}" alt="${esc(ph.caption || 'Freddy & Priscila')}" loading="lazy">
        ${ph.caption ? `<figcaption class="gal-cap">${esc(ph.caption)}</figcaption>` : ''}
      </figure>`).join('');

    const lb = document.getElementById('lightbox');
    const lbImg = document.getElementById('lb-img');
    const lbCap = document.getElementById('lb-cap');
    const closeLb = () => lb?.classList.remove('open');
    lb?.querySelector('#lb-close')?.addEventListener('click', closeLb);
    lb?.addEventListener('click', (e) => { if (e.target === lb) closeLb(); });

    galEl.querySelectorAll('.gal-item').forEach((card) => {
      card.addEventListener('click', () => {
        const ph = photos[Number(card.dataset.idx)];
        if (!ph || !lb) return;
        lbImg.src = basePath + ph.src;
        lbCap.textContent = ph.caption || '';
        lb.classList.add('open');
      });
    });
  }

  const vidEl = document.getElementById('video-mount');
  if (vidEl) {
    const v = SITE_CONFIG.media.video;
    const yt = youtubeEmbed(v?.youtubeUrl);
    if (yt) {
      vidEl.innerHTML = `<iframe class="video-frame" src="${esc(yt)}" title="${esc(v.title || 'Video')}" allowfullscreen></iframe>`;
    } else if (v?.localSrc) {
      vidEl.innerHTML = `<video class="video-frame" controls playsinline preload="metadata" src="${esc(basePath + v.localSrc)}"></video>`;
    } else {
      vidEl.innerHTML = `
        <div class="video-placeholder-ico">🎬</div>
        <h3 style="font-family:var(--font-display);font-size:1.5rem;margin-bottom:4px;">${esc(v?.title || 'Nuestro Video')}</h3>
        <p style="font-size:0.88rem;color:rgba(248,238,216,0.88);max-width:460px;margin:0 auto;">${esc(v?.caption || 'Próximamente compartiremos nuestro video especial aquí.')}</p>`;
    }
  }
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

/* ---------------- Tarjeta de Zoom (Solo en /zoom/) ---------------- */
function initZoomCard() {
  const mount = document.getElementById('zoom-access-mount');
  if (!mount) return;
  const z = SITE_CONFIG.zoom;
  if (z.enabled && (z.joinUrl || z.meetingId)) {
    mount.innerHTML = `
      <div class="zoom-creds">
        <div class="zoom-cred-box">
          <span>ID de reunión</span>
          <strong>${esc(z.meetingId || 'En el enlace')}</strong>
          ${z.meetingId ? `<button type="button" class="copy-mini" data-copy="${esc(z.meetingId.replace(/\s/g, ''))}" data-copy-label="ID de Zoom">Copiar ID</button>` : ''}
        </div>
        <div class="zoom-cred-box">
          <span>Código de acceso</span>
          <strong>${esc(z.passcode || 'Sin código')}</strong>
          ${z.passcode ? `<button type="button" class="copy-mini" data-copy="${esc(z.passcode)}" data-copy-label="Código de acceso">Copiar código</button>` : ''}
        </div>
      </div>
      ${z.joinUrl ? `<a class="btn btn-sage" href="${esc(z.joinUrl)}" target="_blank" rel="noopener">💻 Unirse al Discurso por Zoom</a>` : ''}`;
    mount.querySelectorAll('[data-copy]').forEach((btn) => {
      btn.addEventListener('click', () => copyText(btn.dataset.copy, btn.dataset.copyLabel || 'Dato'));
    });
  } else {
    mount.innerHTML = `
      <div class="place-note" style="max-width:520px;margin:14px auto;text-align:center;border-left:none;border:1px solid var(--sage-200);">
        <strong>📡 Enlace de Zoom en preparación</strong><br>
        ${esc(z.pendingNote)}
      </div>`;
  }
}

/* ---------------- Confirmación de Asistencia (Supabase + WhatsApp Sí/No) ---------------- */
async function initRsvp(mode) {
  const form = document.getElementById('rsvp-form');
  const resultBox = document.getElementById('rsvp-result');
  if (!form || !resultBox) return;

  const params = new URLSearchParams(location.search);
  const inviteCode = params.get('code')?.trim() || '';
  const yesFields = document.getElementById('rsvp-yes-fields');
  const radioEls = form.querySelectorAll('input[name="response"]');

  const toggleYesFields = () => {
    const val = form.querySelector('input[name="response"]:checked')?.value || 'si';
    if (yesFields) yesFields.hidden = val !== 'si';
  };
  radioEls.forEach((r) => r.addEventListener('change', toggleYesFields));
  toggleYesFields();

  // Si llegó desde un enlace personalizado (?code=...), precargar nombre desde Supabase
  if (mode === 'presencial' && inviteCode) {
    try {
      const sb = await getSupabase();
      const { data } = await sb.rpc('get_invitation', { p_code: inviteCode });
      if (data?.full_name) {
        form.full_name.value = data.full_name;
        const maxPeople = 1 + (Number(data.companions) || 0);
        if (form.people_count) {
          form.people_count.innerHTML = Array.from({ length: maxPeople }, (_, i) =>
            `<option value="${i + 1}" ${i + 1 === maxPeople ? 'selected' : ''}>${i + 1} ${i === 0 ? 'persona' : 'personas'}</option>`
          ).join('');
        }
        const hello = document.getElementById('rsvp-personal-hello');
        if (hello) {
          hello.innerHTML = `✨ Invitación reservada para <strong>${esc(data.full_name)}</strong> (${maxPeople} ${maxPeople === 1 ? 'cupo' : 'cupos'})`;
          hello.hidden = false;
        }
      }
    } catch { /* sin conexión o código libre */ }
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = form.querySelector('[type="submit"]');
    const fullName = String(form.full_name.value || '').trim();
    const phone = String(form.phone?.value || '').trim();
    const response = form.querySelector('input[name="response"]:checked')?.value || 'si';
    const totalPeople = response === 'si' ? Math.max(1, Number(form.people_count?.value || 1)) : 0;
    const companionsConfirmed = response === 'si' ? Math.max(0, totalPeople - 1) : 0;
    const diet = String(form.diet?.value || '').trim() || null;
    const city = String(form.city?.value || '').trim() || null;
    const message = String(form.message?.value || '').trim() || null;

    if (!fullName) {
      showToast('Por favor escribe tu nombre completo.');
      form.full_name.focus();
      return;
    }

    btn.disabled = true;
    const prevTxt = btn.textContent;
    btn.textContent = 'Guardando confirmación…';

    let savedInApp = false;

    // Solo confirmaciones PRESENCIALES se sincronizan con la tabla `guests` de la app
    // (así los invitados por Zoom nunca alteran el conteo de aforo físico de 150 personas)
    if (mode === 'presencial') {
      try {
        const sb = await getSupabase();
        if (inviteCode) {
          const { data, error } = await sb.rpc('submit_rsvp', {
            p_code: inviteCode,
            p_response: response,
            p_companions: companionsConfirmed,
            p_diet: diet,
            p_message: message,
          });
          if (!error && data) savedInApp = true;
        }

        if (!savedInApp) {
          // Buscar si Freddy ya lo tenía registrado en `guests` por teléfono o por nombre
          const { data: existingList } = await sb.from('guests').select('id, full_name, phone, companions');
          const cleanPh = normalizePhone(phone);
          const cleanName = fullName.toLowerCase();
          const match = (existingList || []).find((g) => {
            if (cleanPh && normalizePhone(g.phone) === cleanPh) return true;
            return String(g.full_name || '').trim().toLowerCase() === cleanName;
          });

          if (match) {
            const maxComp = Math.max(Number(match.companions || 0), companionsConfirmed);
            const { error } = await sb.from('guests').update({
              rsvp: response,
              phone: phone || match.phone || null,
              companions: maxComp,
              companions_confirmed: response === 'si' ? companionsConfirmed : 0,
              diet,
              rsvp_message: message,
              rsvp_at: new Date().toISOString(),
            }).eq('id', match.id);
            if (!error) savedInApp = true;
          } else {
            const { error } = await sb.from('guests').insert({
              full_name: fullName,
              phone: phone || null,
              companions: companionsConfirmed,
              companions_confirmed: response === 'si' ? companionsConfirmed : 0,
              rsvp: response,
              diet,
              rsvp_message: message,
              rsvp_at: new Date().toISOString(),
              invitation_sent: true,
              notes: 'Confirmado desde invitación web presencial',
            });
            if (!error) savedInApp = true;
          }
        }
      } catch (err) {
        console.warn('No se pudo sincronizar directo con Supabase:', err);
      }
    }

    // Construir mensaje claro de WhatsApp para Freddy (tanto SÍ como NO!)
    const lines = mode === 'zoom'
      ? [
          `¡Hola Freddy y Priscila! 💻💍`,
          `*Confirmación de Boda por ZOOM:*`,
          `• *Nombre:* ${fullName}`,
          city ? `• *Desde:* ${city}` : null,
          phone ? `• *Teléfono:* ${phone}` : null,
          `• *Respuesta:* ${response === 'si' ? '✅ SÍ, me conectaré al Discurso Bíblico por Zoom' : '💌 No podré conectarme, pero les envío mis mejores deseos'}`,
          message ? `• *Mensaje:* ${message}` : null,
        ].filter(Boolean)
      : [
          `¡Hola Freddy y Priscila! 🌿💍`,
          `*Confirmación de Asistencia (Presencial):*`,
          `• *Nombre:* ${fullName}`,
          phone ? `• *Teléfono:* ${phone}` : null,
          `• *Respuesta:* ${response === 'si' ? `✅ SÍ asistiré (${totalPeople} ${totalPeople === 1 ? 'persona' : 'personas'})` : '❌ No podré asistir (les envío todo mi cariño)'}`,
          diet && response === 'si' ? `• *Nota / dieta:* ${diet}` : null,
          message ? `• *Mensaje:* ${message}` : null,
          savedInApp ? `_(Registrado automáticamente en su app de boda ✔)_` : null,
        ].filter(Boolean);

    const waText = lines.join('\n');
    const waUrl = `https://wa.me/${SITE_CONFIG.couple.whatsapp}?text=${encodeURIComponent(waText)}`;

    btn.disabled = false;
    btn.textContent = prevTxt;
    form.hidden = true;
    resultBox.hidden = false;

    resultBox.innerHTML = `
      <div class="rsvp-done">
        <div class="rsvp-done-badge">${response === 'si' ? '✔' : '💌'}</div>
        <h3 style="font-family:var(--font-display);font-size:1.75rem;color:var(--sage-900);">
          ${response === 'si' ? `¡Gracias, ${esc(fullName)}!` : `Gracias por avisarnos, ${esc(fullName)}`}
        </h3>
        <p style="color:var(--text-muted);max-width:440px;font-size:0.9rem;">
          ${mode === 'presencial'
            ? (savedInApp
                ? 'Tu respuesta ya quedó <strong>guardada automáticamente en la lista de invitados</strong> de Freddy y Priscila. Para completar el aviso, toca el botón verde para enviarle tu confirmación por WhatsApp a Freddy:'
                : 'Toca el botón verde para enviarle tu confirmación por WhatsApp directamente a Freddy:')
            : 'Toca el botón verde para enviarle tu confirmación y tus buenos deseos por WhatsApp a Freddy y Priscila:'}
        </p>
        <a class="btn btn-wa" id="btn-send-wa-now" href="${esc(waUrl)}" target="_blank" rel="noopener">
          📲 Enviar confirmación por WhatsApp a Freddy
        </a>
        <button type="button" class="btn btn-outline btn-sm" id="btn-edit-rsvp">Modificar mi respuesta</button>
      </div>`;

    resultBox.querySelector('#btn-edit-rsvp')?.addEventListener('click', () => {
      resultBox.hidden = true;
      form.hidden = false;
    });

    showToast(savedInApp ? '✔ Guardado en la app · Abre WhatsApp para avisar a Freddy' : '✔ Listo para enviar por WhatsApp');
    // Intentar abrir WhatsApp de inmediato (el botón queda visible si el navegador bloquea popup)
    setTimeout(() => { window.open(waUrl, '_blank', 'noopener'); }, 450);
  });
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
  }, { threshold: 0.1 });
  sections.forEach((s) => io.observe(s));
}

/* ---------------- Arranque ---------------- */
export function bootInvitation({ mode = 'presencial', basePath = './' } = {}) {
  const player = createAmbientPlayer();
  const audioBtn = document.getElementById('btn-audio-toggle');

  if (audioBtn) {
    audioBtn.addEventListener('click', () => {
      const on = player.toggle();
      audioBtn.classList.toggle('playing', on);
      audioBtn.querySelector('.aud-lbl').textContent = on ? 'Pausar música' : 'Música suave';
    });
  }

  initEnvelope(audioBtn, player);
  initCountdown(mode);
  initCalendar(mode);
  initMedia(basePath);
  initBankAndCopy();
  if (mode === 'zoom') initZoomCard();
  initRsvp(mode);
  initReveal();
}
