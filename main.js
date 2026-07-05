(() => {
'use strict';

/* ================================================
    WEB AUDIO — CARPENTER SOUND ENGINE
================================================ */
let audioCtx = null;
let soundsEnabled = false;

function getAudioCtx() {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    return audioCtx;
}

/* Helper: shape noise burst */
function makeNoiseBurst(ctx, durationSec, filterFreq, gainPeak, filterType = 'bandpass') {
    const bufLen = Math.floor(ctx.sampleRate * durationSec);
    const buf    = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const data   = buf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) data[i] = (Math.random() * 2 - 1);
    const src    = ctx.createBufferSource();
    src.buffer   = buf;
    const filter = ctx.createBiquadFilter();
    filter.type  = filterType;
    filter.frequency.value = filterFreq;
    filter.Q.value = 2;
    const gain   = ctx.createGain();
    gain.gain.setValueAtTime(gainPeak, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + durationSec);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();
    src.stop(ctx.currentTime + durationSec);
}

/* Helper: oscillator tone */
function makeTone(ctx, freq, type, durationSec, gainVal, freqEnd) {
    const osc  = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type   = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (freqEnd) osc.frequency.exponentialRampToValueAtTime(freqEnd, ctx.currentTime + durationSec);
    gain.gain.setValueAtTime(gainVal, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + durationSec);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + durationSec);
}

/* ---- SOUND DEFINITIONS ---- */
const sounds = {

    /* Hammer smash: tonal thud + noise transient */
    hammer: () => {
    const ctx = getAudioCtx();
    // Low thud
    makeTone(ctx, 120, 'sine', 0.18, 0.7, 40);
    makeTone(ctx, 80,  'triangle', 0.22, 0.5, 30);
    // Impact transient noise
    makeNoiseBurst(ctx, 0.12, 800, 0.6, 'lowpass');
    // Second harmonic
    makeTone(ctx, 240, 'sine', 0.08, 0.3, 80);
    },

    /* Handsaw cutting: rhythmic bandpass noise sweep */
    saw: () => {
    const ctx  = getAudioCtx();
    const reps = 4;
    for (let i = 0; i < reps; i++) {
        const t0 = ctx.currentTime + i * 0.11;
        const bufLen = Math.floor(ctx.sampleRate * 0.09);
        const buf    = ctx.createBuffer(1, bufLen, ctx.sampleRate);
        const data   = buf.getChannelData(0);
        for (let j = 0; j < bufLen; j++) data[j] = Math.random() * 2 - 1;
        const src    = ctx.createBufferSource();
        src.buffer   = buf;
        const filter = ctx.createBiquadFilter();
        filter.type  = 'bandpass';
        filter.frequency.setValueAtTime(1800 - i * 120, t0);
        filter.Q.value = 3;
        const gain   = ctx.createGain();
        gain.gain.setValueAtTime(0.35, t0);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.09);
        src.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        src.start(t0);
        src.stop(t0 + 0.09);
    }
    },

    /* Chisel tap: short percussive click */
    chisel: () => {
    const ctx = getAudioCtx();
    makeTone(ctx, 900, 'sine', 0.04, 0.5, 200);
    makeNoiseBurst(ctx, 0.05, 3000, 0.3, 'highpass');
    makeTone(ctx, 1200, 'triangle', 0.03, 0.25, 400);
    },

    /* Wood tap: hollow knock */
    tap: () => {
    const ctx = getAudioCtx();
    makeTone(ctx, 300, 'sine', 0.12, 0.45, 120);
    makeNoiseBurst(ctx, 0.07, 600, 0.25, 'bandpass');
    },

    /* Nail hammered in: multiple impacts */
    nail: () => {
    const ctx   = getAudioCtx();
    const hits  = [0, 0.18, 0.32, 0.42];
    const freqs = [160, 180, 200, 220];
    hits.forEach((t, i) => {
        const peak = ctx.currentTime + t;
        const f    = freqs[i];
        const osc  = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type   = 'sine';
        osc.frequency.setValueAtTime(f, peak);
        osc.frequency.exponentialRampToValueAtTime(f * 0.4, peak + 0.12);
        gain.gain.setValueAtTime(0.6 - i * 0.08, peak);
        gain.gain.exponentialRampToValueAtTime(0.0001, peak + 0.15);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(peak);
        osc.stop(peak + 0.15);
        // noise tick
        const bufLen = Math.floor(ctx.sampleRate * 0.04);
        const buf    = ctx.createBuffer(1, bufLen, ctx.sampleRate);
        const data   = buf.getChannelData(0);
        for (let j = 0; j < bufLen; j++) data[j] = Math.random() * 2 - 1;
        const src    = ctx.createBufferSource();
        src.buffer   = buf;
        const filt   = ctx.createBiquadFilter();
        filt.type    = 'bandpass';
        filt.frequency.value = 2400;
        const g2     = ctx.createGain();
        g2.gain.setValueAtTime(0.25, peak);
        g2.gain.exponentialRampToValueAtTime(0.0001, peak + 0.04);
        src.connect(filt); filt.connect(g2); g2.connect(ctx.destination);
        src.start(peak); src.stop(peak + 0.04);
    });
    },

    /* Sand/plane: short broadband scrape */
    sand: () => {
    const ctx = getAudioCtx();
    makeNoiseBurst(ctx, 0.65, 1200, 0.25, 'bandpass');
    makeNoiseBurst(ctx, 0.5, 600, 0.15, 'lowpass');
    },

    /* Drill: rapid oscillating buzz */
    drill: () => {
    const ctx   = getAudioCtx();
    const osc   = ctx.createOscillator();
    const lfo   = ctx.createOscillator();
    const lfoG  = ctx.createGain();
    const gain  = ctx.createGain();
    osc.type    = 'sawtooth';
    osc.frequency.value = 180;
    lfo.type    = 'sine';
    lfo.frequency.value = 22;
    lfoG.gain.value     = 60;
    lfo.connect(lfoG);
    lfoG.connect(osc.frequency);
    gain.gain.setValueAtTime(0.3, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.55);
    osc.connect(gain);
    gain.connect(ctx.destination);
    lfo.start(); osc.start();
    lfo.stop(ctx.currentTime + 0.55); osc.stop(ctx.currentTime + 0.55);
    },

    /* Hand plane / preloader: long wooden scrape with polishing shimmer */
    preloader: () => {
    const ctx = getAudioCtx();
    makeNoiseBurst(ctx, 0.9, 1400, 0.22, 'bandpass');
    makeNoiseBurst(ctx, 0.8, 700, 0.14, 'lowpass');
    makeTone(ctx, 520, 'triangle', 0.65, 0.06, 420);
    makeTone(ctx, 260, 'sine', 0.75, 0.05, 180);
    setTimeout(() => {
        const t = getAudioCtx();
        makeTone(t, 1200, 'sine', 0.18, 0.03, 1800);
        makeTone(t, 1800, 'triangle', 0.12, 0.02, 2600);
    }, 620);
    },
};

/* Visual effects per sound */
function spawnSawdust(x, y, count = 8) {
    const burst = document.createElement('div');
    burst.className = 'sawdust-burst';
    burst.style.left = x + 'px';
    burst.style.top  = y + 'px';
    for (let i = 0; i < count; i++) {
    const p = document.createElement('div');
    p.className = 'sawdust-particle';
    const angle = (360 / count) * i + Math.random() * 20;
    const dist  = 28 + Math.random() * 40;
    const rad   = angle * Math.PI / 180;
    p.style.setProperty('--dx', Math.cos(rad) * dist + 'px');
    p.style.setProperty('--dy', Math.sin(rad) * dist + 'px');
    p.style.setProperty('--dr', (Math.random() * 360) + 'deg');
    p.style.left = '0px'; p.style.top = '0px';
    p.style.animationDelay = (Math.random() * 0.05) + 's';
    burst.appendChild(p);
    }
    document.body.appendChild(burst);
    setTimeout(() => burst.remove(), 1000);
}

function spawnRipple(x, y, color = 'rgba(212,175,55,.4)', size = 60) {
    const el = document.createElement('div');
    el.className = 'sound-ripple';
    el.style.cssText = `left:${x}px;top:${y}px;width:${size}px;height:${size}px;background:${color};`;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 750);
}

function spawnHammerFlash(x, y) {
    const el = document.createElement('div');
    el.className = 'hammer-flash';
    el.style.setProperty('--fx', x + 'px');
    el.style.setProperty('--fy', y + 'px');
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 450);
}

function playSound(name, x, y) {
    if (!soundsEnabled) return;
    try {
    if (sounds[name]) sounds[name]();
    // visual feedback
    if (name === 'hammer' || name === 'nail') {
        spawnHammerFlash(x, y);
        spawnSawdust(x, y, 10);
        spawnRipple(x, y, 'rgba(212,175,55,.35)', 80);
    } else if (name === 'saw') {
        spawnSawdust(x, y, 14);
        spawnRipple(x, y, 'rgba(176,137,104,.4)', 70);
    } else if (name === 'chisel') {
        spawnSawdust(x, y, 6);
        spawnRipple(x, y, 'rgba(107,66,38,.35)', 48);
    } else if (name === 'tap') {
        spawnRipple(x, y, 'rgba(176,137,104,.3)', 40);
    } else if (name === 'sand') {
        spawnSawdust(x, y, 20);
    } else if (name === 'drill') {
        spawnRipple(x, y, 'rgba(212,175,55,.4)', 60);
    }
    } catch (e) { /* silent fail */ }
}

/* Unlock audio on first user gesture */
function unlockAudio() {
    soundsEnabled = true;
    try {
    getAudioCtx().resume();
    const preloader = document.getElementById('preloader');
    if (preloader && !preloader.classList.contains('hidden')) {
        playSound('preloader', window.innerWidth / 2, window.innerHeight / 2);
    }
    } catch (e) {}
    document.removeEventListener('click', unlockAudio);
    document.removeEventListener('keydown', unlockAudio);
}
document.addEventListener('click', unlockAudio);
document.addEventListener('keydown', unlockAudio);

/* Wire up all .sound-btn elements */
function bindSoundBtns() {
    document.querySelectorAll('.sound-btn').forEach(el => {
    el.addEventListener('click', e => {
        const name = el.dataset.sound || 'tap';
        playSound(name, e.clientX, e.clientY);
    });
    });
}
bindSoundBtns();

/* Nav links → tap sound */
document.querySelectorAll('.nav-links a, .mobile-menu a, .footer-links a').forEach(a => {
    a.addEventListener('click', e => playSound('tap', e.clientX, e.clientY));
});

/* Service card hover → quiet chisel */
document.querySelectorAll('.service-card').forEach(card => {
    card.addEventListener('mouseenter', e => {
    const r = card.getBoundingClientRect();
    playSound('chisel', r.left + r.width / 2, r.top + r.height / 2);
    });
});

/* Tool circles hover → drill */
document.querySelectorAll('.tool-circle').forEach(circle => {
    circle.addEventListener('mouseenter', e => {
    const r = circle.getBoundingClientRect();
    playSound('drill', r.left + r.width / 2, r.top + r.height / 2);
    });
});

/* BA slider drag → sand */
let lastSandTime = 0;
document.addEventListener('mousemove', () => {
    if (!isDragging) return;
    const now = Date.now();
    if (now - lastSandTime > 140) {
    lastSandTime = now;
    playSound('sand', window.innerWidth / 2, window.innerHeight / 2);
    }
}, { passive: true });

/* Form fields → quiet tap */
document.querySelectorAll('.form-group input, .form-group select, .form-group textarea').forEach(el => {
    el.addEventListener('focus', e => playSound('tap', e.clientX || e.target.getBoundingClientRect().left, e.clientY || e.target.getBoundingClientRect().top));
});

/* ================================================
    PRELOADER
================================================ */
window.addEventListener('load', () => {
    setTimeout(() => document.getElementById('preloader').classList.add('hidden'), 5000);
});

/* ================================================
    NAVBAR SCROLL
================================================ */
const navbar  = document.getElementById('navbar');
const backTop = document.getElementById('back-top');
window.addEventListener('scroll', () => {
    const y = window.scrollY;
    navbar.classList.toggle('scrolled', y > 60);
    backTop.classList.toggle('visible', y > 400);
}, { passive: true });
backTop.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    playSound('saw', window.innerWidth / 2, window.innerHeight / 2);
});

/* ================================================
    HAMBURGER / MOBILE MENU
================================================ */
const hamburger   = document.getElementById('hamburger');
const mobileMenu  = document.getElementById('mobileMenu');
const menuOverlay = document.getElementById('menuOverlay');

function closeMobile() {
    hamburger.classList.remove('open');
    mobileMenu.classList.remove('open');
    menuOverlay.classList.remove('open');
    hamburger.setAttribute('aria-expanded', 'false');
}
hamburger.addEventListener('click', e => {
    const open = !mobileMenu.classList.contains('open');
    hamburger.classList.toggle('open', open);
    mobileMenu.classList.toggle('open', open);
    menuOverlay.classList.toggle('open', open);
    hamburger.setAttribute('aria-expanded', String(open));
    playSound('tap', e.clientX, e.clientY);
});
menuOverlay.addEventListener('click', closeMobile);
document.querySelectorAll('.mobile-link').forEach(a => a.addEventListener('click', closeMobile));

/* ================================================
    SCROLL REVEAL
================================================ */
const revealObserver = new IntersectionObserver(entries => {
    entries.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('visible'); revealObserver.unobserve(e.target); }
    });
}, { threshold: 0.12 });
document.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));

/* ================================================
    ANIMATED COUNTERS
================================================ */
function animateCounter(el, target, suffix, duration = 1800) {
    let start = null;
    const step = ts => {
    if (!start) start = ts;
    const p = Math.min((ts - start) / duration, 1);
    const e = 1 - Math.pow(1 - p, 3);
    el.textContent = Math.floor(e * target) + suffix;
    if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
}

const counterObserver = new IntersectionObserver(entries => {
    entries.forEach(e => {
    if (e.isIntersecting) {
        const el     = e.target;
        const target = +el.dataset.count;
        const suffix = el.dataset.suffix || '';
        animateCounter(el, target, suffix);
        counterObserver.unobserve(el);
    }
    });
}, { threshold: 0.5 });
document.querySelectorAll('[data-count]').forEach(el => counterObserver.observe(el));

const statObserver = new IntersectionObserver(entries => {
    entries.forEach(e => {
    if (e.isIntersecting) {
        const statNum = e.target;
        const countEl = statNum.querySelector('.count-num');
        if (!countEl) return;
        animateCounter(countEl, +statNum.dataset.count, '', 2000);
        statObserver.unobserve(statNum);
    }
    });
}, { threshold: 0.5 });
document.querySelectorAll('#stats .stat-num').forEach(el => statObserver.observe(el));

/* ================================================
    CANVAS PARTICLES
================================================ */
const canvas = document.getElementById('particlesCanvas');
const ctx    = canvas.getContext('2d');
let W, H;
function resizeCanvas() { W = canvas.width = canvas.offsetWidth; H = canvas.height = canvas.offsetHeight; }
resizeCanvas();
window.addEventListener('resize', resizeCanvas);

const particles = Array.from({ length: 55 }, () => ({
    x: Math.random() * (window.innerWidth || 1200),
    y: Math.random() * (window.innerHeight || 800),
    r: Math.random() * 3.5 + 1,
    vx: (Math.random() - .5) * .4,
    vy: -(Math.random() * .6 + .15),
    alpha: Math.random() * .6 + .1,
    color: Math.random() > .5 ? '#D4AF37' : '#B08968',
    rotate: Math.random() * 360,
    rv: (Math.random() - .5) * 1.2,
}));

function drawParticles() {
    ctx.clearRect(0, 0, W, H);
    particles.forEach(p => {
    ctx.save();
    ctx.globalAlpha = p.alpha;
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rotate * Math.PI / 180);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.ellipse(0, 0, p.r * 2.5, p.r * .6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    p.x += p.vx; p.y += p.vy; p.rotate += p.rv;
    if (p.y < -10) { p.y = H + 10; p.x = Math.random() * W; }
    if (p.x < -10) p.x = W + 10;
    if (p.x > W + 10) p.x = -10;
    });
    requestAnimationFrame(drawParticles);
}
drawParticles();

/* ================================================
    PORTFOLIO FILTER
================================================ */
const filterBtns    = document.querySelectorAll('.filter-btn');
const portfolioItems = document.querySelectorAll('.portfolio-item');

filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
    filterBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    const filter = btn.dataset.filter;
    portfolioItems.forEach(item => {
        const show = filter === 'all' || item.dataset.category === filter;
        item.style.opacity = '0';
        item.style.transform = 'scale(.95)';
        setTimeout(() => {
        item.style.display = show ? 'block' : 'none';
        if (show) requestAnimationFrame(() => {
            item.style.transition = 'opacity .4s, transform .4s';
            item.style.opacity    = '1';
            item.style.transform  = 'scale(1)';
        });
        }, 200);
    });
    });
});

/* ================================================
    LIGHTBOX
================================================ */
const lightbox      = document.getElementById('lightbox');
const lightboxImg   = document.getElementById('lightboxImg');
const lightboxClose = document.getElementById('lightboxClose');

document.querySelectorAll('.portfolio-item').forEach(item => {
    const open = () => {
    const img = item.querySelector('img');
    lightboxImg.src = img.src;
    lightboxImg.alt = img.alt;
    lightbox.classList.add('open');
    document.body.style.overflow = 'hidden';
    playSound('saw', window.innerWidth / 2, window.innerHeight / 2);
    };
    item.addEventListener('click', open);
    item.addEventListener('keydown', e => { if (e.key === 'Enter') open(); });
});

function closeLightbox() {
    lightbox.classList.remove('open');
    document.body.style.overflow = '';
}
lightboxClose.addEventListener('click', closeLightbox);
lightbox.addEventListener('click', e => { if (e.target === lightbox) closeLightbox(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeLightbox(); });

/* ================================================
    BEFORE / AFTER SLIDER
================================================ */
const baContainer = document.getElementById('baContainer');
const baAfter     = document.getElementById('baAfter');
const baHandle    = document.getElementById('baHandle');
var isDragging    = false;

function setBA(x) {
    const rect = baContainer.getBoundingClientRect();
    let pct    = Math.max(0, Math.min(100, ((x - rect.left) / rect.width) * 100));
    baAfter.style.clipPath = `inset(0 ${100 - pct}% 0 0)`;
    baHandle.style.left    = pct + '%';
    baHandle.setAttribute('aria-valuenow', Math.round(pct));
}

baHandle.addEventListener('mousedown',  () => { isDragging = true; });
document.addEventListener('mousemove',  e  => { if (isDragging) setBA(e.clientX); }, { passive: true });
document.addEventListener('mouseup',    ()  => { isDragging = false; });
baHandle.addEventListener('touchstart', ()  => { isDragging = true; }, { passive: true });
document.addEventListener('touchmove',  e  => { if (isDragging) setBA(e.touches[0].clientX); }, { passive: true });
document.addEventListener('touchend',   ()  => { isDragging = false; });

/* ================================================
    TESTIMONIALS SLIDER
================================================ */
const track   = document.getElementById('testimonialsTrack');
const dots    = document.querySelectorAll('.dot');
const prevBtn = document.getElementById('prevBtn');
const nextBtn = document.getElementById('nextBtn');
const slides  = document.querySelectorAll('.testimonial-slide');
let current   = 0;
let autoSlide;

function goTo(idx) {
    current = (idx + slides.length) % slides.length;
    track.style.transform = `translateX(-${current * 100}%)`;
    dots.forEach((d, i) => {
    d.classList.toggle('active', i === current);
    d.setAttribute('aria-selected', String(i === current));
    });
}

prevBtn.addEventListener('click', () => { goTo(current - 1); resetAuto(); });
nextBtn.addEventListener('click', () => { goTo(current + 1); resetAuto(); });
dots.forEach((d, i) => d.addEventListener('click', () => { goTo(i); resetAuto(); }));

function resetAuto() {
    clearInterval(autoSlide);
    autoSlide = setInterval(() => goTo(current + 1), 5500);
}
resetAuto();

/* ================================================
    BUTTON RIPPLE
================================================ */
document.querySelectorAll('.btn').forEach(btn => {
    btn.addEventListener('click', function(e) {
    const ripple = document.createElement('span');
    ripple.className = 'ripple';
    const rect = this.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height);
    ripple.style.cssText = `width:${size}px;height:${size}px;left:${e.clientX - rect.left - size/2}px;top:${e.clientY - rect.top - size/2}px;`;
    this.appendChild(ripple);
    setTimeout(() => ripple.remove(), 600);
    });
});

/* ================================================
    CONTACT FORM — validation, error states, loading
================================================ */
(function initContactForm() {
    const form = document.getElementById('contactForm');
    if (!form) return;

    const fields = {
    fname:  { el: document.getElementById('fname'),  validate: v => v.trim().length >= 2, message: 'Please enter your full name.' },
    phone:  { el: document.getElementById('phone'),  validate: v => /^[+\d][\d\s-]{7,15}$/.test(v.trim()), message: 'Please enter a valid phone number.' },
    email:  { el: document.getElementById('email'),  validate: v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()), message: 'Please enter a valid email address.' },
    };

    function getErrorEl(input) {
    let err = input.parentElement.querySelector('.form-error');
    if (!err) {
        err = document.createElement('span');
        err.className = 'form-error';
        err.setAttribute('role', 'alert');
        input.insertAdjacentElement('afterend', err);
        input.setAttribute('aria-describedby', input.id + '-error');
        err.id = input.id + '-error';
    }
    return err;
    }

    function setFieldState(key, valid, message) {
    const { el } = fields[key];
    const err = getErrorEl(el);
    el.classList.toggle('invalid', !valid);
    el.setAttribute('aria-invalid', String(!valid));
    err.textContent = valid ? '' : message;
    }

    Object.keys(fields).forEach(key => {
    const { el, validate, message } = fields[key];
    el.addEventListener('blur', () => setFieldState(key, validate(el.value), message));
    el.addEventListener('input', () => {
        if (el.classList.contains('invalid')) setFieldState(key, validate(el.value), message);
    });
    });

    form.addEventListener('submit', function (e) {
    e.preventDefault();

    let allValid = true;
    Object.keys(fields).forEach(key => {
        const { el, validate, message } = fields[key];
        const valid = validate(el.value);
        setFieldState(key, valid, message);
        if (!valid) allValid = false;
    });

    if (!allValid) {
        const firstInvalid = form.querySelector('.invalid');
        if (firstInvalid) firstInvalid.focus();
        playSound('tap', window.innerWidth / 2, window.innerHeight / 2);
        return;
    }

    const btn = document.getElementById('submit-form-btn');
    const originalText = btn.textContent;
    btn.textContent = 'Sending…';
    btn.disabled = true;
    btn.classList.add('is-loading');
    playSound('nail', window.innerWidth / 2, window.innerHeight / 2);

    // Simulated submission — replace with a real fetch() call to your backend/CRM.
    setTimeout(() => {
        btn.classList.remove('is-loading');
        btn.textContent = originalText;
        btn.disabled = false;
        form.style.display = 'none';
        const success = document.getElementById('formSuccess');
        success.style.display = 'block';
        success.classList.add('show');
        playSound('tap', window.innerWidth / 2, window.innerHeight / 2);
    }, 1500);
    });
})();

/* ================================================
    HERO PARALLAX
================================================ */
const heroBg = document.querySelector('.hero-bg');
const updateHeroParallax = () => {
    if (!heroBg) return;
    const y = window.scrollY < window.innerHeight * 1.2 ? window.scrollY * 0.35 : window.innerHeight * 1.2 * 0.35;
    heroBg.style.transform = `translateY(${y}px)`;
};
updateHeroParallax();
window.addEventListener('scroll', updateHeroParallax, { passive: true });

/* ================================================
    SITE CONFIG — business details
    Edit this object to customise contact details site-wide.
    Anywhere data-config="key" appears in the HTML will be
    automatically filled in with the matching value below.
================================================ */
const SITE_CONFIG = {
    phone:          '+91 98765 43210',
    phoneEmergency: '+91 98765 43211',
    whatsapp:       '919876543210',
    whatsappMessage:"Hello, I'm interested in your carpentry services and would like a free consultation.",
    email:          'hello@timbercraft.in',
    address:        '42, Craftsmen Lane, Industrial Estate, Mumbai, Maharashtra – 400 001',
    hours:          'Mon – Sat: 9:00 AM – 7:00 PM',
};

function applySiteConfig() {
    document.querySelectorAll('[data-config]').forEach(el => {
    const key = el.dataset.config;
    if (!(key in SITE_CONFIG)) return;
    if (el.tagName === 'A' && el.hasAttribute('href')) {
        const href = el.getAttribute('href');
        if (href.startsWith('tel:'))    el.setAttribute('href', 'tel:' + SITE_CONFIG[key].replace(/\s/g, ''));
        else if (href.startsWith('mailto:')) el.setAttribute('href', 'mailto:' + SITE_CONFIG[key]);
        el.textContent = SITE_CONFIG[key];
    } else {
        el.textContent = SITE_CONFIG[key];
    }
    });

    // WhatsApp links get the phone number + a pre-filled message
    document.querySelectorAll('[data-whatsapp-link]').forEach(a => {
    const msg = encodeURIComponent(SITE_CONFIG.whatsappMessage);
    a.setAttribute('href', `https://wa.me/${SITE_CONFIG.whatsapp}?text=${msg}`);
    });
}
applySiteConfig();

/* ================================================
    FOOTER — auto-updating copyright year
================================================ */
document.querySelectorAll('[data-current-year]').forEach(el => {
    el.textContent = new Date().getFullYear();
});

})();