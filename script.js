// ═══════════════════════════════════════════════════════════
// PRODUCTION ERROR HANDLING SUITE
// ═══════════════════════════════════════════════════════════

// 1. Global synchronous error handler — prevents script crashes from breaking the site
window.addEventListener('error', (e) => {
    console.warn('[Production Guard]: Caught runtime error ->', e.message, '| Source:', e.filename, '| Line:', e.lineno);
    // Prevent error from propagating and killing the page
    return true;
});

// 2. Unhandled Promise rejection handler — catches async/fetch failures silently
window.addEventListener('unhandledrejection', (e) => {
    console.warn('[Production Guard]: Unhandled Promise rejection ->', e.reason);
    e.preventDefault();
});

function onReady(fn) {
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', fn, { once: true });
    } else {
        fn();
    }
}

function __loadExternalScript(src, isLoadedFn, onReadyFn) {
    if (isLoadedFn()) {
        onReadyFn();
        return;
    }
    const existing = document.querySelector(`script[data-async-src="${src}"]`);
    if (existing) {
        if (existing.dataset.loaded === '1') onReadyFn();
        else existing.addEventListener('load', onReadyFn, { once: true });
        return;
    }
    const s = document.createElement('script');
    s.src = src;
    s.async = true;
    s.dataset.asyncSrc = src;
    s.addEventListener('load', () => {
        s.dataset.loaded = '1';
        onReadyFn();
    }, { once: true });
    document.body.appendChild(s);
}

function __loadHeavyLibraries() {
    __loadExternalScript(
        'https://cdnjs.cloudflare.com/ajax/libs/three.js/r134/three.min.js',
        () => typeof THREE !== 'undefined',
        () => {
            if (typeof window.__initCinema3D === 'function') window.__initCinema3D();
            if (typeof window.__scheduleGlobeInit === 'function') window.__scheduleGlobeInit();
        }
    );
    __loadExternalScript(
        'https://cdnjs.cloudflare.com/ajax/libs/matter-js/0.19.0/matter.min.js',
        () => typeof Matter !== 'undefined',
        () => {
            if (typeof window.__scheduleSkillsInit === 'function') window.__scheduleSkillsInit();
        }
    );
}

window.__scheduleGlobeInit = function () {
    const canvas = document.getElementById('globe-canvas');
    if (!canvas || canvas.dataset.globeScheduled === '1') return;
    canvas.dataset.globeScheduled = '1';
    const target = document.getElementById('contact') || canvas;
    if (typeof IntersectionObserver === 'undefined') {
        if (typeof window.__initGlobe === 'function') window.__initGlobe();
        return;
    }
    const io = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting) {
            io.disconnect();
            if (typeof window.__initGlobe === 'function') window.__initGlobe();
        }
    }, { rootMargin: '800px 0px' });
    io.observe(target);
};

window.__scheduleSkillsInit = function () {
    const box = document.getElementById('physics-container');
    if (!box || box.dataset.matterScheduled === '1') return;
    box.dataset.matterScheduled = '1';
    const target = document.getElementById('skills') || box;
    if (typeof IntersectionObserver === 'undefined') {
        if (typeof window.__initSkillsPhysics === 'function') window.__initSkillsPhysics();
        return;
    }
    const io = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting) {
            io.disconnect();
            if (typeof window.__initSkillsPhysics === 'function') window.__initSkillsPhysics();
        }
    }, { rootMargin: '800px 0px' });
    io.observe(target);
};

// 3. Preloader Safety Net — guarantees site reveals cleanly even on failed/slow assets
window.__preloaderCompleted = false;
function __finalizeSiteReveal() {
    if (window.__preloaderCompleted) return;
    window.__preloaderCompleted = true;
    document.documentElement.classList.add('intro-ready');
    try { sessionStorage.setItem('pk_intro_seen', '1'); } catch {}
    const preloader = document.getElementById('apex-preloader');
    if (preloader) preloader.style.display = 'none';
    const mainWrapper = document.getElementById('main-wrapper');
    if (mainWrapper) {
        mainWrapper.style.opacity = '1';
        mainWrapper.style.transform = 'none';
        mainWrapper.style.filter = 'none';
    }
    document.body.classList.remove('locked');
    if (typeof gsap !== 'undefined') {
        gsap.set('#main-wrapper', { clearProps: 'all' });
        gsap.set('.anti-hero', { opacity: 1, visibility: 'visible' });
        gsap.set('.content', { opacity: 1, y: 0, scale: 1, clearProps: 'transform' });
        gsap.set('#hero-canvas', { opacity: 1, y: 0 });
    }
    if (typeof initProReveals === 'function') initProReveals();
    if (typeof window.__restartHeroSwirl === 'function') window.__restartHeroSwirl();
    if (typeof window.__startCinema3D === 'function') window.__startCinema3D();
    if (typeof window.__playHeroTitleSequence === 'function') window.__playHeroTitleSequence();
    if (typeof ScrollTrigger !== 'undefined') {
        requestAnimationFrame(() => {
            ScrollTrigger.sort();
            ScrollTrigger.refresh(true);
        });
    }
    let heavyQueued = false;
    const triggerHeavy = () => {
        if (heavyQueued) return;
        heavyQueued = true;
        ['wheel', 'touchstart', 'scroll', 'keydown'].forEach(ev => window.removeEventListener(ev, triggerHeavy));
        __loadHeavyLibraries();
    };
    ['wheel', 'touchstart', 'scroll', 'keydown'].forEach(ev => window.addEventListener(ev, triggerHeavy, { once: true, passive: true }));
    setTimeout(triggerHeavy, __introAlreadySeen ? 900 : 1600);
}

// Preloader fallback guard: allow generous CDN fetch time (7s), plus a tight 3s watchdog once timeline begins
setTimeout(() => {
    if (window.__preloaderCompleted) return;
    console.warn('[Production Guard]: Preloader safety timeout reached. Revealing site.');
    __finalizeSiteReveal();
}, 7000);

if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') {
    console.error("FATAL: GSAP Engine missing from CDN. Aborting animation systems.");
    // Emergency reveal: force all invisible elements to show natively
    document.documentElement.style.setProperty('--engine-status', 'failed');
    window.addEventListener('DOMContentLoaded', () => {
        // Remove preloader so user can see the site
        const preloader = document.getElementById('apex-preloader');
        if (preloader) preloader.style.display = 'none';
        document.documentElement.classList.add('intro-ready');
        document.body.classList.remove('locked');
        const mainWrapper = document.getElementById('main-wrapper');
        if (mainWrapper) {
            mainWrapper.style.opacity = '1';
            mainWrapper.style.transform = 'none';
            mainWrapper.style.filter = 'none';
        }
        // Force all opacity-zero elements visible
        document.querySelectorAll('*').forEach(el => {
            if (window.getComputedStyle(el).opacity === '0') {
                el.style.setProperty('opacity', '1', 'important');
            }
        });
    });
} else {
    try {
        // Register all GSAP plugins
        gsap.registerPlugin(ScrollTrigger);
        ScrollTrigger.config({ autoRefreshEvents: "resize" });
        if (typeof ScrollToPlugin !== 'undefined') {
            gsap.registerPlugin(ScrollToPlugin);
        }
    } catch (err) {
        console.error("GSAP Core execution failed:", err);
    }
}

/**
 * ============================================================
 * CINEMATIC MASK REVEAL SYSTEM
 * ============================================================
 */

function initProReveals() {
    // Guarantee every section title/eyebrow stays visible (masked entrance handled in initOpticalLuxuryMotion)
    document.querySelectorAll('.main-title, .section-title, .pre-title').forEach(title => {
        title.style.opacity = '1';
        title.style.visibility = 'visible';
    });
}

// Initialize Lenis Smooth Scroll on desktop wheel only (native momentum scroll on mobile touch)
const __progressEl = document.getElementById('scroll-progress');
const __depthEl = document.getElementById('nav-scroll-depth');
let __cachedMaxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
let __lastScrollPct = -1;
const __refreshMaxScroll = () => {
    __cachedMaxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
};
window.addEventListener('resize', __refreshMaxScroll, { passive: true });
if (typeof ScrollTrigger !== 'undefined') {
    ScrollTrigger.addEventListener('refresh', __refreshMaxScroll);
}

const updateScrollProgress = () => {
    const scrollPercent = __cachedMaxScroll > 0 ? Math.min(100, Math.max(0, (window.scrollY / __cachedMaxScroll) * 100)) : 0;
    if (__progressEl) {
        __progressEl.style.width = scrollPercent.toFixed(2) + '%';
    }
    const rounded = Math.round(scrollPercent);
    if (__depthEl && rounded !== __lastScrollPct) {
        __lastScrollPct = rounded;
        __depthEl.textContent = String(rounded).padStart(2, '0') + '%';
    }
};

const isTouchOnlyDevice = window.matchMedia('(hover: none) and (pointer: coarse)').matches;
let lenis = null;
if (typeof Lenis !== 'undefined' && !isTouchOnlyDevice) {
    lenis = new Lenis({
        lerp: 0.14,
        smoothWheel: true,
        wheelMultiplier: 1.05,
    });
    if (typeof ScrollTrigger !== 'undefined') {
        lenis.on('scroll', ScrollTrigger.update);
    }
    lenis.on('scroll', updateScrollProgress);
    if (typeof gsap !== 'undefined') {
        gsap.ticker.add((time) => {
            lenis.raf(time * 1000);
        });
        gsap.ticker.lagSmoothing(0);
    }
} else {
    window.addEventListener('scroll', updateScrollProgress, { passive: true });
}

// Unified safe scroll helper (never dereferences null lenis)
window.__scrollToTarget = function (target, opts = {}) {
    if (lenis) {
        lenis.scrollTo(target, opts);
        return;
    }
    if (typeof target === 'number') {
        window.scrollTo({ top: target, behavior: opts.immediate ? 'auto' : 'smooth' });
        return;
    }
    const el = typeof target === 'string' ? document.querySelector(target) : target;
    if (el) {
        el.scrollIntoView({ behavior: opts.immediate ? 'auto' : 'smooth', block: opts.block || 'start' });
    }
};

// Unified project jump helper (auto-switches out of Index mode when needed)
window.__jumpToProject = function (idx) {
    const wrapperEl = document.getElementById('projects');
    if (wrapperEl && wrapperEl.classList.contains('is-index-mode')) {
        const galleryBtn = document.querySelector('#projects-view-toggle .view-toggle-btn[data-view="gallery"]');
        galleryBtn?.click();
    }
    const cards = document.querySelectorAll('.project-card');
    const target = cards[idx];
    if (!target) return;
    cards.forEach(c => c.classList.remove('vf-highlight'));
    target.classList.add('vf-highlight');
    setTimeout(() => target.classList.remove('vf-highlight'), 2800);

    // Immediately reflect active dot, counter, title & stage lighting on jump
    const dots = document.querySelectorAll('#projects-reel-dots .reel-dot');
    for (let i = 0; i < dots.length; i++) {
        dots[i].classList.toggle('is-active', i === idx);
    }
    const reelCurrent = document.getElementById('reel-current');
    if (reelCurrent) reelCurrent.textContent = String(idx + 1).padStart(2, '0');
    const reelActiveName = document.getElementById('reel-active-name');
    if (reelActiveName) {
        const title = target.querySelector('.massive-title')?.textContent?.trim()?.toUpperCase() || '';
        reelActiveName.textContent = `${String(idx + 1).padStart(2, '0')} \u00B7 ${title}`;
    }
    const accent = target.getAttribute('data-accent');
    if (wrapperEl && accent) {
        wrapperEl.style.setProperty('--project-ambient', accent);
        wrapperEl.style.setProperty('--stage-accent', accent);
    }

    const trackEl = document.querySelector('.projects-track');
    if (wrapperEl && trackEl && window.innerWidth > 768) {
        const totalScroll = Math.max(0, trackEl.scrollWidth - window.innerWidth);
        const ratio = cards.length > 1 ? idx / (cards.length - 1) : 0;
        const targetY = wrapperEl.offsetTop + ratio * totalScroll;
        window.__scrollToTarget(targetY, { duration: 1.05 });
    } else {
        target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
};

// 3. INITIALIZATION LOCK
document.body.classList.add("locked");

// Force scroll to top — prevents browser from restoring a cached scroll position
if ('scrollRestoration' in history) {
    history.scrollRestoration = 'manual';
}
window.scrollTo(0, 0);

// Preloader sessionStorage guard — plays ONCE per session, skips immediately on reload/return
const __introAlreadySeen = (() => {
    try { return sessionStorage.getItem('pk_intro_seen') === '1'; } catch { return false; }
})();

if (__introAlreadySeen || typeof gsap === 'undefined') {
    onReady(() => {
        window.scrollTo(0, 0);
        if (lenis) lenis.scrollTo(0, { immediate: true, force: true });
        // Defer one frame so all modules below in script.js (particle wordmark & hero choreography) are registered
        window.requestAnimationFrame(() => __finalizeSiteReveal());
    });
} else {
    // The Latent Space Collapse — Theatrical 3.55s Interactive 3-Act Preloader
    onReady(() => {
      const preloader = document.getElementById('apex-preloader');
      const canvas = document.getElementById('latent-canvas');
      const lockupEl = document.getElementById('latent-center-lockup');
      const statusEl = document.getElementById('latent-status');
      const dimEl = document.getElementById('latent-dim');
      const skipBtn = document.getElementById('latent-skip');

      if (!preloader || !canvas || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        window.scrollTo(0, 0);
        if (lenis) lenis.scrollTo(0, { immediate: true, force: true });
        __finalizeSiteReveal();
        return;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) { __finalizeSiteReveal(); return; }

      let finished = false;
      let rafId = null;
      const finishIntro = () => {
        if (finished) return;
        finished = true;
        if (rafId) cancelAnimationFrame(rafId);
        window.removeEventListener('keydown', onSkip);
        window.removeEventListener('pointermove', onIntroMove);
        preloader.removeEventListener('click', onSkip);
        skipBtn?.removeEventListener('click', onSkip);
        window.scrollTo(0, 0);
        if (lenis) lenis.scrollTo(0, { immediate: true, force: true });
        __finalizeSiteReveal();
      };
      const onSkip = (e) => {
        if (e) e.stopPropagation();
        finishIntro();
      };
      let pmx = window.innerWidth * 0.5, pmy = window.innerHeight * 0.5, pmActive = false;
      const onIntroMove = (e) => { pmx = e.clientX; pmy = e.clientY; pmActive = true; };

      window.addEventListener('pointermove', onIntroMove, { passive: true });
      window.addEventListener('keydown', onSkip, { once: true });
      preloader.addEventListener('click', onSkip, { once: true });
      skipBtn?.addEventListener('click', onSkip, { once: true });
      setTimeout(finishIntro, 4400);

      const isLight = document.documentElement.getAttribute('data-theme') === 'light';
      const bgHex = isLight ? '#12100E' : '#05060A';
      const accentRgb = isLight ? '204, 122, 92' : '222, 184, 114';
      const coreRgb = isLight ? '248, 244, 236' : '247, 238, 218';

      let w = window.innerWidth, h = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // 210 desktop / 115 mobile high-dimensional latent vectors
      const DIMS = ['dim_01', 'dim_64', 'dim_128', 'dim_256', 'dim_512', 'dim_1024', 'dim_2048', 'cos:0.98', '∇L:0.01', 'vec_k'];
      const count = w < 768 ? 115 : 210;
      const nodes = [];
      for (let i = 0; i < count; i++) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const rad = 0.25 + Math.random() * 1.12;
        nodes.push({
          ox: Math.sin(phi) * Math.cos(theta) * rad * Math.max(w, h) * 0.56,
          oy: Math.sin(phi) * Math.sin(theta) * rad * Math.max(w, h) * 0.44,
          oz: 0.4 + Math.random() * 1.75,
          mx: 0, my: 0,
          ringAngle: (i / count) * Math.PI * 2,
          ringR: 138 + (i % 4) * 26,
          size: 1.15 + Math.random() * 2.0,
          accent: i % 3 === 0,
          label: i < DIMS.length ? DIMS[i] : ''
        });
      }

      const t0 = performance.now();
      const ACT1_END = 1500;   // 0.0 – 1.5s: Interactive drifting latent space
      const ACT2_END = 2800;   // 1.5 – 2.8s: Spiral convergence + wireframe lattice + sharp reveal
      const TOTAL_MS = 3580;   // 2.8 – 3.58s: Liquid radial iris wipe + Hero scale settle (1.06 → 1.0)
      let stage = 0;
      let heroSettled = false;

      const easeInOutCubic = (t) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      const easeInOutQuint = (t) => t < 0.5 ? 16 * t * t * t * t * t : 1 - Math.pow(-2 * t + 2, 5) / 2;

      const draw = (now) => {
        if (finished) return;
        const elapsed = now - t0;
        const cx = w * 0.5, cy = h * 0.5;
        const act1 = Math.min(1, elapsed / ACT1_END);
        const convRaw = Math.max(0, Math.min(1, (elapsed - ACT1_END) / (ACT2_END - ACT1_END)));
        const conv = easeInOutCubic(convRaw);
        const irisRaw = Math.max(0, Math.min(1, (elapsed - ACT2_END) / (TOTAL_MS - ACT2_END)));
        const iris = easeInOutQuint(irisRaw);

        // Stage choreography whispers
        if (elapsed >= 1350 && stage === 0) {
          stage = 1;
          if (statusEl) statusEl.textContent = 'CONVERGING MANIFOLD // LOCKING WEIGHTS';
          if (dimEl) dimEl.textContent = '[∇L → 0.0001 · COS 0.998]';
          lockupEl?.classList.add('is-focused');
        } else if (elapsed >= ACT2_END - 140 && stage === 1) {
          stage = 2;
          lockupEl?.classList.remove('is-focused');
          lockupEl?.classList.add('is-exiting');
          preloader.classList.add('is-opening');
        }
        if (irisRaw > 0.02 && !heroSettled) {
          heroSettled = true;
          document.documentElement.classList.add('intro-ready');
          if (typeof window.__restartHeroSwirl === 'function') window.__restartHeroSwirl();
          if (typeof gsap !== 'undefined') {
            gsap.fromTo('.content.hero-kayzee-content, #hero-canvas',
              { scale: 1.06 },
              { scale: 1, duration: 0.95, ease: 'expo.out', clearProps: 'transform' }
            );
          }
        }

        // Solid Obsidian backing
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = bgHex;
        ctx.fillRect(0, 0, w, h);

        // Spiral gravity well convergence + live cursor magnetic attraction in Act 1
        const spin = elapsed * 0.00042 + conv * 1.95;
        const cs = Math.cos(spin), sn = Math.sin(spin);
        const pts = [];

        for (let i = 0; i < nodes.length; i++) {
          const n = nodes[i];
          const tx = Math.cos(n.ringAngle + elapsed * 0.00095) * n.ringR;
          const ty = Math.sin(n.ringAngle + elapsed * 0.00095) * n.ringR;
          const persp = 1 / (n.oz * (1 - conv * 0.35) + 0.42);
          const rx = n.ox * cs - n.oy * sn;
          const ry = n.ox * sn + n.oy * cs;
          let x = cx + (rx * persp) * (1 - conv) + tx * conv;
          let y = cy + (ry * persp) * (1 - conv) + ty * conv;

          // Live magnetic cursor bending during Act 1 / early Act 2
          if (pmActive && conv < 0.85) {
            const dx = pmx - x, dy = pmy - y;
            const d = Math.hypot(dx, dy);
            if (d < 220 && d > 2) {
              const pull = ((220 - d) / 220) * 58 * (1 - conv);
              n.mx += ((dx / d) * pull - n.mx) * 0.14;
              n.my += ((dy / d) * pull - n.my) * 0.14;
            } else {
              n.mx *= 0.9;
              n.my *= 0.9;
            }
            x += n.mx;
            y += n.my;
          }
          pts.push({ x, y, n, alpha: 0.34 + 0.62 * conv });
        }

        // Synaptic filaments between nearby nodes + cursor filaments in Act 1
        ctx.lineWidth = 0.78;
        for (let i = 0; i < pts.length; i++) {
          const a = pts[i];
          if (pmActive && conv < 0.8) {
            const cd = Math.hypot(a.x - pmx, a.y - pmy);
            if (cd < 165) {
              const cop = (1 - cd / 165) * 0.65 * (1 - conv);
              ctx.strokeStyle = `rgba(${accentRgb}, ${cop.toFixed(3)})`;
              ctx.beginPath();
              ctx.moveTo(pmx, pmy);
              ctx.lineTo(a.x, a.y);
              ctx.stroke();
            }
          }
          if (i % 2 === 0) {
            for (let j = i + 2; j < Math.min(pts.length, i + 16); j += 2) {
              const b = pts[j];
              const dx = a.x - b.x, dy = a.y - b.y;
              const dSq = dx * dx + dy * dy;
              if (dSq < 8464) {
                const op = (1 - Math.sqrt(dSq) / 92) * (0.28 + conv * 0.32) * (1 - iris * 0.92);
                ctx.strokeStyle = `rgba(${accentRgb}, ${op.toFixed(3)})`;
                ctx.beginPath();
                ctx.moveTo(a.x, a.y);
                ctx.lineTo(b.x, b.y);
                ctx.stroke();
              }
            }
          }
        }

        // Luminous vector nodes + sparse drifting coordinates
        ctx.font = '500 10px "JetBrains Mono", monospace';
        for (let i = 0; i < pts.length; i++) {
          const p = pts[i];
          const rgb = p.n.accent ? accentRgb : coreRgb;
          ctx.fillStyle = `rgba(${rgb}, ${(p.alpha * (1 - iris * 0.72)).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.n.size * (1 - conv * 0.12), 0, Math.PI * 2);
          ctx.fill();
          if (p.n.label && convRaw < 0.72) {
            ctx.fillStyle = `rgba(${accentRgb}, ${(0.58 * (1 - convRaw / 0.72)).toFixed(3)})`;
            ctx.fillText(`[${p.n.label}]`, p.x + 9, p.y + 3);
          }
        }

        // Rotating architectural geometric lattice rings during Act 2 convergence
        if (conv > 0.18 && iris < 0.9) {
          const opL = Math.min(1, (conv - 0.18) * 1.35) * (1 - iris);
          ctx.save();
          ctx.translate(cx, cy);
          ctx.strokeStyle = `rgba(${accentRgb}, ${(opL * 0.55).toFixed(3)})`;
          ctx.lineWidth = 1.0;
          ctx.rotate(elapsed * 0.00055);
          ctx.beginPath();
          ctx.ellipse(0, 0, 148 + (1 - conv) * 60, 72 + (1 - conv) * 40, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.rotate(-elapsed * 0.0011 + Math.PI * 0.35);
          ctx.strokeStyle = `rgba(${coreRgb}, ${(opL * 0.34).toFixed(3)})`;
          ctx.beginPath();
          ctx.ellipse(0, 0, 186 + (1 - conv) * 45, 58 + (1 - conv) * 32, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // Act 3: Liquid radial iris portal burst revealing Hero beneath
        if (iris > 0) {
          const maxR = Math.hypot(w, h) * 0.64;
          const holeR = Math.max(1, iris * maxR);
          ctx.globalCompositeOperation = 'destination-out';
          ctx.beginPath();
          ctx.arc(cx, cy, holeR, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalCompositeOperation = 'source-over';
          ctx.strokeStyle = `rgba(${accentRgb}, ${(0.85 * (1 - iris)).toFixed(3)})`;
          ctx.lineWidth = 2.4 * (1 - iris * 0.55);
          ctx.beginPath();
          ctx.arc(cx, cy, holeR, 0, Math.PI * 2);
          ctx.stroke();
        }

        if (elapsed >= TOTAL_MS) {
          finishIntro();
        } else {
          rafId = requestAnimationFrame(draw);
        }
      };

      rafId = requestAnimationFrame(draw);
      preloader.classList.add('is-canvas-live');
      window.__latentRunning = true;
    });
}

/**
 * Kayzee-Style Interactive 2D Particle Wordmark ("PRADIPTA") + Ambient Starfield Dust
 * Pure HTML5 2D Canvas — zero Three.js overhead, 60fps, paused off-screen via IntersectionObserver.
 */
function initHeroParticleWordmark() {
    const canvas = document.getElementById('hero-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const DPR = window.innerWidth >= 769 ? 1 : Math.min(window.devicePixelRatio || 1, 1.25);

    let w = window.innerWidth;
    let h = window.innerHeight;
    let particles = [];
    let isHeroVisible = true;
    let rafId = null;
    let lastFrameMs = performance.now();
    let wordFontStr = '800 180px Manrope, -apple-system, BlinkMacSystemFont, sans-serif';
    let wordCy = window.innerHeight * 0.46;

    const pointer = { x: -9999, y: -9999, active: false, radius: 112 };
    const shockwaves = [];
    let rippleScale = 1.0;
    let waveSpeed = 1.0;
    const heroSectionEl = document.getElementById('home');

    function getPalette() {
        const isLight = document.documentElement.getAttribute('data-theme') === 'light';
        return isLight
            ? {
                isLight: true,
                textPrimary: '#1A1715',
                textAccent: '#C87A59',
                silhouetteAlpha: 0.08,
                // Smooth 6-step espresso obsidian → burnished terracotta-bronze gradient
                stops: ['#1A1715', '#2B231E', '#4A3429', '#754533', '#9C543A', '#B86A4D']
            }
            : {
                isLight: false,
                textPrimary: '#F7EFE0',
                textAccent: '#FFF6E3',
                silhouetteAlpha: 0.12,
                // Smooth 6-step antique bronze → champagne platinum gradient
                stops: ['#9B783E', '#BA9250', '#CFA75E', '#E2C17F', '#EFE0BC', '#F7EFE0']
            };
    }
    let palette = getPalette();

    let heroParticlesAnimated = prefersReduced;
    let formationActive = false;
    let formationStart = performance.now();
    const FORMATION_DURATION = 1350;
    let formationDone = prefersReduced;

    let builtWithManrope = false;
    function hasManropeLoaded() {
        if (!document.fonts) return true;
        for (const f of document.fonts) {
            if (f.family.replace(/['"]/g, '') === 'Manrope' && f.status === 'loaded' && (f.weight === '800' || f.weight === '600' || Number(f.weight) >= 600)) {
                return true;
            }
        }
        return false;
    }

    function measureWordCy() {
        const spacerEl = document.querySelector('.hero-wordmark-spacer');
        if (spacerEl && heroSectionEl) {
            const hr = heroSectionEl.getBoundingClientRect();
            const sr = spacerEl.getBoundingClientRect();
            if (sr.height > 20 && hr.height > 20) {
                return { cy: (sr.top - hr.top) + sr.height * 0.5, spacerH: sr.height };
            }
        }
        return { cy: h * 0.44, spacerH: Math.min(h * 0.28, 250) };
    }

    function buildWordmarkParticles() {
        particles = [];
        builtWithManrope = hasManropeLoaded();
        const word = 'PRADIPTA';
        const isSmallScreen = w < 768;
        const targetWidth = isSmallScreen ? w * 0.90 : w * 0.88;

        const off = document.createElement('canvas');
        const octx = off.getContext('2d');
        if (!octx) return;

        // Align wordmark vertically to .hero-wordmark-spacer and clamp glyph height so it NEVER overlaps the tagline
        const metrics = measureWordCy();
        wordCy = metrics.cy;
        const maxFontBySpacer = Math.max(46, metrics.spacerH * 1.18);

        let fontSize = Math.max(46, Math.min(w * 0.21, h * 0.34, maxFontBySpacer, 295));
        octx.font = `800 ${fontSize}px Manrope, -apple-system, BlinkMacSystemFont, sans-serif`;
        const measured = octx.measureText(word).width || 1;
        fontSize = Math.max(42, Math.min(fontSize * (targetWidth / measured), maxFontBySpacer, 305));
        wordFontStr = `800 ${fontSize}px Manrope, -apple-system, BlinkMacSystemFont, sans-serif`;

        const scale = 0.75;
        const bandH = Math.min(h, Math.ceil(fontSize * 1.35));
        const bandTop = Math.max(0, Math.floor(wordCy - bandH * 0.5));
        off.width = Math.max(1, Math.floor(w * scale));
        off.height = Math.max(1, Math.floor(bandH * scale));

        octx.scale(scale, scale);
        octx.fillStyle = '#ffffff';
        octx.textAlign = 'center';
        octx.textBaseline = 'middle';
        octx.font = wordFontStr;
        octx.fillText(word, w / 2, wordCy - bandTop);

        const data = octx.getImageData(0, 0, off.width, off.height).data;
        const ow = off.width;
        const oh = off.height;

        // Find exact ink bounding box for gradient normalization
        let minX = w, maxX = 0, minY = bandTop + bandH, maxY = bandTop;
        for (let py = 0; py < oh; py += 2) {
            const rowOff = py * ow;
            const wy = bandTop + py / scale;
            for (let px = 0; px < ow; px += 2) {
                if (data[(rowOff + px) * 4 + 3] > 115) {
                    const wx = px / scale;
                    if (wx < minX) minX = wx;
                    if (wx > maxX) maxX = wx;
                    if (wy < minY) minY = wy;
                    if (wy > maxY) maxY = wy;
                }
            }
        }

        // Dynamic hexagonal-packed bubble lattice: guaranteed uniform, plush, zero-bald-spot coverage
        const targetCount = isSmallScreen ? 1900 : 3750;
        const rawPitch = isSmallScreen ? 3.8 : 4.85;
        let pitch = rawPitch;
        const sampleAlpha = (wx, wy) => {
            const ox = Math.round(wx * scale);
            const oy = Math.round((wy - bandTop) * scale);
            if (ox < 0 || ox >= ow || oy < 0 || oy >= oh) return 0;
            return data[(oy * ow + ox) * 4 + 3];
        };

        // Measure ink fill area quickly to tune pitch cleanly around targetCount
        const probePts = [];
        for (let pass = 0; pass < 2; pass++) {
            probePts.length = 0;
            const rowStep = pitch * 0.866; // sqrt(3)/2 true equilateral hex packing
            let rowIdx = 0;
            for (let wy = minY; wy <= maxY; wy += rowStep) {
                const offsetX = (rowIdx & 1) ? pitch * 0.5 : 0;
                for (let wx = minX + offsetX; wx <= maxX; wx += pitch) {
                    const a = sampleAlpha(wx, wy);
                    if (a > 105) {
                        probePts.push({ x: wx, y: wy, edge: a < 225 });
                    }
                }
                rowIdx++;
            }
            if (pass === 0 && probePts.length > 0) {
                const ratio = Math.sqrt(probePts.length / targetCount);
                // Keep bubbles sleek and lush without letting letters bloat or thin out
                pitch = Math.max(isSmallScreen ? 2.6 : 3.2, Math.min(isSmallScreen ? 5.2 : 6.4, pitch * ratio));
            }
        }

        const spanX = Math.max(1, maxX - minX);
        const spanY = Math.max(1, maxY - minY);
        const baseRadius = pitch * (isSmallScreen ? 0.44 : 0.455); // dense, tactile micro-bubble silhouette
        const cx = w / 2;
        const maxRad = Math.min(w, h) * 0.46;
        const snapHome = prefersReduced || formationDone || heroParticlesAnimated;

        for (let n = 0; n < probePts.length; n++) {
            const pt = probePts[n];
            const theta = Math.random() * Math.PI * 2;
            const rad = (0.35 + Math.random() * 0.72) * maxRad;
            const sx = cx + Math.cos(theta) * rad;
            const sy = wordCy + Math.sin(theta) * rad * 0.65;
            const swirlAngle = (Math.random() < 0.5 ? 1 : -1) * (0.65 + Math.random() * 0.9);

            // Whisper-light organic jitter (±0.22px) keeps hex packing lush & sculptural, never mechanical
            const jx = pt.x + (Math.random() - 0.5) * 0.44;
            const jy = pt.y + (Math.random() - 0.5) * 0.44;

            // Smooth diagonal tonal gradient across the wordmark (zero confetti noise)
            const normX = (jx - minX) / spanX;
            const normY = (jy - minY) / spanY;
            const gradT = Math.max(0, Math.min(1, normX * 0.78 + (1 - normY) * 0.22 + (Math.random() - 0.5) * 0.14));
            const shadeIdx = Math.min(5, Math.floor(gradT * 6));

            // Slightly finer bubbles along anti-aliased contours for razor-crisp letter edges
            const rJitter = (Math.random() - 0.5) * (baseRadius * 0.18);
            const dotRadius = Math.max(0.95, baseRadius * (pt.edge ? 0.86 : 1.0) + rJitter);

            particles.push({
                x: snapHome ? jx : sx,
                y: snapHome ? jy : sy,
                sx,
                sy,
                hx: jx,
                hy: jy,
                phaseX: normX,
                swirlAngle,
                vx: 0,
                vy: 0,
                radius: dotRadius,
                shadeIdx,
                twinkle: Math.random() < 0.18,
                twinklePhase: Math.random() * Math.PI * 2,
                twinkleSpeed: 0.001 + Math.random() * 0.0009,
                accent: false
            });
        }
    }

    function resizeCanvas() {
        w = canvas.clientWidth || window.innerWidth;
        h = canvas.clientHeight || window.innerHeight;
        canvas.width = Math.floor(w * DPR);
        canvas.height = Math.floor(h * DPR);
        ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
        pointer.radius = w < 640 ? 80 : 112;
        buildWordmarkParticles();
        if (!rafId && isHeroVisible) renderFrame();
    }

    function renderFrame() {
        if (!isHeroVisible) {
            rafId = null;
            return;
        }
        const nowMs = performance.now();
        const dt = Math.min(2.0, Math.max(0.5, (nowMs - lastFrameMs) / 16.667));
        lastFrameMs = nowMs;
        ctx.clearRect(0, 0, w, h);

        // Hold particles cleanly paused until preloader clears and __restartHeroSwirl() fires once
        if (!heroParticlesAnimated && !prefersReduced) {
            rafId = null;
            return;
        }

        const cx = w / 2;
        const cy = wordCy;

        // 0. Atmospheric Ambient Depth Halo behind PRADIPTA
        ctx.save();
        ctx.translate(cx, wordCy);
        ctx.scale(1, 0.34);
        const haloR = Math.min(w * 0.46, 620);
        const halo = ctx.createRadialGradient(0, 0, haloR * 0.08, 0, 0, haloR);
        if (palette.isLight) {
            halo.addColorStop(0, 'rgba(184, 106, 77, 0.075)');
            halo.addColorStop(0.55, 'rgba(156, 84, 58, 0.028)');
            halo.addColorStop(1, 'rgba(156, 84, 58, 0)');
        } else {
            halo.addColorStop(0, 'rgba(212, 175, 106, 0.11)');
            halo.addColorStop(0.5, 'rgba(186, 146, 80, 0.04)');
            halo.addColorStop(1, 'rgba(186, 146, 80, 0)');
        }
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(0, 0, haloR, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // 0.5. Micro-Engraved Architectural Blueprint Contour (revealed cleanly when beads part under cursor/shockwave)
        ctx.save();
        ctx.font = wordFontStr;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = palette.isLight ? 0.75 : 0.65;
        ctx.strokeStyle = palette.isLight ? 'rgba(92, 56, 42, 0.11)' : 'rgba(226, 193, 127, 0.12)';
        ctx.strokeText('PRADIPTA', cx, wordCy);
        ctx.restore();

        // 1. Single-run formation swirl progress (0 -> 1)
        let forming = false;
        let easeT = 1;
        if (formationActive && !formationDone) {
            const rawT = Math.min(1, (nowMs - formationStart) / FORMATION_DURATION);
            easeT = 1 - Math.pow(1 - rawT, 3);
            if (rawT >= 1) {
                formationDone = true;
                formationActive = false;
            } else {
                forming = true;
            }
        }

        // 3. Dense Pavé Beads + Magnetic Vortex Swirl + Jeweler's Loupe Spotlight
        const r = pointer.radius * (rippleScale > 1 ? 1.28 : 1);
        const rSq = r * r;
        const glowR = pointer.radius * 1.7;
        const glowRSq = glowR * glowR;
        const waveTime = nowMs * 0.0012 * waveSpeed;
        const damp = Math.pow(0.86, dt);

        // Update active click elastic shockwaves
        for (let s = shockwaves.length - 1; s >= 0; s--) {
            const sw = shockwaves[s];
            sw.radius += 13.0 * dt;
            sw.life -= 0.02 * dt;
            if (sw.life <= 0) {
                shockwaves.splice(s, 1);
                continue;
            }
            ctx.save();
            ctx.beginPath();
            ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
            ctx.strokeStyle = palette.textAccent;
            ctx.globalAlpha = sw.life * 0.30;
            ctx.lineWidth = 1.3;
            ctx.stroke();
            ctx.restore();
        }

        // Batched Particle Draw: 7 color buckets + 1 single specular 3D catchlight batch + rare diamond star glints
        const buckets = [[], [], [], [], [], [], []]; // 0..5 = stops, 6 = highlight/accent
        const catchlights = []; // [x, y, r, ...] for convex 3D cabochon pearl sheen
        const starGlints = [];  // [x, y, size, alpha, ...] for rare quiet-luxury 4-point sparkles

        for (let i = 0; i < particles.length; i++) {
            const p = particles[i];
            let pointerGlow = 0;

            if (forming) {
                const lx = p.sx + (p.hx - p.sx) * easeT;
                const ly = p.sy + (p.hy - p.sy) * easeT;
                const ang = p.swirlAngle * (1 - easeT);
                const dx0 = lx - cx;
                const dy0 = ly - cy;
                const ca = Math.cos(ang);
                const sa = Math.sin(ang);
                p.x = cx + dx0 * ca - dy0 * sa;
                p.y = cy + dx0 * sa + dy0 * ca;
                p.vx = 0;
                p.vy = 0;
            } else {
                if (!prefersReduced && pointer.active) {
                    const dx = p.x - pointer.x;
                    const dy = p.y - pointer.y;
                    const dSq = dx * dx + dy * dy;
                    if (dSq < glowRSq) {
                        const d = Math.sqrt(dSq);
                        pointerGlow = Math.pow(1 - d / glowR, 1.8);
                        if (dSq < rSq && d > 0.01) {
                            const falloff = (r - d) / r;
                            const force = falloff * falloff * rippleScale * dt;
                            const nx = dx / d;
                            const ny = dy / d;
                            p.vx += (nx * force * 4.8) + (-ny * force * 2.65);
                            p.vy += (ny * force * 4.8) + (nx * force * 2.65);
                        }
                    }
                }
                if (!prefersReduced && shockwaves.length > 0) {
                    for (let s = 0; s < shockwaves.length; s++) {
                        const sw = shockwaves[s];
                        const dx = p.x - sw.x;
                        const dy = p.y - sw.y;
                        const d = Math.hypot(dx, dy);
                        if (Math.abs(d - sw.radius) < 38 && d > 0.01) {
                            const push = sw.life * 6.2 * rippleScale * dt;
                            p.vx += (dx / d) * push;
                            p.vy += (dy / d) * push;
                        }
                    }
                }
                p.vx += (p.hx - p.x) * 0.068 * dt;
                p.vy += (p.hy - p.y) * 0.068 * dt;
                p.vx *= damp;
                p.vy *= damp;
                p.x += p.vx * dt;
                p.y += p.vy * dt;
            }

            const wave = prefersReduced ? 0 : Math.sin(p.phaseX * 4.2 - waveTime);
            const sheen = (!prefersReduced && wave > 0.55) ? Math.pow((wave - 0.55) / 0.45, 1.4) : 0;
            const totalLight = Math.min(1, sheen + pointerGlow * 0.9);
            const dispSq = (p.x - p.hx) * (p.x - p.hx) + (p.y - p.hy) * (p.y - p.hy);
            const dispNorm = (!forming && dispSq > 8) ? Math.min(1, Math.sqrt(dispSq) / 42) : 0;
            const dotR = (p.radius + totalLight * 0.20) * (1 + dispNorm * 0.36);
            const isDisplaced = !forming && dispSq > 10;
            const lift = totalLight > 0 ? Math.min(6, p.shadeIdx + Math.round(totalLight * 2.5)) : p.shadeIdx;
            const bIdx = isDisplaced ? 6 : lift;
            buckets[bIdx].push(p.x, p.y, dotR);

            // Add crisp 3D upper-left cabochon specular catchlight on lit/twinkling beads
            if (totalLight > 0.18 || (p.twinkle && (i & 3) === 0)) {
                catchlights.push(p.x - dotR * 0.27, p.y - dotR * 0.27, Math.max(0.45, dotR * (0.24 + totalLight * 0.10)));
            }

            // Quiet-luxury micro-diamond 4-point star glint (very rare, slow organic breath)
            if (!prefersReduced && !forming && p.twinkle && (i % 73 === 0)) {
                const sWave = Math.sin(nowMs * p.twinkleSpeed * 1.45 + p.twinklePhase);
                if (sWave > 0.90) {
                    const gAlpha = (sWave - 0.90) / 0.10;
                    starGlints.push(p.x, p.y, dotR * (2.6 + gAlpha * 2.2), gAlpha);
                }
            }
        }

        ctx.globalAlpha = 0.95;
        for (let b = 0; b < 7; b++) {
            const arr = buckets[b];
            if (arr.length === 0) continue;
            ctx.fillStyle = b === 6 ? palette.textAccent : palette.stops[b];
            ctx.beginPath();
            for (let k = 0; k < arr.length; k += 3) {
                const px = arr[k];
                const py = arr[k + 1];
                const pr = arr[k + 2];
                ctx.moveTo(px + pr, py);
                ctx.arc(px, py, pr, 0, Math.PI * 2);
            }
            ctx.fill();
        }

        // Single batched 3D cabochon specular glint pass (turns flat dots into jewel beads)
        if (catchlights.length > 0) {
            ctx.globalAlpha = palette.isLight ? 0.34 : 0.42;
            ctx.fillStyle = palette.isLight ? '#FFF4EA' : '#FFFBF2';
            ctx.beginPath();
            for (let k = 0; k < catchlights.length; k += 3) {
                const gx = catchlights[k];
                const gy = catchlights[k + 1];
                const gr = catchlights[k + 2];
                ctx.moveTo(gx + gr, gy);
                ctx.arc(gx, gy, gr, 0, Math.PI * 2);
            }
            ctx.fill();
        }

        // Rare quiet-luxury 4-point diamond starbursts
        if (starGlints.length > 0) {
            ctx.strokeStyle = palette.isLight ? '#D49370' : '#FFF8EA';
            ctx.lineWidth = 0.95;
            ctx.lineCap = 'round';
            for (let k = 0; k < starGlints.length; k += 4) {
                const sx = starGlints[k];
                const sy = starGlints[k + 1];
                const ss = starGlints[k + 2];
                const sa = starGlints[k + 3];
                ctx.globalAlpha = sa * (palette.isLight ? 0.72 : 0.90);
                ctx.beginPath();
                ctx.moveTo(sx - ss, sy);
                ctx.lineTo(sx + ss, sy);
                ctx.moveTo(sx, sy - ss);
                ctx.lineTo(sx, sy + ss);
                ctx.stroke();
            }
        }
        ctx.globalAlpha = 1;

        rafId = prefersReduced ? null : requestAnimationFrame(renderFrame);
    }

    function syncWordmarkAlignment() {
        const next = measureWordCy();
        if (Math.abs(next.cy - wordCy) > 2 || !particles.length) {
            buildWordmarkParticles();
            if (isHeroVisible && (heroParticlesAnimated || prefersReduced) && !rafId) {
                renderFrame();
            }
        }
    }

    // Strict single-run entrance hook (fires ONCE when preloader clears or on intro-skip)
    window.__restartHeroSwirl = () => {
        if (heroParticlesAnimated) return;
        // Re-measure live spacer position BEFORE setting heroParticlesAnimated so swirl still runs
        buildWordmarkParticles();
        heroParticlesAnimated = true;
        if (prefersReduced) {
            formationDone = true;
            formationActive = false;
            if (isHeroVisible) renderFrame();
            return;
        }
        formationActive = true;
        formationDone = false;
        formationStart = performance.now();
        lastFrameMs = performance.now();
        if (!rafId && isHeroVisible) renderFrame();
    };
    window.__setHeroAtmosphere = (mode) => {
        if (mode === 'focus') {
            rippleScale = 0.65;
            waveSpeed = 0.38;
        } else if (mode === 'kinetic') {
            rippleScale = 1.65;
            waveSpeed = 1.9;
        } else {
            rippleScale = 1.0;
            waveSpeed = 1.0;
        }
    };

    // Pointer / Touch handlers + click shockwave (zero getBoundingClientRect or gradient repaint per frame)
    const heroHintEl = document.getElementById('hero-particle-hint');
    let heroInteracted = false;
    const setPointer = (clientX, clientY) => {
        pointer.x = clientX;
        pointer.y = clientY + (window.scrollY || 0);
        pointer.active = true;
        if (!heroInteracted && heroHintEl) {
            heroInteracted = true;
            heroHintEl.classList.add('is-hidden');
        }
    };
    canvas.addEventListener('pointermove', (e) => setPointer(e.clientX, e.clientY), { passive: true });
    canvas.addEventListener('pointerdown', (e) => {
        setPointer(e.clientX, e.clientY);
        if (window.__pkSound) window.__pkSound.whoosh();
        if (!prefersReduced) {
            shockwaves.push({ x: pointer.x, y: pointer.y, radius: 12, life: 1.0 });
            if (!rafId && isHeroVisible) renderFrame();
        }
    }, { passive: true });
    canvas.addEventListener('pointerleave', () => { pointer.active = false; pointer.x = -9999; pointer.y = -9999; });
    canvas.addEventListener('pointerup', () => {
        if (window.matchMedia('(pointer: coarse)').matches) {
            setTimeout(() => { pointer.active = false; }, 180);
        }
    });

    // Theme sync
    window.addEventListener('theme-changed', () => {
        palette = getPalette();
        if (prefersReduced && isHeroVisible) renderFrame();
    });

    // Debounced resize
    let resizeTimer = null;
    window.addEventListener('resize', () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(resizeCanvas, 120);
    });

    // Rebuild particles once Manrope 800 actually finishes loading OR if spacer shifted after fonts settled
    const ensureManropeSync = () => {
        if (!document.fonts) return;
        document.fonts.load('800 64px Manrope').then(() => {
            if (!builtWithManrope && hasManropeLoaded()) {
                buildWordmarkParticles();
                if (isHeroVisible && (heroParticlesAnimated || prefersReduced) && !rafId) {
                    renderFrame();
                }
            } else {
                syncWordmarkAlignment();
            }
        }).catch(() => {});
    };
    window.__onFontsCssReady = ensureManropeSync;
    window.addEventListener('load', () => {
        setTimeout(syncWordmarkAlignment, 80);
    }, { once: true });
    // Watch hero layout changes (e.g. font swap, hint/tour dismissal, viewport chrome resize)
    if (typeof ResizeObserver !== 'undefined') {
        const spacerWatch = document.querySelector('.hero-wordmark-spacer');
        if (spacerWatch) {
            new ResizeObserver(() => {
                clearTimeout(resizeTimer);
                resizeTimer = setTimeout(syncWordmarkAlignment, 90);
            }).observe(spacerWatch);
        }
    }
    if (document.fonts) {
        if (document.fonts.ready) document.fonts.ready.then(ensureManropeSync);
        document.fonts.addEventListener?.('loadingdone', ensureManropeSync);
    }

    // Pause when #home is off-screen or browser tab is hidden
    let isTabHiddenHero = document.hidden;
    const heroSection = document.getElementById('home') || canvas;
    if (typeof IntersectionObserver !== 'undefined') {
        new IntersectionObserver((entries) => {
            isHeroVisible = entries[0].isIntersecting;
            if (isHeroVisible && !isTabHiddenHero && !rafId) {
                renderFrame();
            } else if (!isHeroVisible && rafId) {
                cancelAnimationFrame(rafId);
                rafId = null;
            }
        }, { threshold: 0.01 }).observe(heroSection);
    }

    document.addEventListener('visibilitychange', () => {
        isTabHiddenHero = document.hidden;
        if (isTabHiddenHero && rafId) {
            cancelAnimationFrame(rafId);
            rafId = null;
        } else if (!isTabHiddenHero && isHeroVisible && !prefersReduced && !rafId) {
            renderFrame();
        }
    });

    resizeCanvas();

    // If preloader already completed (reload / intro-skip) before initHeroParticleWordmark ran, trigger immediately
    if (window.__preloaderCompleted && !heroParticlesAnimated) {
        window.__restartHeroSwirl();
    }
}

initHeroParticleWordmark();

/**
 * ═══════════════════════════════════════════════════════════
 * UNIFIED CREATIVE SCROLL REVEAL ENGINE (Desktop + Mobile)
 * Uses IntersectionObserver so pinned-section height shifts
 * never leave visible elements faded, while replaying on scroll down.
 * ═══════════════════════════════════════════════════════════
 */
window.__observeCreativeReveal = function (el, tl, options = {}) {
    if (!el || !tl) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || typeof IntersectionObserver === 'undefined') {
        tl.progress(1);
        return;
    }
    const replayBelow = options.replayBelow !== false;
    const onPlay = options.onPlay;
    let hasPlayed = false;

    const io = new IntersectionObserver((entries) => {
        for (const entry of entries) {
            if (entry.isIntersecting) {
                if (!hasPlayed || tl.progress() < 0.05) {
                    hasPlayed = true;
                    tl.restart();
                    if (onPlay) onPlay();
                } else {
                    tl.progress(1);
                }
            } else if (replayBelow && entry.boundingClientRect.top >= window.innerHeight - 4) {
                // Element is completely below the viewport — reset cleanly so scrolling down replays it
                hasPlayed = false;
                tl.pause(0);
            } else if (entry.boundingClientRect.bottom <= 4) {
                // Element scrolled above viewport — keep complete so scrolling up never flashes faded content
                hasPlayed = true;
                tl.progress(1);
            }
        }
    }, { threshold: 0.01, rootMargin: options.rootMargin || '0px 0px -10px 0px' });

    io.observe(el);
};

// ── 1. HERO-TO-WORK SPATIAL PORTAL — Depth pullback & camera zoom into Work ───
gsap.to('.content.hero-kayzee-content', {
    scrollTrigger: {
        trigger: '.anti-hero',
        start: 'top top',
        end: 'bottom top',
        scrub: true
    },
    y: 110,
    scale: 0.90,
    opacity: 0
});

gsap.to('#hero-canvas', {
    scrollTrigger: {
        trigger: '.anti-hero',
        start: 'top top',
        end: 'bottom top',
        scrub: true
    },
    y: 72,
    scale: 1.09,
    opacity: 0.16
});

// ── 1B. KINETIC 3D TYPOGRAPHY ON CHAPTER HEADERS (Perspective Tilt + Curtain Mask) ───
document.querySelectorAll('.premium-header-wrapper .main-title').forEach(title => {
    if (title.closest('#projects')) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const titleTl = gsap.fromTo(title,
        { rotateX: 36, y: 42, opacity: 0.15, clipPath: 'inset(0 0 100% 0)' },
        { rotateX: 0, y: 0, opacity: 1, clipPath: 'inset(0 0 0% 0)', duration: 0.85, ease: 'expo.out', clearProps: 'transform,clipPath,opacity', paused: true }
    );
    window.__observeCreativeReveal(title, titleTl);
});

// ── 2. SECTION HEADER PARALLAX — Headers float at different speed (skip #projects pinned header) ─
document.querySelectorAll('.premium-header-wrapper').forEach(header => {
    if (header.closest('#projects')) return;
    gsap.to(header, {
        y: -40,
        scrollTrigger: {
            trigger: header,
            start: 'top 90%',
            end: 'top 30%',
            scrub: 1.5
        }
    });
});

// ── 3. SECTION DIVIDERS — Center-outward laser draw on scroll down ──
document.querySelectorAll('.section-divider').forEach(divider => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const divTl = gsap.fromTo(divider,
        { scaleX: 0, opacity: 0.15, transformOrigin: "center center" },
        { scaleX: 1, opacity: 0.42, duration: 0.85, ease: "expo.out", paused: true }
    );
    window.__observeCreativeReveal(divider, divTl);
});


// ── 8. FOOTER CINEMATIC CHOREOGRAPHY — Works on every device ───────────
(function initFooterChoreography() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const contactEl = document.getElementById('contact');
    if (!contactEl || typeof gsap === 'undefined') return;

    const badge = contactEl.querySelector('.footer-status-badge');
    const links = contactEl.querySelectorAll('.footer-contact-links a');
    const actionRow = contactEl.querySelector('.footer-action-row');
    const globeWrap = contactEl.querySelector('.footer-globe-wrapper');
    const targets = [badge, ...links, actionRow, globeWrap].filter(Boolean);
    if (!targets.length) return;

    const footerTl = gsap.fromTo(targets,
        { y: 24, opacity: 0.25 },
        { y: 0, opacity: 1, duration: 0.65, stagger: 0.06, ease: 'expo.out', clearProps: 'transform,opacity', paused: true }
    );
    window.__observeCreativeReveal(contactEl, footerTl);
})();


/**
 * Cinematic Horizontal Scrolling Gallery
 */
var track = document.querySelector(".projects-track");
var wrapper = document.querySelector(".projects-wrapper");

if (track && wrapper) {
    let mm = gsap.matchMedia();
    mm.add("(min-width: 769px)", () => {
        const reelCurrent = document.getElementById('reel-current');
        const reelActiveName = document.getElementById('reel-active-name');
        const cardList = Array.from(document.querySelectorAll('.project-card'));
        let dotBtns = Array.from(document.querySelectorAll('#projects-reel-dots .reel-dot'));
        const cardTitles = cardList.map(c => c.querySelector('.massive-title')?.textContent?.trim()?.toUpperCase() || '');
        const cardAccents = cardList.map(c => c.getAttribute('data-accent') || '');
        const total = cardList.length || 13;
        let lastActiveIdx = -1;

        const syncActiveProjectCard = (idx) => {
            if (idx === lastActiveIdx) return;
            lastActiveIdx = idx;
            if (reelCurrent) reelCurrent.textContent = String(idx).padStart(2, '0');
            if (reelActiveName) reelActiveName.textContent = `${String(idx).padStart(2, '0')} \u00B7 ${cardTitles[idx - 1] || ''}`;
            // Re-query lazily if reel dots were built after ScrollTrigger initialization
            if (!dotBtns.length || !dotBtns[0].isConnected) {
                dotBtns = Array.from(document.querySelectorAll('#projects-reel-dots .reel-dot'));
            }
            for (let i = 0; i < dotBtns.length; i++) {
                dotBtns[i].classList.toggle('is-active', i === idx - 1);
            }
            if (cardAccents[idx - 1]) {
                wrapper.style.setProperty('--project-ambient', cardAccents[idx - 1]);
                wrapper.style.setProperty('--stage-accent', cardAccents[idx - 1]);
            }
        };
        syncActiveProjectCard(1);

        let scrollTween = gsap.to(track, {
            x: () => -(track.scrollWidth - window.innerWidth),
            ease: "none",
            force3D: true,
            scrollTrigger: {
                trigger: wrapper,
                pin: true,
                pinType: "fixed",
                pinSpacing: true,
                anticipatePin: 1,
                scrub: true,
                start: "top top",
                end: () => "+=" + (track.scrollWidth - window.innerWidth),
                invalidateOnRefresh: true,
                refreshPriority: 10,
                onUpdate: (self) => {
                    const activeIdx = Math.min(total, Math.max(1, Math.round(self.progress * (total - 1)) + 1));
                    if (activeIdx !== lastActiveIdx) syncActiveProjectCard(activeIdx);
                }
            }
        });
    });
}

/**
 * Liquid Distortion Hover Effect (desktop only — SVG filter active ONLY while hovering a cover)
 */
const isDesktopProjects = window.matchMedia('(min-width: 769px)').matches;
const projectCardsHover = document.querySelectorAll('.project-card');
const displacement = document.querySelector('#displacement');

let filterScale = 0;
let targetScale = 0;
let distortionRafId = null;
let activeFilteredWrapper = null;

if (isDesktopProjects && displacement) {
    function animateDistortion() {
        filterScale += (targetScale - filterScale) * 0.12;
        if (Math.abs(targetScale - filterScale) > 0.08 || Math.abs(filterScale) > 0.08) {
            displacement.setAttribute('scale', filterScale.toFixed(2));
            distortionRafId = requestAnimationFrame(animateDistortion);
        } else {
            filterScale = 0;
            displacement.setAttribute('scale', '0');
            if (activeFilteredWrapper) {
                activeFilteredWrapper.style.filter = '';
                activeFilteredWrapper = null;
            }
            distortionRafId = null;
        }
    }

    function wakeDistortion() {
        if (!distortionRafId) {
            distortionRafId = requestAnimationFrame(animateDistortion);
        }
    }

    projectCardsHover.forEach(card => {
        const imgWrapper = card.querySelector('.project-image-wrapper');
        if (!imgWrapper) return;

        imgWrapper.addEventListener('mouseenter', () => {
            if (activeFilteredWrapper && activeFilteredWrapper !== imgWrapper) {
                activeFilteredWrapper.style.filter = '';
            }
            activeFilteredWrapper = imgWrapper;
            imgWrapper.style.filter = 'url(#liquid-distortion)';
            filterScale = 36;
            targetScale = 0;
            wakeDistortion();
        });

        imgWrapper.addEventListener('mouseleave', () => {
            targetScale = 0;
            wakeDistortion();
        });
    });
}

/**
 * Experience Timeline SVG Animation + Scroll-Scrubbed Pulse Dot & 1-by-1 Sequential Card Reveal
 */
const timelineContainer = document.querySelector('#experience .timeline-container');
const timelinePath = document.querySelector('.timeline-path');
const timelinePulseDot = document.getElementById('timeline-pulse-dot');
const expNodes = Array.from(document.querySelectorAll('#experience .timeline-node'));

if (expNodes.length > 0 && typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') {
    const prefersReducedExp = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const nodePairs = expNodes.map((node) => {
        const card = node.querySelector('.exp-card');
        const bullets = card ? card.querySelectorAll('.exp-impact-list li, .exp-pills .tech-pill') : [];
        let tl = null;
        if (card && !prefersReducedExp) {
            tl = gsap.timeline({ paused: true });
            tl.fromTo(card,
                { y: 26, opacity: 0.25, scale: 0.965 },
                { y: 0, opacity: 1, scale: 1, duration: 0.6, ease: "expo.out", clearProps: "transform,opacity" }
            );
            if (bullets.length > 0) {
                tl.fromTo(bullets,
                    { y: 10, opacity: 0.2 },
                    { y: 0, opacity: 1, duration: 0.4, stagger: 0.04, ease: "power2.out", clearProps: "transform,opacity" },
                    "-=0.35"
                );
            }
        }
        return { node, card, tween: tl, lit: false };
    });

    const setNodeLit = (pair, mode) => {
        pair.lit = mode !== 'reset';
        pair.node.classList.toggle('is-lit', pair.lit);
        if (!pair.tween) return;
        if (mode === 'play') pair.tween.restart();
        else if (mode === 'complete') pair.tween.progress(1);
        else if (mode === 'reset') pair.tween.pause(0);
    };

    // Creative sequential reveal on scroll down; stays 100% visible when scrolled past or scrolling up
    nodePairs.forEach((pair) => {
        if (pair.tween) {
            window.__observeCreativeReveal(pair.node, pair.tween, {
                onPlay: () => { pair.lit = true; pair.node.classList.add('is-lit'); }
            });
        }
        ScrollTrigger.create({
            trigger: pair.node,
            start: "top 86%",
            end: "bottom 15%",
            onEnter: () => { pair.lit = true; pair.node.classList.add('is-lit'); },
            onEnterBack: () => { pair.lit = true; pair.node.classList.add('is-lit'); }
        });
    });

    // Scrub the SVG timeline curve & pulse dot smoothly on desktop
    const mmExp = gsap.matchMedia();
    mmExp.add('(min-width: 769px)', () => {
        if (!timelinePath || !timelineContainer) return;
        const pathLength = timelinePath.getTotalLength();

        timelinePath.style.strokeDasharray = pathLength;
        timelinePath.style.strokeDashoffset = pathLength;

        gsap.to(timelinePath, {
            strokeDashoffset: 0,
            ease: "none",
            scrollTrigger: {
                trigger: "#experience .timeline-container",
                start: "top 78%",
                end: "bottom 60%",
                scrub: 0.35,
                refreshPriority: 2,
                onRefresh: (self) => {
                    if (timelinePulseDot) {
                        const pt = timelinePath.getPointAtLength(self.progress * pathLength);
                        timelinePulseDot.setAttribute('cx', pt.x.toFixed(1));
                        timelinePulseDot.setAttribute('cy', pt.y.toFixed(1));
                    }
                },
                onUpdate: (self) => {
                    if (timelinePulseDot) {
                        const pt = timelinePath.getPointAtLength(self.progress * pathLength);
                        timelinePulseDot.setAttribute('cx', pt.x.toFixed(1));
                        timelinePulseDot.setAttribute('cy', pt.y.toFixed(1));
                    }
                }
            }
        });
    });
}

// About watermark vertical drift via ScrollTrigger (transform-only)
const aboutWatermark = document.querySelector('.about-watermark');
if (aboutWatermark && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    gsap.fromTo(aboutWatermark,
        { y: -80 },
        {
            y: 80,
            ease: "none",
            scrollTrigger: {
                trigger: '.about-section',
                start: 'top bottom',
                end: 'bottom top',
                scrub: true
            }
        }
    );
}

/**
 * Scrubbing About Text Animation & Liquid Glass Photo Reveal
 */
const aboutText = document.getElementById('about-text');
if (aboutText) {
    const aboutParagraphs = Array.from(aboutText.querySelectorAll('.about-para'));
    const portrait = document.querySelector('.about-portrait');
    const portraitWrapper = document.querySelector('.about-portrait-wrapper');
    const aboutDisplacement = document.getElementById('about-displacement');

    // --- 1. Directional Rotating 2D Canvas Starfield behind pinned #about ---
    const aboutCanvas = document.getElementById('about-starfield-canvas');
    let aboutScrollProgress = 0;
    let aboutCurrentAngle = 0;
    let isAboutVisible = false;
    let aboutRafId = null;

    if (aboutCanvas) {
        const actx = aboutCanvas.getContext('2d');
        const DPR = Math.min(window.devicePixelRatio || 1, 1.5);
        let aw = window.innerWidth;
        let ah = window.innerHeight;
        let aboutStars = [];

        function getAboutPalette() {
            const isLight = document.documentElement.getAttribute('data-theme') === 'light';
            return isLight
                ? { isLight: true, main: '#1E1B18', accent: '#B4532A', dustBoost: 1.65 }
                : { isLight: false, main: '#EBE9E1', accent: '#CBA365', dustBoost: 1.0 };
        }
        let aboutPalette = getAboutPalette();

        function initAboutStars() {
            const count = aw < 768 ? 400 : 560;
            const maxR = Math.hypot(aw, ah) * 0.65;
            aboutStars = [];
            for (let i = 0; i < count; i++) {
                const roll = Math.random();
                let r, alpha, isAccent;
                if (roll < 0.70) {
                    // ~70% tiny crisp dust
                    r = 0.6 + Math.random() * 0.5;
                    alpha = 0.18 + Math.random() * 0.24;
                    isAccent = false;
                } else if (roll < 0.95) {
                    // ~25% medium stars
                    r = 1.2 + Math.random() * 0.7;
                    alpha = 0.44 + Math.random() * 0.30;
                    isAccent = Math.random() < 0.18;
                } else {
                    // ~5% soft accent glints (gold / terracotta)
                    r = 2.0 + Math.random() * 0.4;
                    alpha = 0.65 + Math.random() * 0.28;
                    isAccent = true;
                }
                aboutStars.push({
                    angle: Math.random() * Math.PI * 2,
                    dist: Math.sqrt(Math.random()) * maxR,
                    depth: 0.4 + Math.random() * 0.95,
                    r,
                    alpha,
                    accent: isAccent
                });
            }
        }

        function resizeAboutCanvas() {
            aw = aboutCanvas.clientWidth || window.innerWidth;
            ah = aboutCanvas.clientHeight || window.innerHeight;
            aboutCanvas.width = Math.floor(aw * DPR);
            aboutCanvas.height = Math.floor(ah * DPR);
            actx.setTransform(DPR, 0, 0, DPR, 0, 0);
            initAboutStars();
            drawAboutStars();
        }

        function drawAboutStars() {
            if (!actx) return;
            actx.clearRect(0, 0, aw, ah);
            const cx = aw / 2;
            const cy = ah / 2;
            const sizeBoost = aboutPalette.isLight ? 0.18 : 0;
            for (let i = 0; i < aboutStars.length; i++) {
                const s = aboutStars[i];
                const a = s.angle + aboutCurrentAngle * s.depth;
                const x = cx + Math.cos(a) * s.dist;
                const y = cy + Math.sin(a) * s.dist;
                if (x < -4 || x > aw + 4 || y < -4 || y > ah + 4) continue;
                actx.globalAlpha = Math.min(0.95, s.alpha * aboutPalette.dustBoost);
                actx.fillStyle = s.accent ? aboutPalette.accent : aboutPalette.main;
                actx.beginPath();
                actx.arc(x, y, s.r + sizeBoost, 0, Math.PI * 2);
                actx.fill();
            }
            actx.globalAlpha = 1;
        }

        function tickAboutStars() {
            if (!isAboutVisible) {
                aboutRafId = null;
                return;
            }
            const targetAngle = aboutScrollProgress * Math.PI * 0.9;
            aboutCurrentAngle += (targetAngle - aboutCurrentAngle) * 0.08;
            drawAboutStars();
            if (Math.abs(targetAngle - aboutCurrentAngle) > 0.0005) {
                aboutRafId = requestAnimationFrame(tickAboutStars);
            } else {
                aboutRafId = null;
            }
        }

        window.wakeAboutStars = () => {
            if (isAboutVisible && !aboutRafId) {
                aboutRafId = requestAnimationFrame(tickAboutStars);
            }
        };

        window.addEventListener('theme-changed', () => {
            aboutPalette = getAboutPalette();
            drawAboutStars();
        });

        let aboutResizeTimer = null;
        window.addEventListener('resize', () => {
            clearTimeout(aboutResizeTimer);
            aboutResizeTimer = setTimeout(resizeAboutCanvas, 120);
        });

        if (typeof IntersectionObserver !== 'undefined') {
            new IntersectionObserver((entries) => {
                isAboutVisible = entries[0].isIntersecting;
                if (isAboutVisible) {
                    drawAboutStars();
                    window.wakeAboutStars();
                } else if (aboutRafId) {
                    cancelAnimationFrame(aboutRafId);
                    aboutRafId = null;
                }
            }, { threshold: 0.01 }).observe(document.getElementById('about') || aboutCanvas);
        }

        resizeAboutCanvas();
    }

    // --- 2. Unclipped Chapter-Style Scroll Reveal for #about (works on scroll down, stays crisp upward) ---
    const prefersReducedAbout = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!prefersReducedAbout && aboutParagraphs.length > 0) {
        const aboutParaTl = gsap.fromTo(
            aboutParagraphs,
            { y: 28, opacity: 0.28 },
            {
                y: 0,
                opacity: 1,
                duration: 0.78,
                stagger: 0.12,
                ease: 'expo.out',
                clearProps: 'transform,opacity',
                paused: true
            }
        );
        window.__observeCreativeReveal(document.getElementById('about-text'), aboutParaTl);

        const dossierBtns = document.querySelectorAll('.about-dossier-actions .dossier-btn');
        const dossierWrap = document.querySelector('.about-dossier-actions');
        if (dossierBtns.length > 0 && dossierWrap) {
            const dossierTl = gsap.fromTo(dossierBtns,
                { y: 16, scale: 0.94, opacity: 0.25 },
                { y: 0, scale: 1, opacity: 1, duration: 0.5, stagger: 0.06, ease: 'power3.out', clearProps: 'transform,opacity', paused: true }
            );
            window.__observeCreativeReveal(dossierWrap, dossierTl);
        }

        // Editorial reading-focus spotlight: highlight whichever paragraph is closest to reading band
        aboutParagraphs.forEach((p, idx) => {
            ScrollTrigger.create({
                trigger: p,
                start: 'top 66%',
                end: 'bottom 34%',
                onEnter: () => {
                    aboutParagraphs.forEach((el, j) => el.classList.toggle('is-focused', j === idx));
                },
                onEnterBack: () => {
                    aboutParagraphs.forEach((el, j) => el.classList.toggle('is-focused', j === idx));
                }
            });
            p.addEventListener('mouseenter', () => {
                aboutParagraphs.forEach((el, j) => el.classList.toggle('is-focused', j === idx));
            });
        });
    }

    // Track scroll progress smoothly for 2D starfield without pinning #about
    ScrollTrigger.create({
        trigger: '#about',
        start: 'top bottom',
        end: 'bottom top',
        scrub: 0.7,
        onUpdate: (self) => {
            aboutScrollProgress = self.progress;
            if (typeof window.wakeAboutStars === 'function') window.wakeAboutStars();
        }
    });

    // Portrait curtain clip-path reveal + subtle luxury parallax drift + specular pointer glow
    if (!prefersReducedAbout && portraitWrapper) {
        gsap.fromTo(
            portraitWrapper,
            { clipPath: 'inset(12% 0% 0% 0% round 18px)' },
            {
                clipPath: 'inset(0% 0% 0% 0% round 18px)',
                duration: 0.95,
                ease: 'power3.out',
                scrollTrigger: {
                    trigger: '.about-portrait-col',
                    start: 'top 82%',
                    toggleActions: 'play none none reverse'
                }
            }
        );

        gsap.fromTo(
            '.about-portrait-col',
            { y: -24 },
            {
                y: 24,
                ease: 'none',
                scrollTrigger: {
                    trigger: '#about',
                    start: 'top bottom',
                    end: 'bottom top',
                    scrub: 0.7
                }
            }
        );

        if (window.matchMedia('(pointer: fine)').matches) {
            let pRaf = 0;
            portraitWrapper.addEventListener('mousemove', (e) => {
                if (pRaf) return;
                const cx = e.clientX;
                const cy = e.clientY;
                pRaf = requestAnimationFrame(() => {
                    pRaf = 0;
                    const rect = portraitWrapper.getBoundingClientRect();
                    const px = ((cx - rect.left) / rect.width) * 100;
                    const py = ((cy - rect.top) / rect.height) * 100;
                    portraitWrapper.style.setProperty('--px', `${px.toFixed(1)}%`);
                    portraitWrapper.style.setProperty('--py', `${py.toFixed(1)}%`);
                    portraitWrapper.style.setProperty('--psheen', '1');
                });
            }, { passive: true });

            portraitWrapper.addEventListener('mouseleave', () => {
                portraitWrapper.style.setProperty('--psheen', '0');
            });
        }
    }

    // Refresh downstream triggers (#experience, #skills, #education, #certifications, #contact) after layout settle
    if (typeof ScrollTrigger !== 'undefined') {
        ScrollTrigger.sort();
        requestAnimationFrame(() => {
            ScrollTrigger.sort();
            ScrollTrigger.refresh(true);
        });
        if (document.fonts && document.fonts.ready) {
            document.fonts.ready.then(() => {
                ScrollTrigger.sort();
                ScrollTrigger.refresh(true);
            });
        }
    }

    // --- 2b. Portrait stays crisp by default; gentle grayscale-to-color scrub ---
    if (portrait) {
        gsap.to(portrait, {
            filter: "grayscale(0%) contrast(1.06)",
            ease: "none",
            scrollTrigger: {
                trigger: '#about',
                start: 'top 75%',
                end: 'bottom 55%',
                scrub: 0.7
            }
        });
    }

    // --- 3. Interactive Hover: Ripple + Parallax Lerp Tilt (desktop fine-pointer only) ---
    if (portrait && portraitWrapper && aboutDisplacement && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
        // Lerp targets
        let targetRotX = 0, targetRotY = 0;
        let currentRotX = 0, currentRotY = 0;
        let targetDisp = 0;
        let currentDisp = 0;
        let isHovering = false;
        let hoverRafId = null;

        function lerpTilt() {
            const ease = 0.08;

            currentRotX += (targetRotX - currentRotX) * ease;
            currentRotY += (targetRotY - currentRotY) * ease;
            currentDisp += (targetDisp - currentDisp) * 0.1;

            portrait.style.transform = `rotateX(${currentRotX.toFixed(2)}deg) rotateY(${currentRotY.toFixed(2)}deg)`;
            aboutDisplacement.setAttribute('scale', currentDisp.toFixed(2));

            if (isHovering || Math.abs(currentRotX) > 0.05 || Math.abs(currentRotY) > 0.05 || currentDisp > 0.15) {
                hoverRafId = requestAnimationFrame(lerpTilt);
            } else {
                portrait.style.transform = '';
                portrait.style.filter = '';
                aboutDisplacement.setAttribute('scale', '0');
                hoverRafId = null;
            }
        }

        let portraitRect = null;
        let tiltMoveRaf = 0;
        let tiltMx = 0, tiltMy = 0;

        portraitWrapper.addEventListener('mouseenter', () => {
            isHovering = true;
            portraitRect = portraitWrapper.getBoundingClientRect();
            targetDisp = 14;
            portrait.style.filter = 'url(#about-liquid) grayscale(0%)';
            cancelAnimationFrame(hoverRafId);
            lerpTilt();
        });

        portraitWrapper.addEventListener('mousemove', (e) => {
            tiltMx = e.clientX;
            tiltMy = e.clientY;
            if (tiltMoveRaf) return;
            tiltMoveRaf = requestAnimationFrame(() => {
                tiltMoveRaf = 0;
                const rect = portraitRect || (portraitRect = portraitWrapper.getBoundingClientRect());
                if (!rect.width || !rect.height) return;
                const cx = rect.left + rect.width / 2;
                const cy = rect.top + rect.height / 2;

                const nx = (tiltMx - cx) / (rect.width / 2);
                const ny = (tiltMy - cy) / (rect.height / 2);

                targetRotX = -ny * 5;
                targetRotY = nx * 5;
                targetDisp = 14 + Math.abs(nx * ny) * 5;
            });
        }, { passive: true });

        portraitWrapper.addEventListener('mouseleave', () => {
            isHovering = false;
            portraitRect = null;
            targetRotX = 0;
            targetRotY = 0;
            targetDisp = 0;
            cancelAnimationFrame(hoverRafId);
            lerpTilt();
        });
    }
}

/**
 * Dual-Layer Velocity-Stretched Neural Cursor Reticle + Focal Dot (60fps, sleeps when idle)
 */
const cursor = document.querySelector('.custom-cursor');
const cursorDot = document.getElementById('cursor-dot');
const supportsFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

if (cursor && supportsFinePointer) {
    let mouseX = window.innerWidth / 2;
    let mouseY = window.innerHeight / 2;
    let cursorX = mouseX, cursorY = mouseY;
    let dotX = mouseX, dotY = mouseY;
    let cursorRafId = null;

    function animateCursor() {
        const dx = mouseX - cursorX;
        const dy = mouseY - cursorY;
        cursorX += dx * 0.15;
        cursorY += dy * 0.15;
        dotX += (mouseX - dotX) * 0.45;
        dotY += (mouseY - dotY) * 0.45;

        const vel = Math.hypot(dx, dy);
        const isPill = cursor.classList.contains('cursor-view') || cursor.classList.contains('hovered');
        if (!isPill && vel > 1.2) {
            const stretch = Math.min(0.45, vel * 0.012);
            const angle = Math.atan2(dy, dx);
            cursor.style.transform = `translate3d(${cursorX.toFixed(1)}px, ${cursorY.toFixed(1)}px, 0) translate(-50%, -50%) rotate(${angle.toFixed(3)}rad) scaleX(${(1 + stretch).toFixed(3)}) scaleY(${(1 - stretch * 0.42).toFixed(3)})`;
        } else {
            cursor.style.transform = `translate3d(${cursorX.toFixed(1)}px, ${cursorY.toFixed(1)}px, 0) translate(-50%, -50%)`;
        }
        if (cursorDot) {
            cursorDot.style.transform = `translate3d(${dotX.toFixed(1)}px, ${dotY.toFixed(1)}px, 0) translate(-50%, -50%)`;
            cursorDot.style.opacity = cursor.classList.contains('cursor-view') ? '0' : '1';
        }

        if (Math.abs(dx) > 0.15 || Math.abs(dy) > 0.15 || Math.abs(mouseX - dotX) > 0.15 || Math.abs(mouseY - dotY) > 0.15) {
            cursorRafId = requestAnimationFrame(animateCursor);
        } else {
            cursorRafId = null;
        }
    }

    window.addEventListener('pointermove', (e) => {
        mouseX = e.clientX;
        mouseY = e.clientY;
        if (!cursorRafId) {
            cursorRafId = requestAnimationFrame(animateCursor);
        }
    }, { passive: true });
}

// Attach smart hover listeners to interactables (topbar & compact drawer icons use subtle scale-down)
const topbarControls = document.querySelectorAll('.editorial-topbar button, .editorial-topbar a, .pk-tts-btn, .pk-lang-pill, .pk-head-btn, .pk-mic-btn');
topbarControls.forEach(el => {
    el.addEventListener('mouseenter', () => {
        cursor?.classList.remove('hovered', 'cursor-view');
        cursor?.classList.add('is-subtle');
    });
    el.addEventListener('mouseleave', () => {
        cursor?.classList.remove('is-subtle');
    });
});

const interactables = document.querySelectorAll('a:not(.editorial-topbar a):not(.pk-drawer a), button:not(.editorial-topbar button):not(.pk-tts-btn):not(.pk-lang-pill):not(.pk-head-btn):not(.pk-mic-btn), .scroll-indicator');
interactables.forEach(el => {
    el.addEventListener('mouseenter', () => {
        cursor?.classList.remove('cursor-view', 'is-subtle');
        cursor?.classList.add('hovered');
    });
    el.addEventListener('mouseleave', () => {
        cursor?.classList.remove('hovered');
    });
});

// Contextual Custom Cursor Capsule Labels (VIEW ↗, POP, COPY, ASK PK)
const cursorLabelEl = document.querySelector('.custom-cursor .cursor-label');
const setCursorCapsule = (text) => {
    if (!cursor || !cursorLabelEl) return;
    cursorLabelEl.textContent = text;
    cursor.classList.remove('hovered', 'is-subtle');
    cursor.classList.add('cursor-view');
};
const clearCursorCapsule = () => {
    if (!cursor || !cursorLabelEl) return;
    cursor.classList.remove('cursor-view');
    cursorLabelEl.textContent = 'OPEN CASE';
};
const resetAllCursorStates = () => {
    if (!cursor) return;
    cursor.classList.remove('cursor-view', 'hovered', 'is-subtle');
    if (cursorLabelEl) cursorLabelEl.textContent = 'OPEN CASE';
};
window.__clearCursorCapsule = clearCursorCapsule;

if (supportsFinePointer) {
    let cursorScrollClearTimer = null;
    window.addEventListener('scroll', () => {
        clearCursorCapsule();
        clearTimeout(cursorScrollClearTimer);
        cursorScrollClearTimer = setTimeout(resetAllCursorStates, 90);
    }, { passive: true });
    window.addEventListener('blur', resetAllCursorStates);
    document.addEventListener('mouseleave', resetAllCursorStates);
}

document.querySelectorAll('.hero-cta--lux').forEach(el => {
    el.addEventListener('mouseenter', () => setCursorCapsule('EXPLORE'));
    el.addEventListener('mouseleave', clearCursorCapsule);
});
document.querySelectorAll('.project-image-wrapper').forEach(cover => {
    cover.addEventListener('mouseenter', () => setCursorCapsule('OPEN CASE'));
    cover.addEventListener('mouseleave', clearCursorCapsule);
});
document.querySelectorAll('.project-schematic, .cs-arch').forEach(el => {
    el.addEventListener('mouseenter', () => setCursorCapsule('INSPECT'));
    el.addEventListener('mouseleave', clearCursorCapsule);
});
document.querySelectorAll('.sql-run-btn, [data-open-sql]').forEach(el => {
    el.addEventListener('mouseenter', () => setCursorCapsule('RUN'));
    el.addEventListener('mouseleave', clearCursorCapsule);
});
document.querySelectorAll('#certifications .accordion-header').forEach(el => {
    el.addEventListener('mouseenter', () => setCursorCapsule('PREVIEW'));
    el.addEventListener('mouseleave', clearCursorCapsule);
});
document.querySelectorAll('.chapter-tick').forEach(el => {
    el.addEventListener('mouseenter', () => setCursorCapsule('JUMP'));
    el.addEventListener('mouseleave', clearCursorCapsule);
});
document.querySelectorAll('.copy-email-btn').forEach(btn => {
    btn.addEventListener('mouseenter', () => setCursorCapsule('COPY'));
    btn.addEventListener('mouseleave', clearCursorCapsule);
});
const pkTriggerCursor = document.getElementById('pk-trigger');
if (pkTriggerCursor) {
    pkTriggerCursor.addEventListener('mouseenter', () => setCursorCapsule('ASK PK'));
    pkTriggerCursor.addEventListener('mouseleave', clearCursorCapsule);
}
const physicsCursorZone = document.getElementById('physics-container');
if (physicsCursorZone) {
    physicsCursorZone.addEventListener('pointerover', (e) => {
        if (e.target.closest('.parent-bubble')) setCursorCapsule('POP');
        else clearCursorCapsule();
    }, { passive: true });
    physicsCursorZone.addEventListener('pointerout', (e) => {
        const toBubble = e.relatedTarget && e.relatedTarget.closest?.('.parent-bubble');
        if (!toBubble) clearCursorCapsule();
    }, { passive: true });
    physicsCursorZone.addEventListener('mouseleave', clearCursorCapsule);
}

/**
 * Matter.js Skills Engine (6 Parent Bubbles + Official AWS SVG + Shuffle/Reset + Off-Screen Pause)
 */
window.__initSkillsPhysics = function initSkillsPhysics() {
    const physicsContainer = document.getElementById('physics-container');
    if (!physicsContainer || typeof Matter === 'undefined' || physicsContainer.dataset.matterInit === '1') return;
    physicsContainer.dataset.matterInit = '1';
    const Engine = Matter.Engine,
        Runner = Matter.Runner,
        World = Matter.World,
        Bodies = Matter.Bodies,
        Body = Matter.Body,
        Mouse = Matter.Mouse,
        MouseConstraint = Matter.MouseConstraint;

    const engine = Engine.create();
    engine.world.gravity.y = 0;
    engine.world.gravity.x = 0;

    let width = physicsContainer.clientWidth || window.innerWidth;
    let height = physicsContainer.clientHeight || Math.max(460, window.innerHeight * 0.65);

    const wallOptions = { isStatic: true, restitution: 0.9, render: { visible: false } };
    let walls = [];

    function rebuildWalls(w, h) {
        if (walls.length > 0) {
            World.remove(engine.world, walls);
        }
        const t = 120;
        walls = [
            Bodies.rectangle(w / 2, -t / 2, w + t * 2, t, wallOptions),
            Bodies.rectangle(w / 2, h + t / 2, w + t * 2, t, wallOptions),
            Bodies.rectangle(-t / 2, h / 2, t, h + t * 2, wallOptions),
            Bodies.rectangle(w + t / 2, h / 2, t, h + t * 2, wallOptions)
        ];
        World.add(engine.world, walls);
    }
    rebuildWalls(width, height);

    // Exact official AWS inline SVG (currentColor letters + signature #FF9900 smile arrow)
    const AWS_SVG = `<svg viewBox="0 0 80 48" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <text x="40" y="24" text-anchor="middle" fill="currentColor" font-family="Arial, Helvetica, sans-serif" font-weight="800" font-size="22" letter-spacing="0.5">aws</text>
        <path d="M14 31.5 C29 41.5, 51 41.5, 65 32.5" fill="none" stroke="#FF9900" stroke-width="3.2" stroke-linecap="round"/>
        <path d="M58 29.8 L67.2 31.8 L63.5 39.5" fill="none" stroke="#FF9900" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`;

    const FALLBACK_SVGS = {
        chart: `<svg viewBox="0 0 24 24" fill="none" stroke="#CBA365" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19V9"/><path d="M10 19V5"/><path d="M16 19v-7"/><path d="M22 19V8"/></svg>`,
        brain: `<svg viewBox="0 0 24 24" fill="none" stroke="#D49A6A" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6" cy="12" r="2.2"/><circle cx="18" cy="7" r="2.2"/><circle cx="18" cy="17" r="2.2"/><path d="M8.1 11.2 15.9 7.8"/><path d="M8.1 12.8 15.9 16.2"/></svg>`,
        db: `<svg viewBox="0 0 24 24" fill="none" stroke="#B89B72" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v6c0 1.66 3.13 3 7 3s7-1.34 7-3V6"/><path d="M5 12v6c0 1.66 3.13 3 7 3s7-1.34 7-3v-6"/></svg>`,
        spark: `<svg viewBox="0 0 24 24" fill="none" stroke="#E0B973" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l2.2 6.2L20 11l-5.8 2.2L12 19.5l-2.2-6.3L4 11l5.8-1.8Z"/></svg>`
    };

    const POWERBI_SVG = `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <rect x="3" y="13" width="4" height="8" rx="1" fill="#C89200"/>
        <rect x="9.5" y="8" width="4.5" height="13" rx="1" fill="#E8B100"/>
        <rect x="16.5" y="3" width="4.5" height="18" rx="1" fill="#F2C811"/>
    </svg>`;

    const TABLEAU_SVG = `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <path d="M11.2 2v4.4h1.6V2h-1.6zm0 15.6V22h1.6v-4.4h-1.6zM2 11.2v1.6h4.4v-1.6H2zm15.6 0v1.6H22v-1.6h-4.4z" fill="#E97627"/>
        <path d="M11.2 8.2v3h-3v1.6h3v3h1.6v-3h3v-1.6h-3v-3h-1.6z" fill="#C85032"/>
        <path d="M5.2 4.5v2.4H2.8v1.3h2.4v2.4h1.3V8.2h2.4V6.9H6.5V4.5H5.2zm12.3 0v2.4h-2.4v1.3h2.4v2.4h1.3V8.2h2.4V6.9h-2.4V4.5h-1.3zM5.2 13.4v2.4H2.8v1.3h2.4v2.4h1.3v-2.4h2.4v-1.3H6.5v-2.4H5.2zm12.3 0v2.4h-2.4v1.3h2.4v2.4h1.3v-2.4h2.4v-1.3h-2.4v-2.4h-1.3z" fill="#5C8FB8"/>
    </svg>`;

    const EXCEL_SVG = `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <rect x="7" y="3" width="14" height="18" rx="2" fill="#185C37"/>
        <rect x="14" y="3" width="7" height="9" rx="1" fill="#33C481"/>
        <rect x="2" y="6" width="12" height="12" rx="2" fill="#217346"/>
        <path d="M5.5 9.2 8 12l-2.5 2.8h1.8L8.9 13l1.6 1.8h1.8L9.8 12l2.5-2.8h-1.8L8.9 11 7.3 9.2H5.5z" fill="#FFFFFF"/>
    </svg>`;

    const OPENAI_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="#E0B973" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M12 3.2a4.3 4.3 0 0 1 3.7 2.1 4.3 4.3 0 0 1 3.6 5.9 4.3 4.3 0 0 1-1.6 5.7 4.3 4.3 0 0 1-5.7 2.9 4.3 4.3 0 0 1-5.7-2.9 4.3 4.3 0 0 1-1.6-5.7 4.3 4.3 0 0 1 3.6-5.9A4.3 4.3 0 0 1 12 3.2Z"/>
        <polygon points="12,8.2 15.3,10.1 15.3,13.9 12,15.8 8.7,13.9 8.7,10.1"/>
    </svg>`;

    const STAR_SCHEMA_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="#CBA365" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <rect x="9" y="9" width="6" height="6" rx="1"/>
        <circle cx="12" cy="3.5" r="1.8"/><circle cx="12" cy="20.5" r="1.8"/>
        <circle cx="3.5" cy="12" r="1.8"/><circle cx="20.5" cy="12" r="1.8"/>
        <path d="M12 5.3V9M12 15v3.7M5.3 12H9M15 12h3.7"/>
    </svg>`;

    const SCIPY_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="#4B8BBE" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M3 18h18"/><path d="M4 17.5c3 0 4.5-11 8-11s5 11 8 11"/>
    </svg>`;

    const DEVICON = 'https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons';
    const SIMPLE = 'https://cdn.simpleicons.org';
    const skillLogos = {
        'Data Analytics & BI': { inline: POWERBI_SVG },
        'Python': { url: `${DEVICON}/python/python-original.svg`, fallback: 'brain' },
        'Machine Learning': { url: `${DEVICON}/scikitlearn/scikitlearn-original.svg`, fallback: 'brain' },
        'Databases & Data Modeling': { url: `${DEVICON}/postgresql/postgresql-original.svg`, fallback: 'db' },
        'Cloud & Data Engineering': { inline: AWS_SVG },
        'AI & LLM Technologies': { inline: OPENAI_SVG },

        'SQL': { url: `${DEVICON}/azuresqldatabase/azuresqldatabase-original.svg`, fallback: 'db' },
        'Power BI (DAX, Power Query)': { inline: POWERBI_SVG },
        'Tableau': { inline: TABLEAU_SVG },
        'Excel (Pivot Tables, XLOOKUP)': { inline: EXCEL_SVG },
        'KPI Reporting': { url: `${SIMPLE}/googleanalytics/E37400`, fallback: 'chart' },
        'Data Visualization': { url: `${DEVICON}/plotly/plotly-original.svg`, fallback: 'chart' },

        'Pandas': { url: `${DEVICON}/pandas/pandas-original.svg`, fallback: 'brain' },
        'NumPy': { url: `${DEVICON}/numpy/numpy-original.svg`, fallback: 'brain' },
        'Scikit-learn': { url: `${DEVICON}/scikitlearn/scikitlearn-original.svg`, fallback: 'brain' },
        'Plotly': { url: `${DEVICON}/plotly/plotly-original.svg`, fallback: 'chart' },
        'FastAPI': { url: `${DEVICON}/fastapi/fastapi-original.svg`, fallback: 'brain' },
        'Matplotlib': { url: `${DEVICON}/matplotlib/matplotlib-original.svg`, fallback: 'chart' },
        'Seaborn': { url: `${DEVICON}/python/python-original.svg`, fallback: 'chart' },
        'Streamlit': { url: `${DEVICON}/streamlit/streamlit-original.svg`, fallback: 'chart' },

        'Regression': { url: `${DEVICON}/scikitlearn/scikitlearn-original.svg`, fallback: 'brain' },
        'Decision Trees': { url: `${DEVICON}/scikitlearn/scikitlearn-original.svg`, fallback: 'brain' },
        'Clustering': { inline: SCIPY_SVG },
        'Predictive Modeling': { url: `${DEVICON}/tensorflow/tensorflow-original.svg`, fallback: 'brain' },
        'EDA': { url: `${DEVICON}/pandas/pandas-original.svg`, fallback: 'chart' },
        'Statistical Analysis': { inline: SCIPY_SVG },
        'Data Cleaning': { url: `${DEVICON}/numpy/numpy-original.svg`, fallback: 'brain' },

        'SQL Server': { url: `${DEVICON}/microsoftsqlserver/microsoftsqlserver-original.svg`, fallback: 'db' },
        'MySQL': { url: `${DEVICON}/mysql/mysql-original.svg`, fallback: 'db' },
        'PostgreSQL': { url: `${DEVICON}/postgresql/postgresql-original.svg`, fallback: 'db' },
        'Joins': { url: `${DEVICON}/sqlite/sqlite-original.svg`, fallback: 'db' },
        'CTEs': { url: `${DEVICON}/postgresql/postgresql-plain.svg`, fallback: 'db' },
        'Window Functions': { url: `${DEVICON}/mysql/mysql-original.svg`, fallback: 'db' },
        'Stored Procedures': { url: `${DEVICON}/microsoftsqlserver/microsoftsqlserver-plain.svg`, fallback: 'db' },
        'Star Schema': { inline: STAR_SCHEMA_SVG },
        'Dimensional Modeling': { url: `${SIMPLE}/snowflake/29B5E8`, fallback: 'db' },
        'ER Modeling': { url: `${DEVICON}/sqlalchemy/sqlalchemy-original.svg`, fallback: 'db' },
        'Normalization': { url: `${DEVICON}/sqlite/sqlite-plain.svg`, fallback: 'db' },

        'AWS (S3, Lambda, Glue, Athena, EC2)': { inline: AWS_SVG },
        'Databricks': { url: `${SIMPLE}/databricks/FF3621`, fallback: 'chart' },
        'ETL Pipelines': { url: `${SIMPLE}/apacheairflow/017CEE`, fallback: 'chart' },
        'Medallion Architecture (Bronze, Silver, Gold)': { url: `${SIMPLE}/apachespark/E25A1C`, fallback: 'db' },

        'LLMs': { inline: OPENAI_SVG },
        'Prompt Engineering': { url: `${SIMPLE}/anthropic/D4A27F`, fallback: 'spark' },
        'RAG': { url: `${SIMPLE}/langchain/1C3C3C`, fallback: 'spark' },
        'Agentic AI Workflows': { url: `${SIMPLE}/googlegemini/8E75B2`, fallback: 'spark' }
    };

    function createFallbackSVG(key) {
        const span = document.createElement('span');
        span.innerHTML = FALLBACK_SVGS[key] || FALLBACK_SVGS.spark;
        return span.firstElementChild;
    }

    function createLogoNode(label, isSmall) {
        const entry = skillLogos[label];
        if (entry && entry.inline) {
            const wrap = document.createElement('span');
            wrap.innerHTML = entry.inline;
            const svg = wrap.firstElementChild;
            if (isSmall) {
                svg.style.width = '16px';
                svg.style.height = '14px';
            }
            return svg;
        }

        if (!entry || !entry.url) {
            return createFallbackSVG('spark');
        }

        const img = document.createElement('img');
        img.className = isSmall ? 'skill-logo-sm' : 'skill-logo';
        img.src = entry.url;
        img.alt = '';
        img.loading = 'lazy';
        img.decoding = 'async';
        img.draggable = false;
        img.onerror = function () {
            const fb = createFallbackSVG(entry.fallback);
            if (isSmall) {
                fb.style.width = '14px';
                fb.style.height = '14px';
            }
            this.replaceWith(fb);
        };
        return img;
    }

    const skillCategories = [
        {
            name: 'Data Analytics & BI',
            subtitle: 'Reporting & Dashboards',
            summary: 'Executive KPI dashboards, relational querying, and decision-ready BI storytelling.',
            color: '#CBA365',
            items: ['SQL', 'Power BI (DAX, Power Query)', 'Tableau', 'Excel (Pivot Tables, XLOOKUP)', 'KPI Reporting', 'Data Visualization']
        },
        {
            name: 'Python',
            subtitle: 'Libraries & Frameworks',
            summary: 'Production data manipulation, interactive charts, APIs, and rapid analytics apps.',
            color: '#4B8BBE',
            items: ['Pandas', 'NumPy', 'Scikit-learn', 'Plotly', 'FastAPI', 'Matplotlib', 'Seaborn', 'Streamlit']
        },
        {
            name: 'Machine Learning',
            subtitle: 'Algorithms & Core',
            summary: 'Supervised and unsupervised modeling, feature engineering, and statistical validation.',
            color: '#D49A6A',
            items: ['Regression', 'Decision Trees', 'Clustering', 'Predictive Modeling', 'EDA', 'Statistical Analysis', 'Data Cleaning']
        },
        {
            name: 'Databases & Data Modeling',
            subtitle: 'SQL & Warehousing',
            summary: 'Dimensional modeling, star schemas, query optimization, and analytical SQL scripting.',
            color: '#B89B72',
            items: ['SQL Server', 'MySQL', 'PostgreSQL', 'Joins', 'CTEs', 'Window Functions', 'Stored Procedures', 'Star Schema', 'Dimensional Modeling', 'ER Modeling', 'Normalization']
        },
        {
            name: 'Cloud & Data Engineering',
            subtitle: 'AWS & Lakehouse',
            summary: 'Serverless cloud ingestion, Bronze-Silver-Gold lakehouse pipelines, and orchestration.',
            color: '#FF9900',
            items: ['AWS (S3, Lambda, Glue, Athena, EC2)', 'Databricks', 'ETL Pipelines', 'Medallion Architecture (Bronze, Silver, Gold)']
        },
        {
            name: 'AI & LLM Technologies',
            subtitle: 'Agents & RAG',
            summary: 'Retrieval-augmented generation, structured prompting, and low-latency agent workflows.',
            color: '#E0B973',
            items: ['LLMs', 'Prompt Engineering', 'RAG', 'Agentic AI Workflows']
        }
    ];

    const categories = {};
    const categoryMeta = {};
    skillCategories.forEach(c => {
        categories[c.name] = c.items;
        categoryMeta[c.name] = c;
    });

    const domBodies = [];
    let isSplitting = false;
    let splitTimer1 = null;
    let splitTimer2 = null;
    let highlightedCategory = skillCategories[0].name;

    function highlightParentBubble(catName, nudge = false) {
        highlightedCategory = catName;
        domBodies.forEach(b => {
            if (!b.isParent) return;
            const match = b.text === catName;
            b.el.classList.toggle('is-highlighted', match);
            if (match && nudge) {
                Body.applyForce(b.body, b.body.position, {
                    x: (Math.random() - 0.5) * 0.015,
                    y: -0.016
                });
            }
        });
    }

    // Persistent Split-Panel Skills Explorer
    const inspectorTabs = document.getElementById('skill-inspector-tabs');
    const inspectorBody = document.getElementById('skill-inspector-body');
    const inspectorDot = document.getElementById('skill-inspector-dot');
    const inspectorTitle = document.getElementById('skill-inspector-title');
    const inspectorSummary = document.getElementById('skill-inspector-summary');
    const inspectorCount = document.getElementById('skill-inspector-count');
    const inspectorList = document.getElementById('skill-inspector-list');

    function renderSkillInspector(catName, fromTab = false) {
        const cat = categoryMeta[catName];
        if (!cat || !inspectorList || !inspectorTitle || !inspectorCount || !inspectorDot) return;

        const applyContent = () => {
            inspectorDot.style.backgroundColor = cat.color;
            inspectorTitle.textContent = `${cat.name} — ${cat.subtitle}`;
            if (inspectorSummary) inspectorSummary.textContent = cat.summary;
            inspectorCount.textContent = `${String(cat.items.length).padStart(2, '0')} SKILLS`;

            inspectorList.innerHTML = '';
            cat.items.forEach(item => {
                const pill = document.createElement('span');
                pill.className = 'tech-pill';
                pill.appendChild(createLogoNode(item, true));
                const txt = document.createElement('span');
                txt.textContent = item;
                pill.appendChild(txt);
                inspectorList.appendChild(pill);
            });
            if (inspectorBody) inspectorBody.classList.remove('is-fading');
        };

        if (inspectorBody && fromTab) {
            inspectorBody.classList.add('is-fading');
            setTimeout(applyContent, 110);
        } else {
            applyContent();
        }

        if (inspectorTabs) {
            inspectorTabs.querySelectorAll('.skill-tab-btn').forEach(btn => {
                btn.classList.toggle('active', btn.dataset.cat === catName);
            });
        }

        const skillsSec = document.getElementById('skills');
        if (skillsSec && cat.color) {
            skillsSec.style.setProperty('--skills-glow-color', cat.color);
        }

        highlightParentBubble(catName, fromTab);
    }

    if (inspectorTabs) {
        skillCategories.forEach(cat => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'skill-tab-btn';
            btn.dataset.cat = cat.name;
            btn.style.setProperty('--tab-color', cat.color);
            btn.setAttribute('role', 'tab');

            const dot = document.createElement('span');
            dot.className = 'bubble-dot';
            dot.style.backgroundColor = cat.color;

            const label = document.createElement('span');
            label.textContent = cat.name;

            btn.appendChild(dot);
            btn.appendChild(label);
            btn.addEventListener('click', () => renderSkillInspector(cat.name, true));
            inspectorTabs.appendChild(btn);
        });
        renderSkillInspector(skillCategories[0].name, false);
    }

    // Expose hook for Voice Flow command capsule to activate any category tab
    window.triggerSkillCategory = (catName) => {
        if (categoryMeta[catName]) {
            renderSkillInspector(catName, true);
        }
    };

    function clampPosition(x, y, radius) {
        const pad = radius + 6;
        return {
            x: Math.max(pad, Math.min(Math.max(pad, width - pad), x)),
            y: Math.max(pad, Math.min(Math.max(pad, height - pad), y))
        };
    }

    function createBubble(text, x, y, baseRadius, isParent, colorOverride) {
        const isNarrow = width < 640;
        const scaleFactor = isNarrow ? Math.max(0.56, width / 760) : Math.max(0.68, Math.min(1, width / 860));
        const radius = Math.round(baseRadius * scaleFactor);
        const meta = categoryMeta[text];
        const bubbleColor = colorOverride || (meta && meta.color) || '#CBA365';
        const clamped = clampPosition(x, y, radius);

        const el = document.createElement('div');
        el.className = isParent ? 'matter-bubble parent-bubble' : 'matter-bubble child-bubble';
        el.title = isParent ? `${text} (${meta?.subtitle || ''}) — Click to burst` : text;
        if (isParent && text === highlightedCategory) {
            el.classList.add('is-highlighted');
        }
        el.style.setProperty('--bubble-color', bubbleColor);
        el.style.width = `${radius * 2}px`;
        el.style.height = `${radius * 2}px`;

        const inner = document.createElement('div');
        inner.className = 'bubble-inner';

        const logoWrap = document.createElement('span');
        logoWrap.className = 'bubble-logo-wrap';
        logoWrap.appendChild(createLogoNode(text, false));
        inner.appendChild(logoWrap);

        const lbl = document.createElement('span');
        lbl.textContent = isParent ? text : text.split('(')[0].trim();
        inner.appendChild(lbl);

        if (scaleFactor < 1) {
            el.style.fontSize = `${isParent ? 0.8 * scaleFactor : 0.64 * scaleFactor}rem`;
        }

        el.appendChild(inner);
        physicsContainer.appendChild(el);

        const body = Bodies.circle(clamped.x, clamped.y, radius, {
            restitution: 0.92,
            frictionAir: 0.016,
            friction: 0.01,
            density: 0.005
        });

        Body.setVelocity(body, {
            x: (Math.random() - 0.5) * 4.2,
            y: (Math.random() - 0.5) * 4.2
        });

        World.add(engine.world, body);

        const bubbleObj = { body, el, inner, text, isParent, baseRadius, radius, bubbleColor };
        domBodies.push(bubbleObj);

        if (isParent) {
            let downX = 0;
            let downY = 0;
            el.addEventListener('pointerdown', (e) => {
                downX = e.clientX;
                downY = e.clientY;
            });
            el.addEventListener('pointerup', (e) => {
                const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
                renderSkillInspector(bubbleObj.text, false);
                if (dist < 7) {
                    splitParent(bubbleObj);
                }
            });
        }

        return bubbleObj;
    }

    function splitParent(parentObj) {
        if (!parentObj.body || !parentObj.isParent || isSplitting) return;
        window.__clearCursorCapsule?.();
        if (typeof window.__cinemaSkillsBoost === 'function') window.__cinemaSkillsBoost();
        if (window.__pkSound) window.__pkSound.chime();
        isSplitting = true;
        clearTimeout(splitTimer1);
        clearTimeout(splitTimer2);

        const originX = parentObj.body.position.x;
        const originY = parentObj.body.position.y;

        if (parentObj.el.parentNode === physicsContainer) {
            physicsContainer.removeChild(parentObj.el);
        }
        World.remove(engine.world, parentObj.body);

        const index = domBodies.indexOf(parentObj);
        if (index > -1) domBodies.splice(index, 1);

        // Gently push neighboring bubbles away from burst origin
        const otherParents = domBodies.filter(b => b.isParent);
        otherParents.forEach(p => {
            p.el.style.transition = 'opacity 0.45s ease';
            p.el.style.opacity = '0.28';
            p.body.isSensor = true;
            const dx = p.body.position.x - originX;
            const dy = p.body.position.y - originY;
            const d = Math.hypot(dx, dy) || 1;
            Body.applyForce(p.body, p.body.position, {
                x: (dx / d) * 0.035,
                y: (dy / d) * 0.035
            });
        });

        const childrenText = categories[parentObj.text] || [];
        const childrenObjs = [];

        childrenText.forEach((childText, i) => {
            const angle = (Math.PI * 2 / childrenText.length) * i;
            const dist = parentObj.radius * 0.48;
            const cx = originX + Math.cos(angle) * dist;
            const cy = originY + Math.sin(angle) * dist;

            const shortLabel = childText.split('(')[0].trim();
            const childBaseRadius = Math.min(56, Math.max(36, shortLabel.length * 1.9 + 24));
            const childObj = createBubble(childText, cx, cy, childBaseRadius, false, parentObj.bubbleColor);
            childrenObjs.push(childObj);

            Body.applyForce(childObj.body, childObj.body.position, {
                x: Math.cos(angle) * 0.042,
                y: Math.sin(angle) * 0.042
            });
        });

        splitTimer1 = setTimeout(() => {
            childrenObjs.forEach(child => {
                if (!child.el) return;
                child.inner.style.transition = 'transform 0.5s cubic-bezier(0.19, 1, 0.22, 1), opacity 0.5s ease';
                child.inner.style.transform = 'scale(1.35)';
                child.inner.style.opacity = '0';
                World.remove(engine.world, child.body);
            });

            splitTimer2 = setTimeout(() => {
                otherParents.forEach(p => {
                    p.el.style.opacity = '1';
                    p.body.isSensor = false;
                });

                childrenObjs.forEach(child => {
                    if (child.el && child.el.parentNode === physicsContainer) {
                        physicsContainer.removeChild(child.el);
                    }
                    const cIdx = domBodies.indexOf(child);
                    if (cIdx > -1) domBodies.splice(cIdx, 1);
                });

                createBubble(parentObj.text, originX, originY, parentObj.baseRadius, true, parentObj.bubbleColor);
                isSplitting = false;
            }, 500);
        }, 3800);
    }

    function spawnAllParents() {
        clearTimeout(splitTimer1);
        clearTimeout(splitTimer2);
        isSplitting = false;
        while (domBodies.length > 0) {
            const b = domBodies.pop();
            if (b.el && b.el.parentNode === physicsContainer) {
                physicsContainer.removeChild(b.el);
            }
            World.remove(engine.world, b.body);
        }

        const parentKeys = Object.keys(categories);
        parentKeys.forEach((key, i) => {
            const baseRadius = Math.min(76, Math.max(58, key.length * 1.65 + 38));
            const angle = (Math.PI * 2 / parentKeys.length) * i - Math.PI / 2;
            const px = width / 2 + Math.cos(angle) * Math.min(200, width * 0.28);
            const py = height / 2 + Math.sin(angle) * Math.min(115, height * 0.24);
            createBubble(key, px, py, baseRadius, true, categoryMeta[key].color);
        });
    }
    spawnAllParents();

    // Shuffle & Reset toolbar controls
    const shuffleBtn = document.getElementById('skills-shuffle-btn');
    const resetBtn = document.getElementById('skills-reset-btn');
    if (shuffleBtn) {
        shuffleBtn.addEventListener('click', () => {
            domBodies.forEach(b => {
                Body.setVelocity(b.body, {
                    x: (Math.random() - 0.5) * 14,
                    y: (Math.random() - 0.5) * 14
                });
                Body.setAngularVelocity(b.body, (Math.random() - 0.5) * 0.08);
            });
        });
    }
    if (resetBtn) {
        resetBtn.addEventListener('click', () => {
            spawnAllParents();
            renderSkillInspector(skillCategories[0].name, false);
        });
    }

    // Enable smooth mouse drag on desktop fine-pointer without hijacking mobile touch scroll
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
        const mouse = Mouse.create(physicsContainer);
        mouse.element.removeEventListener('mousewheel', mouse.mousewheel);
        mouse.element.removeEventListener('DOMMouseScroll', mouse.mousewheel);
        const mouseConstraint = MouseConstraint.create(engine, {
            mouse,
            constraint: { stiffness: 0.18, render: { visible: false } }
        });
        World.add(engine.world, mouseConstraint);
    }

    // Responsive wall & bounds sync via ResizeObserver
    let skillsResizeTimer = null;
    const handleSkillsResize = () => {
        if (!physicsContainer) return;
        width = physicsContainer.clientWidth || window.innerWidth;
        height = physicsContainer.clientHeight || Math.max(460, window.innerHeight * 0.65);
        rebuildWalls(width, height);
        domBodies.forEach(b => {
            const c = clampPosition(b.body.position.x, b.body.position.y, b.radius);
            Body.setPosition(b.body, c);
        });
    };

    if (typeof ResizeObserver !== 'undefined') {
        new ResizeObserver(() => {
            clearTimeout(skillsResizeTimer);
            skillsResizeTimer = setTimeout(handleSkillsResize, 80);
        }).observe(physicsContainer);
    } else {
        window.addEventListener('resize', () => {
            clearTimeout(skillsResizeTimer);
            skillsResizeTimer = setTimeout(handleSkillsResize, 120);
        });
    }

    // Pause physics Runner + DOM sync when #skills is off-screen or tab is hidden
    const runner = Runner.create();
    let isSkillsVisible = false;
    let skillsRafId = null;

    function updateDOM() {
        if (!isSkillsVisible || document.hidden) {
            skillsRafId = null;
            return;
        }
        for (let i = 0; i < domBodies.length; i++) {
            const b = domBodies[i];
            const pad = b.radius + 2;
            if (
                b.body.position.x < pad || b.body.position.x > width - pad ||
                b.body.position.y < pad || b.body.position.y > height - pad
            ) {
                const c = clampPosition(b.body.position.x, b.body.position.y, b.radius);
                Body.setPosition(b.body, c);
            }
            b.el.style.transform = `translate3d(${(b.body.position.x - b.radius).toFixed(1)}px, ${(b.body.position.y - b.radius).toFixed(1)}px, 0) rotate(${b.body.angle.toFixed(3)}rad)`;
        }
        skillsRafId = requestAnimationFrame(updateDOM);
    }

    const syncSkillsRunner = () => {
        if (isSkillsVisible && !document.hidden) {
            Runner.run(runner, engine);
            if (!skillsRafId) updateDOM();
        } else {
            Runner.stop(runner);
            if (skillsRafId) {
                cancelAnimationFrame(skillsRafId);
                skillsRafId = null;
            }
        }
    };

    const skillsSectionEl = document.getElementById('skills') || physicsContainer;
    if (typeof IntersectionObserver !== 'undefined') {
        new IntersectionObserver((entries) => {
            isSkillsVisible = entries[0].isIntersecting;
            syncSkillsRunner();
        }, { threshold: 0.01 }).observe(skillsSectionEl);
    } else {
        isSkillsVisible = true;
        syncSkillsRunner();
    }
    document.addEventListener('visibilitychange', syncSkillsRunner);

    setInterval(() => {
        if (!isSkillsVisible || document.hidden) return;
        for (let i = 0; i < domBodies.length; i++) {
            const b = domBodies[i];
            if (b.body.speed < 0.45) {
                Body.applyForce(b.body, b.body.position, {
                    x: (Math.random() - 0.5) * 0.004,
                    y: (Math.random() - 0.5) * 0.004
                });
            }
        }
    }, 1100);
};
if (typeof Matter !== 'undefined') window.__initSkillsPhysics();

/**
 * Minimalist Accordion & Framed Floating Certificate Preview (60fps spring follower, never killed)
 */
const accordions = document.querySelectorAll('.accordion-item');
const certCard = document.getElementById('cert-hover-card');
const certImg = document.getElementById('cert-hover-image');
const certIssuerEl = document.getElementById('cert-hover-issuer');
const certTitleCaptionEl = document.getElementById('cert-hover-title');
const certTitles = document.querySelectorAll('.cert-title');

if (certCard && certImg && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    const certSection = document.getElementById('certifications');
    let cx = 0, cy = 0, tx = 0, ty = 0, crot = 0, lastX = 0;
    let certActive = false, certRaf = null;
    const CARD_W = 368, CARD_H = 290, MARGIN = 22;

    const computeCertTarget = (clientX, clientY) => {
        let px = clientX + 26;
        if (px + CARD_W + MARGIN > window.innerWidth) px = clientX - CARD_W - 26;
        px = Math.max(MARGIN, Math.min(window.innerWidth - CARD_W - MARGIN, px));
        let py = clientY - CARD_H * 0.5;
        py = Math.max(MARGIN + 56, Math.min(window.innerHeight - CARD_H - MARGIN, py));
        return { x: px, y: py };
    };

    const tickCert = () => {
        const dx = tx - cx, dy = ty - cy;
        cx += dx * 0.16;
        cy += dy * 0.16;
        crot += (0 - crot) * 0.12;
        const rY = Math.max(-10, Math.min(10, dx * 0.08 + crot * 1.4));
        const rX = Math.max(-8, Math.min(8, -dy * 0.06));
        certCard.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0) perspective(900px) rotateX(${rX.toFixed(2)}deg) rotateY(${rY.toFixed(2)}deg) rotate(${(crot * 0.5).toFixed(2)}deg)`;
        if (certActive || Math.abs(dx) > 0.3 || Math.abs(dy) > 0.3 || Math.abs(crot) > 0.05) {
            certRaf = requestAnimationFrame(tickCert);
        } else {
            certRaf = null;
        }
    };

    const startCertLoop = () => {
        if (!certRaf) certRaf = requestAnimationFrame(tickCert);
    };

    const hideCertPreview = () => {
        certActive = false;
        certCard.classList.remove('is-visible');
    };

    if (certSection) {
        certSection.addEventListener('pointermove', (e) => {
            const p = computeCertTarget(e.clientX, e.clientY);
            const vx = e.clientX - lastX;
            lastX = e.clientX;
            tx = p.x;
            ty = p.y;
            if (certActive) {
                crot = Math.max(-4.5, Math.min(4.5, vx * 0.18));
                startCertLoop();
            }
        }, { passive: true });
        certSection.addEventListener('mouseleave', hideCertPreview);

        if (typeof IntersectionObserver !== 'undefined') {
            new IntersectionObserver((entries) => {
                if (!entries[0].isIntersecting) hideCertPreview();
            }, { threshold: 0.01 }).observe(certSection);
        }
    }

    window.addEventListener('blur', hideCertPreview);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') hideCertPreview(); });

    certTitles.forEach(title => {
        const hoverTarget = title.closest('.accordion-header') || title;
        const issuerPill = hoverTarget.querySelector('.cert-issuer-pill');

        hoverTarget.addEventListener('pointerenter', (e) => {
            const imgSrc = title.getAttribute('data-img');
            if (!imgSrc) return;
            const p = computeCertTarget(e.clientX, e.clientY);
            if (!certActive) {
                cx = p.x;
                cy = p.y;
                crot = 0;
                certCard.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0) rotate(0deg)`;
            }
            tx = p.x;
            ty = p.y;
            lastX = e.clientX;

            if (certImg.getAttribute('src') !== imgSrc) {
                certImg.style.opacity = '0.35';
                certImg.onload = () => { certImg.style.opacity = '1'; };
                certImg.src = imgSrc;
                if (certImg.complete) certImg.style.opacity = '1';
            }
            if (certIssuerEl) certIssuerEl.textContent = issuerPill ? issuerPill.textContent.trim() : 'Certification';
            if (certTitleCaptionEl) certTitleCaptionEl.textContent = title.textContent.trim();

            certActive = true;
            certCard.classList.add('is-visible');
            startCertLoop();
        });

        hoverTarget.addEventListener('pointerleave', hideCertPreview);
        hoverTarget.addEventListener('click', hideCertPreview);
    });
}

accordions.forEach(item => {
    const header = item.querySelector('.accordion-header');
    const content = item.querySelector('.accordion-content');
    const details = item.querySelector('.accordion-details');
    const titleEl = item.querySelector('.cert-title');
    if (!header || !content || !details) return;

    // Wrap existing copy & attach inline archival preview thumbnail lazily
    if (!details.querySelector('.cert-detail-copy')) {
        const copyWrap = document.createElement('div');
        copyWrap.className = 'cert-detail-copy';
        while (details.firstChild) copyWrap.appendChild(details.firstChild);
        details.appendChild(copyWrap);

        const imgSrc = titleEl?.getAttribute('data-img');
        if (imgSrc) {
            const thumbBox = document.createElement('div');
            thumbBox.className = 'cert-inline-preview';
            const thumbImg = document.createElement('img');
            thumbImg.src = imgSrc;
            thumbImg.alt = `${titleEl.textContent.trim()} certificate preview`;
            thumbImg.loading = 'lazy';
            thumbBox.appendChild(thumbImg);
            details.appendChild(thumbBox);
        }
    }

    const toggleItem = () => {
        const isActive = item.classList.contains('active');

        accordions.forEach(acc => {
            acc.classList.remove('active');
            const accHeader = acc.querySelector('.accordion-header');
            const accContent = acc.querySelector('.accordion-content');
            if (accHeader) accHeader.setAttribute('aria-expanded', 'false');
            if (accContent) accContent.style.height = '0px';
        });

        if (!isActive) {
            item.classList.add('active');
            header.setAttribute('aria-expanded', 'true');
            content.style.height = `${details.offsetHeight}px`;
        }
    };

    header.addEventListener('click', toggleItem);
    header.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            toggleItem();
        }
    });
});

/* ============================================================
   THREE.JS TACTILE GLOBE WITH CSS2D
   ============================================================ */
/* ============================================================
   THREE.JS PARTICLE DATA-MATRIX GLOBE
   ============================================================ */
window.__initGlobe = function initGlobe() {
    const canvas = document.getElementById('globe-canvas');
    if (!canvas || typeof THREE === 'undefined' || canvas.dataset.globeInit === '1') return;
    canvas.dataset.globeInit = '1';

    const wrapper = canvas.parentElement;

    // Dynamic theme colors (crisp contrast on both Obsidian Dark & Alabaster Light)
    const PLEXUS_DARK = 0xCBA365;  // Brushed Brass
    const PLEXUS_LIGHT = 0x8F4322; // Deep Terracotta Copper

    let isInitialLight = document.documentElement.getAttribute('data-theme') === 'light';
    let PLEXUS_COLOR = isInitialLight ? PLEXUS_LIGHT : PLEXUS_DARK;

    // --- Scene / Camera / Renderers ---
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    camera.position.z = 2.0;

    const isMobileGlobe = window.innerWidth < 768;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(1);
    renderer.setClearColor(0x000000, 0);

    function resize() {
        const w = wrapper.clientWidth || 420;
        const maxS = window.innerWidth <= 768 ? 300 : 440;
        const s = Math.max(240, Math.min(w, maxS));
        renderer.setSize(s, s, false);
        camera.aspect = 1;
        camera.updateProjectionMatrix();
    }
    resize();
    window.addEventListener('resize', resize);

    // --- Hierarchy ---
    const tiltGroup = new THREE.Group();
    const spinGroup = new THREE.Group();
    tiltGroup.add(spinGroup);
    scene.add(tiltGroup);

    // --- Part 1: Neural Plexus Geometry ---
    const RADIUS = 1;
    const particleCount = isMobileGlobe ? 125 : 185;

    const basePositions = [];
    const currentPositions = [];

    const pointsGeo = new THREE.BufferGeometry();
    const pointsPosArray = new Float32Array(particleCount * 3);

    // Uniformly distribute points on the sphere using Golden Spiral
    const phiDelta = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < particleCount; i++) {
        const y = 1 - (i / (particleCount - 1)) * 2;
        const radiusAtY = Math.sqrt(1 - y * y);
        const theta = phiDelta * i;

        const vx = Math.cos(theta) * radiusAtY * RADIUS;
        const vy = y * RADIUS;
        const vz = Math.sin(theta) * radiusAtY * RADIUS;

        const vec = new THREE.Vector3(vx, vy, vz);
        basePositions.push(vec.clone());
        currentPositions.push(vec.clone());

        pointsPosArray[i * 3] = vx;
        pointsPosArray[i * 3 + 1] = vy;
        pointsPosArray[i * 3 + 2] = vz;
    }
    pointsGeo.setAttribute('position', new THREE.BufferAttribute(pointsPosArray, 3));

    const pointsMat = new THREE.PointsMaterial({
        color: PLEXUS_COLOR,
        size: isInitialLight ? 0.044 : 0.036,
        transparent: true,
        opacity: isInitialLight ? 0.96 : 0.9,
        depthWrite: false
    });

    // Circular particles
    pointsMat.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace(
            `gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,
            `
            if (length(gl_PointCoord - vec2(0.5)) > 0.5) discard;
            gl_FragColor = vec4( outgoingLight, diffuseColor.a );
            `
        );
    };

    const particleSphere = new THREE.Points(pointsGeo, pointsMat);
    spinGroup.add(particleSphere);

    // Dynamic Line Segments Cache
    const maxLines = (particleCount * (particleCount - 1)) / 2;
    const linesPosArray = new Float32Array(maxLines * 6);

    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.BufferAttribute(linesPosArray, 3));

    const lineMat = new THREE.LineBasicMaterial({
        color: PLEXUS_COLOR,
        transparent: true,
        opacity: isInitialLight ? 0.48 : 0.28,
        depthWrite: false
    });

    const linesMesh = new THREE.LineSegments(lineGeo, lineMat);
    spinGroup.add(linesMesh);

    function applyGlobeTheme() {
        const isLight = document.documentElement.getAttribute('data-theme') === 'light';
        const updatedColor = isLight ? PLEXUS_LIGHT : PLEXUS_DARK;
        pointsMat.color.setHex(updatedColor);
        pointsMat.size = isLight ? 0.044 : 0.036;
        pointsMat.opacity = isLight ? 0.96 : 0.9;
        lineMat.color.setHex(updatedColor);
        lineMat.opacity = isLight ? 0.48 : 0.28;
    }

    window.addEventListener('theme-changed', applyGlobeTheme);

    // --- Part 3: Magnetic Interaction ---
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2(-999, -999);

    // Invisible hit sphere for raycasting against the surface
    const hitGeo = new THREE.SphereGeometry(RADIUS, 16, 16);
    const hitMat = new THREE.MeshBasicMaterial({ visible: false, side: THREE.DoubleSide });
    const hitMesh = new THREE.Mesh(hitGeo, hitMat);
    spinGroup.add(hitMesh);

    let globeMouseX = 0, globeMouseY = 0;
    let targetTiltX = 0, targetTiltY = 0;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let isGlobeVisible = false;
    let globeRafId = null;
    let globeRect = null;
    let globeRectDirty = true;
    let lastGlobeFrame = 0;

    const getGlobeRect = () => {
        if (globeRectDirty || !globeRect) {
            globeRect = renderer.domElement.getBoundingClientRect();
            globeRectDirty = false;
        }
        return globeRect;
    };
    window.addEventListener('resize', () => { globeRectDirty = true; }, { passive: true });
    window.addEventListener('scroll', () => { if (isGlobeVisible) globeRectDirty = true; }, { passive: true });

    window.addEventListener('mousemove', (e) => {
        if (!isGlobeVisible || prefersReducedMotion) return;
        const rect = getGlobeRect();
        if (rect.width === 0 || rect.height === 0) return;
        // NDC relative to canvas
        mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

        globeMouseX = (e.clientX / window.innerWidth - 0.5) * 2;
        globeMouseY = (e.clientY / window.innerHeight - 0.5) * 2;
    }, { passive: true });

    window.addEventListener('mouseleave', () => {
        mouse.x = -999;
        mouse.y = -999;
    });

    // --- Render Loop (paused when #contact is off-screen, zero per-frame allocations) ---
    const clock = new THREE.Clock();
    const invMatrix = new THREE.Matrix4();
    const target3DPos = new THREE.Vector3();
    const targetVec = new THREE.Vector3();

    function animateGlobe() {
        if (!isGlobeVisible || document.hidden) {
            globeRafId = null;
            return;
        }
        if (!prefersReducedMotion) {
            globeRafId = requestAnimationFrame(animateGlobe);
        } else {
            globeRafId = null;
        }
        const now = performance.now();
        if (window.innerWidth < 768 && (now - lastGlobeFrame) < 32) return;
        lastGlobeFrame = now;
        const t = clock.getElapsedTime();

        // Very slow, continuous auto-rotation
        spinGroup.rotation.y = t * 0.08;

        // Raycast against the invisible hit sphere to find magnetic target
        raycaster.setFromCamera(mouse, camera);
        const intersects = raycaster.intersectObject(hitMesh);

        const hasHit = intersects.length > 0;
        if (hasHit) {
            target3DPos.copy(intersects[0].point);
            invMatrix.copy(spinGroup.matrixWorld).invert();
            target3DPos.applyMatrix4(invMatrix);
        }

        // Compute Plexus Gravity and Distances
        const ptsPos = pointsGeo.attributes.position.array;
        const linesPos = lineGeo.attributes.position.array;
        let lineVertexIndex = 0;

        for (let i = 0; i < particleCount; i++) {
            const basePos = basePositions[i];
            const currentPos = currentPositions[i];

            targetVec.copy(basePos);

            // Apply Magnetic Gravity Distortion
            if (hasHit) {
                const distToMouse = basePos.distanceTo(target3DPos);
                if (distToMouse < 0.7) {
                    const pullFactor = (0.7 - distToMouse) * 0.5;
                    targetVec.lerp(target3DPos, pullFactor);
                }
            }

            // Lerp current position smoothly towards the target position
            currentPos.lerp(targetVec, 0.1);

            ptsPos[i * 3] = currentPos.x;
            ptsPos[i * 3 + 1] = currentPos.y;
            ptsPos[i * 3 + 2] = currentPos.z;

            // Optimized Distance Check for thin Lines
            for (let j = i + 1; j < particleCount; j++) {
                const p2 = currentPositions[j];
                const dx = currentPos.x - p2.x;
                const dy = currentPos.y - p2.y;
                const dz = currentPos.z - p2.z;
                const distSq = dx * dx + dy * dy + dz * dz;

                if (distSq < (isMobileGlobe ? 0.18 : 0.12)) {
                    linesPos[lineVertexIndex++] = currentPos.x;
                    linesPos[lineVertexIndex++] = currentPos.y;
                    linesPos[lineVertexIndex++] = currentPos.z;

                    linesPos[lineVertexIndex++] = p2.x;
                    linesPos[lineVertexIndex++] = p2.y;
                    linesPos[lineVertexIndex++] = p2.z;
                }
            }
        }

        pointsGeo.attributes.position.needsUpdate = true;
        lineGeo.setDrawRange(0, lineVertexIndex / 3);
        lineGeo.attributes.position.needsUpdate = true;

        // Parallax mouse tilt lerp -> holographic weight
        targetTiltX += (globeMouseY * 0.15 - targetTiltX) * 0.04;
        targetTiltY += (globeMouseX * -0.15 - targetTiltY) * 0.04;

        tiltGroup.rotation.x = targetTiltX;
        tiltGroup.rotation.y = targetTiltY;

        renderer.render(scene, camera);
    }

    const contactSection = document.getElementById('contact') || canvas;
    document.addEventListener('visibilitychange', () => {
        if (document.hidden && globeRafId) {
            cancelAnimationFrame(globeRafId);
            globeRafId = null;
        } else if (!document.hidden && isGlobeVisible && !globeRafId) {
            globeRectDirty = true;
            clock.getDelta();
            animateGlobe();
        }
    });

    if (typeof IntersectionObserver !== 'undefined') {
        new IntersectionObserver((entries) => {
            isGlobeVisible = entries[0].isIntersecting;
            if (isGlobeVisible && !document.hidden) {
                resize();
                globeRectDirty = true;
                if (!globeRafId) {
                    clock.getDelta();
                    animateGlobe();
                }
            } else if (!isGlobeVisible && globeRafId) {
                cancelAnimationFrame(globeRafId);
                globeRafId = null;
            }
        }, { threshold: 0.01 }).observe(contactSection);
    } else {
        isGlobeVisible = true;
        animateGlobe();
    }
};
if (typeof THREE !== 'undefined') window.__initGlobe();

/* ============================================================
   HOLOGRAPHIC TERMINAL HUD
   ============================================================ */
(function initHoloTerminal() {
    const terminal = document.getElementById('holo-terminal');
    const timeEl = document.getElementById('live-ist-time');
    if (!terminal || !timeEl) return;

    // Live clock (IST) — update immediately on load and pause tick while tab is hidden
    const updateIST = () => {
        if (document.hidden) return;
        const d = new Date();
        const options = { timeZone: 'Asia/Kolkata', hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' };
        const formatted = d.toLocaleTimeString('en-US', options) + ' IST';
        timeEl.textContent = formatted;
        const heroTimeEl = document.getElementById('hero-ist-time');
        if (heroTimeEl) heroTimeEl.textContent = formatted;
    };
    updateIST();
    setInterval(updateIST, 1000);
    document.addEventListener('visibilitychange', () => {
        if (!document.hidden) updateIST();
    });

    // Parallax Tilt 3D mousemove (rAF throttled + cached rect)
    let termRect = null;
    let termRaf = 0;
    let termMx = 0, termMy = 0;

    terminal.addEventListener('mouseenter', () => {
        termRect = terminal.getBoundingClientRect();
        terminal.style.transition = 'none'; // Lock step mapping while inside
    });

    terminal.addEventListener('mousemove', (e) => {
        termMx = e.clientX;
        termMy = e.clientY;
        if (termRaf) return;
        termRaf = requestAnimationFrame(() => {
            termRaf = 0;
            const rect = termRect || (termRect = terminal.getBoundingClientRect());
            if (!rect.width || !rect.height) return;
            const x = termMx - rect.left;
            const y = termMy - rect.top;
            const centerX = rect.width / 2;
            const centerY = rect.height / 2;

            const rotateX = ((y - centerY) / centerY) * -15;
            const rotateY = ((x - centerX) / centerX) * 15;

            terminal.style.transform = `perspective(1000px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg)`;
        });
    }, { passive: true });

    terminal.addEventListener('mouseleave', () => {
        termRect = null;
        if (termRaf) { cancelAnimationFrame(termRaf); termRaf = 0; }
        terminal.style.transform = `perspective(1000px) rotateX(0deg) rotateY(0deg)`;
        terminal.style.transition = 'transform 0.5s ease';
    });

    // Smooth auto-hide of floating Howrah, India · IST pill when #contact enters view
    const contactFooter = document.getElementById('contact');
    const holoWrap = terminal.closest('.holographic-wrapper') || terminal;
    if (contactFooter && typeof IntersectionObserver !== 'undefined') {
        new IntersectionObserver((entries) => {
            holoWrap.classList.toggle('is-hidden', entries[0].isIntersecting);
        }, { threshold: 0.15 }).observe(contactFooter);
    }
})();


/* ============================================================
   MAGNETIC PULL + BINARY SCRAMBLE HOVER
   ============================================================ */
(function initFooterLinks() {
    const MAGNETIC_RADIUS = 80;   // px attraction zone
    const BINARY_CHARS = '01';
    const SCRAMBLE_FRAMES = 14;   // how many scrambled frames before resolving
    const contactEl = document.getElementById('contact');
    const links = Array.from(document.querySelectorAll('.scramble-link'));
    if (!links.length) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let isContactInView = false;
    if (contactEl && typeof IntersectionObserver !== 'undefined') {
        new IntersectionObserver((entries) => {
            isContactInView = entries[0].isIntersecting;
        }, { threshold: 0.02 }).observe(contactEl);
    } else {
        isContactInView = true;
    }

    const linkState = links.map(link => {
        const originalText = link.textContent.trim();
        let scrambleTimer = null;
        let magnetRafId = null;
        let linkX = 0, linkY = 0;
        let targetLX = 0, targetLY = 0;

        function runMagnet() {
            linkX += (targetLX - linkX) * 0.12;
            linkY += (targetLY - linkY) * 0.12;
            link.style.transform = `translate3d(${linkX}px, ${linkY}px, 0)`;

            if (Math.abs(linkX - targetLX) > 0.05 || Math.abs(linkY - targetLY) > 0.05 || Math.abs(linkX) > 0.05 || Math.abs(linkY) > 0.05) {
                magnetRafId = requestAnimationFrame(runMagnet);
            } else {
                link.style.transform = '';
                linkX = linkY = 0;
                magnetRafId = null;
            }
        }

        // ── Binary Scramble Hover ──
        link.addEventListener('mouseenter', () => {
            clearInterval(scrambleTimer);
            let frame = 0;
            scrambleTimer = setInterval(() => {
                if (frame >= SCRAMBLE_FRAMES) {
                    clearInterval(scrambleTimer);
                    link.textContent = originalText;
                    return;
                }
                const resolvedCount = Math.floor(frame / SCRAMBLE_FRAMES * originalText.length);
                let scrambled = originalText.slice(0, resolvedCount);
                for (let i = resolvedCount; i < originalText.length; i++) {
                    scrambled += originalText[i] === ' '
                        ? ' '
                        : BINARY_CHARS[Math.floor(Math.random() * BINARY_CHARS.length)];
                }
                link.textContent = scrambled;
                frame++;
            }, 22);
        });

        link.addEventListener('mouseleave', () => {
            clearInterval(scrambleTimer);
            link.textContent = originalText;
            targetLX = 0;
            targetLY = 0;
            if (!magnetRafId) runMagnet();
        });

        return {
            link,
            update(clientX, clientY) {
                const rect = link.getBoundingClientRect();
                const cx = rect.left + rect.width / 2;
                const cy = rect.top + rect.height / 2;
                const dx = clientX - cx;
                const dy = clientY - cy;
                const dist = Math.sqrt(dx * dx + dy * dy);
                if (dist < MAGNETIC_RADIUS) {
                    const pull = (MAGNETIC_RADIUS - dist) / MAGNETIC_RADIUS;
                    targetLX = dx * pull * 0.35;
                    targetLY = dy * pull * 0.35;
                } else {
                    targetLX = 0;
                    targetLY = 0;
                }
                if ((targetLX !== 0 || targetLY !== 0 || linkX !== 0 || linkY !== 0) && !magnetRafId) {
                    runMagnet();
                }
            }
        };
    });

    if (!prefersReduced && window.matchMedia('(pointer: fine)').matches) {
        let footerMoveRaf = 0;
        let lastX = 0, lastY = 0;
        window.addEventListener('mousemove', (e) => {
            if (!isContactInView) return;
            lastX = e.clientX;
            lastY = e.clientY;
            if (footerMoveRaf) return;
            footerMoveRaf = requestAnimationFrame(() => {
                footerMoveRaf = 0;
                for (let i = 0; i < linkState.length; i++) {
                    linkState[i].update(lastX, lastY);
                }
            });
        }, { passive: true });
    }
})();

/* ============================================================
   EDUCATION — Sticky Parallax Stack (GSAP ScrollTrigger)
   ============================================================

   Strategy
   ─────────
   Both cards share `position: sticky; top: 15vh;`.
   Card 2 has a negative margin-top (-70vh) so it begins life
   hidden below Card 1's bottom edge.

   As the user scrolls, Card 2 rises into view naturally
   (sticky CSS handles the sticking).

   We use a GSAP scrub tween so that as Card 2 fully overlaps
   Card 1 the latter is "pushed back" in 3D space:
     • scale(0.92)
     • blur(8px)
     • opacity → 0.4

   The trigger fires when Card 2's top edge hits 90% of the
   viewport, and the animation completes when Card 2's top
   reaches 15vh (fully covering Card 1).
   ============================================================ */
(function initEduStack() {
    const card1 = document.getElementById('edu-card-1');
    const card2 = document.getElementById('edu-card-2');
    const canvas = document.querySelector('.edu-scroll-canvas');

    if (!card1 || !card2 || !canvas || typeof gsap === 'undefined') return;

    const mmEdu = gsap.matchMedia();

    mmEdu.add('(min-width: 769px)', () => {
        canvas.style.perspective = '1100px';

        gsap.set(card1, {
            scale: 1,
            opacity: 1,
            transformOrigin: 'center top'
        });

        gsap.to(card1, {
            scale: 0.94,
            opacity: 0.45,
            ease: 'none',
            scrollTrigger: {
                trigger: card2,
                start: 'top 92%',
                end: 'top 18%',
                scrub: 0.9,
                pinSpacing: false,
                refreshPriority: 1,
                onEnter: () => card1.classList.add('edu-card--pushed'),
                onLeaveBack: () => {
                    card1.classList.remove('edu-card--pushed');
                    gsap.to(card1, {
                        scale: 1,
                        opacity: 1,
                        duration: 0.45,
                        ease: 'power2.out',
                        overwrite: 'auto'
                    });
                }
            }
        });

        gsap.fromTo(card2,
            { y: 32, opacity: 0.88 },
            {
                y: 0,
                opacity: 1,
                ease: 'none',
                scrollTrigger: {
                    trigger: card2,
                    start: 'top 95%',
                    end: 'top 52%',
                    scrub: 0.45,
                    pinSpacing: false,
                    refreshPriority: 1
                }
            }
        );
    });

    mmEdu.add('(max-width: 768px)', () => {
        [card1, card2].forEach(card => {
            const innerEls = card.querySelectorAll('.edu-card-meta, .edu-card-title, .edu-card-subtitle, .edu-card-stats');
            const eduTl = gsap.timeline({ paused: true });
            eduTl.fromTo(card,
                { y: 28, scale: 0.96, opacity: 0.25 },
                { y: 0, scale: 1, opacity: 1, duration: 0.62, ease: 'expo.out', clearProps: 'transform,opacity' }
            );
            if (innerEls.length > 0) {
                eduTl.fromTo(innerEls,
                    { y: 12, opacity: 0.25 },
                    { y: 0, opacity: 1, duration: 0.45, stagger: 0.05, ease: 'power3.out', clearProps: 'transform,opacity' },
                    '-=0.38'
                );
            }
            window.__observeCreativeReveal(card, eduTl);
        });
    });
})();

/* ============================================================
   MAGNETIC NAV BUTTONS & THEME TOGGLE
   ============================================================ */
(function initNavControls() {
    // 1. Magnetic Hover Logic (fine-pointer only, rAF throttled, exclude topbar)
    const magneticBtns = Array.from(document.querySelectorAll('.magnetic-btn'))
        .filter(btn => !btn.closest('.editorial-topbar'));
    if (magneticBtns.length > 0 && !window.matchMedia('(prefers-reduced-motion: reduce)').matches && window.matchMedia('(pointer: fine)').matches) {
        let navMoveRaf = 0;
        let navMx = 0, navMy = 0;
        const btnStates = magneticBtns.map(btn => ({ btn, active: false }));

        window.addEventListener('mousemove', (e) => {
            navMx = e.clientX;
            navMy = e.clientY;
            if (navMoveRaf) return;
            navMoveRaf = requestAnimationFrame(() => {
                navMoveRaf = 0;
                const vh = window.innerHeight;
                for (let i = 0; i < btnStates.length; i++) {
                    const state = btnStates[i];
                    const rect = state.btn.getBoundingClientRect();
                    if (rect.bottom < -120 || rect.top > vh + 120) {
                        if (state.active) {
                            state.active = false;
                            state.btn.style.transform = 'translate3d(0px, 0px, 0)';
                        }
                        continue;
                    }
                    const cx = rect.left + rect.width / 2;
                    const cy = rect.top + rect.height / 2;
                    const dx = navMx - cx;
                    const dy = navMy - cy;
                    const dist = Math.sqrt(dx * dx + dy * dy);
                    if (dist < 120) {
                        state.active = true;
                        state.btn.style.transition = 'transform 0.2s cubic-bezier(0.25, 1, 0.5, 1)';
                        state.btn.style.transform = `translate3d(${dx * 0.36}px, ${dy * 0.36}px, 0)`;
                    } else if (state.active) {
                        state.active = false;
                        state.btn.style.transition = 'transform 0.5s cubic-bezier(0.25, 1, 0.1, 1)';
                        state.btn.style.transform = 'translate3d(0px, 0px, 0)';
                    }
                }
            });
        }, { passive: true });
    }

    // 2. Theme Toggle Logic (Award-Winning Circular View Transition Radial Wipe)
    const themeToggleBtn = document.getElementById('theme-toggle');
    if (themeToggleBtn) {
        const root = document.documentElement;
        const prefersReducedTheme = window.matchMedia('(prefers-reduced-motion: reduce)');

        const themeColorMeta = document.querySelector('meta[name="theme-color"]');
        const syncThemeColor = (isLight) => {
            if (themeColorMeta) themeColorMeta.setAttribute('content', isLight ? '#F8F4EC' : '#07080C');
        };

        const applyThemeSwitch = () => {
            if (root.getAttribute('data-theme') === 'light') {
                root.removeAttribute('data-theme');
                localStorage.setItem('theme', 'dark');
                syncThemeColor(false);
            } else {
                root.setAttribute('data-theme', 'light');
                localStorage.setItem('theme', 'light');
                syncThemeColor(true);
            }
            window.dispatchEvent(new Event('theme-changed'));
            if (window.__pkSound) window.__pkSound.chime();
        };

        themeToggleBtn.addEventListener('click', (e) => {
            const rect = themeToggleBtn.getBoundingClientRect();
            const x = e.clientX || (rect.left + rect.width / 2);
            const y = e.clientY || (rect.top + rect.height / 2);
            const endRadius = Math.hypot(
                Math.max(x, window.innerWidth - x),
                Math.max(y, window.innerHeight - y)
            );

            if (!document.startViewTransition || prefersReducedTheme.matches) {
                applyThemeSwitch();
                return;
            }

            const transition = document.startViewTransition(() => {
                applyThemeSwitch();
            });

            transition.ready.then(() => {
                document.documentElement.animate(
                    {
                        clipPath: [
                            `circle(0px at ${x}px ${y}px)`,
                            `circle(${endRadius}px at ${x}px ${y}px)`
                        ]
                    },
                    {
                        duration: 550,
                        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
                        pseudoElement: '::view-transition-new(root)'
                    }
                );
            }).catch(() => {});
        });

        // Ensure accurate state loaded
        const startLight = localStorage.getItem('theme') !== 'dark';
        if (startLight) {
            root.setAttribute('data-theme', 'light');
        }
        syncThemeColor(startLight);
        window.dispatchEvent(new Event('theme-changed'));
    }

    // 3. Keep Original references for Overlay Actions
    const magneticMenuBtn = document.getElementById('magnetic-menu');
    if (!magneticMenuBtn) return;

    // Overlay Toggle Logic
    let isMenuOpen = false;
    const menuOverlay = document.getElementById('menu-overlay');
    const menuLinks = document.querySelectorAll('.menu-link');
    const menuBg = document.querySelector('.menu-hover-background');

    const canHoverMenuBg = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    // Background Reveal Logic (fine-pointer desktop only)
    menuLinks.forEach(link => {
        if (canHoverMenuBg) {
            link.addEventListener('mouseenter', () => {
                if (!menuBg) return;
                const bgImage = link.getAttribute('data-menu-bg');

                if (bgImage && bgImage !== 'none') {
                    menuBg.style.backgroundImage = `url('${bgImage}')`;
                    menuBg.style.opacity = 0.4;
                } else {
                    menuBg.style.opacity = 0;
                }
            });

            link.addEventListener('mouseleave', () => {
                if (!menuBg) return;
                menuBg.style.opacity = 0;
            });
        }

        // Navigation click logic
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const targetSelector = link.getAttribute('data-target');
            const targetEl = targetSelector ? document.querySelector(targetSelector) : null;
            if (!targetEl) return;

            menuOverlay.style.pointerEvents = 'none';
            magneticMenuBtn.classList.remove('is-open');
            magneticMenuBtn.setAttribute('aria-expanded', 'false');
            isMenuOpen = false;

            gsap.to(menuLinks, {
                y: 40,
                opacity: 0,
                duration: 0.28,
                stagger: 0.03,
                ease: 'power2.in'
            });

            gsap.to(menuOverlay, {
                opacity: 0,
                duration: 0.35,
                ease: 'power2.inOut',
                onComplete: () => {
                    gsap.set(menuLinks, { y: 100, opacity: 0 });
                }
            });

            window.__scrollToTarget(targetEl, { duration: 1.1 });
        });
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && isMenuOpen) {
            magneticMenuBtn.click();
        }
    });

    magneticMenuBtn.addEventListener('click', () => {
        isMenuOpen = !isMenuOpen;

        if (isMenuOpen) {
            magneticMenuBtn.classList.add('is-open');
            magneticMenuBtn.setAttribute('aria-expanded', 'true');

            // GSAP Sequence for opening
            gsap.to(menuOverlay, {
                opacity: 1,
                duration: 0.6,
                ease: 'power2.inOut',
                onStart: () => { if (menuOverlay) menuOverlay.style.pointerEvents = 'all'; }
            });

            gsap.fromTo(menuLinks,
                { y: 100, opacity: 0 },
                {
                    y: 0,
                    opacity: 1,
                    duration: 1.2,
                    stagger: 0.1,
                    ease: 'expo.out',
                    delay: 0.1
                }
            );

        } else {
            magneticMenuBtn.classList.remove('is-open');
            magneticMenuBtn.setAttribute('aria-expanded', 'false');

            // GSAP Sequence for closing
            gsap.to(menuLinks, {
                y: 100,
                opacity: 0,
                duration: 0.4,
                stagger: -0.05,
                ease: 'power2.in'
            });

            gsap.to(menuOverlay, {
                opacity: 0,
                duration: 0.6,
                ease: 'power2.inOut',
                delay: 0.2,
                onComplete: () => { if (menuOverlay) menuOverlay.style.pointerEvents = 'none'; }
            });
        }
    });

})();

// Debounced resize listener to recalculate GSAP math on mobile orientation/UI changes
let resizeTimeout;
window.addEventListener('resize', () => {
    clearTimeout(resizeTimeout);
    resizeTimeout = setTimeout(() => {
        ScrollTrigger.refresh(true);
    }, 250); // Waits for the browser UI to settle before recalculating
});

window.addEventListener('load', () => {
    if (typeof ScrollTrigger !== 'undefined') {
        ScrollTrigger.sort();
        ScrollTrigger.refresh(true);
        setTimeout(() => {
            ScrollTrigger.sort();
            ScrollTrigger.refresh(true);
        }, 450);
    }
});

/* ============================================================
   COPY EMAIL CTAs + TOAST FEEDBACK
   ============================================================ */
(function initCopyEmail() {
    const toast = document.getElementById('copy-toast');
    let toastTimer = null;

    function showToast(msg) {
        if (!toast) return;
        toast.textContent = msg;
        toast.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
    }

    document.querySelectorAll('.copy-email-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
            const email = btn.getAttribute('data-email') || 'pradiptakhan005@gmail.com';
            const label = btn.querySelector('.copy-email-label');
            const originalText = label ? label.textContent : btn.textContent;

            try {
                if (navigator.clipboard && navigator.clipboard.writeText) {
                    await navigator.clipboard.writeText(email);
                } else {
                    const tmp = document.createElement('textarea');
                    tmp.value = email;
                    tmp.style.position = 'fixed';
                    tmp.style.opacity = '0';
                    document.body.appendChild(tmp);
                    tmp.select();
                    document.execCommand('copy');
                    document.body.removeChild(tmp);
                }
                btn.classList.add('is-copied');
                if (label) label.textContent = 'Copied \u2713';
                showToast(`Copied ${email} \u2713`);
                setTimeout(() => {
                    btn.classList.remove('is-copied');
                    if (label) label.textContent = originalText;
                }, 2200);
            } catch {
                showToast(email);
            }
        });
    });

    // Smooth scroll for Hero CTA, Monogram, and compact menu Contact link
    document.querySelectorAll('#hero-explore-btn, .nav-monogram, .menu-link-compact').forEach(link => {
        link.addEventListener('click', (e) => {
            const href = link.getAttribute('href');
            if (!href || !href.startsWith('#')) return;
            e.preventDefault();
            const target = document.querySelector(href);
            if (!target) return;

            // Close menu if open
            const overlay = document.getElementById('menu-overlay');
            const menuBtn = document.getElementById('magnetic-menu');
            if (overlay && overlay.style.pointerEvents === 'all' && menuBtn) {
                menuBtn.click();
            }

            if (lenis) {
                lenis.scrollTo(target, { duration: 1.2 });
            } else {
                target.scrollIntoView({ behavior: 'smooth' });
            }
        });
    });
})();

/* ============================================================
   LIVE ACTIVE SECTION LABEL IN FLOATING NAV HUB
   ============================================================ */
(function initActiveSectionTracker() {
    const labelEl = document.getElementById('nav-active-section');
    if (!labelEl || typeof ScrollTrigger === 'undefined') return;

    const sections = [
        { selector: '#home', label: '00 \u00B7 Intro' },
        { selector: '#projects', label: '01 \u00B7 Work' },
        { selector: '#about', label: '02 \u00B7 About' },
        { selector: '#experience', label: '03 \u00B7 Experience' },
        { selector: '#skills', label: '04 \u00B7 Skills' },
        { selector: '#education', label: '05 \u00B7 Education' },
        { selector: '#certifications', label: '06 \u00B7 Certs' },
        { selector: '#contact', label: '07 \u00B7 Contact' }
    ];

    let activeFlipTimer = null;
    const setActiveLabel = (newLabel) => {
        if (labelEl.textContent === newLabel) return;
        labelEl.classList.add('is-flipping');
        clearTimeout(activeFlipTimer);
        activeFlipTimer = setTimeout(() => {
            labelEl.textContent = newLabel;
            labelEl.classList.remove('is-flipping');
        }, 120);
    };

    sections.forEach(sec => {
        const el = document.querySelector(sec.selector);
        if (!el) return;
        ScrollTrigger.create({
            trigger: el,
            start: 'top 55%',
            end: 'bottom 45%',
            onEnter: () => setActiveLabel(sec.label),
            onEnterBack: () => setActiveLabel(sec.label)
        });
    });

    // Subtle edge-fade topbar state on scroll (only updates DOM when crossing threshold)
    const topbar = document.getElementById('editorial-topbar');
    if (topbar) {
        let wasTopbarScrolled = null;
        const syncTopbar = () => {
            const scrolled = window.scrollY > 40;
            if (scrolled !== wasTopbarScrolled) {
                wasTopbarScrolled = scrolled;
                topbar.classList.toggle('is-scrolled', scrolled);
            }
        };
        syncTopbar();
        window.addEventListener('scroll', syncTopbar, { passive: true });
    }
})();

/* ============================================================
   INTERACTIVE 5-STEP FLOATING TOUR GUIDE
   ============================================================ */
(function initQuickTour() {
    const pillWrap = document.getElementById('tour-pill-wrap');
    const triggerBtn = document.getElementById('tour-trigger-btn');
    const dismissBtn = document.getElementById('tour-dismiss-btn');
    const card = document.getElementById('tour-card');
    const badgeEl = document.getElementById('tour-step-badge');
    const textEl = document.getElementById('tour-step-text');
    const fillEl = document.getElementById('tour-progress-fill');
    const prevBtn = document.getElementById('tour-prev-btn');
    const nextBtn = document.getElementById('tour-next-btn');
    const skipBtn = document.getElementById('tour-skip-btn');
    const closeBtn = document.getElementById('tour-close-btn');

    if (!pillWrap || !triggerBtn || !card) return;

    try {
        if (sessionStorage.getItem('pk_tour_dismissed') === '1') {
            pillWrap.hidden = true;
            return;
        }
    } catch {}

    const steps = [
        { target: '#home', badge: '01 / 05 \u2014 Hero', text: 'Move your cursor across PRADIPTA \u2014 the dots react.' },
        { target: '#projects', badge: '02 / 05 \u2014 Selected Work', text: 'Scroll horizontally through 5 flagship Data & AI systems.' },
        { target: '#about', badge: '03 / 05 \u2014 About', text: 'Keep scrolling \u2014 the manifesto unlocks as you go.' },
        { target: '#skills', badge: '04 / 05 \u2014 Skills Arena', text: 'Click or drag any bubble to burst its tools & frameworks.' },
        { target: '#contact', badge: '05 / 05 \u2014 Contact', text: 'Copy my email or open LinkedIn/GitHub in one click.' }
    ];

    let idx = 0;

    function scrollToStop(selector) {
        const el = document.querySelector(selector);
        if (!el) return;
        window.__scrollToTarget(el, { duration: 1.0 });
    }

    function renderStep(shouldScroll = true) {
        const s = steps[idx];
        badgeEl.textContent = s.badge;
        textEl.textContent = s.text;
        fillEl.style.width = `${((idx + 1) / steps.length) * 100}%`;
        prevBtn.disabled = idx === 0;
        nextBtn.textContent = idx === steps.length - 1 ? 'Done \u2713' : 'Next \u2192';
        if (shouldScroll) scrollToStop(s.target);
    }

    function closeTour(remember = true) {
        card.hidden = true;
        pillWrap.hidden = remember;
        if (remember) {
            try { sessionStorage.setItem('pk_tour_dismissed', '1'); } catch {}
        }
    }

    triggerBtn.addEventListener('click', () => {
        idx = 0;
        pillWrap.hidden = true;
        card.hidden = false;
        renderStep(false);
    });

    if (dismissBtn) dismissBtn.addEventListener('click', () => closeTour(true));
    if (closeBtn) closeBtn.addEventListener('click', () => closeTour(true));
    if (skipBtn) skipBtn.addEventListener('click', () => closeTour(true));

    if (prevBtn) {
        prevBtn.addEventListener('click', () => {
            if (idx > 0) {
                idx--;
                renderStep(true);
            }
        });
    }

    if (nextBtn) {
        nextBtn.addEventListener('click', () => {
            if (idx < steps.length - 1) {
                idx++;
                renderStep(true);
            } else {
                closeTour(true);
            }
        });
    }
})();

/* ============================================================
   CURSOR-TRACKING SPOTLIGHT BORDER + KINETIC HOVER DECRYPT
   ============================================================ */
(function initBespokeMicroInteractions() {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // 1. ReactBits-style Spotlight Card (--mx, --my), rAF-throttled
    document.querySelectorAll('.spotlight-card').forEach(card => {
        let rafPending = false;
        let lastX = 0;
        let lastY = 0;

        card.addEventListener('pointermove', (e) => {
            const rect = card.getBoundingClientRect();
            lastX = e.clientX - rect.left;
            lastY = e.clientY - rect.top;
            if (!rafPending) {
                rafPending = true;
                requestAnimationFrame(() => {
                    card.style.setProperty('--mx', `${lastX}px`);
                    card.style.setProperty('--my', `${lastY}px`);
                    rafPending = false;
                });
            }
        }, { passive: true });

        card.addEventListener('pointerleave', () => {
            card.style.setProperty('--mx', '-999px');
            card.style.setProperty('--my', '-999px');
        });
    });

    // 2. Kinetic 220ms hover decrypt on project CTAs & compact nav links
    if (prefersReduced) return;
    const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ01/#*';

    document.querySelectorAll('.action-btn, .menu-footer-socials a').forEach(el => {
        const original = el.textContent.trim();
        let rafTimer = null;

        el.addEventListener('mouseenter', () => {
            clearInterval(rafTimer);
            const totalFrames = 10;
            let frame = 0;
            rafTimer = setInterval(() => {
                if (frame >= totalFrames) {
                    clearInterval(rafTimer);
                    el.textContent = original;
                    return;
                }
                const resolved = Math.floor((frame / totalFrames) * original.length);
                let out = original.slice(0, resolved);
                for (let i = resolved; i < original.length; i++) {
                    out += original[i] === ' ' ? ' ' : GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
                }
                el.textContent = out;
                frame++;
            }, 22);
        });

        el.addEventListener('mouseleave', () => {
            clearInterval(rafTimer);
            el.textContent = original;
        });
    });
})();

/* ============================================================
   UPGRADE 1A: UNIFIED 60FPS CINEMATIC 3D SCROLL WORLD
   Single persistent Three.js r134 WebGL stage (#cinema-3d-canvas)
   DPR <= 1.25 | visibilitychange pause | prefers-reduced-motion
   ============================================================ */
window.__initCinema3D = function initCinema3DWorld() {
    const canvas = document.getElementById('cinema-3d-canvas');
    if (!canvas || typeof THREE === 'undefined' || canvas.dataset.c3dInit === '1') return;
    canvas.dataset.c3dInit = '1';

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isMobile3D = window.innerWidth < 768;

    let renderer;
    try {
        renderer = new THREE.WebGLRenderer({
            canvas,
            antialias: false,
            alpha: true,
            powerPreference: 'high-performance'
        });
    } catch (e) {
        console.warn('[Cinema3D]: WebGL unavailable, skipping 3D stage.', e);
        return;
    }

    renderer.setPixelRatio(isMobile3D ? 0.6 : 0.72);
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();
    const fog = new THREE.FogExp2(0x07080C, 0.022);
    scene.fog = fog;

    const BASE_FOV = 55;
    const camera = new THREE.PerspectiveCamera(BASE_FOV, window.innerWidth / window.innerHeight, 0.1, 160);
    camera.position.set(0, 0, 22);

    // ── Theme Palettes (Obsidian Dark vs Warm Alabaster Light) ──
    const getPalette = () => {
        const isLight = document.documentElement.getAttribute('data-theme') === 'light';
        return isLight
            ? {
                isLight: true,
                fogHex: 0xF8F4EC,
                accent: 0xB56B50,   // Burnished Rose-Gold Copper
                primary: 0x231F1D,  // Rich Espresso-Bronze Ink
                secondary: 0x7A5E50 // Warm Bronze Slate
            }
            : {
                isLight: false,
                fogHex: 0x07080C,
                accent: 0xD4AF6A,   // 24K Champagne Gold
                primary: 0xF5EFE4,  // Warm Ivory
                secondary: 0x4F5B7E // Muted Midnight Slate
            };
    };
    let palette = getPalette();
    fog.color.setHex(palette.fogHex);

    // ── Helper: build wireframe line material ──
    const trackedLineMats = [];
    const trackedPointMats = [];

    function makeLineMat(colorHex, baseOpacity) {
        const mat = new THREE.LineBasicMaterial({
            color: colorHex,
            transparent: true,
            opacity: baseOpacity,
            depthWrite: false
        });
        mat.userData = { baseOpacity };
        trackedLineMats.push(mat);
        return mat;
    }

    function makePointMat(colorHex, size, baseOpacity) {
        const mat = new THREE.PointsMaterial({
            color: colorHex,
            size,
            transparent: true,
            opacity: baseOpacity,
            depthWrite: false
        });
        mat.userData = { baseOpacity };
        trackedPointMats.push(mat);
        return mat;
    }

    // ── Group 0: Quiet Breathing Particle Constellation (Always Present) ──
    const ambientGroup = new THREE.Group();
    const ambCount = window.innerWidth < 768 ? 220 : 380;
    const ambPos = new Float32Array(ambCount * 3);
    for (let i = 0; i < ambCount; i++) {
        ambPos[i * 3] = (Math.random() - 0.5) * 62;
        ambPos[i * 3 + 1] = (Math.random() - 0.5) * 38;
        ambPos[i * 3 + 2] = (Math.random() - 0.5) * 44;
    }
    const ambGeo = new THREE.BufferGeometry();
    ambGeo.setAttribute('position', new THREE.BufferAttribute(ambPos, 3));
    const ambAccentMat = makePointMat(palette.accent, palette.isLight ? 0.19 : 0.15, palette.isLight ? 0.36 : 0.42);
    const ambPoints = new THREE.Points(ambGeo, ambAccentMat);
    ambientGroup.add(ambPoints);
    scene.add(ambientGroup);

    // ── Group 1: #projects — Wireframe Architectural Monolith Frames ──
    const projectsGroup = new THREE.Group();
    const monoEdgeGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(5.5, 8.2, 0.35));
    const monoMat = makeLineMat(palette.secondary, palette.isLight ? 0.30 : 0.34);
    const monoAccentMat = makeLineMat(palette.accent, palette.isLight ? 0.40 : 0.46);
    const monoliths = [];
    for (let i = 0; i < 9; i++) {
        const frame = new THREE.LineSegments(monoEdgeGeo, i % 3 === 0 ? monoAccentMat : monoMat);
        frame.position.set((i - 4) * 7.2, ((i % 2) * 2 - 1) * 1.9, -8 - (i % 3) * 5.5);
        frame.rotation.set(0.08 * (i % 3 - 1), -0.25 + (i % 3) * 0.12, (i % 2 ? 1 : -1) * 0.04);
        frame.userData = { baseRotY: frame.rotation.y };
        const s = 0.72 + (i % 3) * 0.22;
        frame.scale.set(s, s, s);
        monoliths.push(frame);
        projectsGroup.add(frame);
    }
    projectsGroup.visible = false;
    scene.add(projectsGroup);

    // ── Group 2: #about — Volumetric 3D Starfield Tunnel ──
    const tunnelGroup = new THREE.Group();
    const tunCount = window.innerWidth < 768 ? 320 : 540;
    const tunPos = new Float32Array(tunCount * 3);
    for (let i = 0; i < tunCount; i++) {
        const a = Math.random() * Math.PI * 2;
        const r = 4.5 + Math.random() * 14.5;
        tunPos[i * 3] = Math.cos(a) * r;
        tunPos[i * 3 + 1] = Math.sin(a) * r;
        tunPos[i * 3 + 2] = (Math.random() - 0.5) * 60;
    }
    const tunGeo = new THREE.BufferGeometry();
    tunGeo.setAttribute('position', new THREE.BufferAttribute(tunPos, 3));
    const tunMat = makePointMat(palette.primary, palette.isLight ? 0.22 : 0.18, palette.isLight ? 0.36 : 0.48);
    tunnelGroup.add(new THREE.Points(tunGeo, tunMat));
    tunnelGroup.visible = false;
    scene.add(tunnelGroup);

    // ── Group 3: #experience — Glowing 3D Perspective Data-Grid Horizon + Scan Pulses ──
    const gridGroup = new THREE.Group();
    const gridHelper = new THREE.GridHelper(68, 28, palette.accent, palette.secondary);
    if (Array.isArray(gridHelper.material)) {
        gridHelper.material.forEach((m, idx) => {
            m.transparent = true;
            m.opacity = idx === 0
                ? (palette.isLight ? 0.40 : 0.44)
                : (palette.isLight ? 0.26 : 0.28);
            m.userData = { baseOpacity: m.opacity, isAccent: idx === 0 };
            trackedLineMats.push(m);
        });
    }
    gridGroup.add(gridHelper);

    // Glowing horizontal scan-pulses traveling forward along the grid horizon
    const scanPulses = [];
    const scanGeo = new THREE.PlaneGeometry(66, 0.42);
    const scanMat = new THREE.MeshBasicMaterial({
        color: palette.accent,
        transparent: true,
        opacity: palette.isLight ? 0.32 : 0.42,
        side: THREE.DoubleSide,
        depthWrite: false
    });
    for (let i = 0; i < 3; i++) {
        const pulse = new THREE.Mesh(scanGeo, scanMat);
        pulse.rotation.x = -Math.PI / 2;
        pulse.position.set(0, 0.05, -30 + i * 20);
        scanPulses.push(pulse);
        gridGroup.add(pulse);
    }

    gridGroup.position.set(0, -6.5, -6);
    gridGroup.visible = false;
    scene.add(gridGroup);

    // ── Group 4: #skills — Delicate Rotating 3D Wireframe Torus / Orbital Rings ──
    const skillsGroup = new THREE.Group();
    const ringGeo1 = new THREE.TorusGeometry(9.2, 0.045, 8, 96);
    const ringGeo2 = new THREE.TorusGeometry(12.2, 0.035, 8, 110);
    const torus1 = new THREE.Mesh(ringGeo1, new THREE.MeshBasicMaterial({ color: palette.accent, wireframe: true, transparent: true, opacity: palette.isLight ? 0.34 : 0.38 }));
    const torus2 = new THREE.Mesh(ringGeo2, new THREE.MeshBasicMaterial({ color: palette.secondary, wireframe: true, transparent: true, opacity: palette.isLight ? 0.26 : 0.28 }));
    torus1.rotation.x = Math.PI * 0.38;
    torus2.rotation.x = -Math.PI * 0.32;
    torus2.rotation.y = Math.PI * 0.25;
    skillsGroup.add(torus1, torus2);
    const trackedMeshMats = [
        { mat: torus1.material, role: 'accent', darkOp: 0.38, lightOp: 0.34 },
        { mat: torus2.material, role: 'secondary', darkOp: 0.28, lightOp: 0.26 },
        { mat: scanMat, role: 'accent', darkOp: 0.42, lightOp: 0.32 }
    ];
    skillsGroup.visible = false;
    scene.add(skillsGroup);

    // ── Group 5: #education & #certifications — Calm Floating Geometric Shards ──
    const shardsGroup = new THREE.Group();
    const shardGeo = new THREE.OctahedronGeometry(1.15, 0);
    const shardEdges = new THREE.EdgesGeometry(shardGeo);
    const shardMat = makeLineMat(palette.accent, palette.isLight ? 0.36 : 0.42);
    const shardMeshMat = new THREE.MeshBasicMaterial({
        color: palette.secondary,
        transparent: true,
        opacity: palette.isLight ? 0.12 : 0.10,
        depthWrite: false
    });
    trackedMeshMats.push({ mat: shardMeshMat, role: 'secondary', darkOp: 0.10, lightOp: 0.12 });
    const shards = [];
    for (let i = 0; i < 16; i++) {
        const g = new THREE.Group();
        g.add(new THREE.Mesh(shardGeo, shardMeshMat));
        g.add(new THREE.LineSegments(shardEdges, shardMat));
        g.position.set(
            (Math.random() - 0.5) * 32,
            (Math.random() - 0.5) * 18,
            -2 - Math.random() * 20
        );
        const s = 0.5 + Math.random() * 1.1;
        g.scale.set(s, s * 1.4, s * 0.6);
        g.userData = {
            rx: (Math.random() - 0.5) * 0.004,
            ry: (Math.random() - 0.5) * 0.005,
            baseY: g.position.y,
            phase: Math.random() * Math.PI * 2
        };
        shards.push(g);
        shardsGroup.add(g);
    }
    shardsGroup.visible = false;
    scene.add(shardsGroup);

    // ── Group 6: #contact — Subtle 3D Plexus Halo Aesthetic ──
    const contactGroup = new THREE.Group();
    const haloGeo = new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(8.5, 1));
    const haloMat = makeLineMat(palette.accent, palette.isLight ? 0.28 : 0.30);
    const haloMesh = new THREE.LineSegments(haloGeo, haloMat);
    haloMesh.position.set(5.5, 0, -4);
    contactGroup.add(haloMesh);
    contactGroup.visible = false;
    scene.add(contactGroup);

    // ── Section States & Camera Choreography ──
    const STATES = {
        home:           { cam: [0, 0, 22],     look: [0, 0, 0],     fog: 0.020, group: null },
        projects:       { cam: [0, 0.8, 18],   look: [0, 0, -10],   fog: 0.018, group: projectsGroup },
        about:          { cam: [0, 0, 12],     look: [0, 0, -24],   fog: 0.024, group: tunnelGroup },
        experience:     { cam: [0, 4.2, 20],   look: [0, -4.5, -12],fog: 0.022, group: gridGroup },
        skills:         { cam: [0, 0.4, 24],   look: [0, 0, 0],     fog: 0.016, group: skillsGroup },
        education:      { cam: [0, 0, 20],     look: [0, 0, -8],    fog: 0.020, group: shardsGroup },
        certifications: { cam: [0, -0.5, 18],  look: [0, 0, -10],   fog: 0.022, group: shardsGroup },
        contact:        { cam: [1.5, 0.2, 21], look: [3.2, 0, -4],  fog: 0.018, group: contactGroup }
    };

    const allSceneGroups = [projectsGroup, tunnelGroup, gridGroup, skillsGroup, shardsGroup, contactGroup];
    let activeKey = 'home';
    let targetCamX = 0, targetCamY = 0, targetCamZ = 22;
    let targetLookX = 0, targetLookY = 0, targetLookZ = 0;
    let targetFog = 0.020;
    let scrollDir = 1;
    let lastScrollY = window.scrollY;
    let aboutTunnelAngle = 0;
    let projectParallaxX = 0;

    // Reusable Vector3 to avoid per-frame allocations
    const lookVec = new THREE.Vector3(0, 0, 0);

    function setSectionState(key) {
        const st = STATES[key] || STATES.home;
        activeKey = key;
        targetCamX = st.cam[0];
        targetCamY = st.cam[1];
        targetCamZ = st.cam[2];
        targetLookX = st.look[0];
        targetLookY = st.look[1];
        targetLookZ = st.look[2];
        targetFog = st.fog;
        allSceneGroups.forEach(g => {
            g.visible = (g === st.group);
        });
    }

    // Bind GSAP ScrollTrigger scrub: 0.7 for every portfolio section
    if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') {
        Object.keys(STATES).forEach(key => {
            const el = document.getElementById(key);
            if (!el) return;
            ScrollTrigger.create({
                trigger: el,
                start: 'top 55%',
                end: 'bottom 45%',
                scrub: 0.7,
                onEnter: () => setSectionState(key),
                onEnterBack: () => setSectionState(key),
                onUpdate: (self) => {
                    const cy = window.scrollY;
                    if (cy !== lastScrollY) {
                        scrollDir = cy > lastScrollY ? 1 : -1;
                        lastScrollY = cy;
                    }
                    if (key === 'projects') {
                        projectParallaxX = (self.progress - 0.5) * 18;
                    } else if (key === 'about') {
                        // Rotate clockwise on scroll down, counter-clockwise on scroll up
                        aboutTunnelAngle = (self.progress - 0.5) * Math.PI * 1.4;
                    }
                }
            });
        });
    }

    // ── Theme Sync Handler ──
    function syncTheme() {
        palette = getPalette();
        fog.color.setHex(palette.fogHex);

        ambAccentMat.color.setHex(palette.accent);
        ambAccentMat.size = palette.isLight ? 0.19 : 0.15;
        ambAccentMat.opacity = palette.isLight ? 0.36 : 0.42;

        monoMat.color.setHex(palette.secondary);
        monoMat.opacity = palette.isLight ? 0.30 : 0.34;
        monoAccentMat.color.setHex(palette.accent);
        monoAccentMat.opacity = palette.isLight ? 0.40 : 0.46;

        tunMat.color.setHex(palette.primary);
        tunMat.size = palette.isLight ? 0.22 : 0.18;
        tunMat.opacity = palette.isLight ? 0.36 : 0.48;

        shardMat.color.setHex(palette.accent);
        shardMat.opacity = palette.isLight ? 0.36 : 0.42;

        haloMat.color.setHex(palette.accent);
        haloMat.opacity = palette.isLight ? 0.28 : 0.30;

        if (Array.isArray(gridHelper.material)) {
            gridHelper.material[0].color.setHex(palette.accent);
            gridHelper.material[1].color.setHex(palette.secondary);
            gridHelper.material.forEach((m, idx) => {
                m.opacity = idx === 0
                    ? (palette.isLight ? 0.40 : 0.44)
                    : (palette.isLight ? 0.26 : 0.28);
            });
        }

        trackedMeshMats.forEach(item => {
            item.mat.color.setHex(item.role === 'accent' ? palette.accent : palette.secondary);
            item.mat.opacity = palette.isLight ? item.lightOp : item.darkOp;
        });

        if (prefersReduced) renderer.render(scene, camera);
    }
    window.addEventListener('theme-changed', syncTheme);

    // ── Reactive Hooks: Skills Bubble Burst, Voice Flow FOV Kick & Atmosphere Modes ──
    let skillsSpinBoost = 0;
    let skillsBoostUntil = 0;
    window.__cinemaSkillsBoost = () => {
        if (prefersReduced) return;
        skillsBoostUntil = performance.now() + 800;
        skillsSpinBoost = 1.0;
    };

    let voicePulseStart = -1;
    const VOICE_PULSE_MS = 600;
    window.__cinemaVoicePulse = () => {
        if (prefersReduced) return;
        voicePulseStart = performance.now();
    };

    let atmosphereMode = 'normal';
    let atmosphereOpacityMult = 1.0;
    let parallaxMult = 1.0;
    let homeDustFade = 0; // 0 on #home so PRADIPTA owns the stage cleanly
    let kineticResetTimer = null;

    window.__setAtmosphereMode = (mode) => {
        atmosphereMode = mode;
        clearTimeout(kineticResetTimer);
        if (mode === 'focus') {
            atmosphereOpacityMult = 0.35;
            parallaxMult = 0.35;
            if (typeof window.__setHeroAtmosphere === 'function') window.__setHeroAtmosphere('focus');
        } else if (mode === 'kinetic') {
            atmosphereOpacityMult = 1.25;
            parallaxMult = 1.75;
            if (typeof window.__setHeroAtmosphere === 'function') window.__setHeroAtmosphere('kinetic');
            kineticResetTimer = setTimeout(() => {
                window.__setAtmosphereMode('normal');
            }, 10000);
        } else {
            atmosphereMode = 'normal';
            atmosphereOpacityMult = 1.0;
            parallaxMult = 1.0;
            if (typeof window.__setHeroAtmosphere === 'function') window.__setHeroAtmosphere('normal');
        }
    };

    // Track horizontal scroll velocity for #projects monolith tilt
    let prevProjParallaxX = 0;
    let projVelTilt = 0;

    // ── Damped Pointer Parallax (±0.9 units on camera X/Y) ──
    let targetPtrX = 0, targetPtrY = 0;
    let ptrX = 0, ptrY = 0;
    window.addEventListener('pointermove', (e) => {
        targetPtrX = (e.clientX / window.innerWidth - 0.5) * 1.8; // -0.9 .. +0.9
        targetPtrY = (e.clientY / window.innerHeight - 0.5) * 1.8; // -0.9 .. +0.9
    }, { passive: true });

    // ── Animation Loop with Tab-Visibility Pause & Mobile 30fps Throttle ──
    let rafId = null;
    let isTabHidden = document.hidden;
    let lastCinemaRender = 0;
    let clearedHomeOnce = false;
    const clock = new THREE.Clock();

    function renderFrame() {
        if (isTabHidden) {
            rafId = null;
            return;
        }
        const now = performance.now();
        if (window.innerWidth < 768 && (now - lastCinemaRender) < 32) {
            if (!prefersReduced) rafId = requestAnimationFrame(renderFrame);
            return;
        }
        lastCinemaRender = now;
        const t = clock.getElapsedTime();

        // Damped pointer parallax (scaled by Focus/Kinetic mode)
        ptrX += (targetPtrX * parallaxMult - ptrX) * 0.06;
        ptrY += (targetPtrY * parallaxMult - ptrY) * 0.06;

        // Smooth camera interpolation (lerp)
        const lerpAmt = 0.055;
        const desiredX = targetCamX + (activeKey === 'projects' ? projectParallaxX * 0.45 : 0) + ptrX;
        const desiredY = targetCamY - ptrY;
        camera.position.x += (desiredX - camera.position.x) * lerpAmt;
        camera.position.y += (desiredY - camera.position.y) * lerpAmt;
        camera.position.z += (targetCamZ - camera.position.z) * lerpAmt;

        lookVec.x += (targetLookX - lookVec.x) * lerpAmt;
        lookVec.y += (targetLookY - lookVec.y) * lerpAmt;
        lookVec.z += (targetLookZ - lookVec.z) * lerpAmt;
        camera.lookAt(lookVec);

        // Voice Flow FOV kick (55° -> 50° -> 55° over 600ms) + subtle opacity pulse
        let pulseBoost = 0;
        if (voicePulseStart >= 0) {
            const elapsed = now - voicePulseStart;
            if (elapsed < VOICE_PULSE_MS) {
                const p = elapsed / VOICE_PULSE_MS;
                const bell = Math.sin(p * Math.PI); // 0 -> 1 -> 0
                camera.fov = BASE_FOV - bell * 5;
                camera.updateProjectionMatrix();
                pulseBoost = bell * 0.22;
            } else {
                voicePulseStart = -1;
                if (camera.fov !== BASE_FOV) {
                    camera.fov = BASE_FOV;
                    camera.updateProjectionMatrix();
                }
            }
        }

        // Smoothly hide 3D ambient dust behind #home so pure PRADIPTA owns the stage
        const fadeTarget = activeKey === 'home' ? 0 : 1;
        homeDustFade += (fadeTarget - homeDustFade) * 0.08;
        const baseAmbOp = (palette.isLight ? 0.36 : 0.42) * atmosphereOpacityMult;
        ambAccentMat.opacity = Math.min(0.85, Math.max(0, (baseAmbOp + pulseBoost) * homeDustFade));
        ambPoints.visible = ambAccentMat.opacity > 0.01;

        // Skip full WebGL render on #home once dust fades to zero (saves 100% WebGL GPU on Hero)
        if (activeKey === 'home' && !ambPoints.visible && voicePulseStart < 0) {
            if (!clearedHomeOnce) {
                renderer.render(scene, camera);
                clearedHomeOnce = true;
            }
            if (!prefersReduced) rafId = requestAnimationFrame(renderFrame);
            return;
        }
        clearedHomeOnce = false;

        fog.density += (targetFog - fog.density) * 0.05;

        // Ambient breathing constellation
        ambientGroup.rotation.y = t * 0.018;
        ambientGroup.position.y = Math.sin(t * 0.25) * 0.4;

        // Active section micro-motion
        if (projectsGroup.visible) {
            const vx = projectParallaxX - prevProjParallaxX;
            prevProjParallaxX = projectParallaxX;
            projVelTilt += (Math.max(-0.28, Math.min(0.28, vx * 0.22)) - projVelTilt) * 0.1;
            projectsGroup.position.x += (-projectParallaxX * 0.5 - projectsGroup.position.x) * 0.06;
            projectsGroup.position.y = Math.sin(t * 0.3) * 0.25;
            for (let i = 0; i < monoliths.length; i++) {
                monoliths[i].rotation.y = monoliths[i].userData.baseRotY + projVelTilt;
            }
        }
        if (tunnelGroup.visible) {
            tunnelGroup.rotation.z += (aboutTunnelAngle - tunnelGroup.rotation.z) * 0.07 + scrollDir * 0.0005;
        }
        if (gridGroup.visible) {
            gridGroup.position.z = -6 + ((t * 0.9) % 2.4);
            for (let i = 0; i < scanPulses.length; i++) {
                scanPulses[i].position.z += 0.28;
                if (scanPulses[i].position.z > 30) scanPulses[i].position.z = -30;
            }
        }
        if (skillsGroup.visible) {
            if (now > skillsBoostUntil) {
                skillsSpinBoost *= 0.94;
            }
            const mult = 1 + skillsSpinBoost * 2.4;
            torus1.rotation.z += 0.004 * mult;
            torus2.rotation.z -= 0.003 * mult;
            torus2.rotation.y = Math.PI * 0.25 + Math.sin(t * 0.2) * 0.18;
        }
        if (shardsGroup.visible) {
            for (let i = 0; i < shards.length; i++) {
                const s = shards[i];
                s.rotation.x += s.userData.rx;
                s.rotation.y += s.userData.ry;
                s.position.y = s.userData.baseY + Math.sin(t * 0.55 + s.userData.phase) * 0.45;
            }
        }
        if (contactGroup.visible) {
            haloMesh.rotation.y = t * 0.08;
            haloMesh.rotation.x = Math.sin(t * 0.2) * 0.12;
        }

        renderer.render(scene, camera);

        if (!prefersReduced) {
            rafId = requestAnimationFrame(renderFrame);
        }
    }

    document.addEventListener('visibilitychange', () => {
        isTabHidden = document.hidden;
        if (isTabHidden && rafId) {
            cancelAnimationFrame(rafId);
            rafId = null;
        } else if (!isTabHidden && !prefersReduced && !rafId) {
            clock.getDelta();
            rafId = requestAnimationFrame(renderFrame);
        }
    });

    // Debounced resize
    let rTimer = null;
    window.addEventListener('resize', () => {
        clearTimeout(rTimer);
        rTimer = setTimeout(() => {
            camera.aspect = window.innerWidth / window.innerHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(window.innerWidth, window.innerHeight, false);
            if (prefersReduced) renderer.render(scene, camera);
        }, 120);
    });

    setSectionState('home');
    window.__startCinema3D = () => {
        if (!rafId && !isTabHidden) {
            clock.getDelta();
            renderFrame();
        }
    };
    if (window.__preloaderCompleted) {
        window.__startCinema3D();
    }
};
if (typeof THREE !== 'undefined') window.__initCinema3D();

/* ============================================================
   UPGRADE 1B: TACTILE 3D SCROLL REVEALS + CURSOR TILT SHEEN
   Safe visible fallback (never stuck at opacity: 0)
   ============================================================ */
(function init3DScrollAndTilt() {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isDesktop = window.matchMedia('(min-width: 769px) and (hover: hover) and (pointer: fine)').matches;

    // 1. Creative Bidirectional Scroll Choreography (plays on scroll down, stays 100% crisp past/up)
    if (!prefersReduced && typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') {
        const bindScrollPlay = (triggerEl, tl) => {
            window.__observeCreativeReveal(triggerEl, tl);
        };

        // #certifications — Individual Curtain Reveal + Metallic Shimmer Sweep (Desktop & Mobile)
        const certItems = document.querySelectorAll('.accordion-item');
        certItems.forEach((item, idx) => {
            const certTl = gsap.fromTo(item,
                isDesktop
                    ? { y: 24, clipPath: 'inset(0 0 85% 0)', opacity: 0.25 }
                    : { y: 20, opacity: 0.25, scale: 0.98 },
                {
                    y: 0,
                    clipPath: isDesktop ? 'inset(0 0 0% 0)' : 'none',
                    scale: 1,
                    opacity: 1,
                    duration: 0.62,
                    delay: Math.min((idx % 4) * 0.04, 0.16),
                    ease: 'expo.out',
                    clearProps: 'transform,clipPath,opacity',
                    paused: true,
                    onComplete: () => {
                        item.classList.remove('is-shimmering');
                        void item.offsetWidth;
                        item.classList.add('is-shimmering');
                    }
                }
            );
            bindScrollPlay(item, certTl, 'top 94%');
        });

        // #education — Razor-thin top accent line draw (Desktop & Mobile)
        document.querySelectorAll('.edu-card').forEach((el, idx) => {
            const accentLine = el.querySelector('.edu-top-accent');
            if (accentLine) {
                const lineTl = gsap.fromTo(accentLine,
                    { scaleX: 0, transformOrigin: idx % 2 === 0 ? 'left center' : 'right center' },
                    { scaleX: 1, duration: 0.85, delay: 0.12, ease: 'expo.out', paused: true }
                );
                bindScrollPlay(el, lineTl, 'top 92%');
            }
        });

        // #skills — Physics Arena Lift + Split-Panel Inspector Cascade (Desktop & Mobile)
        const physicsBox = document.getElementById('physics-container');
        if (physicsBox) {
            const physTl = gsap.fromTo(physicsBox,
                { y: 24, scale: 0.975, opacity: 0.35 },
                { y: 0, scale: 1, opacity: 1, duration: 0.65, ease: 'expo.out', clearProps: 'transform,opacity', paused: true }
            );
            bindScrollPlay(physicsBox, physTl, 'top 92%');
        }

        const skillInspectorEl = document.getElementById('skill-inspector');
        if (skillInspectorEl) {
            const tabsAndPills = skillInspectorEl.querySelectorAll('.skill-tab-btn, .skill-inspector-head, .skill-inspector-list .tech-pill');
            const inspTl = gsap.timeline({ paused: true });
            inspTl.fromTo(skillInspectorEl,
                { y: 26, scale: 0.97, opacity: 0.25 },
                { y: 0, scale: 1, opacity: 1, duration: 0.6, ease: 'expo.out', clearProps: 'transform,opacity' }
            );
            if (tabsAndPills.length > 0) {
                inspTl.fromTo(tabsAndPills,
                    { y: 12, opacity: 0.25 },
                    { y: 0, opacity: 1, duration: 0.38, stagger: 0.025, ease: 'power3.out', clearProps: 'transform,opacity' },
                    '-=0.35'
                );
            }
            bindScrollPlay(skillInspectorEl, inspTl, 'top 93%');
        }

        // #projects Mobile — Bespoke 3-Stage Curtain Wipe + Details Cascade on Every Card
        if (!isDesktop) {
            document.querySelectorAll('.project-card').forEach((card) => {
                const rail = card.querySelector('.project-meta-rail');
                const media = card.querySelector('.project-image-wrapper');
                const detailItems = card.querySelectorAll('.massive-title, .panel-subtitle, .panel-desc, .project-schematic, .panel-tech-pills, .project-links');
                const pTl = gsap.timeline({ paused: true });
                if (rail) {
                    pTl.fromTo(rail,
                        { y: 14, opacity: 0.25 },
                        { y: 0, opacity: 1, duration: 0.42, ease: 'power3.out', clearProps: 'transform,opacity' }
                    );
                }
                if (media) {
                    pTl.fromTo(media,
                        { clipPath: 'inset(12% 0% 0% 0% round 12px)', scale: 1.03, opacity: 0.35 },
                        { clipPath: 'inset(0% 0% 0% 0% round 12px)', scale: 1, opacity: 1, duration: 0.65, ease: 'expo.out', clearProps: 'transform,clipPath,opacity' },
                        rail ? '-=0.25' : 0
                    );
                }
                if (detailItems.length > 0) {
                    pTl.fromTo(detailItems,
                        { y: 18, opacity: 0.25 },
                        { y: 0, opacity: 1, duration: 0.48, stagger: 0.05, ease: 'power3.out', clearProps: 'transform,opacity' },
                        '-=0.35'
                    );
                }
                bindScrollPlay(card, pTl, 'top 94%');
            });
        }
    }

    // 2. Smooth desktop cursor 3D perspective tilt (±5deg) + moving specular sheen
    if (prefersReduced || !isDesktop) return;

    const tiltTargets = document.querySelectorAll('.project-content, .exp-card');
    tiltTargets.forEach((card) => {
        card.classList.add('tilt-3d-card');
        let rafPending = false;
        let rx = 0, ry = 0, sx = 50, sy = 50;

        card.addEventListener('pointerenter', () => {
            card.classList.add('is-tilting');
            card.style.setProperty('--sheen-opacity', '1');
        }, { passive: true });

        card.addEventListener('pointermove', (e) => {
            const rect = card.getBoundingClientRect();
            if (rect.width === 0 || rect.height === 0) return;
            const nx = (e.clientX - rect.left) / rect.width;  // 0..1
            const ny = (e.clientY - rect.top) / rect.height;  // 0..1
            ry = (nx - 0.5) * 10;   // -5deg .. +5deg
            rx = (0.5 - ny) * 10;   // -5deg .. +5deg
            sx = nx * 100;
            sy = ny * 100;

            if (!rafPending) {
                rafPending = true;
                requestAnimationFrame(() => {
                    card.style.setProperty('--tilt-rx', `${rx.toFixed(2)}deg`);
                    card.style.setProperty('--tilt-ry', `${ry.toFixed(2)}deg`);
                    card.style.setProperty('--sheen-x', `${sx.toFixed(1)}%`);
                    card.style.setProperty('--sheen-y', `${sy.toFixed(1)}%`);
                    rafPending = false;
                });
            }
        }, { passive: true });

        card.addEventListener('pointerleave', () => {
            card.classList.remove('is-tilting');
            card.style.setProperty('--tilt-rx', '0deg');
            card.style.setProperty('--tilt-ry', '0deg');
            card.style.setProperty('--sheen-opacity', '0');
        }, { passive: true });
    });
})();

/* ============================================================
   PK · WISPR FLOW CONVERSATIONAL PORTFOLIO AI ASSISTANT (#pk-agent)
   100% Static Client-Side | Zero API Keys | Deep Knowledge Base
   ============================================================ */
(function initPKAssistant() {
    const root = document.getElementById('pk-agent');
    const trigger = document.getElementById('pk-trigger');
    const drawer = document.getElementById('pk-drawer');
    const closeBtn = document.getElementById('pk-close');
    const statusText = document.getElementById('pk-status-text');
    const feed = document.getElementById('pk-feed');
    const chips = document.querySelectorAll('#pk-chips .pk-chip');
    const composer = document.getElementById('pk-composer');
    const input = document.getElementById('pk-input');
    if (!root || !trigger || !drawer || !feed || !composer || !input) return;

    // ── Complete Verified Knowledge Base (PK_KNOWLEDGE) ──
    const PK_KNOWLEDGE = {
        profile: {
            name: 'Pradipta Khan',
            location: 'Howrah, West Bengal, India',
            roles: 'Entry-level Data Analyst, Data Engineer, SQL Developer, and AI/ML Engineer (India onsite/remote & remote international)',
            email: 'pradiptakhan005@gmail.com',
            github: 'https://github.com/pradipta2005/',
            linkedin: 'https://linkedin.com/in/pradipta-khan/',
            website: 'https://pradiptakhan.engineer/',
            contactReply: 'You can reach Pradipta by email at pradiptakhan005@gmail.com, or connect on LinkedIn (linkedin.com/in/pradipta-khan/) and GitHub (github.com/pradipta2005/). Phone details are shared privately upon request via email.',
            intro: 'Pradipta Khan is a B.Tech CSE (Data Science) graduate (graduated July 2026, 7.91 CGPA) based in Howrah, West Bengal, with hands-on internship experience at ZIDIO Development. He builds full-stack data pipelines and AI systems—flagships include DataFjord (a multi-tenant Medallion Lakehouse with 2.85s streaming AI) and Samadhan Setu (a zero-LLM multilingual civic triage portal built for BharatGen at IIT Bombay).'
        },
        education: 'B.Tech in Computer Science Engineering (Data Science) at NSHM Knowledge Campus, Durgapur (MAKAUT, 2022\u20132026 — graduated July 2026) with a 7.91 CGPA. Higher Secondary (Class XII, Science, WBCHSE, 2022) from Palaspai Anchal RamKrishna Vidya Mandir with 92.6%. Secondary (Class X, WBBSE, 2020) from the same school with 84.45%.',
        experience: 'Data Science & Analytics Intern at ZIDIO Development (Aug 2024 \u2013 Nov 2024). Cleaned and preprocessed 5,000+ structured records using Python (Pandas, NumPy) to resolve missing values, outliers, and schema inconsistencies—improving downstream data quality metrics by 23%. Also built a Scikit-learn Linear Regression model backed by statistical EDA achieving a 0.91 R\u00B2 score on validation data.',
        certifications: 'Pradipta holds 4 verified certifications and achievements: (1) Data Analytics Job Simulation — Deloitte (Forage), Jul 2025; (2) Global Hackathon Participant — NASA International Space Apps Challenge, Oct 2024; (3) AWS Academy Graduate (Data Engineering Training) — AWS Training & Certification, Feb 2024; and (4) Python for Data Science — IBM, Oct 2023.',
        skills: 'Five core pillars: Data Analytics & BI (SQL, Power BI DAX/Power Query, Tableau, Excel Pivot Tables/XLOOKUP, KPI Reporting, Data Viz); Python & Machine Learning (Pandas, NumPy, Scikit-learn, Plotly, EDA, Regression, Decision Trees, Predictive Modeling); Databases & Data Modeling (SQL Server, MySQL, PostgreSQL, Joins, CTEs, Window Functions, Stored Procedures, Star Schema, ER Modeling, Normalization); Cloud & Data Engineering (AWS S3, Lambda, Glue, Athena, EC2, Databricks, ETL, Medallion Architecture); and AI & LLM Technologies (LLMs, Prompt Engineering, RAG, Agentic AI Workflows).',
        samadhan: {
            key: 'samadhan',
            name: 'Samadhan Setu',
            projIdx: 1,
            live: 'https://samadhan-setu-topaz.vercel.app/',
            api: 'https://samadhan-setu-p4bx.onrender.com',
            overview: 'Samadhan Setu is a multilingual civic grievance portal built for the BharatGen Embeddathon at IIT Bombay—zero login walls. Citizens submit issues in regional scripts or code-mixed text (Hinglish, Banglish) with a 6-digit PIN; officers triage hazards, group cross-lingual duplicates, and view postal hotspots on an India map.',
            tech: 'Runs strictly on BharatGen param2-embedding over httpx (zero OpenAI/Gemini/LLMs/rerankers), bundled with an offline directory of 19,300 India Post PINs across 728 districts and 36 states/UTs (pincodes.json).',
            metrics: 'Offline benchmark (n=68): 89.71% Top-1 Accuracy vs. 51.47% TF-IDF (+38.24 pp), 89.05% Macro-F1 (+48.64 pp), 95.59% Recall@3 (100% non-en_hinglish), and Matryoshka 512d (4.16 MB, 4x compression) at 97.66% Top-1. Product suite: 87.50% routing (14/16), 100% out-of-scope guardrail (2/2), and 100% critical hazards (11/11).',
            languages: '15 live languages/variants: Assamese, Banglish, Bengali, English, Gujarati, Hindi, Hinglish, Kannada, Malayalam, Marathi, Odia, Punjabi, Tamil, Telugu, and Urdu—backed by 2,132 reference complaints across 26 tags.',
            limits: 'Map pins are currently district-level approximations and state lives in live_state.json. Next: PostgreSQL persistence, automated crew dispatch, and officer RBAC.'
        },
        datafjord: {
            key: 'datafjord',
            name: 'DataFjord',
            projIdx: 0,
            live: 'https://vektor-studio-lemon.vercel.app',
            api: 'https://vektor-studio.onrender.com/api/health',
            overview: 'DataFjord is a multi-tenant Medallion Lakehouse (Bronze \u2192 Silver \u2192 Gold) & AI Analytics Workbench uniting Data Vault (CSV/XLSX/Parquet), Co-Pilot (NL \u2192 SQL/Plotly/KPIs over SSE), Compute Canvas (SQL + AST-guarded Python notebook), Live Pulse BI, Model Foundry (AutoML), and a no-code visual DAG Flow Engine.',
            tech: 'Built with DuckDB OLAP, FastAPI, Next.js App Router, Supabase (zero-trust RLS + JWT), Plotly, and Scikit-learn with auto-hydrated per-tenant DuckDB workspaces and an AST-validated Python sandbox.',
            metrics: 'Sub-3s streaming AI pipeline: 2.85s uncached and 0.68s on 5-minute TTL cache hits via single-pass structured JSON planning with OpenRouter/Gemini Flash fallback.',
            limits: 'Next on the roadmap: S3/GCS/Azure Blob connectors, REST/GraphQL/Postgres/BigQuery/Snowflake ingestion, cron-scheduled DAGs with Slack/Webhook alerts, MotherDuck persistence, pgvector schema RAG, team RBAC, and Playwright/Pytest CI/CD.'
        },
        madhyamik: {
            key: 'madhyamik',
            name: 'Madhyamik AI Mitra',
            projIdx: 3,
            live: 'https://madhyamik-ai-mitra.onrender.com/',
            overview: 'Madhyamik AI Mitra (\u09AE\u09BE\u09A7\u09CD\u09AF\u09AE\u09BF\u0995 \u098F\u0986\u0987 \u09AE\u09BF\u09A4\u09CD\u09B0) is a bilingual WBBSE Class 10 study companion covering 7 subjects with a 10-Year PYQ Bank (2016\u20132026) and ABTA/WBTA frequency intelligence. Note: Render free tier takes ~30\u201345s to wake up.',
            tech: 'React 19, TypeScript 5, Vite 8, Tailwind CSS 4, Node.js 22+ Express, WebSockets (ws), Firebase Auth & Firestore. Streams via gemini-3.1-flash-lite (~1.5\u20132.5s TTFT) with fallback to gemini-3.8-flash and gemini-4-hydrogen.',
            features: 'Interactive Blackboard Teacher (Levels 1\u20135 simplification), Live Voice Viva Prep (gemini-3.8-live WS + OpenRouter + 24kHz bn-IN-BashkarNeural & bn-IN-TanishaaNeural voices, 0ms prefetch), Banglish Transliteration Engine, multi-format uploads, oEmbed YouTube grounding, PWA/Capacitor readiness, and 33 automated tests.'
        },
        warehouse: {
            key: 'warehouse',
            name: 'SQL Data Warehouse',
            projIdx: 2,
            overview: 'An end-to-end SQL Server Medallion Architecture warehouse (Bronze, Silver, Gold) using T-SQL and SSMS that processes 250,000+ CRM and ERP records into a validated star schema with sales fact and customer/product dimensions, plus 13+ T-SQL analytical scripts using window functions, recursive CTEs, and joins.'
        },
        awsetl: {
            key: 'awsetl',
            name: 'AWS ETL Pipeline',
            projIdx: 6,
            overview: 'An event-driven serverless ETL pipeline built with AWS S3, Lambda, Glue, Athena, and IAM. Raw files uploaded to S3 trigger automated transformations, get cataloged in AWS Glue, and become immediately queryable with SQL in Amazon Athena.'
        },
        phonepe: {
            key: 'phonepe',
            name: 'PhonePe BI',
            projIdx: 4,
            overview: 'PhonePe Payment Failure Diagnostics analyzes digital transactions across Recharge & Bills, Insurance, Loans, and Money Transfers using 6 SQL scripts (cleaning, failure diagnostics, retention, churn-risk, cross-sell) paired with an interactive multi-page Microsoft Power BI KPI dashboard.'
        },
        carprice: {
            key: 'carprice',
            name: 'Car Price Predictor',
            projIdx: 12,
            live: 'https://car-price-predictor-l3al.onrender.com/',
            overview: 'Trained a Scikit-learn Linear Regression model on 10,000+ used-car records with engineered mileage, age, fuel, and model features. Deployed predictions via a Flask REST API and web UI on Render.'
        }
    };

    // ── Lightweight Fuzzy / Levenshtein Matcher (1–2 char typo tolerance) ──
    function levenshtein(a, b) {
        if (a === b) return 0;
        const m = a.length, n = b.length;
        if (Math.abs(m - n) > 2) return 99;
        const dp = Array.from({ length: m + 1 }, (_, i) => [i]);
        for (let j = 1; j <= n; j++) dp[0][j] = j;
        for (let i = 1; i <= m; i++) {
            for (let j = 1; j <= n; j++) {
                dp[i][j] = a[i - 1] === b[j - 1]
                    ? dp[i - 1][j - 1]
                    : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
            }
        }
        return dp[m][n];
    }

    function hasWord(text, tokens, target) {
        if (text.includes(target)) return true;
        if (target.length < 5) return false;
        const maxDist = target.length >= 8 ? 2 : 1;
        return tokens.some(tok => tok.length >= 4 && levenshtein(tok, target) <= maxDist);
    }

    function matchAny(text, tokens, keywords) {
        return keywords.some(k => hasWord(text, tokens, k));
    }

    let lastEntity = null;
    let isOpen = false;
    let streamTimer = null;

    function scrollToSection(selector) {
        const el = document.querySelector(selector);
        if (!el) return;
        window.__scrollToTarget(el, { duration: 1.05 });
    }

    function jumpToProject(idx) {
        window.__jumpToProject(idx);
    }

    async function copyText(str, msg) {
        try {
            if (navigator.clipboard && navigator.clipboard.writeText) {
                await navigator.clipboard.writeText(str);
            }
        } catch {}
        const toast = document.getElementById('copy-toast');
        if (toast) {
            toast.textContent = msg;
            toast.classList.add('show');
            setTimeout(() => toast.classList.remove('show'), 2600);
        }
    }

    // ── Smart 7-Way Language Detection (English / Hindi / Hinglish / Bengali / Banglish / Spanish / French) ──
    const LANG_LABELS = {
        en: 'EN',
        hi: '\u0939\u093F\u0902\u0926\u0940',
        hinglish: 'HINGLISH',
        bn: '\u09AC\u09BE\u0982\u09B2\u09BE',
        banglish: 'BANGLISH',
        es: 'ES',
        fr: 'FR'
    };
    const LANG_CYCLE = ['auto', 'en', 'hinglish', 'hi', 'banglish', 'bn'];
    // All languages default to Indian accent locales (*-IN)
    const TTS_LOCALE = { en: 'en-IN', hi: 'hi-IN', hinglish: 'en-IN', bn: 'bn-IN', banglish: 'en-IN', es: 'en-IN', fr: 'en-IN' };
    let forcedLang = 'auto';
    let lastDetectedLang = 'en';
    let lastBotReply = null;
    let ttsEnabled = false;
    let cachedVoices = [];
    const langPillBtn = document.getElementById('pk-lang-pill');
    const ttsBtn = document.getElementById('pk-tts-btn');

    // Pre-warm SpeechSynthesis voices asynchronously (Chrome loads voices lazily)
    if (typeof window.speechSynthesis !== 'undefined') {
        const refreshVoices = () => {
            try { cachedVoices = window.speechSynthesis.getVoices() || []; } catch {}
        };
        refreshVoices();
        window.speechSynthesis.addEventListener?.('voiceschanged', refreshVoices);
    }

    function updateLangPill(langCode) {
        if (!langPillBtn) return;
        const lbl = LANG_LABELS[langCode] || 'EN';
        langPillBtn.textContent = forcedLang === 'auto' ? `AUTO \u00B7 ${lbl}` : lbl;
        langPillBtn.setAttribute('aria-label', forcedLang === 'auto' ? `Language mode: Auto (${lbl})` : `Language locked: ${lbl}`);
    }

    function detectInputLang(raw) {
        if (forcedLang !== 'auto') return forcedLang;
        if (!raw || !raw.trim()) return lastDetectedLang || 'en';
        if (/[\u0900-\u097F]/.test(raw)) return 'hi';
        if (/[\u0980-\u09FF]/.test(raw)) return 'bn';
        const l = raw.toLowerCase();

        const hinglishHits = (l.match(/\b(kya|kaise|kaisa|kaisi|batao|bataiye|btao|hai|hain|hun|hoon|kaun|kon|mera|meri|mere|tera|tum|aap|aapka|namaste|namaskar|kaam|chahiye|nahi|nahin|bhai|yaar|aur|kyun|kyu|kab|kahan|kaha|sakta|sakte|dikhao|dikhaye|karo|karein|kuch|sab|achha|accha|theek|thik|bohot|bahut|padhai|naukri|mein|par|se|ko|ke|ki)\b/g) || []).length;
        const banglishHits = (l.match(/\b(kemon|achho|acho|achen|bolo|bolun|bol|ache|aache|tumi|tui|apni|amar|tomar|apnar|nomoshkar|namaskar|kaj|kothay|kobe|keno|ami|amader|amra|dao|din|koro|korun|korte|parbe|parbo|parben|dekhao|bhalo|valo|khub|korbo|khabo|shomoy|chaliye|bangla|porashona|chakri|niye|ta|te|er|r|na|ei|oi|kintu|ar|sathe)\b/g) || []).length;
        const esHits = (l.match(/\b(hola|proyectos|proyecto|habilidades|experiencia|contacto|educaci[oó]n|quien|quién|eres|puedes|sobre|gracias|cómo|como|estás|trabajar|correo)\b/g) || []).length;
        const frHits = (l.match(/\b(bonjour|salut|projets|projet|comp[eé]tences|exp[eé]rience|contact|merci|comment|qui|es-tu|parler|travail|formation)\b/g) || []).length;

        // Disambiguate shared words like "ki"/"k" using score
        const bnStrong = /\b(kemon|achho|acho|achen|bolun|nomoshkar|kothay|amader|tumi|amar|tomar|bhalo|valo|parbe|parbo|dekhao|chakri|porashona|koro|korun|korbo|ache|aache)\b/.test(l);
        const hiStrong = /\b(kaise|kaisa|batao|bataiye|btao|hain|hoon|kaun|mera|meri|namaste|chahiye|nahi|nahin|bhai|yaar|kyun|kahan|sakte|dikhao|naukri|padhai|achha|bahut)\b/.test(l);

        if (bnStrong && banglishHits >= hinglishHits) return 'banglish';
        if (hiStrong && hinglishHits >= banglishHits) return 'hinglish';
        if (banglishHits >= 2 && banglishHits > hinglishHits) return 'banglish';
        if (hinglishHits >= 2 && hinglishHits > banglishHits) return 'hinglish';
        if (esHits >= 1 && esHits >= frHits) return 'es';
        if (frHits >= 1) return 'fr';
        return 'en';
    }

    function cleanForSpeech(raw) {
        return String(raw || '')
            .replace(/https?:\/\/[^\s)]+/g, 'the live link')
            .replace(/\b(?:linkedin|github)\.com\/[^\s)]+/gi, 'the profile link')
            .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, 'Pradipta’s email address')
            .replace(/\bB\.Tech\b/gi, 'B Tech')
            .replace(/\bCSE\b/g, 'Computer Science')
            .replace(/\bCGPA\b/g, 'C G P A')
            .replace(/\bSQL\b/g, 'sequel')
            .replace(/\bT-SQL\b/g, 'T sequel')
            .replace(/\bETL\b/g, 'E T L')
            .replace(/\bAPI\b/g, 'A P I')
            .replace(/\bKPIs\b/g, 'K P Is')
            .replace(/\bKPI\b/g, 'K P I')
            .replace(/\bEDA\b/g, 'E D A')
            .replace(/\bNLP\b/g, 'N L P')
            .replace(/\bLLMs\b/g, 'L L Ms')
            .replace(/\bLLM\b/g, 'L L M')
            .replace(/\bAWS\b/g, 'A W S')
            .replace(/\bBI\b/g, 'B I')
            .replace(/\bRLS\b/g, 'row level security')
            .replace(/\bRBAC\b/g, 'role based access control')
            .replace(/\bPYQ\b/g, 'previous year question')
            .replace(/\bR²\b|R²/g, 'R squared')
            .replace(/∇L/g, 'loss gradient')
            .replace(/\bpp\b/g, 'percentage points')
            .replace(/→/g, ' to ')
            .replace(/⇄|·|•|\|/g, ', ')
            .replace(/—|–/g, ', ')
            .replace(/[()[\]]/g, ', ')
            .replace(/,\s*,+/g, ',')
            .replace(/\s{2,}/g, ' ')
            .trim();
    }

    function pickIndianVoice(voices, langCode) {
        const isOnlineOrNatural = (v) => v.localService === false || /google|natural|neural|online/i.test(v.name);
        const byLang = (code) => voices.filter(v => v.lang.replace('_', '-').toLowerCase() === code.toLowerCase());
        const byPrefix = (prefix) => voices.filter(v => v.lang.replace('_', '-').toLowerCase().startsWith(prefix));
        const best = (list, nameRe) =>
            list.find(v => isOnlineOrNatural(v) && nameRe.test(v.name)) ||
            list.find(v => isOnlineOrNatural(v)) ||
            list.find(v => nameRe.test(v.name)) ||
            list[0] || null;

        // Strict script-accurate Indian accent selection (never hand Bengali/Hindi script to an English voice!)
        if (langCode === 'bn') {
            const bnIn = byLang('bn-in');
            const bnNeural = bnIn.find(v => isOnlineOrNatural(v) && /tanishaa|bashkar|nabanita|kolkata|india|google/i.test(v.name)) || bnIn.find(isOnlineOrNatural);
            if (bnNeural) return { voice: bnNeural, locale: 'bn-IN', nativeIndian: true, qualityOk: true };
            // Never play horribly robotic local or non-Indian Bengali voices
            return { voice: null, locale: 'bn-IN', nativeIndian: false, qualityOk: false };
        }
        if (langCode === 'hi') {
            const hiIn = byLang('hi-in');
            const hiNeural = hiIn.find(v => isOnlineOrNatural(v) && /swara|madhur|neerja|google|india/i.test(v.name)) || hiIn.find(isOnlineOrNatural);
            if (hiNeural) return { voice: hiNeural, locale: 'hi-IN', nativeIndian: true, qualityOk: true };
            const hiFallback = best(hiIn, /swara|madhur|google|india/i);
            return { voice: hiFallback, locale: 'hi-IN', nativeIndian: Boolean(hiFallback), qualityOk: Boolean(hiFallback) };
        }

        // English, Hinglish, Banglish, Spanish & French -> crisp Indian English (en-IN) accent
        const enIn = byLang('en-in');
        const enExact = best(enIn, /neerja|prabhat|heera|rishi|veena|ravi|india|google/i);
        if (enExact) return { voice: enExact, locale: 'en-IN', nativeIndian: true, qualityOk: true };
        const enNamed = voices.find(v => /en/i.test(v.lang) && /india|indian|rishi|heera|neerja|prabhat|ravi|veena/i.test(v.name));
        if (enNamed) return { voice: enNamed, locale: enNamed.lang, nativeIndian: true, qualityOk: true };
        const enAny = best(byPrefix('en'), /google|natural|neural|online/i);
        return { voice: enAny, locale: 'en-IN', nativeIndian: false, qualityOk: Boolean(enAny) };
    }

    let speechRunId = 0;
    let speechPauseTimer = null;

    function stopSpeech() {
        speechRunId++;
        clearTimeout(speechPauseTimer);
        if (typeof window.speechSynthesis !== 'undefined') {
            try { window.speechSynthesis.cancel(); } catch {}
        }
        ttsBtn?.classList.remove('is-speaking');
        root.classList.remove('is-speaking');
        if (statusText && statusText.textContent === 'Speaking...') statusText.textContent = 'Ready';
    }

    function speakText(text, langCode, forcePlay = false) {
        if ((!ttsEnabled && !forcePlay) || typeof window.speechSynthesis === 'undefined') return;
        const clean = cleanForSpeech(text);
        if (!clean) return;
        try {
            stopSpeech();
            const runId = speechRunId;
            const voices = cachedVoices.length ? cachedVoices : (window.speechSynthesis.getVoices() || []);
            const picked = pickIndianVoice(voices, langCode);

            // Quality guard: never torture the user with robotic/non-Indian Bengali voice
            if (!picked.qualityOk) {
                if (statusText) {
                    statusText.textContent = langCode === 'bn'
                        ? 'Best Bengali voice: Microsoft Edge'
                        : 'No natural voice on this browser';
                    setTimeout(() => { if (statusText && /Best Bengali|No natural/.test(statusText.textContent)) statusText.textContent = 'Ready'; }, 2600);
                }
                if (ttsBtn) {
                    ttsBtn.setAttribute('title', langCode === 'bn'
                        ? 'Natural Indian Bengali (bn-IN) voice unavailable in this browser — open in Microsoft Edge for Tanishaa/Bashkar Neural voice'
                        : 'No natural Indian voice available on this browser');
                }
                return;
            }

            if (ttsBtn) {
                const voiceLabel = picked.voice ? picked.voice.name : `${picked.locale} default`;
                const tip = picked.nativeIndian
                    ? `Voice replies ON · ${voiceLabel}`
                    : `Voice replies ON · Best available (${voiceLabel}). Tip: Microsoft Edge includes native Indian Neural voices (Neerja, Swara, Tanishaa).`;
                ttsBtn.setAttribute('title', tip);
            }

            // Split into complete natural sentences so speech flows smoothly with human pauses (never word-by-word)
            const sentences = clean
                .split(/(?<=[.!?।])\s+/)
                .map(s => s.trim())
                .filter(Boolean);
            if (!sentences.length) return;

            let idx = 0;
            const speakNext = () => {
                if (runId !== speechRunId || !ttsEnabled) return;
                if (idx >= sentences.length) {
                    ttsBtn?.classList.remove('is-speaking');
                    if (statusText && statusText.textContent === 'Speaking...') statusText.textContent = 'Ready';
                    return;
                }
                const utter = new SpeechSynthesisUtterance(sentences[idx++]);
                utter.lang = picked.locale;
                if (picked.voice) utter.voice = picked.voice;
                // Calm, polite conversational Indian cadence
                utter.rate = (langCode === 'bn' || langCode === 'hi') ? 0.94 : 0.96;
                utter.pitch = 1.02;
                utter.volume = 1.0;

                utter.onstart = () => {
                    if (runId !== speechRunId) return;
                    ttsBtn?.classList.add('is-speaking');
                    root.classList.add('is-speaking');
                    if (statusText) statusText.textContent = 'Speaking...';
                };
                utter.onend = () => {
                    if (runId !== speechRunId) return;
                    speechPauseTimer = setTimeout(speakNext, 130);
                };
                utter.onerror = () => {
                    if (runId !== speechRunId) return;
                    ttsBtn?.classList.remove('is-speaking');
                    root.classList.remove('is-speaking');
                    if (statusText && statusText.textContent === 'Speaking...') statusText.textContent = 'Ready';
                };
                window.speechSynthesis.speak(utter);
            };

            speakNext();
        } catch {
            ttsBtn?.classList.remove('is-speaking');
        }
    }

    const PK_I18N_REPLIES = {
        hi: {
            greet: 'नमस्ते! मैं PK हूँ — प्रदीप्त खान का AI असिस्टेंट। आप हिंदी, Hinglish, বাংলা, Banglish या English में पूछ सकते हैं (बोलकर भी)!',
            intro: 'प्रदीप्त खान हावड़ा, पश्चिम बंगाल से B.Tech CSE (Data Science) ग्रेजुएट हैं — उनकी ग्रेजुएशन जुलाई 2026 में पूरी हुई (7.91 CGPA)। वे Data Analyst, Data Engineer, SQL Developer और AI/ML Engineer रोल्स के लिए उपलब्ध हैं।',
            contact: 'आप प्रदीप्त से pradiptakhan005@gmail.com पर ईमेल के जरिए, या LinkedIn (linkedin.com/in/pradipta-khan/) और GitHub (github.com/pradipta2005/) पर जुड़ सकते हैं। फ़ोन नंबर ईमेल अनुरोध पर निजी रूप से साझा किया जाता है।',
            projects: 'प्रदीप्त के 7 मुख्य सिस्टम्स हैं: DataFjord (DuckDB Lakehouse, 2.85s AI), Samadhan Setu (IIT Bombay BharatGen NLP, 89.71% Top-1), SQL Warehouse (250K+ रिकॉर्ड), Madhyamik AI Mitra (24kHz Voice Viva), AWS ETL, PhonePe BI और Car Price Predictor।',
            samadhan: 'Samadhan Setu IIT Bombay BharatGen Embeddathon के लिए बना बहुभाषी शिकायत पोर्टल है। इसमें param2-embedding, 19,300 PINs और 15 भाषाएं हैं — 89.71% Top-1 Accuracy (+38.24 pp बनाम TF-IDF) और 97.66% Matryoshka 512d।',
            datafjord: 'DataFjord एक multi-tenant Medallion Lakehouse (Bronze → Silver → Gold) है, जो DuckDB, FastAPI, Next.js और Supabase RLS पर चलता है। AI pipeline 2.85s uncached और 0.68s cached में स्ट्रीमिंग जवाब देता है।',
            madhyamik: 'Madhyamik AI Mitra WBBSE Class 10 छात्रों के लिए द्विभाषी AI साथी है — 10-Year PYQ Bank, Blackboard Teacher, 24kHz Bengali Voice Viva और 33 स्वचालित टेस्ट्स के साथ।',
            warehouse: 'SQL Data Warehouse (SQL Server Medallion: Bronze/Silver/Gold) 250,000+ CRM और ERP रिकॉर्ड को Star Schema और 13+ T-SQL स्क्रिप्ट्स में प्रोसेस करता है।',
            awsetl: 'AWS ETL Pipeline एक serverless सिस्टम है (S3, Lambda, Glue, Athena, IAM) जो रॉ डेटा अपलोड होते ही ट्रांसफ़ॉर्म करके Athena में SQL के लिए तैयार करता है।',
            skills: 'प्रदीप्त के प्रमुख स्किल्स: SQL, Python (Pandas, NumPy, Scikit-learn, FastAPI), Power BI, Tableau, Data Warehousing (Star Schema, Medallion), AWS (S3, Lambda, Glue, Athena), और AI/LLMs/RAG/Agentic Workflows।',
            exp: 'प्रदीप्त ने ZIDIO Development में Data Science & Analytics Intern (Aug–Nov 2024) के रूप में 5,000+ रिकॉर्ड साफ़ किए (23% quality सुधार) और 0.91 R² स्कोर वाला Linear Regression मॉडल बनाया।',
            edu: 'B.Tech CSE (Data Science) — NSHM Knowledge Campus, MAKAUT (जुलाई 2026 में स्नातक, 7.91 CGPA); Class XII: 92.6% (WBCHSE, 2022); Class X: 84.45% (WBBSE, 2020)।',
            certs: 'प्रदीप्त के 4 सत्यापित प्रमाणपत्र: Deloitte Data Analytics Job Simulation (Jul 2025), NASA Space Apps Challenge (Oct 2024), AWS Academy Data Engineering (Feb 2024), और IBM Python for Data Science (Oct 2023)।'
        },
        hinglish: {
            greet: 'Namaste! Main PK hoon — Pradipta Khan ka AI assistant. Aap Hinglish, Hindi, English, Banglish ya Bengali mein type ya bolkar kuch bhi pooch sakte hain!',
            intro: 'Pradipta Khan ek B.Tech CSE (Data Science) graduate hain — unki graduation July 2026 mein complete ho chuki hai (7.91 CGPA), Howrah, West Bengal se. Ab woh entry-level Data Analyst, Data Engineer, SQL Developer aur AI/ML Engineer roles ke liye ready hain.',
            contact: 'Aap Pradipta ko pradiptakhan005@gmail.com par email kar sakte hain, ya LinkedIn (linkedin.com/in/pradipta-khan/) aur GitHub (github.com/pradipta2005/) par connect kar sakte hain. Phone number email par privately share hota hai.',
            projects: 'Pradipta ke top core projects hain: DataFjord (DuckDB Medallion Lakehouse, 2.85s AI), Samadhan Setu (IIT Bombay BharatGen NLP, 89.71% Top-1), SQL Warehouse (250K+ records), Madhyamik AI Mitra (Voice Viva), AWS ETL, PhonePe BI aur Car Price Predictor — plus 6 aur projects gallery mein!',
            samadhan: 'Samadhan Setu ek multilingual civic grievance portal hai jo IIT Bombay BharatGen Embeddathon ke liye bana — zero LLM, sirf param2-embedding, 19,300 PINs aur 15 languages! Accuracy: 89.71% Top-1 aur 97.66% Matryoshka 512d.',
            datafjord: 'DataFjord ek multi-tenant Medallion Lakehouse (Bronze → Silver → Gold) hai jo DuckDB, FastAPI, Next.js aur Supabase RLS par chalta hai. Streaming AI pipeline sirf 2.85s uncached aur 0.68s cached leta hai!',
            madhyamik: 'Madhyamik AI Mitra WBBSE Class 10 ke liye bilingual AI study companion hai — 10-Year PYQ Bank, Blackboard Teacher, 24kHz Bengali Voice Viva aur 33 automated tests ke saath.',
            warehouse: 'SQL Data Warehouse (SQL Server Medallion Architecture) 250,000+ CRM aur ERP records ko clean Star Schema aur 13+ T-SQL analytical scripts mein convert karta hai.',
            awsetl: 'AWS ETL Pipeline serverless S3 → Lambda → Glue → Athena workflow hai jo raw files upload hote hi queryable SQL tables bana deta hai.',
            skills: 'Main skills: SQL, Python (Pandas, NumPy, FastAPI, Scikit-learn), Power BI, Tableau, Star Schema & Medallion Warehousing, AWS (S3, Lambda, Glue, Athena), Databricks aur AI/LLM/RAG/Agentic Workflows.',
            exp: 'ZIDIO Development mein Data Science & Analytics Intern (Aug–Nov 2024): 5,000+ records clean karke data quality 23% improve ki, aur 0.91 R² score wala Linear Regression model banaya.',
            edu: 'B.Tech CSE (Data Science) — NSHM Knowledge Campus, MAKAUT (2022–2026, graduated July 2026, 7.91 CGPA). Class XII: 92.6% (WBCHSE), Class X: 84.45% (WBBSE).',
            certs: '4 verified certifications: Deloitte Data Analytics (Jul 2025), NASA Space Apps Challenge (Oct 2024), AWS Academy Data Engineering (Feb 2024), aur IBM Python for Data Science (Oct 2023).'
        },
        bn: {
            greet: 'নমস্কার! আমি PK — প্রদীপ্ত খাঁর AI অ্যাসিস্ট্যান্ট। বাংলা, Banglish, English, हिंदी বা Hinglish-এ লিখে বা ভয়েসে জিজ্ঞেস করতে পারেন!',
            intro: 'প্রদীপ্ত খাঁ হাওড়া, পশ্চিমবঙ্গের একজন B.Tech CSE (Data Science) স্নাতক — তাঁর গ্র্যাজুয়েশন জুলাই ২০২৬-এ সম্পন্ন হয়েছে (7.91 CGPA)। তিনি Data Analyst, Data Engineer, SQL Developer এবং AI/ML Engineer রোলের জন্য প্রস্তুত।',
            contact: 'প্রদীপ্তের সাথে pradiptakhan005@gmail.com ইমেইলে বা LinkedIn (linkedin.com/in/pradipta-khan/) ও GitHub (github.com/pradipta2005/) মাধ্যমে যোগাযোগ করতে পারেন। ফোন নম্বর ইমেইলে অনুরোধ করলে ব্যক্তিগতভাবে দেওয়া হয়।',
            projects: 'প্রদীপ্তের ৭টি মূল সিস্টেম: DataFjord (DuckDB Lakehouse, 2.85s AI), Samadhan Setu (IIT Bombay BharatGen NLP, 89.71% Top-1), SQL Warehouse (250K+ রেকর্ড), Madhyamik AI Mitra (Voice Viva), AWS ETL, PhonePe BI ও Car Price Predictor।',
            samadhan: 'Samadhan Setu IIT Bombay BharatGen Embeddathon-এর জন্য তৈরি বহুভাষিক জনঅভিযোগ পোর্টাল। এতে param2-embedding, 19,300 PINs এবং 15টি ভাষা রয়েছে — 89.71% Top-1 Accuracy এবং 97.66% Matryoshka 512d।',
            datafjord: 'DataFjord হলো DuckDB, FastAPI, Next.js ও Supabase RLS-এ তৈরি multi-tenant Medallion Lakehouse। AI pipeline 2.85s uncached এবং 0.68s cached সময়ে কাজ করে।',
            madhyamik: 'Madhyamik AI Mitra WBBSE Class 10-এর জন্য বাংলা-ইংরেজি AI সহায়ক — 10 বছরের PYQ, Blackboard Teacher, 24kHz বাংলা Voice Viva ও 33টি টেস্ট।',
            warehouse: 'SQL Data Warehouse (SQL Server Medallion: Bronze/Silver/Gold) 250,000+ CRM এবং ERP রেকর্ডকে Star Schema ও 13+ T-SQL স্ক্রিপ্টে সাজায়।',
            awsetl: 'AWS ETL Pipeline হলো serverless S3 → Lambda → Glue → Athena ওয়ার্কফ্লো যা ফাইল আপলোডের সাথে সাথে SQL কোয়েরির জন্য প্রস্তুত হয়।',
            skills: 'প্রধান দক্ষতা: SQL, Python (Pandas, NumPy, FastAPI, Scikit-learn), Power BI, Tableau, Star Schema/Medallion Modeling, AWS (S3, Lambda, Glue, Athena), এবং AI/LLM/RAG/Agentic Workflows।',
            exp: 'ZIDIO Development-এ Data Science & Analytics Intern (Aug–Nov 2024) হিসেবে 5,000+ রেকর্ড পরিষ্কার (23% উন্নতি) এবং 0.91 R² মডেল তৈরি করেছেন।',
            edu: 'B.Tech CSE (Data Science) — NSHM Knowledge Campus, MAKAUT (জুলাই ২০২৬-এ স্নাতক, 7.91 CGPA); Class XII: 92.6% (WBCHSE); Class X: 84.45% (WBBSE)।',
            certs: '৪টি যাচাইকৃত সার্টিফিকেশন: Deloitte Data Analytics (Jul 2025), NASA Space Apps Challenge (Oct 2024), AWS Academy Data Engineering (Feb 2024) ও IBM Python for Data Science (Oct 2023)।'
        },
        banglish: {
            greet: 'Nomoshkar! Ami PK — Pradipta Khan-er AI assistant. Apni Banglish, বাংলা, English, Hinglish ba Hindi-te likhe ba voice-e jiggasa korte paren!',
            intro: 'Pradipta Khan ekjon B.Tech CSE (Data Science) graduate — tar graduation July 2026-e complete hoyeche (7.91 CGPA), Howrah, West Bengal theke. Se ekhon Data Analyst, Data Engineer, SQL Developer ar AI/ML Engineer roles-er jonno ready.',
            contact: 'Pradipta-ke pradiptakhan005@gmail.com email-e, ba LinkedIn (linkedin.com/in/pradipta-khan/) ar GitHub (github.com/pradipta2005/)-e contact korte paren. Phone number email request-e privately dewa hoy.',
            projects: 'Pradipta-r 7-ta core systems: DataFjord (DuckDB Lakehouse, 2.85s AI), Samadhan Setu (IIT Bombay BharatGen NLP, 89.71% Top-1), SQL Warehouse (250K+ records), Madhyamik AI Mitra (Voice Viva), AWS ETL, PhonePe BI ar Car Price Predictor!',
            samadhan: 'Samadhan Setu holo IIT Bombay BharatGen Embeddathon-er jonno toiri multilingual civic grievance portal — zero LLM, param2-embedding, 19,300 PINs ar 15-ta language! Accuracy: 89.71% Top-1 ar 97.66% Matryoshka 512d.',
            datafjord: 'DataFjord ekta multi-tenant Medallion Lakehouse (DuckDB, FastAPI, Next.js, Supabase RLS). Streaming AI pipeline matro 2.85s uncached ar 0.68s cached somoy ney!',
            madhyamik: 'Madhyamik AI Mitra WBBSE Class 10-er jonno bilingual AI companion — 10-Year PYQ Bank, Blackboard Teacher, 24kHz Bengali Voice Viva ar 33-ta automated tests soho.',
            warehouse: 'SQL Data Warehouse (SQL Server Medallion: Bronze/Silver/Gold) 250,000+ CRM ar ERP records-ke Star Schema ar 13+ T-SQL scripts-e process kore.',
            awsetl: 'AWS ETL Pipeline holo serverless S3 → Lambda → Glue → Athena workflow jeta raw data upload korlei Athena SQL-er jonno ready hoye jay.',
            skills: 'Main skills: SQL, Python (Pandas, NumPy, FastAPI, Scikit-learn), Power BI, Tableau, Star Schema/Medallion Modeling, AWS (S3, Lambda, Glue, Athena), Databricks ar AI/LLM/RAG/Agentic Workflows.',
            exp: 'ZIDIO Development-e Data Science & Analytics Intern (Aug–Nov 2024): 5,000+ records clean kore data quality 23% barieche ar 0.91 R² score-er model baniyeche.',
            edu: 'B.Tech CSE (Data Science) — NSHM Knowledge Campus, MAKAUT (July 2026-e graduate hoyeche, 7.91 CGPA). Class XII: 92.6% (WBCHSE), Class X: 84.45% (WBBSE).',
            certs: '4-ta verified certification: Deloitte Data Analytics (Jul 2025), NASA Space Apps Challenge (Oct 2024), AWS Academy Data Engineering (Feb 2024) ar IBM Python for Data Science (Oct 2023).'
        },
        es: {
            greet: '¡Hola! Soy PK, el asistente de IA de Pradipta Khan. Puedes escribir o hablar en español, inglés, hindi, bengalí, Hinglish o Banglish.',
            intro: 'Pradipta Khan es graduado en B.Tech CSE (Ciencia de Datos) — se graduó en julio de 2026 con 7.91 CGPA en Howrah, India. Busca roles de Data Analyst, Data Engineer, SQL Developer y AI/ML Engineer.',
            contact: 'Puedes contactar a Pradipta por correo en pradiptakhan005@gmail.com o en LinkedIn (linkedin.com/in/pradipta-khan/) y GitHub (github.com/pradipta2005/).',
            projects: 'Sus proyectos principales incluyen DataFjord (Medallion Lakehouse en DuckDB, 2.85s IA), Samadhan Setu (NLP multilingüe para BharatGen IIT Bombay, 89.71% Top-1) y SQL Data Warehouse (250K+ registros).',
            skills: 'Stack principal: SQL, Python (Pandas, FastAPI, Scikit-learn), Power BI, Tableau, AWS (S3, Lambda, Glue, Athena), DuckDB, Data Warehousing y AI/LLM/RAG.',
            exp: 'Pasante de Ciencia de Datos en ZIDIO Development (Ago–Nov 2024): limpió 5,000+ registros (+23% calidad) y construyó un modelo con 0.91 R².',
            edu: 'B.Tech CSE (Data Science), MAKAUT — graduado en julio de 2026 (7.91 CGPA).',
            certs: 'Certificaciones: Deloitte Data Analytics, NASA Space Apps, AWS Academy Data Engineering e IBM Python.'
        },
        fr: {
            greet: 'Bonjour ! Je suis PK, l’assistant IA de Pradipta Khan. Vous pouvez écrire ou parler en français, anglais, hindi, bengali, Hinglish ou Banglish.',
            intro: 'Pradipta Khan est diplômé B.Tech CSE (Data Science) — diplômé en juillet 2026 (7.91 CGPA) basé à Howrah, Inde. Il cible des postes de Data Analyst, Data Engineer, SQL Developer et AI/ML Engineer.',
            contact: 'Contactez Pradipta à pradiptakhan005@gmail.com, ou via LinkedIn (linkedin.com/in/pradipta-khan/) et GitHub (github.com/pradipta2005/).',
            projects: 'Projets phares : DataFjord (Medallion Lakehouse DuckDB, IA 2.85s), Samadhan Setu (NLP multilingue IIT Bombay BharatGen, 89.71% Top-1) et SQL Warehouse (250K+ lignes).',
            skills: 'Compétences : SQL, Python (Pandas, FastAPI, Scikit-learn), Power BI, Tableau, AWS (S3, Lambda, Glue, Athena), DuckDB et AI/LLM/RAG.',
            exp: 'Stagiaire Data Science chez ZIDIO Development (Août–Nov 2024) : 5 000+ lignes nettoyées (+23% qualité) et modèle à 0.91 R².',
            edu: 'B.Tech CSE (Data Science), MAKAUT — diplômé en juillet 2026 (7.91 CGPA).',
            certs: 'Certifications : Deloitte Data Analytics, NASA Space Apps, AWS Academy Data Engineering et IBM Python.'
        }
    };

    function addUserBubble(text) {
        const div = document.createElement('div');
        div.className = 'pk-msg pk-msg--user';
        div.textContent = text;
        feed.appendChild(div);
        feed.scrollTop = feed.scrollHeight;
    }

    // XSS-safe HTML escaper + URL/email auto-linker for PK's rendered replies
    function escapeHtml(str) {
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function linkifySafe(raw) {
        let html = escapeHtml(raw);
        // Full http(s) URLs first
        html = html.replace(
            /(https?:\/\/[^\s<),]+[^\s<),.;:])/g,
            '<a class="pk-inline-link" href="$1" target="_blank" rel="noopener noreferrer">$1</a>'
        );
        // Emails (not already inside href)
        html = html.replace(
            /(?<!mailto:|">|'>)([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g,
            '<a class="pk-inline-link" href="mailto:$1">$1</a>'
        );
        // Bare known domains (when not preceded by https:// or http://)
        const bareDomains = [
            'github.com/pradipta2005/',
            'linkedin.com/in/pradipta-khan/',
            'pradiptakhan.engineer/',
            'samadhan-setu-topaz.vercel.app/',
            'samadhan-setu-topaz.vercel.app',
            'vektor-studio-lemon.vercel.app/',
            'vektor-studio-lemon.vercel.app',
            'vektor-studio.onrender.com/api/health',
            'madhyamik-ai-mitra.onrender.com/',
            'madhyamik-ai-mitra.onrender.com'
        ];
        bareDomains.forEach(dom => {
            const esc = dom.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            const re = new RegExp(`(?<!https?://|">|'>)${esc}`, 'g');
            const href = dom.endsWith('/') || dom.includes('/api/') ? `https://${dom}` : `https://${dom}/`;
            html = html.replace(re, `<a class="pk-inline-link" href="${href}" target="_blank" rel="noopener noreferrer">${dom}</a>`);
        });
        return html;
    }

    function addBotStream(text, actions = [], badges = [], langCode = lastDetectedLang) {
        clearInterval(streamTimer);
        if (statusText) statusText.textContent = 'Replying\u2026';
        root.classList.add('is-thinking');
        const div = document.createElement('div');
        div.className = 'pk-msg pk-msg--bot';
        const body = document.createElement('span');
        const cursor = document.createElement('span');
        cursor.className = 'pk-msg-cursor';
        div.appendChild(body);
        div.appendChild(cursor);
        feed.appendChild(div);
        feed.scrollTop = feed.scrollHeight;

        const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const chunks = prefersReduced ? [text] : text.match(/.{1,3}/g) || [text];
        let i = 0;

        const finish = () => {
            clearInterval(streamTimer);
            cursor.remove();
            body.innerHTML = linkifySafe(text);
            root.classList.remove('is-thinking');
            if (statusText) statusText.textContent = 'Ready';
            if (badges && badges.length > 0) {
                const strip = document.createElement('div');
                strip.className = 'pk-metric-strip';
                badges.forEach(b => {
                    const pill = document.createElement('span');
                    pill.className = 'pk-metric-badge';
                    pill.textContent = b;
                    strip.appendChild(pill);
                });
                div.appendChild(strip);
            }
            if (actions.length > 0) {
                const row = document.createElement('div');
                row.className = 'pk-msg-actions';
                actions.forEach(a => {
                    if (a.href) {
                        const link = document.createElement('a');
                        link.className = 'pk-action-pill';
                        link.href = a.href;
                        link.target = '_blank';
                        link.rel = 'noopener noreferrer';
                        link.textContent = a.label;
                        row.appendChild(link);
                    } else {
                        const btn = document.createElement('button');
                        btn.type = 'button';
                        btn.className = 'pk-action-pill';
                        btn.textContent = a.label;
                        btn.addEventListener('click', a.onClick);
                        row.appendChild(btn);
                    }
                });
                div.appendChild(row);
            }
            // Subtle per-message Copy & Listen toolbar
            const tools = document.createElement('div');
            tools.className = 'pk-msg-tools';
            const copyMsgBtn = document.createElement('button');
            copyMsgBtn.type = 'button';
            copyMsgBtn.className = 'pk-tool-btn';
            copyMsgBtn.textContent = 'Copy';
            copyMsgBtn.addEventListener('click', () => copyText(text, 'Reply copied \u2713'));
            const listenBtn = document.createElement('button');
            listenBtn.type = 'button';
            listenBtn.className = 'pk-tool-btn';
            listenBtn.textContent = 'Listen';
            listenBtn.addEventListener('click', () => speakText(text, langCode, true));
            tools.appendChild(copyMsgBtn);
            tools.appendChild(listenBtn);
            div.appendChild(tools);
            feed.scrollTop = feed.scrollHeight;
        };

        if (prefersReduced) {
            body.textContent = text;
            finish();
            return;
        }

        streamTimer = setInterval(() => {
            if (i >= chunks.length) {
                finish();
                return;
            }
            body.textContent += chunks[i++];
            feed.scrollTop = feed.scrollHeight;
        }, 18);
    }

    function resolveAnswer(raw) {
        const replyLang = detectInputLang(raw);
        lastDetectedLang = replyLang;
        updateLangPill(replyLang);
        const q = raw.toLowerCase().replace(/[^\w\s+.\-\u0900-\u097F\u0980-\u09FF\u00C0-\u017F]/g, ' ').replace(/\s+/g, ' ').trim();
        const tokens = q.split(' ').filter(Boolean);

        // Site control actions (work in EVERY language!)
        if (q.includes('dark mode') || q.includes('light mode') || q.includes('switch theme') || q === 'theme') {
            const btn = document.getElementById('theme-toggle');
            const isLight = document.documentElement.getAttribute('data-theme') === 'light';
            if ((q.includes('dark mode') && isLight) || (q.includes('light mode') && !isLight) || q.includes('switch') || q === 'theme') {
                btn?.click();
            }
            return { text: 'Done — I flipped the theme with the radial wipe.', lang: replyLang };
        }
        if (q.includes('tensor lens') || q.includes('x-ray') || q.includes('xray')) {
            window.__toggleTensorLens?.();
            return { text: 'Toggled X-Ray Tensor Lens mode (press X or Esc anytime to close).', lang: replyLang };
        }
        if (q.includes('sql playground') || q.includes('live sql') || q.includes('open sql')) {
            window.__openSqlDrawer?.('datafjord');
            return { text: 'Opened the Live SQL Pipeline Runner on DataFjord.', lang: replyLang };
        }

        // Native localized replies for Hindi, Hinglish, Bengali, Banglish, Spanish & French
        if (replyLang !== 'en' && PK_I18N_REPLIES[replyLang]) {
            const loc = PK_I18N_REPLIES[replyLang];
            const hasTopicWord = /(samadhan|bharatgen|grievance|datafjord|duckdb|lakehouse|madhyamik|mitra|wbbse|warehouse|crm|erp|aws|etl|glue|athena|skill|stack|tool|python|sql|habilidad|compétence|দক্ষতা|स्किल|experience|zidio|intern|experiencia|expérience|kaj|kaam|অভিজ্ঞতা|अनुभव|education|cgpa|college|graduat|degree|porashona|padhai|শিক্ষা|পড়া|शिक्षा|cert|nasa|deloitte|ibm|সার্টি|सर्टि|project|work|proyecto|projet|প্রজেক্ট|प्रोजेक्ट|contact|email|hire|chakri|naukri|contacto|संपर्क|যোগাযোগ)/.test(q);
            if (!hasTopicWord && /\b(hi|hello|hey|namaste|nomoshkar|namaskar|hola|bonjour|salut|kemon|kaise|kaisa|kaisi)\b/.test(q) && tokens.length <= 5) {
                return { text: loc.greet, lang: replyLang, actions: [{ label: 'View Work \u2192', onClick: () => scrollToSection('#projects') }, { label: 'Copy Email', onClick: () => copyText(PK_KNOWLEDGE.profile.email, `Copied ${PK_KNOWLEDGE.profile.email} \u2713`) }] };
            }
            if (q.includes('samadhan') || q.includes('bharatgen') || q.includes('grievance')) {
                return { text: loc.samadhan || PK_KNOWLEDGE.samadhan.overview, lang: replyLang, badges: ['89.71% Top-1', '19,300 PINs'], actions: [{ label: 'Open Live Demo \u2197', href: PK_KNOWLEDGE.samadhan.live }, { label: 'Jump to Project \u2192', onClick: () => jumpToProject(1) }] };
            }
            if (q.includes('datafjord') || q.includes('duckdb') || q.includes('lakehouse')) {
                return { text: loc.datafjord || PK_KNOWLEDGE.datafjord.overview, lang: replyLang, badges: ['2.85s Uncached', '0.68s Cached'], actions: [{ label: 'Open Live Demo \u2197', href: PK_KNOWLEDGE.datafjord.live }, { label: 'Run Live SQL \u2192', onClick: () => window.__openSqlDrawer?.('datafjord') }] };
            }
            if (q.includes('madhyamik') || q.includes('mitra') || q.includes('wbbse')) {
                return { text: loc.madhyamik || PK_KNOWLEDGE.madhyamik.overview, lang: replyLang, badges: ['10-Yr PYQ', '24kHz TTS'], actions: [{ label: 'Open Live Demo \u2197', href: PK_KNOWLEDGE.madhyamik.live }, { label: 'Jump to Project \u2192', onClick: () => jumpToProject(3) }] };
            }
            if (q.includes('warehouse') || q.includes('crm') || q.includes('erp')) {
                return { text: loc.warehouse || PK_KNOWLEDGE.warehouse.overview, lang: replyLang, badges: ['250K+ Rows', 'Star Schema'], actions: [{ label: 'Jump to Project \u2192', onClick: () => jumpToProject(2) }, { label: 'Run Live SQL \u2192', onClick: () => window.__openSqlDrawer?.('warehouse') }] };
            }
            if (q.includes('aws') || q.includes('etl') || q.includes('glue') || q.includes('athena')) {
                return { text: loc.awsetl || PK_KNOWLEDGE.awsetl.overview, lang: replyLang, badges: ['Serverless', 'AWS'], actions: [{ label: 'Jump to Project \u2192', onClick: () => jumpToProject(6) }] };
            }
            if (q.includes('skill') || q.includes('stack') || q.includes('tool') || q.includes('python') || q.includes('sql') || q.includes('habilidad') || q.includes('compétence') || q.includes('দক্ষতা') || q.includes('स्किल')) {
                scrollToSection('#skills');
                return { text: loc.skills, lang: replyLang };
            }
            if (q.includes('experience') || q.includes('zidio') || q.includes('intern') || q.includes('experiencia') || q.includes('expérience') || q.includes('kaj') || q.includes('kaam') || q.includes('অভিজ্ঞতা') || q.includes('अनुभव')) {
                scrollToSection('#experience');
                return { text: loc.exp, lang: replyLang };
            }
            if (q.includes('education') || q.includes('cgpa') || q.includes('college') || q.includes('graduat') || q.includes('degree') || q.includes('porashona') || q.includes('padhai') || q.includes('শিক্ষা') || q.includes('পড়া') || q.includes('शिक्षा')) {
                scrollToSection('#education');
                return { text: loc.edu, lang: replyLang };
            }
            if (q.includes('cert') || q.includes('nasa') || q.includes('deloitte') || q.includes('ibm') || q.includes('সার্টি') || q.includes('सर्टि')) {
                scrollToSection('#certifications');
                return { text: loc.certs, lang: replyLang };
            }
            if (q.includes('project') || q.includes('work') || q.includes('proyecto') || q.includes('projet') || q.includes('প্রজেক্ট') || q.includes('प्रोजेक्ट')) {
                scrollToSection('#projects');
                return { text: loc.projects, lang: replyLang, actions: [{ label: 'DataFjord \u2192', onClick: () => jumpToProject(0) }, { label: 'Samadhan Setu \u2192', onClick: () => jumpToProject(1) }, { label: 'Madhyamik AI \u2192', onClick: () => jumpToProject(3) }] };
            }
            if (q.includes('contact') || q.includes('email') || q.includes('hire') || q.includes('chakri') || q.includes('naukri') || q.includes('contacto') || q.includes('\u0938\u0902\u092A\u0930\u094D\u0915') || q.includes('\u09AF\u09CB\u0997\u09BE\u09AF\u09CB\u0997')) {
                return { text: loc.contact, lang: replyLang, actions: [{ label: 'Copy Email', onClick: () => copyText(PK_KNOWLEDGE.profile.email, `Copied ${PK_KNOWLEDGE.profile.email} \u2713`) }, { label: 'LinkedIn \u2197', href: PK_KNOWLEDGE.profile.linkedin }] };
            }
            return { text: `${loc.intro} ${loc.contact}`, lang: replyLang, actions: [{ label: 'Copy Email', onClick: () => copyText(PK_KNOWLEDGE.profile.email, `Copied ${PK_KNOWLEDGE.profile.email} \u2713`) }, { label: 'View Work \u2192', onClick: () => scrollToSection('#projects') }] };
        }
        if (matchAny(q, tokens, ['tour', 'walkthrough', 'guide'])) {
            const p = document.getElementById('tour-pill-wrap');
            if (p) p.hidden = false;
            document.getElementById('tour-trigger-btn')?.click();
            return { text: 'Starting the 5-step walkthrough now so you can explore every section.' };
        }
        if (matchAny(q, tokens, ['sound', 'audio', 'mute'])) {
            document.getElementById('sound-toggle')?.click();
            return { text: 'Toggled the subtle Web Audio interface sounds.' };
        }
        if (q.includes('focus mode') || q === 'focus') {
            window.__setAtmosphereMode?.('focus');
            return { text: 'Focus mode is on — I softened the 3D scene and hero wave for calm reading.' };
        }
        if (q.includes('kinetic mode') || q === 'kinetic') {
            window.__setAtmosphereMode?.('kinetic');
            return { text: 'Kinetic mode is live for 10 seconds — enjoy the boosted parallax and wordmark ripple.' };
        }
        if (q.includes('normal mode') || q.includes('reset mode')) {
            window.__setAtmosphereMode?.('normal');
            return { text: 'Back to normal atmosphere settings.' };
        }

        // Exact factual profile intents (never generic fallback, phone never disclosed publicly)
        if (matchAny(q, tokens, ['phone', 'number', 'mobile', 'call', 'whatsapp', 'email', 'mail', 'linkedin', 'github', 'website', 'contact', 'reach'])) {
            lastEntity = 'pradipta';
            return {
                text: PK_KNOWLEDGE.profile.contactReply,
                actions: [
                    { label: 'Copy Email', onClick: () => copyText(PK_KNOWLEDGE.profile.email, `Copied ${PK_KNOWLEDGE.profile.email} \u2713`) },
                    { label: 'GitHub \u2197', href: PK_KNOWLEDGE.profile.github },
                    { label: 'LinkedIn \u2197', href: PK_KNOWLEDGE.profile.linkedin }
                ]
            };
        }

        if (matchAny(q, tokens, ['preferred role', 'target role', 'roles', 'role', 'hiring', 'hire', 'open to', 'opportunity', 'job'])) {
            lastEntity = 'pradipta';
            return {
                text: `Pradipta is targeting ${PK_KNOWLEDGE.profile.roles}. ${PK_KNOWLEDGE.profile.contactReply}`,
                actions: [
                    { label: 'Copy Email', onClick: () => copyText(PK_KNOWLEDGE.profile.email, `Copied ${PK_KNOWLEDGE.profile.email} \u2713`) },
                    { label: 'GitHub \u2197', href: PK_KNOWLEDGE.profile.github },
                    { label: 'LinkedIn \u2197', href: PK_KNOWLEDGE.profile.linkedin },
                    { label: 'Contact Section \u2193', onClick: () => scrollToSection('#contact') }
                ]
            };
        }

        if (matchAny(q, tokens, ['location', 'where', 'live', 'based', 'city', 'howrah', 'west bengal', 'india'])) {
            lastEntity = 'pradipta';
            return { text: 'Pradipta is based in Howrah, West Bengal, India, and is open to onsite/remote roles across India as well as remote international opportunities.' };
        }

        if (matchAny(q, tokens, ['certifications', 'certification', 'certificates', 'certificate', 'achievements', 'achievement', 'nasa', 'deloitte', 'forage', 'ibm', 'aws academy'])) {
            scrollToSection('#certifications');
            return { text: PK_KNOWLEDGE.certifications };
        }

        if (matchAny(q, tokens, ['education', 'college', 'degree', 'cgpa', 'btech', 'b.tech', 'makaut', 'nshm', '12th', '10th', 'class xii', 'class x', 'school', 'wbchse', 'marks', 'percentage'])) {
            scrollToSection('#education');
            return { text: PK_KNOWLEDGE.education };
        }

        if (matchAny(q, tokens, ['experience', 'internship', 'intern', 'zidio', 'work history', 'r2'])) {
            scrollToSection('#experience');
            return { text: PK_KNOWLEDGE.experience };
        }

        if (matchAny(q, tokens, ['compare', 'best project', 'top project', 'strongest'])) {
            lastEntity = 'datafjord';
            return {
                text: 'DataFjord shows full-stack data engineering — a multi-tenant DuckDB Lakehouse with a 2.85s streaming AI pipeline (0.68s cached). Samadhan Setu proves applied NLP rigor — zero-LLM BharatGen vector triage at 89.71% Top-1 across 15+ Indian languages. And Madhyamik AI Mitra highlights real-time voice UX with 24kHz Bengali TTS and 33 automated tests.',
                actions: [
                    { label: 'DataFjord \u2192', onClick: () => jumpToProject(0) },
                    { label: 'Samadhan Setu \u2192', onClick: () => jumpToProject(1) },
                    { label: 'Madhyamik AI \u2192', onClick: () => jumpToProject(3) }
                ]
            };
        }

        if (q.includes('copy intro')) {
            const intro = 'Pradipta Khan \u2014 B.Tech CSE (Data Science), builds Medallion Lakehouses (DataFjord, 2.85s AI) & multilingual vector NLP systems (Samadhan Setu).';
            copyText(intro, '2-line intro copied \u2713');
            return { text: 'Copied a crisp 2-line recruiter intro for Pradipta to your clipboard.' };
        }

        // Follow-up intent flags
        const wantsLink = matchAny(q, tokens, ['link', 'live', 'demo', 'url', 'api', 'backend', 'deploy']);
        const wantsTech = matchAny(q, tokens, ['tech', 'stack', 'architect', 'architecture', 'built', 'module', 'framework']);
        const wantsMetrics = matchAny(q, tokens, ['metric', 'metrics', 'accuracy', 'score', 'fast', 'speed', 'latency', 'benchmark', 'f1']);
        const wantsLimits = matchAny(q, tokens, ['limit', 'limitation', 'limitations', 'next', 'roadmap', 'future', 'weakness']);
        const wantsLangs = matchAny(q, tokens, ['language', 'languages', 'script', 'scripts', 'bengali', 'hindi', 'tamil']);

        // Project & entity detection (with fuzzy typo tolerance + lastEntity memory)
        let explicitEntity = null;
        if (matchAny(q, tokens, ['samadhan', 'setu', 'bharatgen', 'iit bombay', 'grievance', 'param2', 'civic', 'embeddathon'])) {
            explicitEntity = 'samadhan';
        } else if (matchAny(q, tokens, ['datafjord', 'fjord', 'vektor', 'duckdb', 'lakehouse', 'compute canvas', 'live pulse'])) {
            explicitEntity = 'datafjord';
        } else if (matchAny(q, tokens, ['madhyamik', 'mitra', 'wbbse', 'blackboard', 'viva', 'banglish'])) {
            explicitEntity = 'madhyamik';
        } else if (matchAny(q, tokens, ['aws etl', 'glue', 'athena', 'lambda'])) {
            explicitEntity = 'awsetl';
        } else if (matchAny(q, tokens, ['sql warehouse', 'data warehouse', 'ssms', '250000', '250k'])) {
            explicitEntity = 'warehouse';
        } else if (matchAny(q, tokens, ['phonepe', 'payment failure', 'fintech'])) {
            explicitEntity = 'phonepe';
        } else if (matchAny(q, tokens, ['car price', 'carvalue', 'car predictor', 'used car'])) {
            explicitEntity = 'carprice';
        } else if (matchAny(q, tokens, ['pradipta', 'pradipto', 'khan', 'who is', 'about', 'resume', 'pitch', 'summary', 'who are you'])) {
            explicitEntity = 'pradipta';
        }

        const isFollowUp = wantsLink || wantsTech || wantsMetrics || wantsLimits || wantsLangs || q.includes(' it ') || q.startsWith('its ') || q.includes('its ');
        const entity = explicitEntity || (isFollowUp ? lastEntity : null);
        if (explicitEntity) lastEntity = explicitEntity;

        if (entity === 'samadhan') {
            const p = PK_KNOWLEDGE.samadhan;
            const badges = ['89.71% Top-1', '19,300 PINs', 'param2-embedding'];
            const actions = [
                { label: 'Open Live Demo \u2197', href: p.live },
                { label: 'Jump to Project \u2192', onClick: () => jumpToProject(p.projIdx) }
            ];
            if (wantsLink) return { text: `Samadhan Setu is live at ${p.live}, with its FastAPI backend at ${p.api} (GET/HEAD /api/ping).`, actions, badges };
            if (wantsTech) return { text: p.tech, actions, badges };
            if (wantsMetrics) return { text: p.metrics, actions, badges };
            if (wantsLangs) return { text: p.languages, actions, badges };
            if (wantsLimits) return { text: p.limits, actions, badges };
            return { text: `${p.overview} ${p.metrics}`, actions, badges };
        }

        if (entity === 'datafjord') {
            const p = PK_KNOWLEDGE.datafjord;
            const badges = ['2.85s Uncached', '0.68s Cached', 'DuckDB + RLS'];
            const actions = [
                { label: 'Open Live Demo \u2197', href: p.live },
                { label: 'Jump to Project \u2192', onClick: () => jumpToProject(p.projIdx) },
                { label: 'Run Live SQL \u2192', onClick: () => window.__openSqlDrawer?.('datafjord') }
            ];
            if (wantsLink) return { text: `DataFjord is live at ${p.live}, with API health at ${p.api}.`, actions, badges };
            if (wantsTech) return { text: `${p.tech} ${p.metrics}`, actions, badges };
            if (wantsMetrics) return { text: p.metrics, actions, badges };
            if (wantsLimits) return { text: p.limits, actions, badges };
            return { text: `${p.overview} ${p.metrics}`, actions, badges };
        }

        if (entity === 'madhyamik') {
            const p = PK_KNOWLEDGE.madhyamik;
            const badges = ['10-Yr PYQ', '24kHz Bengali TTS', '33 Tests'];
            const actions = [
                { label: 'Open Live Demo \u2197', href: p.live },
                { label: 'Jump to Project \u2192', onClick: () => jumpToProject(p.projIdx) }
            ];
            if (wantsLink) return { text: `Madhyamik AI Mitra is live at ${p.live} (Render free tier wakes up in ~30\u201345s).`, actions, badges };
            if (wantsTech) return { text: p.tech, actions, badges };
            if (q.includes('feature') || q.includes('voice') || q.includes('standout') || wantsMetrics) return { text: p.features, actions, badges };
            return { text: `${p.overview} ${p.features}`, actions, badges };
        }

        if (entity === 'warehouse') {
            return {
                text: PK_KNOWLEDGE.warehouse.overview,
                badges: ['250K+ Rows', '13+ T-SQL Scripts', 'Star Schema'],
                actions: [
                    { label: 'Jump to Project \u2192', onClick: () => jumpToProject(PK_KNOWLEDGE.warehouse.projIdx) },
                    { label: 'Run Live SQL \u2192', onClick: () => window.__openSqlDrawer?.('warehouse') }
                ]
            };
        }

        if (entity === 'awsetl') {
            return {
                text: PK_KNOWLEDGE.awsetl.overview,
                badges: ['S3 \u2192 Glue \u2192 Athena', 'Serverless ETL'],
                actions: [{ label: 'Jump to Project \u2192', onClick: () => jumpToProject(PK_KNOWLEDGE.awsetl.projIdx) }]
            };
        }

        if (entity === 'phonepe') {
            return {
                text: PK_KNOWLEDGE.phonepe.overview,
                badges: ['4 Services', '6 SQL Scripts', 'Power BI'],
                actions: [{ label: 'Jump to Project \u2192', onClick: () => jumpToProject(PK_KNOWLEDGE.phonepe.projIdx) }]
            };
        }

        if (entity === 'carprice') {
            return {
                text: PK_KNOWLEDGE.carprice.overview,
                badges: ['10K+ Records', 'Flask REST API'],
                actions: [
                    { label: 'Open Live Demo \u2197', href: PK_KNOWLEDGE.carprice.live },
                    { label: 'Jump to Project \u2192', onClick: () => jumpToProject(PK_KNOWLEDGE.carprice.projIdx) }
                ]
            };
        }

        if (entity === 'pradipta') {
            return {
                text: PK_KNOWLEDGE.profile.intro,
                actions: [
                    { label: 'Copy Email', onClick: () => copyText(PK_KNOWLEDGE.profile.email, `Copied ${PK_KNOWLEDGE.profile.email} \u2713`) },
                    { label: 'LinkedIn \u2197', href: PK_KNOWLEDGE.profile.linkedin },
                    { label: 'View Work \u2192', onClick: () => scrollToSection('#projects') }
                ]
            };
        }

        // All projects overview
        if (matchAny(q, tokens, ['projects', 'project', 'portfolio', 'built', 'work'])) {
            scrollToSection('#projects');
            return {
                text: 'Pradipta\u2019s 7 core systems include Samadhan Setu (IIT Bombay BharatGen NLP, 89.71% Top-1), DataFjord (DuckDB Medallion Lakehouse, 2.85s AI), Madhyamik AI Mitra (bilingual WBBSE + Voice Viva), SQL Data Warehouse (250k+ CRM/ERP records), AWS ETL Pipeline (S3/Lambda/Glue/Athena), PhonePe BI (6 SQL scripts + Power BI), and Car Price Predictor (10k+ records, Flask API)—plus 6 more projects in the gallery.',
                actions: [
                    { label: 'DataFjord \u2192', onClick: () => jumpToProject(0) },
                    { label: 'Samadhan Setu \u2192', onClick: () => jumpToProject(1) },
                    { label: 'AWS ETL \u2192', onClick: () => jumpToProject(6) }
                ]
            };
        }

        // Skills & individual category jumps
        const skillMap = [
            { keys: ['python', 'pandas', 'numpy', 'fastapi', 'streamlit', 'plotly'], cat: 'Python' },
            { keys: ['machine learning', 'ml', 'regression', 'scikit', 'eda'], cat: 'Machine Learning' },
            { keys: ['aws', 'cloud', 'etl', 's3', 'databricks'], cat: 'Cloud & Data Engineering' },
            { keys: ['ai', 'llm', 'rag', 'agent', 'prompt'], cat: 'AI & LLM Technologies' },
            { keys: ['sql', 'database', 'postgres', 'mysql', 'star schema'], cat: 'Databases & Data Modeling' },
            { keys: ['power bi', 'tableau', 'excel', 'analytics', 'kpi'], cat: 'Data Analytics & BI' }
        ];
        for (const s of skillMap) {
            if (matchAny(q, tokens, s.keys)) {
                scrollToSection('#skills');
                window.triggerSkillCategory?.(s.cat);
                window.__cinemaSkillsBoost?.();
                return { text: `Opened ${s.cat} in Skills. Overall, ${PK_KNOWLEDGE.skills}` };
            }
        }
        if (matchAny(q, tokens, ['skills', 'skill', 'stack', 'tools', 'technologies'])) {
            scrollToSection('#skills');
            return { text: PK_KNOWLEDGE.skills };
        }

        return {
            text: `${PK_KNOWLEDGE.profile.intro} ${PK_KNOWLEDGE.profile.contactReply}`,
            actions: [
                { label: 'Copy Email', onClick: () => copyText(PK_KNOWLEDGE.profile.email, `Copied ${PK_KNOWLEDGE.profile.email} \u2713`) },
                { label: 'View Work \u2192', onClick: () => scrollToSection('#projects') }
            ]
        };
    }

    const historyList = document.getElementById('pk-history-list');
    const recentPrompts = [];
    const transcriptLog = [];

    function pushHistory(text) {
        if (!historyList) return;
        recentPrompts.unshift(text);
        if (recentPrompts.length > 8) recentPrompts.pop();
        historyList.innerHTML = '';
        recentPrompts.forEach(item => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'pk-hist-btn';
            b.textContent = item;
            b.title = item;
            b.addEventListener('click', () => submitQuery(item));
            historyList.appendChild(b);
        });
    }

    function submitQuery(raw) {
        const text = (raw || '').trim();
        if (!text) return;
        if (window.__cinemaVoicePulse) window.__cinemaVoicePulse();
        if (window.__pkSound) window.__pkSound.whoosh();
        addUserBubble(text);
        transcriptLog.push(`User: ${text}`);
        pushHistory(text);
        input.value = '';
        const res = resolveAnswer(text);
        lastBotReply = { text: res.text, lang: res.lang || lastDetectedLang };
        transcriptLog.push(`PK: ${res.text}`);
        setTimeout(() => {
            addBotStream(res.text, res.actions || [], res.badges || [], lastBotReply.lang);
            speakText(res.text, lastBotReply.lang);
        }, 120);
    }

    // Live language pill cycling & input typing auto-detection preview
    if (langPillBtn) {
        langPillBtn.addEventListener('click', () => {
            const idx = LANG_CYCLE.indexOf(forcedLang);
            forcedLang = LANG_CYCLE[(idx + 1) % LANG_CYCLE.length];
            const preview = forcedLang === 'auto' ? detectInputLang(input.value) : forcedLang;
            updateLangPill(preview);
            if (window.__pkSound) window.__pkSound.tick();
        });
    }
    if (ttsBtn) {
        ttsBtn.addEventListener('click', () => {
            if (typeof window.speechSynthesis === 'undefined') {
                addBotStream('Spoken replies are not supported in this browser.');
                return;
            }
            ttsEnabled = !ttsEnabled;
            ttsBtn.classList.toggle('is-active', ttsEnabled);
            ttsBtn.setAttribute('aria-pressed', ttsEnabled ? 'true' : 'false');
            ttsBtn.setAttribute('title', ttsEnabled ? 'Voice replies ON — click to mute' : 'Voice replies OFF — click to enable');
            ttsBtn.setAttribute('aria-label', ttsEnabled ? 'Voice replies on. Click to mute' : 'Voice replies off. Click to enable');
            if (ttsEnabled) {
                if (statusText) statusText.textContent = 'Voice replies ON';
                if (lastBotReply?.text) speakText(lastBotReply.text, lastBotReply.lang);
                else setTimeout(() => { if (statusText && statusText.textContent === 'Voice replies ON') statusText.textContent = 'Ready'; }, 1200);
            } else {
                stopSpeech();
                if (statusText) statusText.textContent = 'Voice muted';
                setTimeout(() => { if (statusText && statusText.textContent === 'Voice muted') statusText.textContent = 'Ready'; }, 1100);
            }
            if (window.__pkSound) window.__pkSound.tick();
        });
    }
    input.addEventListener('input', () => {
        if (forcedLang === 'auto') updateLangPill(detectInputLang(input.value));
    });

    // ── Wispr Flow Voice Query Engine (Web Speech API, zero API keys, live waveform) ──
    const micBtn = document.getElementById('pk-mic-btn');
    const voiceBar = document.getElementById('pk-voice-bar');
    const voiceStatus = document.getElementById('pk-voice-status');
    const voiceCancel = document.getElementById('pk-voice-cancel');
    const vLangBtns = document.querySelectorAll('.pk-vlang-btn');
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    let recognition = null;
    let isListening = false;
    let voiceLocale = 'en-IN';
    let lastVoiceTranscript = '';

    const setListeningUI = (active, statusMsg) => {
        isListening = active;
        if (micBtn) {
            micBtn.classList.toggle('is-listening', active);
            micBtn.setAttribute('aria-pressed', active ? 'true' : 'false');
        }
        if (voiceBar) voiceBar.hidden = !active;
        if (voiceStatus && statusMsg) voiceStatus.textContent = statusMsg;
        if (statusText) statusText.textContent = active ? 'Listening...' : 'Ready';
    };

    const stopVoice = (cancelOnly = false) => {
        if (recognition) {
            try { cancelOnly ? recognition.abort() : recognition.stop(); } catch {}
        }
        setListeningUI(false, 'Listening… speak naturally');
    };

    vLangBtns.forEach(vb => {
        vb.addEventListener('click', () => {
            voiceLocale = vb.getAttribute('data-vlang') || 'en-IN';
            vLangBtns.forEach(b => b.classList.toggle('is-active', b === vb));
            if (isListening) {
                stopVoice(true);
                setTimeout(startVoice, 120);
            }
            if (window.__pkSound) window.__pkSound.tick();
        });
    });

    const startVoice = () => {
        if (!SpeechRec) {
            addBotStream('Voice dictation needs Chrome, Edge, or Safari with SpeechRecognition support. You can type in English, हिंदी, বাংলা, Hinglish, or Banglish right below.');
            return;
        }
        if (forcedLang === 'hi') voiceLocale = 'hi-IN';
        else if (forcedLang === 'bn') voiceLocale = 'bn-IN';
        vLangBtns.forEach(b => b.classList.toggle('is-active', b.getAttribute('data-vlang') === voiceLocale));

        try {
            recognition = new SpeechRec();
            recognition.lang = voiceLocale;
            recognition.continuous = false;
            recognition.interimResults = true;
            lastVoiceTranscript = '';

            recognition.onstart = () => {
                setListeningUI(true, `Listening (${voiceLocale})… speak naturally`);
                if (window.__pkSound) window.__pkSound.whoosh();
            };

            recognition.onresult = (e) => {
                let interim = '';
                let finalStr = '';
                for (let i = e.resultIndex; i < e.results.length; i++) {
                    const chunk = e.results[i][0].transcript;
                    if (e.results[i].isFinal) finalStr += chunk;
                    else interim += chunk;
                }
                const combined = (finalStr || interim).trim();
                if (combined) {
                    lastVoiceTranscript = combined;
                    input.value = combined;
                    if (forcedLang === 'auto') updateLangPill(detectInputLang(combined));
                    if (voiceStatus) voiceStatus.textContent = `“${combined}”`;
                }
                if (finalStr.trim()) {
                    const toSend = finalStr.trim();
                    stopVoice(false);
                    setTimeout(() => submitQuery(toSend), 180);
                }
            };

            recognition.onerror = (err) => {
                stopVoice(true);
                if (err.error === 'not-allowed' || err.error === 'service-not-allowed') {
                    addBotStream('Microphone permission was blocked. Allow microphone access in your browser address bar to use Wispr Flow voice input.');
                } else if (err.error === 'no-speech') {
                    if (statusText) statusText.textContent = 'No speech detected';
                    setTimeout(() => { if (statusText && !isListening) statusText.textContent = 'Ready'; }, 1600);
                }
            };

            recognition.onend = () => {
                if (isListening) setListeningUI(false, 'Listening… speak naturally');
                if (lastVoiceTranscript && input.value.trim() === lastVoiceTranscript && !isListening) {
                    // Fallback submit if browser ended stream without marking final
                }
            };

            recognition.start();
        } catch {
            stopVoice(true);
            addBotStream('Could not start voice capture right now. Please check your microphone and try again.');
        }
    };

    micBtn?.addEventListener('click', () => {
        if (isListening) stopVoice(false);
        else startVoice();
    });
    voiceCancel?.addEventListener('click', () => {
        input.value = '';
        stopVoice(true);
    });

    // ── Workspace Modes (compact | wide | full) + Drag-to-Resize ──
    let currentMode = 'compact';
    const modeBtns = drawer.querySelectorAll('.pk-mode-btn');
    const resizeHandle = document.getElementById('pk-resize-handle');
    const clearChatBtn = document.getElementById('pk-clear-chat');
    const exitFullBtn = document.getElementById('pk-exit-full');
    const contextSectionEl = document.getElementById('pk-context-section');
    const contextAskBtn = document.getElementById('pk-context-ask');
    const railBtns = drawer.querySelectorAll('.pk-rail-btn');

    function setMode(mode) {
        currentMode = mode;
        drawer.setAttribute('data-mode', mode);
        root.classList.toggle('is-fullscreen', mode === 'full');
        if (exitFullBtn) exitFullBtn.hidden = (mode !== 'full');
        if (mode !== 'compact') {
            drawer.style.width = '';
            drawer.style.height = '';
        } else {
            restoreSavedSize();
        }
        modeBtns.forEach(b => b.classList.toggle('is-active-mode', b.getAttribute('data-pk-mode') === mode));
        if (mode === 'full' && window.__pkSound) window.__pkSound.chime();
        else if (window.__pkSound) window.__pkSound.tick();
    }

    if (exitFullBtn) {
        exitFullBtn.addEventListener('click', () => setMode('compact'));
    }

    function restoreSavedSize() {
        try {
            const raw = localStorage.getItem('pk_agent_size');
            if (!raw || window.innerWidth < 768 || currentMode !== 'compact') return;
            const sz = JSON.parse(raw);
            if (sz && sz.w && sz.h) {
                const maxSafeH = Math.max(320, window.innerHeight - 176);
                drawer.style.width = `${Math.max(340, Math.min(900, sz.w))}px`;
                drawer.style.height = `${Math.max(320, Math.min(maxSafeH, sz.h))}px`;
            }
        } catch {}
    }

    modeBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const target = btn.getAttribute('data-pk-mode') || 'compact';
            setMode(target === currentMode && target === 'full' ? 'compact' : target);
        });
    });

    // Freeform Drag-to-Resize (top-right handle, pointermove + rAF)
    if (resizeHandle) {
        let dragging = false;
        let startX = 0, startY = 0, startW = 390, startH = 520;
        let rafPending = false;
        let nextW = 390, nextH = 520;

        resizeHandle.addEventListener('pointerdown', (e) => {
            if (currentMode === 'full' || window.innerWidth < 768) return;
            e.preventDefault();
            dragging = true;
            const rect = drawer.getBoundingClientRect();
            startX = e.clientX;
            startY = e.clientY;
            startW = rect.width;
            startH = rect.height;
            resizeHandle.setPointerCapture?.(e.pointerId);
        });

        window.addEventListener('pointermove', (e) => {
            if (!dragging) return;
            const maxSafeH = Math.max(320, window.innerHeight - 176);
            nextW = Math.max(340, Math.min(900, startW + (e.clientX - startX)));
            nextH = Math.max(320, Math.min(maxSafeH, startH + (startY - e.clientY)));
            if (!rafPending) {
                rafPending = true;
                requestAnimationFrame(() => {
                    drawer.style.width = `${Math.round(nextW)}px`;
                    drawer.style.height = `${Math.round(nextH)}px`;
                    rafPending = false;
                });
            }
        }, { passive: true });

        window.addEventListener('pointerup', () => {
            if (!dragging) return;
            dragging = false;
            try {
                localStorage.setItem('pk_agent_size', JSON.stringify({ w: Math.round(nextW), h: Math.round(nextH) }));
            } catch {}
        });
    }

    // Clear Chat
    if (clearChatBtn) {
        clearChatBtn.addEventListener('click', () => {
            stopSpeech();
            lastBotReply = null;
            feed.innerHTML = '';
            transcriptLog.length = 0;
            addBotStream('Chat cleared. Ask me anything about Pradipta, his projects, or skills.');
            if (window.__pkSound) window.__pkSound.tick();
        });
    }

    // Live Context-Aware Section Strip synced with #nav-active-section
    const navActiveRef = document.getElementById('nav-active-section');
    const syncContextSection = () => {
        if (contextSectionEl && navActiveRef) {
            contextSectionEl.textContent = navActiveRef.textContent.trim();
        }
    };
    if (navActiveRef && typeof MutationObserver !== 'undefined') {
        new MutationObserver(syncContextSection).observe(navActiveRef, { childList: true, characterData: true, subtree: true });
        syncContextSection();
    }
    if (contextAskBtn) {
        contextAskBtn.addEventListener('click', () => {
            const lbl = (contextSectionEl?.textContent || '').toLowerCase();
            if (lbl.includes('work')) submitQuery('Show all 7 core projects');
            else if (lbl.includes('about')) submitQuery('Who is Pradipta and what are his preferred roles?');
            else if (lbl.includes('experience')) submitQuery('Tell me about his experience');
            else if (lbl.includes('skill')) submitQuery('List his skills and stack');
            else if (lbl.includes('education')) submitQuery('Tell me about his education and CGPA');
            else if (lbl.includes('cert')) submitQuery('List all certifications');
            else if (lbl.includes('contact')) submitQuery('How can I hire or contact Pradipta?');
            else submitQuery('Who is Pradipta?');
        });
    }

    railBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const q = btn.getAttribute('data-q');
            if (q) submitQuery(q);
        });
    });

    restoreSavedSize();
    modeBtns.forEach(b => b.classList.toggle('is-active-mode', b.getAttribute('data-pk-mode') === 'compact'));

    // Auto-compact minimized capsule past #home (only mutates DOM on threshold cross)
    let wasCompactScroll = null;
    const syncCompactCapsule = () => {
        const compact = window.scrollY > 280 && !isOpen;
        if (compact !== wasCompactScroll) {
            wasCompactScroll = compact;
            root.classList.toggle('is-compact-scroll', compact);
        }
    };
    syncCompactCapsule();
    window.addEventListener('scroll', syncCompactCapsule, { passive: true });

    function openDrawer() {
        isOpen = true;
        root.classList.add('is-open');
        trigger.setAttribute('aria-expanded', 'true');
        drawer.hidden = false;
        if (feed.children.length === 0) {
            addBotStream("Hey, I'm PK — Pradipta's AI assistant. Ask or speak in English, हिंदी, বাংলা, Hinglish, Banglish, Spanish, or French!");
        }
        input.focus();
    }

    function closeDrawer(restoreFocus = false) {
        if (isListening) stopVoice(true);
        stopSpeech();
        isOpen = false;
        // Always exit fullscreen/workspace shell on close so the PK revisit trigger stays visible & clickable
        if (currentMode !== 'compact' || root.classList.contains('is-fullscreen')) {
            currentMode = 'compact';
            drawer.setAttribute('data-mode', 'compact');
            root.classList.remove('is-fullscreen');
            if (exitFullBtn) exitFullBtn.hidden = true;
            modeBtns.forEach(b => b.classList.toggle('is-active-mode', b.getAttribute('data-pk-mode') === 'compact'));
            drawer.style.width = '';
            drawer.style.height = '';
            restoreSavedSize();
        }
        root.classList.remove('is-open');
        trigger.setAttribute('aria-expanded', 'false');
        drawer.hidden = true;
        syncCompactCapsule();
        if (restoreFocus && trigger) trigger.focus();
    }

    trigger.addEventListener('click', () => (isOpen ? closeDrawer(false) : openDrawer()));
    if (closeBtn) closeBtn.addEventListener('click', () => closeDrawer(true));
    composer.addEventListener('submit', (e) => {
        e.preventDefault();
        submitQuery(input.value);
    });
    chips.forEach(chip => {
        chip.addEventListener('click', () => {
            const q = chip.getAttribute('data-q');
            if (q) submitQuery(q);
        });
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && isOpen) {
            if (currentMode === 'full') {
                setMode('compact');
            } else {
                closeDrawer(true);
            }
        } else if (e.code === 'Space' && !e.ctrlKey && !e.metaKey && !e.altKey) {
            const activeEl = document.activeElement;
            const tag = (activeEl?.tagName || '').toLowerCase();
            if (['input', 'textarea', 'select', 'button', 'a'].includes(tag) || activeEl?.isContentEditable || activeEl?.closest?.('[role="button"], [role="tab"]')) return;
            const cmdBackdrop = document.getElementById('cmd-palette-backdrop');
            const menuOverlayEl = document.getElementById('menu-overlay');
            if ((cmdBackdrop && !cmdBackdrop.hidden) || (menuOverlayEl && menuOverlayEl.style.pointerEvents === 'all')) return;
            e.preventDefault();
            if (!isOpen) openDrawer();
            else input.focus();
        }
    });
})();

/* ============================================================
   CINEMATIC TITLE CARD CHOREOGRAPHY (#home)
   ============================================================ */
window.__playHeroTitleSequence = function () {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || typeof gsap === 'undefined') return;

    const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });

    // 0.0s: PRADIPTA particles swirl & lock into formation immediately
    if (typeof window.__restartHeroSwirl === 'function') window.__restartHeroSwirl();

    // 0.0s: Volumetric spotlight & silk aura breathe in gently (scale: 1.06 -> 1.0)
    tl.fromTo('.hero-spotlight-cone, .hero-mesh-aura',
        { scale: 1.06, opacity: 0.55 },
        { scale: 1, opacity: 1, duration: 1.15, clearProps: 'transform,opacity' },
        0
    );

    // 0.55s: Top status line fades up subtly
    tl.fromTo('.hero-status-line',
        { y: 14, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.72, clearProps: 'transform,opacity' },
        0.55
    );

    // 0.75s: Tagline + quiet-luxury CTAs glide up with weighted expo.out
    tl.fromTo('.hero-tagline, .content.hero-kayzee-content .hero-cta-row',
        { y: 20, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.85, stagger: 0.09, clearProps: 'transform,opacity' },
        0.75
    );

    // 1.0s: Corner telemetry & scroll line fade softly into place
    tl.fromTo('.hero-crosshair, .hero-edge-telemetry',
        { opacity: 0, y: 10 },
        { opacity: (i, el) => el.classList.contains('hero-crosshair') ? 0.45 : 1, y: 0, duration: 0.75, clearProps: 'transform,opacity' },
        1.0
    );
};

/* ============================================================
   SNAPSHOT & FLAGSHIP CARDS (#vf-pitch-card & #vf-best-card)
   ============================================================ */
(function initRecruiterSnapshotCards() {
    const pitchCard = document.getElementById('vf-pitch-card');
    const pitchClose = document.getElementById('vf-pitch-close');
    const pitchCopy = document.getElementById('vf-pitch-copy');
    const pitchWork = document.getElementById('vf-pitch-work');
    const bestCard = document.getElementById('vf-best-card');
    const bestClose = document.getElementById('vf-best-close');

    if (pitchClose && pitchCard) {
        pitchClose.addEventListener('click', () => { pitchCard.hidden = true; });
    }
    if (pitchCopy) {
        pitchCopy.addEventListener('click', () => {
            document.querySelector('.copy-email-btn')?.click();
        });
    }
    if (pitchWork && pitchCard) {
        pitchWork.addEventListener('click', () => {
            pitchCard.hidden = true;
            window.__scrollToTarget?.('#projects', { duration: 1.0 });
        });
    }
    if (bestClose && bestCard) {
        bestClose.addEventListener('click', () => { bestCard.hidden = true; });
    }
    document.querySelectorAll('.vf-jump-proj').forEach(btn => {
        btn.addEventListener('click', () => {
            const idx = parseInt(btn.getAttribute('data-proj-idx') || '0', 10);
            if (bestCard) bestCard.hidden = true;
            window.__jumpToProject?.(idx);
        });
    });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            if (pitchCard && !pitchCard.hidden) pitchCard.hidden = true;
            if (bestCard && !bestCard.hidden) bestCard.hidden = true;
        }
    });
})();

/* ============================================================
   SCROLL-DRIVEN CHAPTER TRANSITIONS (Safe, sticky-preserving)
   ============================================================ */
(function initChapterDepthTransitions() {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isDesktop = window.matchMedia('(min-width: 769px)').matches;
    if (prefersReduced || !isDesktop || typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') return;

    // Never transform #education (breaks position: sticky on #edu-card-1); fade gently on arrival only
    const chapters = ['#experience', '#skills', '#certifications', '#contact'];
    chapters.forEach((sel) => {
        const sec = document.querySelector(sel);
        if (!sec) return;
        gsap.fromTo(sec,
            { opacity: 0.9 },
            {
                opacity: 1,
                duration: 0.6,
                ease: 'power2.out',
                clearProps: 'opacity',
                scrollTrigger: {
                    trigger: sec,
                    start: 'top 90%',
                    toggleActions: 'play none none none',
                    once: true
                }
            }
        );
    });
})();

/* ============================================================
   TACTILE MICRO-SOUND ENGINE (Muted by Default, Pure Web Audio API)
   Zero external MP3 downloads
   ============================================================ */
(function initMicroSoundEngine() {
    const toggleBtn = document.getElementById('sound-toggle');
    let audioCtx = null;
    let enabled = false;

    function ensureCtx() {
        if (!audioCtx) {
            const Ctx = window.AudioContext || window.webkitAudioContext;
            if (Ctx) audioCtx = new Ctx();
        }
        if (audioCtx && audioCtx.state === 'suspended') {
            audioCtx.resume().catch(() => {});
        }
        return audioCtx;
    }

    function playTick() {
        if (!enabled) return;
        const ctx = ensureCtx();
        if (!ctx) return;
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(920, now);

        osc.type = 'sine';
        osc.frequency.setValueAtTime(420, now);
        osc.frequency.exponentialRampToValueAtTime(190, now + 0.045);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.028, now + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.055);
    }

    function playChime() {
        if (!enabled) return;
        const ctx = ensureCtx();
        if (!ctx) return;
        const now = ctx.currentTime;
        [392, 523.25].forEach((freq, i) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(freq, now + i * 0.04);
            gain.gain.setValueAtTime(0.0001, now + i * 0.04);
            gain.gain.linearRampToValueAtTime(0.024, now + i * 0.04 + 0.03);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.04 + 0.42);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(now + i * 0.04);
            osc.stop(now + i * 0.04 + 0.44);
        });
    }

    function playWhoosh() {
        if (!enabled) return;
        const ctx = ensureCtx();
        if (!ctx) return;
        const now = ctx.currentTime;
        const bufferSize = Math.floor(ctx.sampleRate * 0.18);
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
        }
        const noise = ctx.createBufferSource();
        noise.buffer = buffer;

        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.Q.setValueAtTime(1.8, now);
        filter.frequency.setValueAtTime(320, now);
        filter.frequency.exponentialRampToValueAtTime(1250, now + 0.16);

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.04, now + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        noise.start(now);
    }

    window.__pkSound = { tick: playTick, chime: playChime, whoosh: playWhoosh };

    if (toggleBtn) {
        toggleBtn.addEventListener('click', () => {
            enabled = !enabled;
            toggleBtn.classList.toggle('is-enabled', enabled);
            toggleBtn.setAttribute('aria-pressed', enabled ? 'true' : 'false');
            toggleBtn.title = enabled ? 'Sound on (click to mute)' : 'Sound off (click to enable)';
            if (enabled) {
                ensureCtx();
                playChime();
            }
        });
    }

    // Whisper-soft hover/click tick on interactive controls
    document.addEventListener('pointerenter', (e) => {
        if (!enabled || !e.target || !e.target.closest) return;
        if (e.target.closest('.hero-cta, .action-btn, .skill-tab-btn, .vf-chip, .topbar-menu-btn, .topbar-theme-btn')) {
            playTick();
        }
    }, true);
})();

/* ============================================================
   MASKED HEADLINE REVEALS (Marquee is now pure 60fps CSS)
   ============================================================ */
(function initOpticalLuxuryMotion() {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    // Masked Headline + Eyebrow Reveals (replays cleanly on scroll down, stays crisp upward)
    if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') return;
    document.querySelectorAll('.pre-title').forEach(pre => {
        if (pre.closest('#projects')) return;
        const preTl = gsap.fromTo(pre,
            { x: -16, opacity: 0.25 },
            { x: 0, opacity: 1, duration: 0.65, ease: 'expo.out', clearProps: 'transform,opacity', paused: true }
        );
        window.__observeCreativeReveal(pre, preTl);
    });

    const headings = document.querySelectorAll('.main-title, .footer-headline');
    headings.forEach(h => {
        if (h.closest('#about') || h.closest('#projects') || h.querySelector('.headline-mask')) return;
        const inner = document.createElement('span');
        inner.className = 'headline-mask-inner';
        while (h.firstChild) inner.appendChild(h.firstChild);
        const mask = document.createElement('span');
        mask.className = 'headline-mask';
        mask.appendChild(inner);
        h.appendChild(mask);

        const hTl = gsap.fromTo(inner,
            { yPercent: 105 },
            { yPercent: 0, duration: 0.78, ease: 'expo.out', clearProps: 'transform', paused: true }
        );
        window.__observeCreativeReveal(h, hTl);
    });
})();

/* ============================================================
   AI-OS FEATURE 1: RAYCAST / LINEAR-STYLE ⌘K COMMAND PALETTE
   ============================================================ */
(function initCommandPalette() {
    const backdrop = document.getElementById('cmd-palette-backdrop');
    const paletteEl = document.getElementById('cmd-palette');
    const input = document.getElementById('cmd-input');
    const listEl = document.getElementById('cmd-list');
    const triggerBtn = document.getElementById('cmd-palette-btn');
    if (!backdrop || !paletteEl || !input || !listEl) return;

    function jumpToProject(idx) {
        window.__jumpToProject(idx);
    }

    function jumpToSkill(catName) {
        const el = document.getElementById('skills');
        if (el) window.__scrollToTarget(el, { duration: 1.0 });
        if (typeof window.triggerSkillCategory === 'function') window.triggerSkillCategory(catName);
        if (typeof window.__cinemaSkillsBoost === 'function') window.__cinemaSkillsBoost();
    }

    const ITEMS = [
        // 13 Projects
        { title: 'DataFjord', sub: 'Medallion Lakehouse & AI Workbench (duckdb, supabase, sse)', tag: 'Project 01', run: () => jumpToProject(0) },
        { title: 'Samadhan Setu', sub: 'BharatGen IIT Bombay Civic NLP (bharat, multilingual, vector)', tag: 'Project 02', run: () => jumpToProject(1) },
        { title: 'SQL Warehouse', sub: 'SQL Server Medallion Star Schema (sql, crm, erp, t-sql)', tag: 'Project 03', run: () => jumpToProject(2) },
        { title: 'Madhyamik AI', sub: 'Bilingual Study & Voice Viva (wbbse, bengali, gemini, tts)', tag: 'Project 04', run: () => jumpToProject(3) },
        { title: 'PhonePe BI', sub: 'Payment Failure Diagnostics (power bi, sql, fintech, kpi)', tag: 'Project 05', run: () => jumpToProject(4) },
        { title: 'Plotiva 2.0', sub: 'No-Code AutoML Workbench (python, streamlit, sklearn)', tag: 'Project 06', run: () => jumpToProject(5) },
        { title: 'AWS ETL Pipeline', sub: 'Serverless S3, Lambda, Glue & Athena (aws, cloud, etl)', tag: 'Project 07', run: () => jumpToProject(6) },
        { title: 'LEGO Set Explorer', sub: 'Historical Catalog Analysis (mysql, power bi, dax)', tag: 'Project 08', run: () => jumpToProject(7) },
        { title: 'Restaurant Order Analysis', sub: 'SQL CTEs & Window Functions (sql, menu, basket)', tag: 'Project 09', run: () => jumpToProject(8) },
        { title: 'Client Portfolio', sub: 'Editorial Photography Showcase (html, css, js, vercel)', tag: 'Project 10', run: () => jumpToProject(9) },
        { title: 'Customer Behavior EDA', sub: 'Cohort & Spend Insights (python, pandas, seaborn)', tag: 'Project 11', run: () => jumpToProject(10) },
        { title: 'AI Career Builder Pro', sub: 'Gemini Resume & Interview Suite (ai, gemini, python)', tag: 'Project 12', run: () => jumpToProject(11) },
        { title: 'CarValue Pro', sub: 'Used-Vehicle Regression API (flask, sklearn, ml)', tag: 'Project 13', run: () => jumpToProject(12) },

        // 6 Skill Categories
        { title: 'Data Analytics & BI', sub: 'SQL, Power BI, Tableau, Excel, KPIs', tag: 'Skill', run: () => jumpToSkill('Data Analytics & BI') },
        { title: 'Python', sub: 'Pandas, NumPy, FastAPI, Plotly, Streamlit', tag: 'Skill', run: () => jumpToSkill('Python') },
        { title: 'Machine Learning', sub: 'Regression, Decision Trees, Clustering, EDA', tag: 'Skill', run: () => jumpToSkill('Machine Learning') },
        { title: 'Databases & Data Modeling', sub: 'SQL Server, MySQL, PostgreSQL, Star Schema', tag: 'Skill', run: () => jumpToSkill('Databases & Data Modeling') },
        { title: 'Cloud & Data Engineering', sub: 'AWS (S3, Lambda, Glue, Athena), Databricks, ETL', tag: 'Skill', run: () => jumpToSkill('Cloud & Data Engineering') },
        { title: 'AI & LLM Technologies', sub: 'LLMs, Prompt Engineering, RAG, Agentic AI', tag: 'Skill', run: () => jumpToSkill('AI & LLM Technologies') },

        // Quick Actions
        { title: 'Copy Email', sub: 'pradiptakhan005@gmail.com', tag: 'Action', run: () => document.querySelector('.copy-email-btn')?.click() },
        { title: 'Switch Theme (Radial Wipe)', sub: 'Toggle Dark / Light mode  ·  Shortcut: T', tag: 'Action', run: () => document.getElementById('theme-toggle')?.click() },
        { title: 'Toggle Tensor Field Engine', sub: 'Show / hide atmospheric chapter-morphing canvas', tag: 'Action', run: () => { if (typeof window.__toggleNeuralTrail === 'function') window.__toggleNeuralTrail(); } },
        { title: 'Toggle X-Ray Tensor Lens', sub: 'Inspect live DOM wireframes, bounds & FPS  ·  Shortcut: X', tag: 'Action', run: () => { if (typeof window.__toggleTensorLens === 'function') window.__toggleTensorLens(); } },
        { title: 'Open Projects Index View', sub: 'Switch Selected Work to filterable table  ·  Shortcut: I', tag: 'Action', run: () => { const el = document.getElementById('projects'); if (el) window.__scrollToTarget(el, { duration: 0.7 }); document.querySelector('#projects-view-toggle .view-toggle-btn[data-view="index"]')?.click(); } },
        { title: 'Open Projects Gallery View', sub: 'Switch Selected Work to horizontal reel  ·  Shortcut: G', tag: 'Action', run: () => { const el = document.getElementById('projects'); if (el) window.__scrollToTarget(el, { duration: 0.7 }); document.querySelector('#projects-view-toggle .view-toggle-btn[data-view="gallery"]')?.click(); } },
        { title: 'Next / Previous Section', sub: 'Press J (next) or K (previous) anywhere on page', tag: 'Shortcut', run: () => { if (typeof window.__stepChapter === 'function') window.__stepChapter(1); } },
        { title: 'Start 5-Step Tour', sub: 'Launch guided portfolio walkthrough', tag: 'Action', run: () => { const p = document.getElementById('tour-pill-wrap'); if (p) p.hidden = false; document.getElementById('tour-trigger-btn')?.click(); } },
        { title: 'Toggle Micro-Sounds', sub: 'Pure Web Audio API feedback', tag: 'Action', run: () => document.getElementById('sound-toggle')?.click() },
        { title: '30-Second Recruiter Pitch', sub: 'Open executive snapshot card', tag: 'Action', run: () => { const c = document.getElementById('vf-pitch-card'); if (c) c.hidden = false; } },
        { title: 'Open Live SQL Pipeline Runner', sub: 'Inspect simulated DuckDB & Warehouse queries', tag: 'Action', run: () => { if (typeof window.__openSqlDrawer === 'function') window.__openSqlDrawer('datafjord'); } },
        { title: 'Open GitHub', sub: 'github.com/pradipta2005', tag: 'Link', run: () => window.open('https://github.com/pradipta2005', '_blank', 'noopener,noreferrer') },
        { title: 'Open LinkedIn', sub: 'linkedin.com/in/pradipta-khan', tag: 'Link', run: () => window.open('https://linkedin.com/in/pradipta-khan', '_blank', 'noopener,noreferrer') }
    ];

    let filtered = ITEMS.slice();
    let activeIdx = 0;

    function render() {
        listEl.innerHTML = '';
        if (filtered.length === 0) {
            listEl.innerHTML = '<div class="cmd-empty">No matching projects, skills, or actions.</div>';
            return;
        }
        filtered.forEach((item, i) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'cmd-item' + (i === activeIdx ? ' is-active' : '');
            btn.setAttribute('role', 'option');
            btn.innerHTML = `
                <span class="cmd-item-left">
                    <span class="cmd-item-title">${item.title}</span>
                    <span class="cmd-item-sub">${item.sub}</span>
                </span>
                <span class="cmd-item-tag">${item.tag}</span>
            `;
            btn.addEventListener('click', () => {
                closePalette();
                item.run();
                if (window.__pkSound) window.__pkSound.tick();
            });
            listEl.appendChild(btn);
        });
    }

    function openPalette() {
        backdrop.hidden = false;
        input.value = '';
        filtered = ITEMS.slice();
        activeIdx = 0;
        render();
        input.focus();
        if (typeof gsap !== 'undefined') {
            gsap.fromTo(paletteEl, { y: -14, scale: 0.97, opacity: 0 }, { y: 0, scale: 1, opacity: 1, duration: 0.24, ease: 'power3.out' });
        }
    }

    function closePalette() {
        backdrop.hidden = true;
    }

    input.addEventListener('input', () => {
        const q = input.value.toLowerCase().trim();
        filtered = q
            ? ITEMS.filter(it => (it.title + ' ' + it.sub + ' ' + it.tag).toLowerCase().includes(q))
            : ITEMS.slice();
        activeIdx = 0;
        render();
    });

    input.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            if (filtered.length) activeIdx = (activeIdx + 1) % filtered.length;
            render();
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            if (filtered.length) activeIdx = (activeIdx - 1 + filtered.length) % filtered.length;
            render();
        } else if (e.key === 'Enter') {
            e.preventDefault();
            const choice = filtered[activeIdx];
            if (choice) {
                closePalette();
                choice.run();
            }
        } else if (e.key === 'Escape') {
            e.preventDefault();
            closePalette();
        }
    });

    backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) closePalette();
    });

    if (triggerBtn) triggerBtn.addEventListener('click', openPalette);

    document.addEventListener('keydown', (e) => {
        if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
            e.preventDefault();
            if (backdrop.hidden) openPalette();
            else closePalette();
        } else if (e.key === 'Escape' && !backdrop.hidden) {
            closePalette();
        }
    });
})();

/* ============================================================
   AI-OS FEATURE 2: IDE-STYLE CODE & ARCHITECTURE INSPECTOR
   Tabs: query.sql | architecture.txt | benchmarks.json + Copy
   ============================================================ */
(function initSqlPlayground() {
    const drawer = document.getElementById('sql-drawer');
    const closeBtn = document.getElementById('sql-drawer-close');
    const queryCode = document.getElementById('sql-query-code');
    const runBtn = document.getElementById('sql-run-btn');
    const copyBtn = document.getElementById('sql-copy-btn');
    const presetsRow = document.getElementById('sql-presets-row');
    const statusEl = document.getElementById('sql-status');
    const resultWrap = document.getElementById('sql-result-wrap');
    if (!drawer || !queryCode || !runBtn || !statusEl || !resultWrap) return;

    const PRESETS = {
        datafjord: {
            label: 'DuckDB local preview',
            sql: `SELECT layer, latency_s, notes\nFROM datafjord_metrics\nORDER BY latency_s ASC;`,
            headers: ['layer', 'latency_s', 'notes'],
            rows: [
                ['Gold Cache Hit', '0.68s', 'Instant SSE repeat'],
                ['Uncached AI Stream', '2.85s', 'Down from 99.05s'],
                ['Bronze \u2192 Silver \u2192 Gold', '1.12s', 'AST-guarded DuckDB']
            ]
        },
        warehouse: {
            label: 'SQL Server Star Schema',
            sql: `SELECT schema_layer, table_name, role\nFROM dw_catalog\nORDER BY schema_layer;`,
            headers: ['schema_layer', 'table_name', 'role'],
            rows: [
                ['bronze', 'crm_erp_raw', '250,000+ raw rows'],
                ['silver', 'crm_erp_clean', 'Typed & deduplicated'],
                ['gold', 'fact_sales / dim_*', '13+ T-SQL views']
            ]
        }
    };

    const ARCH_TXT = `[BRONZE]  Raw CSV / XLSX / Parquet / CRM & ERP feeds\n   \u2502\n   \u25BC  Validate schema \u00B7 Deduplicate \u00B7 Clean types\n[SILVER]  Normalized DuckDB & SQL Server staging\n   \u2502\n   \u25BC  Star schema joins \u00B7 RLS tenant isolation\n[GOLD]    fact_sales, dim_* \u00B7 KPI BI \u00B7 2.85s AI SSE`;

    const BENCH_JSON = `{\n  "datafjord": {\n    "uncached_ai_s": 2.85,\n    "cached_ai_s": 0.68,\n    "baseline_s": 99.05\n  },\n  "sql_warehouse": {\n    "crm_erp_rows": "250,000+",\n    "analytics_scripts": "13+"\n  },\n  "samadhan_setu": {\n    "top1_accuracy": "89.71%",\n    "macro_f1": "89.05%",\n    "matryoshka_512d": "97.66%"\n  }\n}`;

    let activePreset = 'datafjord';
    let activeTab = 'query';
    let runTimer = null;

    function renderIDE() {
        drawer.querySelectorAll('.ide-tab-btn').forEach(btn => {
            const on = btn.getAttribute('data-ide-tab') === activeTab;
            btn.classList.toggle('active', on);
            btn.setAttribute('aria-selected', on ? 'true' : 'false');
        });
        if (presetsRow) presetsRow.hidden = (activeTab !== 'query');
        runBtn.hidden = (activeTab !== 'query');

        if (activeTab === 'query') {
            const p = PRESETS[activePreset] || PRESETS.datafjord;
            queryCode.textContent = p.sql;
            statusEl.textContent = `Ready \u00B7 ${p.label}`;
        } else if (activeTab === 'arch') {
            queryCode.textContent = ARCH_TXT;
            resultWrap.hidden = true;
            statusEl.textContent = 'architecture.txt \u00B7 Medallion lineage';
        } else {
            queryCode.textContent = BENCH_JSON;
            resultWrap.hidden = true;
            statusEl.textContent = 'benchmarks.json \u00B7 Verified metrics';
        }
    }

    function loadPreset(key) {
        activePreset = key in PRESETS ? key : 'datafjord';
        activeTab = 'query';
        resultWrap.hidden = true;
        resultWrap.innerHTML = '';
        drawer.querySelectorAll('.sql-preset-btn').forEach(btn => {
            btn.classList.toggle('active', btn.getAttribute('data-sql-preset') === activePreset);
        });
        renderIDE();
    }

    function openDrawer(presetKey) {
        loadPreset(presetKey || 'datafjord');
        drawer.hidden = false;
    }
    window.__openSqlDrawer = openDrawer;

    document.querySelectorAll('.sql-inspect-btn').forEach(btn => {
        btn.addEventListener('click', () => openDrawer(btn.getAttribute('data-sql-preset')));
    });
    drawer.querySelectorAll('.sql-preset-btn').forEach(btn => {
        btn.addEventListener('click', () => loadPreset(btn.getAttribute('data-sql-preset')));
    });
    drawer.querySelectorAll('.ide-tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            activeTab = btn.getAttribute('data-ide-tab') || 'query';
            renderIDE();
            if (window.__pkSound) window.__pkSound.tick();
        });
    });
    if (copyBtn) {
        copyBtn.addEventListener('click', async () => {
            try {
                if (navigator.clipboard && navigator.clipboard.writeText) {
                    await navigator.clipboard.writeText(queryCode.textContent || '');
                }
            } catch {}
            const old = copyBtn.textContent;
            copyBtn.textContent = 'Copied \u2713';
            setTimeout(() => { copyBtn.textContent = old; }, 1600);
        });
    }
    if (closeBtn) closeBtn.addEventListener('click', () => { drawer.hidden = true; });

    runBtn.addEventListener('click', () => {
        clearTimeout(runTimer);
        if (window.__pkSound) window.__pkSound.tick();
        statusEl.textContent = 'Running query\u2026';
        resultWrap.hidden = true;
        runTimer = setTimeout(() => {
            const p = PRESETS[activePreset];
            const headHtml = p.headers.map(h => `<th>${h}</th>`).join('');
            const bodyHtml = p.rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('');
            resultWrap.innerHTML = `<table class="sql-table"><thead><tr>${headHtml}</tr></thead><tbody>${bodyHtml}</tbody></table>`;
            resultWrap.hidden = false;
            statusEl.textContent = `3 rows returned \u00B7 42ms (simulated)`;
            if (window.__pkSound) window.__pkSound.chime();
        }, 280);
    });
})();

/* ============================================================
   [ GALLERY / INDEX ] VIEW TOGGLE IN #projects
   Dynamically reads all 13 .project-card nodes (zero dup data)
   ============================================================ */
(function initProjectsIndexToggle() {
    const wrapperEl = document.getElementById('projects');
    const toggle = document.getElementById('projects-view-toggle');
    const indexView = document.getElementById('projects-index-view');
    const filterBar = document.getElementById('pi-filter-bar');
    const reelBar = document.getElementById('projects-reel-bar');
    const reelDotsWrap = document.getElementById('projects-reel-dots');
    if (!wrapperEl || !toggle || !indexView) return;

    // Build clickable gallery progress reel dots (01–13)
    if (reelDotsWrap) {
        reelDotsWrap.innerHTML = '';
        document.querySelectorAll('.project-card').forEach((card, idx) => {
            const title = card.querySelector('.massive-title')?.textContent?.trim() || `Project ${idx + 1}`;
            const dot = document.createElement('button');
            dot.type = 'button';
            dot.className = 'reel-dot' + (idx === 0 ? ' is-active' : '');
            dot.setAttribute('aria-label', `Jump to ${String(idx + 1).padStart(2, '0')} ${title}`);
            dot.title = `${String(idx + 1).padStart(2, '0')} · ${title}`;
            dot.addEventListener('click', () => {
                window.__jumpToProject?.(idx);
                if (window.__pkSound) window.__pkSound.tick();
            });
            reelDotsWrap.appendChild(dot);
        });
    }

    // Editorial Floating Showcase Preview for desktop Index rows (60fps spring follower, never killed)
    let previewBox = document.getElementById('pi-hover-preview');
    if (!previewBox) {
        previewBox = document.createElement('div');
        previewBox.id = 'pi-hover-preview';
        previewBox.className = 'pi-hover-preview';
        previewBox.setAttribute('aria-hidden', 'true');
        previewBox.innerHTML = `
            <div class="pi-preview-inner">
                <div class="pi-preview-badges">
                    <span class="pi-preview-num"></span>
                    <span class="pi-preview-metric"></span>
                </div>
                <div class="pi-preview-media">
                    <img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='1' height='1'/%3E" alt="" loading="lazy">
                </div>
                <div class="pi-preview-caption">
                    <div class="pi-preview-copy">
                        <span class="pi-preview-title"></span>
                        <span class="pi-preview-cat"></span>
                    </div>
                    <span class="pi-preview-cta">View &nearr;</span>
                </div>
            </div>`;
        document.body.appendChild(previewBox);
    }
    const previewImg = previewBox.querySelector('img');
    const previewNumEl = previewBox.querySelector('.pi-preview-num');
    const previewMetricEl = previewBox.querySelector('.pi-preview-metric');
    const previewTitleEl = previewBox.querySelector('.pi-preview-title');
    const previewCatEl = previewBox.querySelector('.pi-preview-cat');
    const canHoverPreview = window.matchMedia('(hover: hover) and (pointer: fine)').matches && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let pxCur = 0, pyCur = 0, pxTgt = 0, pyTgt = 0, pRot = 0, lastPreviewX = 0;
    let previewActive = false, previewRaf = null;
    const PV_W = 344, PV_H = 292, PV_PAD = 22;

    const computePreviewPos = (clientX, clientY) => {
        let px = clientX + 38;
        if (px + PV_W + PV_PAD > window.innerWidth) px = clientX - PV_W - 38;
        px = Math.max(PV_PAD, Math.min(window.innerWidth - PV_W - PV_PAD, px));
        let py = clientY - PV_H * 0.5;
        py = Math.max(PV_PAD + 56, Math.min(window.innerHeight - PV_H - PV_PAD, py));
        return { x: px, y: py };
    };

    const tickPreview = () => {
        const dx = pxTgt - pxCur, dy = pyTgt - pyCur;
        pxCur += dx * 0.16;
        pyCur += dy * 0.16;
        pRot += (0 - pRot) * 0.12;
        const rY = Math.max(-11, Math.min(11, dx * 0.09 + pRot * 1.6));
        const rX = Math.max(-8, Math.min(8, -dy * 0.06));
        previewBox.style.transform = `translate3d(${pxCur.toFixed(1)}px, ${pyCur.toFixed(1)}px, 0) perspective(900px) rotateX(${rX.toFixed(2)}deg) rotateY(${rY.toFixed(2)}deg) rotate(${(pRot * 0.45).toFixed(2)}deg)`;
        if (previewActive || Math.abs(dx) > 0.3 || Math.abs(dy) > 0.3 || Math.abs(pRot) > 0.05) {
            previewRaf = requestAnimationFrame(tickPreview);
        } else {
            previewRaf = null;
        }
    };

    const startPreviewLoop = () => {
        if (!previewRaf) previewRaf = requestAnimationFrame(tickPreview);
    };

    function hideIndexPreview() {
        previewActive = false;
        previewBox.classList.remove('is-visible');
    }

    if (canHoverPreview) {
        indexView.addEventListener('pointermove', (e) => {
            if (indexView.hidden) {
                hideIndexPreview();
                return;
            }
            const pos = computePreviewPos(e.clientX, e.clientY);
            const vx = e.clientX - lastPreviewX;
            lastPreviewX = e.clientX;
            pxTgt = pos.x;
            pyTgt = pos.y;
            if (previewActive) {
                pRot = Math.max(-3.6, Math.min(3.6, vx * 0.15));
                startPreviewLoop();
            }
        }, { passive: true });
        indexView.addEventListener('mouseleave', hideIndexPreview);
        window.addEventListener('blur', hideIndexPreview);
        if (typeof IntersectionObserver !== 'undefined') {
            new IntersectionObserver((entries) => {
                if (!entries[0].isIntersecting) hideIndexPreview();
            }, { threshold: 0.01 }).observe(indexView);
        }
    }

    const PROJECT_DOMAIN_MAP = [
        'data', // 01 DataFjord
        'ai',   // 02 Samadhan Setu
        'data', // 03 SQL Warehouse
        'ai',   // 04 Madhyamik AI
        'bi',   // 05 PhonePe BI
        'ml',   // 06 Plotiva
        'data', // 07 AWS ETL
        'bi',   // 08 Lego Explorer
        'bi',   // 09 Order Analysis
        'ml',   // 10 Client Portfolio
        'bi',   // 11 Behavior EDA
        'ai',   // 12 Career AI
        'ml'    // 13 CarValue Pro
    ];
    let activeFilter = 'all';

    function buildIndexTable() {
        indexView.innerHTML = '';
        const head = document.createElement('div');
        head.className = 'pi-head';
        head.innerHTML = '<span>#</span><span>Project</span><span>Key Metric</span><span>Primary Stack</span><span>Links</span><span></span>';
        indexView.appendChild(head);

        document.querySelectorAll('.project-card').forEach((card, cardIdx) => {
            const num = card.querySelector('.panel-number')?.textContent?.trim() || '';
            const cat = card.querySelector('.project-cat-pill')?.textContent?.trim() || '';
            const title = card.querySelector('.massive-title')?.textContent?.trim() || '';
            const metric = card.querySelector('.project-metric-pill')?.textContent?.trim() || '';
            const subtitle = card.querySelector('.panel-subtitle')?.textContent?.trim() || '';
            const desc = card.querySelector('.panel-desc')?.textContent?.trim() || '';
            const arch = card.querySelector('.project-schematic')?.textContent?.replace(/\s+/g, ' ').trim() || '';
            const coverSrc = card.querySelector('.project-image-wrapper img, .project-cover img')?.getAttribute('src') || '';
            const pills = Array.from(card.querySelectorAll('.panel-tech-pills .tech-pill')).slice(0, 3).map(p => p.textContent.trim()).join(' · ');
            const links = Array.from(card.querySelectorAll('.project-links a')).map(a => ({
                label: a.textContent.trim(),
                href: a.getAttribute('href')
            }));
            const domain = PROJECT_DOMAIN_MAP[cardIdx] || 'ml';

            const row = document.createElement('div');
            row.className = 'pi-row';
            row.dataset.domain = domain;

            const mainBtn = document.createElement('button');
            mainBtn.type = 'button';
            mainBtn.className = 'pi-row-main';
            mainBtn.setAttribute('aria-expanded', 'false');

            const linksHtml = links.map(l => `<a class="pi-link" href="${l.href}" target="_blank" rel="noopener noreferrer">${l.label}</a>`).join('');
            mainBtn.innerHTML = `
                <span class="pi-num">${num}</span>
                <span class="pi-title-wrap">
                    <span class="pi-title">${title}</span>
                    ${cat ? `<span class="pi-cat">${cat}</span>` : ''}
                </span>
                <span class="pi-metric">${metric}</span>
                <span class="pi-stack">${pills}</span>
                <span class="pi-links">${linksHtml}<button type="button" class="pi-link pi-case-btn" data-cs-idx="${cardIdx}">Case Study</button></span>
                <span class="pi-expand-glyph" aria-hidden="true">+</span>
            `;
            mainBtn.querySelectorAll('a').forEach(a => a.addEventListener('click', (e) => e.stopPropagation()));
            mainBtn.querySelector('.pi-case-btn')?.addEventListener('click', (e) => {
                e.stopPropagation();
                window.__openCaseStudy?.(cardIdx);
            });

            if (canHoverPreview && coverSrc) {
                row.addEventListener('pointerenter', (e) => {
                    if (indexView.hidden || !wrapperEl.classList.contains('is-index-mode')) return;
                    const pos = computePreviewPos(e.clientX, e.clientY);
                    if (!previewActive) {
                        pxCur = pos.x;
                        pyCur = pos.y;
                        pRot = 0;
                        previewBox.style.transform = `translate3d(${pxCur.toFixed(1)}px, ${pyCur.toFixed(1)}px, 0) rotate(0deg)`;
                    }
                    pxTgt = pos.x;
                    pyTgt = pos.y;
                    lastPreviewX = e.clientX;

                    if (previewImg.getAttribute('src') !== coverSrc) {
                        previewImg.classList.add('is-swapping');
                        previewImg.onload = () => previewImg.classList.remove('is-swapping');
                        previewImg.src = coverSrc;
                        if (previewImg.complete) previewImg.classList.remove('is-swapping');
                    }
                    if (previewNumEl) previewNumEl.textContent = num || String(cardIdx + 1).padStart(2, '0');
                    if (previewMetricEl) {
                        previewMetricEl.textContent = metric;
                        previewMetricEl.style.display = metric ? '' : 'none';
                    }
                    if (previewTitleEl) previewTitleEl.textContent = title;
                    if (previewCatEl) previewCatEl.textContent = cat || 'Featured System';

                    previewActive = true;
                    previewBox.classList.add('is-visible');
                    startPreviewLoop();
                });
                row.addEventListener('pointerleave', hideIndexPreview);
                row.addEventListener('click', hideIndexPreview);
            }

            const drawer = document.createElement('div');
            drawer.className = 'pi-drawer';
            drawer.hidden = true;
            drawer.innerHTML = `
                <div class="pi-drawer-body">
                    <div><strong>${subtitle}</strong> &mdash; ${desc}</div>
                    ${arch ? `<div class="pi-drawer-arch">${arch}</div>` : ''}
                </div>
                ${coverSrc ? `<div class="pi-drawer-thumb"><img src="${coverSrc}" alt="${title} preview" loading="lazy"></div>` : ''}
            `;

            mainBtn.addEventListener('click', () => {
                const opening = drawer.hidden;
                indexView.querySelectorAll('.pi-drawer').forEach(d => { d.hidden = true; });
                indexView.querySelectorAll('.pi-row').forEach(r => r.classList.remove('is-expanded'));
                indexView.querySelectorAll('.pi-row-main').forEach(b => b.setAttribute('aria-expanded', 'false'));
                if (opening) {
                    drawer.hidden = false;
                    row.classList.add('is-expanded');
                    mainBtn.setAttribute('aria-expanded', 'true');
                    if (window.__pkSound) window.__pkSound.tick();
                }
            });

            row.appendChild(mainBtn);
            row.appendChild(drawer);
            indexView.appendChild(row);
        });
    }

    buildIndexTable();

    if (filterBar) {
        filterBar.querySelectorAll('.pi-filter-btn').forEach(fbtn => {
            fbtn.addEventListener('click', () => {
                activeFilter = fbtn.getAttribute('data-filter') || 'all';
                filterBar.querySelectorAll('.pi-filter-btn').forEach(b => b.classList.toggle('active', b === fbtn));
                const visibleRows = [];
                indexView.querySelectorAll('.pi-row').forEach(row => {
                    const match = activeFilter === 'all' || row.dataset.domain === activeFilter;
                    row.hidden = !match;
                    if (match) visibleRows.push(row);
                });
                if (typeof gsap !== 'undefined' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
                    gsap.fromTo(visibleRows, { y: 12, opacity: 0 }, { y: 0, opacity: 1, duration: 0.34, stagger: 0.025, ease: 'power3.out', clearProps: 'transform,opacity' });
                }
                if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.refresh();
                if (window.__pkSound) window.__pkSound.tick();
            });
        });
    }

    toggle.querySelectorAll('.view-toggle-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const view = btn.getAttribute('data-view');
            const isIndex = view === 'index';
            const alreadyIndex = wrapperEl.classList.contains('is-index-mode');
            if (isIndex === alreadyIndex) return;

            toggle.querySelectorAll('.view-toggle-btn').forEach(b => {
                const active = b === btn;
                b.classList.toggle('active', active);
                b.setAttribute('aria-pressed', active ? 'true' : 'false');
            });
            wrapperEl.classList.toggle('is-index-mode', isIndex);
            indexView.hidden = !isIndex;
            if (filterBar) filterBar.hidden = !isIndex;
            if (reelBar) reelBar.hidden = isIndex;

            if (!isIndex && canHoverPreview) {
                hideIndexPreview(true);
            }

            if (typeof ScrollTrigger !== 'undefined') {
                // Disable/enable horizontal pin and anchor scroll cleanly to #projects top so switching NEVER jumps to another section
                ScrollTrigger.getAll().forEach(st => {
                    if (st.trigger === wrapperEl && st.pin) {
                        if (isIndex) st.disable(true);
                        else st.enable(true);
                    }
                });
                ScrollTrigger.refresh(true);
            }

            // Re-anchor viewport cleanly to the top of #projects after pin-spacer height changes
            const anchorToProjects = () => {
                const targetY = Math.max(0, Math.round(wrapperEl.getBoundingClientRect().top + window.scrollY));
                if (lenis) lenis.scrollTo(targetY, { immediate: true, force: true });
                window.scrollTo(0, targetY);
                if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.update();
            };
            anchorToProjects();
            requestAnimationFrame(anchorToProjects);

            if (isIndex && typeof gsap !== 'undefined' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
                const rows = Array.from(indexView.querySelectorAll('.pi-row')).filter(r => !r.hidden);
                gsap.fromTo(rows,
                    { y: 16, opacity: 0 },
                    { y: 0, opacity: 1, duration: 0.42, stagger: 0.025, ease: 'power3.out', clearProps: 'transform,opacity' }
                );
            }

            if (window.__pkSound) window.__pkSound.tick();
        });
    });
})();

/* ============================================================
   QUIET COLOR MOOD SHIFTS BETWEEN SECTIONS (--act-tint)
   Subtle room-temperature wash per chapter for both themes
   ============================================================ */
(function initSectionColorMoods() {
    if (typeof ScrollTrigger === 'undefined') return;

    const MOODS = {
        home:           { dark: 'rgba(6, 7, 11, 0)',        light: 'rgba(243, 239, 230, 0)' },
        projects:       { dark: 'rgba(34, 48, 72, 0.14)',   light: 'rgba(182, 194, 206, 0.14)' }, // Cool slate
        about:          { dark: 'rgba(54, 46, 38, 0.13)',   light: 'rgba(218, 204, 186, 0.16)' }, // Warm neutral
        experience:     { dark: 'rgba(28, 30, 36, 0.18)',   light: 'rgba(196, 192, 184, 0.13)' }, // Clean matte graphite
        skills:         { dark: 'rgba(36, 40, 56, 0.14)',   light: 'rgba(202, 196, 188, 0.14)' },
        education:      { dark: 'rgba(42, 38, 34, 0.12)',   light: 'rgba(222, 212, 196, 0.15)' },
        certifications: { dark: 'rgba(30, 34, 44, 0.13)',   light: 'rgba(208, 204, 198, 0.14)' },
        contact:        { dark: 'rgba(72, 52, 28, 0.16)',   light: 'rgba(214, 188, 162, 0.18)' }  // Calm dark bronze
    };

    let activeMood = 'home';

    function applyMood(key) {
        activeMood = key in MOODS ? key : 'home';
        const isLight = document.documentElement.getAttribute('data-theme') === 'light';
        document.documentElement.style.setProperty('--act-tint', isLight ? MOODS[activeMood].light : MOODS[activeMood].dark);
    }

    Object.keys(MOODS).forEach(key => {
        const el = document.getElementById(key);
        if (!el) return;
        ScrollTrigger.create({
            trigger: el,
            start: 'top 55%',
            end: 'bottom 45%',
            onEnter: () => applyMood(key),
            onEnterBack: () => applyMood(key)
        });
    });

    window.addEventListener('theme-changed', () => applyMood(activeMood));
    applyMood('home');

    // Subtle scroll-linked ambient key-light drift & signature reveal in #contact
    const contactEl = document.getElementById('contact');
    const sigEl = document.getElementById('footer-signature');
    if (contactEl && typeof gsap !== 'undefined') {
        gsap.fromTo(contactEl,
            { '--contact-glow-y': '42%' },
            {
                '--contact-glow-y': '74%',
                ease: 'none',
                scrollTrigger: {
                    trigger: contactEl,
                    start: 'top bottom',
                    end: 'bottom bottom',
                    scrub: 0.9
                }
            }
        );
    }
    if (sigEl && typeof gsap !== 'undefined' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        const sigLeft = document.querySelector('.footer-sig-rule--left');
        const sigRight = document.querySelector('.footer-sig-rule--right');
        const sigTl = gsap.timeline({ paused: true });
        sigTl.fromTo(sigEl,
            { y: 22, opacity: 0.25 },
            { y: 0, opacity: 1, duration: 0.85, ease: 'expo.out', clearProps: 'transform,opacity' }
        );
        if (sigLeft) {
            sigTl.fromTo(sigLeft, { scaleX: 0, transformOrigin: 'right center' }, { scaleX: 1, duration: 0.7, ease: 'expo.out', clearProps: 'transform' }, '-=0.65');
        }
        if (sigRight) {
            sigTl.fromTo(sigRight, { scaleX: 0, transformOrigin: 'left center' }, { scaleX: 1, duration: 0.7, ease: 'expo.out', clearProps: 'transform' }, '<');
        }
        window.__observeCreativeReveal(sigEl, sigTl, { rootMargin: '0px 0px 0px 0px' });
    }
})();

/* ============================================================
   AWWWARDS TELEMETRY COUNT-UP + VERTICAL CHAPTER RAIL + CASE STUDY MODAL
   ============================================================ */
(function initAwardWinningEditorialSuite() {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // 1. Interactive Specialization Pillars in #about -> Jump directly to #skills tab
    const specCards = document.querySelectorAll('.spec-card[data-skill-jump]');
    if (specCards.length > 0) {
        specCards.forEach(card => {
            card.addEventListener('click', () => {
                const catName = card.getAttribute('data-skill-jump');
                const skillsEl = document.getElementById('skills');
                if (skillsEl) window.__scrollToTarget?.(skillsEl, { duration: 1.0 });
                if (catName && typeof window.triggerSkillCategory === 'function') {
                    window.triggerSkillCategory(catName);
                }
                if (typeof window.__cinemaSkillsBoost === 'function') window.__cinemaSkillsBoost();
                if (window.__pkSound) window.__pkSound.tick();
            });
        });

        if (!prefersReduced && typeof gsap !== 'undefined') {
            const specGrid = document.querySelector('.about-specs-grid');
            const specTl = gsap.fromTo(specCards,
                { y: 26, scale: 0.95, opacity: 0.25 },
                { y: 0, scale: 1, opacity: 1, duration: 0.62, stagger: 0.075, ease: 'expo.out', clearProps: 'transform,opacity', paused: true }
            );
            if (specGrid) window.__observeCreativeReveal(specGrid, specTl);
        }
    }

    // 2. Vertical Chapter Progress Rail (Desktop right margin)
    const rail = document.getElementById('chapter-rail');
    if (rail && typeof ScrollTrigger !== 'undefined') {
        const ticks = Array.from(rail.querySelectorAll('.chapter-tick'));
        const setTick = (sel) => {
            ticks.forEach(t => t.classList.toggle('is-active', t.getAttribute('data-section') === sel));
        };
        ticks.forEach(tick => {
            const sel = tick.getAttribute('data-section');
            const targetEl = sel ? document.querySelector(sel) : null;
            if (!targetEl) return;
            ScrollTrigger.create({
                trigger: targetEl,
                start: 'top 55%',
                end: 'bottom 45%',
                onEnter: () => setTick(sel),
                onEnterBack: () => setTick(sel)
            });
            tick.addEventListener('click', () => {
                window.__scrollToTarget?.(targetEl, { duration: 1.0 });
                if (window.__pkSound) window.__pkSound.tick();
            });
        });
    }

    // 3. Editorial Case Study Deep-Dive Modal
    const backdrop = document.getElementById('case-study-backdrop');
    const modal = document.getElementById('case-study-modal');
    const closeBtn = document.getElementById('cs-close');
    const prevBtn = document.getElementById('cs-prev');
    const nextBtn = document.getElementById('cs-next');
    const csNum = document.getElementById('cs-num');
    const csCat = document.getElementById('cs-cat');
    const csMetric = document.getElementById('cs-metric');
    const csImg = document.getElementById('cs-img');
    const csTitle = document.getElementById('cs-title');
    const csSubtitle = document.getElementById('cs-subtitle');
    const csArch = document.getElementById('cs-arch');
    const csChallenge = document.getElementById('cs-challenge');
    const csSolution = document.getElementById('cs-solution');
    const csImpact = document.getElementById('cs-impact');
    const csPills = document.getElementById('cs-pills');
    const csLinks = document.getElementById('cs-links');
    if (!backdrop || !modal) return;

    const CASE_DETAILS = [
        {
            challenge: 'Data analysts often switch between disconnected CSV scripts, BI tools, and slow LLM notebooks that leak tenant context or stall over 90+ seconds on multi-table analytical queries.',
            solution: 'Built a multi-tenant Medallion Lakehouse on Next.js App Router, FastAPI, DuckDB, and Supabase RLS with an AST-validated Python sandbox, single-pass SSE AI planner, and visual DAG Flow Engine.',
            impact: 'Reduced AI analytics query latency from 99.05s baseline down to 2.85s uncached streaming and 0.68s on 5-minute TTL cache hits with strict per-tenant isolation.'
        },
        {
            challenge: 'Indian civic portals fail citizens writing in regional scripts or code-mixed Hinglish/Banglish and force officers to manually triage duplicate complaints across 19,000+ postal PINs.',
            solution: 'Engineered a zero-LLM vector triage pipeline powered by BharatGen param2-embedding, an offline 19,300-PIN India Post directory, hazard escalation rules, and Leaflet postal hotspot clustering.',
            impact: 'Achieved 89.71% Top-1 Accuracy (+38.24 pp over TF-IDF), 89.05% Macro-F1, 95.59% Recall@3 across 15+ Indian scripts/variants, and 100% critical hazard recall (11/11).'
        },
        {
            challenge: 'Raw operational CRM and ERP CSV extracts suffered from inconsistent types, duplicate customer keys, and zero historical lineage for executive revenue reporting.',
            solution: 'Architected a 3-layer SQL Server Medallion Warehouse (Bronze, Silver, Gold) using T-SQL stored procedures, surrogate keys, and star-schema views (fact_sales, dim_customers, dim_products).',
            impact: 'Processed 250,000+ CRM/ERP records into analytics-ready star schemas paired with 13+ T-SQL window-function, CTE, and cohort ranking scripts.'
        },
        {
            challenge: 'WBBSE Class 10 students need bilingual Bengali-English explanations grounded in actual 10-year exam patterns rather than generic English-only chatbot answers.',
            solution: 'Built a bilingual React 19 + TypeScript + Express SSE platform featuring a 10-Year PYQ Bank (2016–2026), Banglish transliteration, Interactive Blackboard Teacher, and 24kHz Bengali Voice Viva.',
            impact: 'Delivers ~1.5–2.5s time-to-first-token streaming with multi-model failover, 0ms prefetched voice playback, and 33 automated verification tests.'
        },
        {
            challenge: 'Digital payment teams struggle to isolate failure spikes, bank gateway timeouts, and churn-prone user segments across diverse financial verticals.',
            solution: 'Authored 6 diagnostic SQL analytics scripts covering data hygiene, failure root-cause segmentation, retention cohorts, and cross-sell funnels connected to an interactive Power BI dashboard.',
            impact: 'Unified 4 payment verticals (Recharge & Bills, Insurance, Loans, Money Transfers) into executive KPI views highlighting high-leverage recovery cohorts.'
        },
        {
            challenge: 'Early-stage EDA and baseline ML prototyping typically requires repetitive Pandas, Plotly, and Scikit-learn boilerplate before comparing models.',
            solution: 'Created a visual no-code Streamlit workbench that automates profiling, missing-value handling, interactive chart generation, and supervised model training.',
            impact: 'Enables end-to-end dataset ingestion through trained baseline evaluation in minutes with zero manual code.'
        },
        {
            challenge: 'Manual ingestion of landing files into analytics tables creates brittle cron scripts, schema drift, and delayed SQL availability.',
            solution: 'Designed an event-driven serverless AWS pipeline where S3 uploads trigger Lambda transformations, AWS Glue crawlers catalog schemas, and Amazon Athena serves SQL queries.',
            impact: 'Eliminated manual ETL handoffs with pay-per-query serverless SQL readiness immediately upon S3 object arrival.'
        },
        {
            challenge: 'Multi-decade catalog datasets contain normalized many-to-many part, theme, and release hierarchies that are hard to explore via flat spreadsheets.',
            solution: 'Modeled historical LEGO catalog tables in MySQL and connected DAX measures in Power BI for theme evolution and part-complexity drilldowns.',
            impact: 'Surfaced multi-decade release trends, theme longevity, and piece-count inflation in an interactive BI explorer.'
        },
        {
            challenge: 'Restaurant operators lack visibility into combo affinity, peak kitchen windows, and margin-driving categories from raw POS order line items.',
            solution: 'Built structured SQL analytical queries utilizing multi-table joins, CTEs, and window functions across order timestamps and menu price tiers.',
            impact: 'Identified top-performing menu pairings, peak hour bottlenecks, and high-margin basket patterns.'
        },
        {
            challenge: 'Creative photography portfolios often sacrifice image sharpness and page responsiveness for heavy templates.',
            solution: 'Hand-crafted a responsive editorial showcase in semantic HTML5, CSS3, and vanilla JavaScript deployed on Vercel.',
            impact: 'Delivered crisp gallery typography, smooth transitions, and fast static delivery on live client domain.'
        },
        {
            challenge: 'Retail teams need clear behavioral segmentation around discount sensitivity, seasonal spikes, and repeat-purchase frequency.',
            solution: 'Executed a full Python EDA pipeline with Pandas and Seaborn to profile age/category spend distributions and promo elasticity.',
            impact: 'Translated raw transaction logs into actionable cohort retention and seasonal merchandising insights.'
        },
        {
            challenge: 'Job seekers spend hours tailoring resumes and guessing role-specific interview questions without structured AI feedback.',
            solution: 'Built a Python + Google Gemini assistant with structured prompt pipelines for resume critique, skill-gap matching, and mock interview prep.',
            impact: 'Deployed live on Render as an accessible, structured career optimization companion.'
        },
        {
            challenge: 'Used-vehicle buyers and sellers face opaque pricing driven by nonlinear combinations of vehicle age, mileage, fuel type, and transmission.',
            solution: 'Trained a Scikit-learn regression pipeline on 10,000+ vehicle listings with engineered age/mileage features and exposed it via a Flask REST API.',
            impact: 'Provides instant, reproducible resale valuations through a live web interface on Render.'
        }
    ];

    const cards = Array.from(document.querySelectorAll('.project-card'));
    let activeCsIdx = 0;

    function renderCaseStudy(idx) {
        activeCsIdx = (idx + cards.length) % cards.length;
        const card = cards[activeCsIdx];
        if (!card) return;
        const info = CASE_DETAILS[activeCsIdx] || {};
        const num = card.querySelector('.panel-number')?.textContent?.trim() || String(activeCsIdx + 1).padStart(2, '0');
        const cat = card.querySelector('.project-cat-pill')?.textContent?.trim() || '';
        const metric = card.querySelector('.project-metric-pill')?.textContent?.trim() || '';
        const title = card.querySelector('.massive-title')?.textContent?.trim() || '';
        const subtitle = card.querySelector('.panel-subtitle')?.textContent?.trim() || '';
        const desc = card.querySelector('.panel-desc')?.textContent?.trim() || '';
        const arch = card.querySelector('.project-schematic')?.innerHTML || '';
        const imgSrc = card.querySelector('.project-image-wrapper img')?.getAttribute('src') || '';

        if (csNum) csNum.textContent = num;
        if (csCat) csCat.textContent = cat;
        if (csMetric) csMetric.textContent = metric;
        if (csTitle) csTitle.textContent = title;
        if (csSubtitle) csSubtitle.textContent = subtitle;
        if (csImg) { csImg.src = imgSrc; csImg.alt = title; }
        if (csArch) {
            csArch.innerHTML = arch;
            csArch.hidden = !arch;
        }
        if (csChallenge) csChallenge.textContent = info.challenge || desc;
        if (csSolution) csSolution.textContent = info.solution || subtitle;
        if (csImpact) csImpact.textContent = info.impact || metric;

        if (csPills) {
            csPills.innerHTML = '';
            card.querySelectorAll('.panel-tech-pills .tech-pill').forEach(p => {
                const clone = p.cloneNode(true);
                csPills.appendChild(clone);
            });
        }
        if (csLinks) {
            csLinks.innerHTML = '';
            card.querySelectorAll('.project-links a').forEach(a => {
                const clone = a.cloneNode(true);
                csLinks.appendChild(clone);
            });
        }
    }

    window.__openCaseStudy = function (idx) {
        renderCaseStudy(idx);
        backdrop.hidden = false;
        if (lenis) lenis.stop();
        document.body.style.overflow = 'hidden';
        if (typeof gsap !== 'undefined' && !prefersReduced) {
            gsap.fromTo(modal, { y: 18, scale: 0.97, opacity: 0 }, { y: 0, scale: 1, opacity: 1, duration: 0.28, ease: 'power3.out' });
        }
        if (window.__pkSound) window.__pkSound.chime();
    };

    function closeCaseStudy() {
        backdrop.hidden = true;
        document.body.style.overflow = '';
        if (lenis) lenis.start();
    }

    // Wire Case Study trigger button + image/title click + cover hover pill on every gallery card
    cards.forEach((card, idx) => {
        const linksRow = card.querySelector('.project-links');
        if (linksRow && !linksRow.querySelector('.cs-open-btn')) {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'action-btn cs-open-btn';
            btn.textContent = 'Case Study \u2197';
            btn.addEventListener('click', () => window.__openCaseStudy(idx));
            linksRow.appendChild(btn);
        }
        const cover = card.querySelector('.project-image-wrapper');
        const heading = card.querySelector('.massive-title');
        if (cover) {
            cover.style.cursor = 'pointer';
            if (!cover.querySelector('.cover-case-pill')) {
                const pill = document.createElement('span');
                pill.className = 'cover-case-pill';
                pill.textContent = 'OPEN CASE STUDY \u2197';
                cover.appendChild(pill);
            }
            cover.addEventListener('click', () => window.__openCaseStudy(idx));
        }
        if (heading) {
            heading.addEventListener('click', () => window.__openCaseStudy(idx));
        }
    });

    // 4. Wire #about Dossier Quick Actions
    document.getElementById('dossier-ask-pk')?.addEventListener('click', () => {
        document.getElementById('pk-trigger')?.click();
    });
    document.getElementById('dossier-open-cmd')?.addEventListener('click', () => {
        document.getElementById('cmd-palette-btn')?.click();
    });

    closeBtn?.addEventListener('click', closeCaseStudy);
    prevBtn?.addEventListener('click', () => { renderCaseStudy(activeCsIdx - 1); window.__pkSound?.tick(); });
    nextBtn?.addEventListener('click', () => { renderCaseStudy(activeCsIdx + 1); window.__pkSound?.tick(); });
    backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) closeCaseStudy();
    });
    document.addEventListener('keydown', (e) => {
        if (backdrop.hidden) return;
        if (e.key === 'Escape') closeCaseStudy();
        else if (e.key === 'ArrowLeft') renderCaseStudy(activeCsIdx - 1);
        else if (e.key === 'ArrowRight') renderCaseStudy(activeCsIdx + 1);
    });
})();

/* ============================================================
   AWWWARDS VIP CREATIVE-TECHNOLOGY SUITE
   1. Neural Constellation Cursor Trail (0% CPU when idle)
   2. Delegated Specular Light Rim on Cards (single listener)
   3. Magnetic Pull on Primary Hero CTAs
   4. Keyboard-First Chapter Navigation (J/K, G/I, T, ?) + Toast
   5. Live FPS Telemetry Readout (only ticks when #contact visible)
   6. Vertical Chapter Rail Velocity Pulse
   ============================================================ */
(function initVipExperienceSuite() {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isFineDesktop = window.matchMedia('(min-width: 901px) and (hover: hover) and (pointer: fine)').matches;

    // ── Quiet Toast Whisper ──
    const toastEl = document.getElementById('vip-toast');
    let toastTimer = null;
    const showToast = (msg) => {
        if (!toastEl) return;
        toastEl.textContent = msg;
        toastEl.classList.add('is-shown');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toastEl.classList.remove('is-shown'), 1500);
    };
    window.__vipToast = showToast;

    // ── 1. Full-Viewport Multi-Chapter Atmospheric Tensor-Field Engine (#vip-neural-canvas) ──
    const neuralCanvas = document.getElementById('vip-neural-canvas');
    let trailEnabled = (() => {
        try { return localStorage.getItem('pk_neural_trail') !== 'off'; } catch { return true; }
    })();

    let activeChapterKey = 'home';
    const CHAPTER_IDS = ['home', 'projects', 'about', 'experience', 'skills', 'education', 'certifications', 'contact'];
    CHAPTER_IDS.forEach(id => {
        const sec = document.getElementById(id);
        if (sec && typeof IntersectionObserver !== 'undefined') {
            new IntersectionObserver((entries) => {
                if (entries[0].isIntersecting) activeChapterKey = id;
            }, { threshold: 0.28 }).observe(sec);
        }
    });

    window.__toggleNeuralTrail = () => {
        trailEnabled = !trailEnabled;
        try { localStorage.setItem('pk_neural_trail', trailEnabled ? 'on' : 'off'); } catch {}
        showToast(trailEnabled ? 'Tensor Field · Active' : 'Tensor Field · Off');
        if (!trailEnabled && neuralCanvas) {
            const c = neuralCanvas.getContext('2d');
            if (c) c.clearRect(0, 0, neuralCanvas.width, neuralCanvas.height);
        } else if (typeof window.__wakeTensorField === 'function') {
            window.__wakeTensorField();
        }
    };

    if (neuralCanvas && !prefersReduced) {
        const ctx = neuralCanvas.getContext('2d');
        if (ctx) {
            const isMobileField = window.innerWidth < 768;
            let vw = window.innerWidth, vh = window.innerHeight;
            const resizeField = () => {
                vw = window.innerWidth;
                vh = window.innerHeight;
                neuralCanvas.width = vw;
                neuralCanvas.height = vh;
            };
            resizeField();
            let trTimer = null;
            window.addEventListener('resize', () => {
                clearTimeout(trTimer);
                trTimer = setTimeout(resizeField, 140);
            }, { passive: true });

            // Vivid Neural Constellation Nodes with spring wake physics (used across ALL chapters)
            const starCount = isMobileField ? 30 : 62;
            const stars = [];
            for (let i = 0; i < starCount; i++) {
                stars.push({
                    bx: Math.random(),
                    by: Math.random(),
                    ox: 0, oy: 0,
                    vx: 0, vy: 0,
                    z: 0.42 + Math.random() * 0.9,
                    ph: Math.random() * Math.PI * 2,
                    sp: 0.25 + Math.random() * 0.55
                });
            }

            // Mouse & scroll inertia state
            let mx = vw * 0.5, my = vh * 0.45, smx = mx, smy = my;
            let lastScrollY = window.scrollY, scrollVel = 0;
            const pings = [];
            let wGrid = 0, wTopo = 0, wMatrix = 0, wOrbit = 0; // smooth chapter weights
            let fieldRaf = null;
            let lastFieldFrame = 0;
            let isLightField = document.documentElement.getAttribute('data-theme') === 'light';
            window.addEventListener('theme-changed', () => {
                isLightField = document.documentElement.getAttribute('data-theme') === 'light';
            });
            // Pre-allocated projection buffer (zero per-frame object allocations)
            const projected = stars.map(() => ({ x: 0, y: 0, z: 0, distC: 0 }));
            // Smooth chapter-mood RGB accent interpolation
            let accR = isLightField ? 176 : 226;
            let accG = isLightField ? 82 : 188;
            let accB = isLightField ? 52 : 118;
            const tStart = performance.now();

            window.addEventListener('pointermove', (e) => {
                mx = e.clientX;
                my = e.clientY;
            }, { passive: true });

            window.addEventListener('pointerdown', (e) => {
                if (!trailEnabled || document.hidden) return;
                // Dual-ring shockwave pulse that physically pushes nearby nodes
                pings.push({ x: e.clientX, y: e.clientY, r: 6, life: 1.0, secondary: false });
                setTimeout(() => {
                    if (trailEnabled && !document.hidden) {
                        pings.push({ x: e.clientX, y: e.clientY, r: 4, life: 0.92, secondary: true });
                    }
                }, 90);
                if (pings.length > 6) pings.splice(0, pings.length - 6);
                for (let i = 0; i < stars.length; i++) {
                    const s = stars[i];
                    const px = s.bx * vw + s.ox;
                    const py = s.by * vh + s.oy;
                    const dx = px - e.clientX, dy = py - e.clientY;
                    const d = Math.hypot(dx, dy);
                    if (d < 260 && d > 1) {
                        const kick = ((260 - d) / 260) * 14;
                        s.vx += (dx / d) * kick;
                        s.vy += (dy / d) * kick;
                    }
                }
            }, { passive: true });

            window.addEventListener('scroll', () => {
                const dy = window.scrollY - lastScrollY;
                lastScrollY = window.scrollY;
                scrollVel = Math.max(-60, Math.min(60, scrollVel + dy * 0.32));
            }, { passive: true });

            const drawField = (now) => {
                if (!trailEnabled || document.hidden) {
                    fieldRaf = null;
                    return;
                }
                if (window.innerWidth < 768 && (now - lastFieldFrame) < 32) {
                    fieldRaf = requestAnimationFrame(drawField);
                    return;
                }
                lastFieldFrame = now;
                const t = (now - tStart) * 0.001;
                smx += (mx - smx) * 0.06;
                smy += (my - smy) * 0.06;
                scrollVel *= 0.88;
                const absVel = Math.abs(scrollVel);
                const nx = (smx / vw - 0.5);
                const ny = (smy / vh - 0.5);

                // Morph target weights by active chapter
                const tgtGrid = activeChapterKey === 'projects' ? 1 : 0;
                const tgtTopo = (activeChapterKey === 'about' || activeChapterKey === 'experience') ? 1 : 0;
                const tgtMatrix = (activeChapterKey === 'skills' || activeChapterKey === 'education' || activeChapterKey === 'certifications') ? 1 : 0;
                const tgtOrbit = activeChapterKey === 'contact' ? 1 : 0;
                const tgtConst = Math.max(0, 1 - (tgtGrid + tgtTopo + tgtMatrix + tgtOrbit));

                wGrid += (tgtGrid - wGrid) * 0.055;
                wTopo += (tgtTopo - wTopo) * 0.055;
                wMatrix += (tgtMatrix - wMatrix) * 0.055;
                wOrbit += (tgtOrbit - wOrbit) * 0.055;
                const wConst = Math.max(0, Math.min(1, 1 - (wGrid + wTopo + wMatrix + wOrbit) * 0.92 + tgtConst * 0.08));

                const isLight = isLightField;
                // Restrained chapter-mood RGB drift (keeps signature Warm Terracotta / Obsidian Gold family)
                let tr = isLight ? 176 : 226;
                let tg = isLight ? 82 : 188;
                let tb = isLight ? 52 : 118;
                if (activeChapterKey === 'projects') {
                    tr = isLight ? 184 : 234; tg = isLight ? 78 : 180; tb = isLight ? 46 : 108;
                } else if (activeChapterKey === 'about' || activeChapterKey === 'experience') {
                    tr = isLight ? 168 : 224; tg = isLight ? 92 : 196; tb = isLight ? 60 : 132;
                } else if (activeChapterKey === 'skills' || activeChapterKey === 'education' || activeChapterKey === 'certifications') {
                    tr = isLight ? 156 : 208; tg = isLight ? 96 : 198; tb = isLight ? 72 : 152;
                } else if (activeChapterKey === 'contact') {
                    tr = isLight ? 172 : 232; tg = isLight ? 80 : 190; tb = isLight ? 54 : 124;
                }
                accR += (tr - accR) * 0.03;
                accG += (tg - accG) * 0.03;
                accB += (tb - accB) * 0.03;
                const accentRgb = `${Math.round(accR)}, ${Math.round(accG)}, ${Math.round(accB)}`;
                const echoRgb = isLight ? '48, 36, 30' : '248, 240, 224';
                const warpOff = absVel > 10 ? Math.min(3.2, (absVel - 10) * 0.09) : 0;

                ctx.clearRect(0, 0, vw, vh);

                // ── LAYER A (ALWAYS LIVE): Tangible Synaptic Cursor Constellation & Magnetic Wake ──
                const cursorRadius = isMobileField ? 120 : 180;
                const nodeAlphaScale = wConst > 0.08 ? (0.48 + wConst * 0.42) : 0.42;
                for (let i = 0; i < stars.length; i++) {
                    const s = stars[i];
                    const hx = s.bx * vw + Math.sin(t * s.sp + s.ph) * 26 - nx * 44 * s.z;
                    const hy = s.by * vh + Math.cos(t * s.sp * 0.8 + s.ph) * 20 - ny * 32 * s.z + scrollVel * 0.55 * s.z;
                    const px = hx + s.ox;
                    const py = hy + s.oy;
                    const dx = px - smx, dy = py - smy;
                    const d = Math.hypot(dx, dy);
                    if (d < cursorRadius && d > 1) {
                        const push = ((cursorRadius - d) / cursorRadius) * 2.2;
                        s.vx += (dx / d) * push * 0.45;
                        s.vy += (dy / d) * push * 0.45;
                    }
                    // Spring back cleanly to home drift vector
                    s.vx += (0 - s.ox) * 0.04;
                    s.vy += (0 - s.oy) * 0.04;
                    s.vx *= 0.86;
                    s.vy *= 0.86;
                    s.ox += s.vx;
                    s.oy += s.vy;
                    const slot = projected[i];
                    slot.x = hx + s.ox;
                    slot.y = hy + s.oy;
                    slot.z = s.z;
                    slot.distC = d;
                }

                // Direct glowing synaptic filaments between cursor and nearby nodes (180px radius!)
                if (!isMobileField) {
                    for (let i = 0; i < projected.length; i++) {
                        const a = projected[i];
                        if (a.distC < cursorRadius) {
                            const prox = 1 - a.distC / cursorRadius;
                            ctx.strokeStyle = `rgba(${accentRgb}, ${(prox * (isLight ? 0.52 : 0.58)).toFixed(3)})`;
                            ctx.lineWidth = 0.7 + prox * 1.1;
                            ctx.beginPath();
                            ctx.moveTo(smx, smy);
                            ctx.lineTo(a.x, a.y);
                            ctx.stroke();
                        }
                    }
                }

                // Inter-node constellation links & proportionally illuminated nodes
                ctx.lineWidth = 0.78;
                const maxD = isMobileField ? 105 : 155;
                const maxDSq = maxD * maxD;
                for (let i = 0; i < projected.length; i++) {
                    const a = projected[i];
                    const nearC = a.distC < cursorRadius ? (1 - a.distC / cursorRadius) : 0;
                    if (wConst > 0.08 || nearC > 0.05) {
                        for (let j = i + 1; j < projected.length; j++) {
                            const b = projected[j];
                            const dx = a.x - b.x, dy = a.y - b.y;
                            const dSq = dx * dx + dy * dy;
                            if (dSq < maxDSq) {
                                const prox = 1 - Math.sqrt(dSq) / maxD;
                                const boost = nearC > 0 || b.distC < cursorRadius ? 1.55 : 0.7;
                                const op = prox * (isLight ? 0.24 : 0.26) * nodeAlphaScale * boost;
                                ctx.strokeStyle = `rgba(${accentRgb}, ${Math.min(0.68, op).toFixed(3)})`;
                                ctx.beginPath();
                                ctx.moveTo(a.x, a.y);
                                ctx.lineTo(b.x, b.y);
                                ctx.stroke();
                            }
                        }
                    }
                    const dotOp = Math.min(0.95, (isLight ? 0.34 : 0.38) * nodeAlphaScale * a.z + nearC * 0.6);
                    const dotR = (1.55 + nearC * 2.2) * a.z;
                    if (nearC > 0.25) {
                        ctx.fillStyle = `rgba(${accentRgb}, ${(nearC * 0.22).toFixed(3)})`;
                        ctx.beginPath();
                        ctx.arc(a.x, a.y, dotR * 2.4, 0, Math.PI * 2);
                        ctx.fill();
                    }
                    ctx.fillStyle = `rgba(${nearC > 0.45 ? echoRgb : accentRgb}, ${dotOp.toFixed(3)})`;
                    ctx.beginPath();
                    ctx.arc(a.x, a.y, dotR, 0, Math.PI * 2);
                    ctx.fill();
                }

                // ── LAYER B: Work / Pipelines Perspective Tensor Wave Grid ──
                if (wGrid > 0.02) {
                    const cols = isMobileField ? 8 : 16;
                    const rows = isMobileField ? 5 : 8;
                    const horizonY = vh * 0.36 - ny * 26;
                    const op = (isLight ? 0.14 : 0.18) * wGrid;
                    ctx.lineWidth = 0.8;
                    const drawPass = (strokeRgb, yShift) => {
                        ctx.strokeStyle = `rgba(${strokeRgb}, ${op.toFixed(3)})`;
                        for (let r = 0; r < rows; r++) {
                            const z = (r + ((t * 0.32) % 1)) / rows;
                            const depth = z * z;
                            const yBase = horizonY + depth * (vh * 0.72) + yShift;
                            const spread = 0.42 + depth * 1.05;
                            ctx.beginPath();
                            for (let c = 0; c <= cols; c++) {
                                const u = (c / cols - 0.5) * 2;
                                const wave = Math.sin(u * 3.4 + t * 1.2 + r * 0.7) * (10 + absVel * 0.45) * depth;
                                const px = vw * 0.5 + u * vw * 0.58 * spread - nx * 46 * depth;
                                const py = yBase + wave;
                                if (c === 0) ctx.moveTo(px, py);
                                else ctx.lineTo(px, py);
                            }
                            ctx.stroke();
                        }
                    };
                    drawPass(accentRgb, 0);
                    if (warpOff > 0.4) drawPass(echoRgb, warpOff);
                }

                // ── LAYER C: About / Experience Topographic Contour Ribbons ──
                if (wTopo > 0.02) {
                    const lines = isMobileField ? 5 : 9;
                    const op = (isLight ? 0.13 : 0.16) * wTopo;
                    ctx.lineWidth = 0.85;
                    for (let l = 0; l < lines; l++) {
                        const base = (l + 0.5) / lines;
                        const y0 = base * vh;
                        ctx.strokeStyle = `rgba(${l % 3 === 0 ? echoRgb : accentRgb}, ${op.toFixed(3)})`;
                        ctx.beginPath();
                        for (let x = 0; x <= vw; x += isMobileField ? 42 : 28) {
                            const u = x / vw;
                            const distM = Math.abs(x - smx) / vw;
                            const lift = Math.max(0, 1 - distM * 2.8) * (ny * 36);
                            const y = y0 + Math.sin(u * 5.2 + t * 0.7 + l * 0.85) * (18 + absVel * 0.35) + Math.cos(u * 2.7 - t * 0.45) * 12 + lift;
                            if (x === 0) ctx.moveTo(x, y);
                            else ctx.lineTo(x, y);
                        }
                        ctx.stroke();
                    }
                }

                // ── LAYER D: Skills / Education / Certs Orthogonal Signal Matrix (batched path) ──
                if (wMatrix > 0.02) {
                    const gap = isMobileField ? 72 : 84;
                    const op = (isLight ? 0.18 : 0.22) * wMatrix;
                    ctx.fillStyle = `rgba(${accentRgb}, ${op.toFixed(3)})`;
                    const offX = ((nx * -18) % gap);
                    const offY = ((t * 14 + scrollVel * 0.35) % gap);
                    ctx.beginPath();
                    for (let x = offX; x < vw + gap; x += gap) {
                        for (let y = offY - gap; y < vh + gap; y += gap) {
                            const dxm = x - smx, dym = y - smy;
                            const r = (dxm * dxm + dym * dym) < 28900 ? 2.4 : 1.05;
                            ctx.moveTo(x + r, y);
                            ctx.arc(x, y, r, 0, Math.PI * 2);
                        }
                    }
                    ctx.fill();
                }

                // ── LAYER E: Contact Converging Orbital Telemetry Arcs ──
                if (wOrbit > 0.02) {
                    const cx = vw * 0.5 - nx * 24;
                    const cy = vh * 0.5 - ny * 18;
                    const op = (isLight ? 0.14 : 0.18) * wOrbit;
                    ctx.lineWidth = 0.85;
                    for (let k = 1; k <= 4; k++) {
                        ctx.save();
                        ctx.translate(cx, cy);
                        ctx.rotate(t * (k % 2 ? 0.08 : -0.06) + k * 0.65);
                        ctx.strokeStyle = `rgba(${k === 2 ? echoRgb : accentRgb}, ${op.toFixed(3)})`;
                        ctx.beginPath();
                        ctx.ellipse(0, 0, 120 + k * 82, 46 + k * 34, 0, 0, Math.PI * 2);
                        ctx.stroke();
                        ctx.restore();
                    }
                }

                // Dual-ring click shockwave pulses across ALL chapters
                for (let p = pings.length - 1; p >= 0; p--) {
                    const pg = pings[p];
                    pg.r += pg.secondary ? 4.4 : 6.4;
                    pg.life -= pg.secondary ? 0.024 : 0.028;
                    if (pg.life <= 0) {
                        pings.splice(p, 1);
                        continue;
                    }
                    ctx.strokeStyle = `rgba(${pg.secondary ? echoRgb : accentRgb}, ${(pg.life * (pg.secondary ? 0.36 : 0.58)).toFixed(3)})`;
                    ctx.lineWidth = pg.secondary ? 1.0 : 1.65;
                    ctx.beginPath();
                    ctx.arc(pg.x, pg.y, pg.r, 0, Math.PI * 2);
                    ctx.stroke();
                }

                fieldRaf = requestAnimationFrame(drawField);
            };

            window.__wakeTensorField = () => {
                if (trailEnabled && !document.hidden && !fieldRaf) {
                    fieldRaf = requestAnimationFrame(drawField);
                }
            };
            document.addEventListener('visibilitychange', () => {
                if (document.hidden && fieldRaf) {
                    cancelAnimationFrame(fieldRaf);
                    fieldRaf = null;
                } else {
                    window.__wakeTensorField();
                }
            });
            window.__wakeTensorField();
        }
    }

    // ── 2. Delegated Specular Light Rim + 3D Card Glare (--gx, --gy) (rAF-throttled, 0 scroll cost) ──
    if (isFineDesktop && !prefersReduced) {
        const mainWrap = document.getElementById('main-wrapper');
        if (mainWrap) {
            let rimRaf = 0, rimX = 0, rimY = 0, rimTarget = null;
            let glareCard = null, glareRect = null;
            mainWrap.addEventListener('pointermove', (e) => {
                rimX = e.clientX;
                rimY = e.clientY;
                rimTarget = e.target;
                if (rimRaf) return;
                rimRaf = requestAnimationFrame(() => {
                    rimRaf = 0;
                    const card = rimTarget?.closest?.('.spec-card, .exp-card, .experience-card, .edu-card, .cert-card, #projects .project-image-wrapper, #projects .project-content');
                    if (!card) {
                        glareCard = null;
                        glareRect = null;
                        return;
                    }
                    if (card !== glareCard || !glareRect) {
                        glareCard = card;
                        glareRect = card.getBoundingClientRect();
                    }
                    const r = glareRect;
                    if (!r.width || !r.height) return;
                    const lx = rimX - r.left;
                    const ly = rimY - r.top;
                    card.style.setProperty('--card-mx', `${lx.toFixed(0)}px`);
                    card.style.setProperty('--card-my', `${ly.toFixed(0)}px`);
                    const gx = Math.max(0, Math.min(100, (lx / r.width) * 100));
                    const gy = Math.max(0, Math.min(100, (ly / r.height) * 100));
                    card.style.setProperty('--gx', `${gx.toFixed(1)}%`);
                    card.style.setProperty('--gy', `${gy.toFixed(1)}%`);
                });
            }, { passive: true });
            window.addEventListener('scroll', () => { glareRect = null; }, { passive: true });
            window.addEventListener('resize', () => { glareRect = null; }, { passive: true });
        }

        // ── 3. Magnetic Pull on Primary Hero CTAs & ⌘K Trigger (cached rect + rAF) ──
        document.querySelectorAll('.hero-cta--lux, .hero-cta--text, #cmd-palette-btn').forEach(btn => {
            let btnRect = null, btnRaf = 0, bx = 0, by = 0;
            btn.addEventListener('pointerenter', () => {
                btnRect = btn.getBoundingClientRect();
            }, { passive: true });
            btn.addEventListener('pointermove', (e) => {
                bx = e.clientX;
                by = e.clientY;
                if (btnRaf) return;
                btnRaf = requestAnimationFrame(() => {
                    btnRaf = 0;
                    const r = btnRect || (btnRect = btn.getBoundingClientRect());
                    if (!r.width || !r.height) return;
                    const dx = ((bx - (r.left + r.width / 2)) / (r.width / 2)) * 5.5;
                    const dy = ((by - (r.top + r.height / 2)) / (r.height / 2)) * 4.5;
                    btn.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
                });
            }, { passive: true });
            btn.addEventListener('pointerleave', () => {
                btnRect = null;
                if (btnRaf) { cancelAnimationFrame(btnRaf); btnRaf = 0; }
                btn.style.transform = '';
            });
        });
    }

    // ── 4. Keyboard-First Chapter Navigation (J / K, G / I, T, ?) ──
    const CHAPTERS = ['#home', '#projects', '#about', '#experience', '#skills', '#education', '#certifications', '#contact'];
    const CHAPTER_NAMES = ['00 · Intro', '01 · Work', '02 · About', '03 · Experience', '04 · Skills', '05 · Education', '06 · Certifications', '07 · Contact'];

    const getCurrentChapterIdx = () => {
        const mid = window.innerHeight * 0.42;
        let best = 0;
        let bestDist = Infinity;
        for (let i = 0; i < CHAPTERS.length; i++) {
            const el = document.querySelector(CHAPTERS[i]);
            if (!el) continue;
            const d = Math.abs(el.getBoundingClientRect().top - mid * 0.4);
            if (d < bestDist) {
                bestDist = d;
                best = i;
            }
        }
        return best;
    };

    window.__stepChapter = (dir) => {
        const nextIdx = Math.max(0, Math.min(CHAPTERS.length - 1, getCurrentChapterIdx() + dir));
        const el = document.querySelector(CHAPTERS[nextIdx]);
        if (el) {
            window.__scrollToTarget?.(el, { duration: 0.9 });
            showToast(CHAPTER_NAMES[nextIdx]);
            if (window.__pkSound) window.__pkSound.tick();
        }
    };

    document.addEventListener('keydown', (e) => {
        if (e.metaKey || e.ctrlKey || e.altKey) return;
        const tag = (e.target?.tagName || '').toLowerCase();
        if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.target?.isContentEditable) return;
        const cmdOpen = !document.getElementById('cmd-palette-backdrop')?.hidden;
        const csOpen = !document.getElementById('case-study-backdrop')?.hidden;
        const pkOpen = document.getElementById('pk-agent')?.classList.contains('is-open');
        if (cmdOpen || csOpen || pkOpen) return;

        const key = e.key.toLowerCase();
        if (key === 'j') {
            window.__stepChapter(1);
        } else if (key === 'k') {
            window.__stepChapter(-1);
        } else if (key === 't') {
            document.getElementById('theme-toggle')?.click();
            const isLight = document.documentElement.getAttribute('data-theme') === 'light';
            showToast(isLight ? 'Theme · Warm Alabaster' : 'Theme · Obsidian Dark');
        } else if (key === 'i') {
            const btn = document.querySelector('#projects-view-toggle .view-toggle-btn[data-view="index"]');
            if (btn) {
                btn.click();
                const el = document.getElementById('projects');
                if (el) window.__scrollToTarget?.(el, { duration: 0.65 });
                showToast('Work View · Index Directory');
            }
        } else if (key === 'g') {
            const btn = document.querySelector('#projects-view-toggle .view-toggle-btn[data-view="gallery"]');
            if (btn) {
                btn.click();
                const el = document.getElementById('projects');
                if (el) window.__scrollToTarget?.(el, { duration: 0.65 });
                showToast('Work View · Gallery Reel');
            }
        } else if (e.key === '?') {
            document.getElementById('cmd-palette-btn')?.click();
        }
    });

    // ── 5. Live FPS Telemetry Readout (ticks ONLY while #contact is in view) ──
    const fpsEl = document.getElementById('live-fps-readout');
    const contactSec = document.getElementById('contact');
    if (fpsEl && contactSec && typeof IntersectionObserver !== 'undefined') {
        let fpsVisible = false, fpsRaf = null, frames = 0, lastFpsTick = performance.now();
        const countFps = (now) => {
            if (!fpsVisible || document.hidden) {
                fpsRaf = null;
                return;
            }
            frames++;
            if (now - lastFpsTick >= 1000) {
                const fps = Math.min(120, Math.round((frames * 1000) / (now - lastFpsTick)));
                fpsEl.textContent = `${fps} FPS`;
                frames = 0;
                lastFpsTick = now;
            }
            fpsRaf = requestAnimationFrame(countFps);
        };
        new IntersectionObserver((entries) => {
            fpsVisible = entries[0].isIntersecting;
            if (fpsVisible && !fpsRaf) {
                frames = 0;
                lastFpsTick = performance.now();
                fpsRaf = requestAnimationFrame(countFps);
            }
        }, { threshold: 0.05 }).observe(contactSec);
    }

    // ── 6. Chapter Rail Velocity Glow Pulse + Kinetic Heading Momentum (--vel-skew, rAF-coalesced) ──
    const rail = document.getElementById('chapter-rail');
    const skewHeaders = Array.from(document.querySelectorAll('h2.main-title, .premium-header-wrapper .main-title')).filter(el => !el.closest('#projects'));
    if (!prefersReduced) {
        let lastY = window.scrollY, velTimer = null, velRaf = 0, latestDy = 0;
        window.addEventListener('scroll', () => {
            latestDy = window.scrollY - lastY;
            lastY = window.scrollY;
            if (!velRaf) {
                velRaf = requestAnimationFrame(() => {
                    velRaf = 0;
                    if (rail) {
                        const scale = Math.min(1, 0.22 + Math.abs(latestDy) / 220);
                        rail.style.setProperty('--rail-vel', scale.toFixed(2));
                    }
                    if (window.innerWidth >= 768) {
                        const skew = Math.max(-2.2, Math.min(2.2, latestDy * 0.04));
                        const val = `${(-skew).toFixed(2)}deg`;
                        for (let i = 0; i < skewHeaders.length; i++) {
                            skewHeaders[i].style.setProperty('--vel-skew', val);
                        }
                    }
                });
            }
            clearTimeout(velTimer);
            velTimer = setTimeout(() => {
                if (rail) rail.style.setProperty('--rail-vel', '0.2');
                for (let i = 0; i < skewHeaders.length; i++) {
                    skewHeaders[i].style.setProperty('--vel-skew', '0deg');
                }
            }, 140);
        }, { passive: true });
    }

    // ── 6b. Dynamic Stage Lighting (--stage-accent) hover & mobile IO sync ──
    const projStage = document.getElementById('projects');
    if (projStage) {
        const projCards = Array.from(projStage.querySelectorAll('.project-card[data-accent]'));
        const setStageAccent = (accent) => {
            if (accent) projStage.style.setProperty('--stage-accent', accent);
        };
        if (projCards.length > 0 && !projStage.style.getPropertyValue('--stage-accent')) {
            setStageAccent(projCards[0].getAttribute('data-accent'));
        }
        projCards.forEach(card => {
            card.addEventListener('pointerenter', () => setStageAccent(card.getAttribute('data-accent')), { passive: true });
        });
        if (typeof IntersectionObserver !== 'undefined') {
            const stageIo = new IntersectionObserver((entries) => {
                for (let i = 0; i < entries.length; i++) {
                    if (entries[i].isIntersecting) {
                        setStageAccent(entries[i].target.getAttribute('data-accent'));
                    }
                }
            }, { threshold: 0.45 });
            projCards.forEach(card => stageIo.observe(card));
        }
    }

    // ── 6c. Aperture Clip-Path Reveal (fail-safe IO, never leaves headings stuck hidden) ──
    const apertureHeaders = Array.from(document.querySelectorAll('h2.main-title, .premium-header-wrapper .main-title'));
    if (apertureHeaders.length > 0) {
        if (prefersReduced || typeof IntersectionObserver === 'undefined') {
            apertureHeaders.forEach(h => h.classList.add('is-aperture-in'));
        } else {
            const apIo = new IntersectionObserver((entries) => {
                for (let i = 0; i < entries.length; i++) {
                    if (entries[i].isIntersecting) {
                        entries[i].target.classList.add('is-aperture-in');
                        apIo.unobserve(entries[i].target);
                    }
                }
            }, { threshold: 0.08, rootMargin: '0px 0px -4% 0px' });
            apertureHeaders.forEach(h => {
                const r = h.getBoundingClientRect();
                if (r.top < window.innerHeight * 1.05) {
                    h.classList.add('is-aperture-in');
                } else {
                    apIo.observe(h);
                }
            });
            // Final fail-safe after initial settle
            setTimeout(() => {
                apertureHeaders.forEach(h => {
                    const r = h.getBoundingClientRect();
                    if (r.top < window.innerHeight * 1.2) h.classList.add('is-aperture-in');
                });
            }, 1800);
        }
    }

    // ── 7. 3D Perspective Cover Tilt on Gallery Project Cards (cached rect + rAF) ──
    if (isFineDesktop && !prefersReduced) {
        document.querySelectorAll('#projects .project-image-wrapper').forEach(cover => {
            let coverRect = null, coverRaf = 0, cx = 0, cy = 0;
            cover.addEventListener('pointerenter', () => {
                coverRect = cover.getBoundingClientRect();
            }, { passive: true });
            cover.addEventListener('pointermove', (e) => {
                cx = e.clientX;
                cy = e.clientY;
                if (coverRaf) return;
                coverRaf = requestAnimationFrame(() => {
                    coverRaf = 0;
                    const r = coverRect || (coverRect = cover.getBoundingClientRect());
                    if (!r.width || !r.height) return;
                    const px = (cx - r.left) / r.width - 0.5;
                    const py = (cy - r.top) / r.height - 0.5;
                    cover.style.transform = `perspective(900px) rotateY(${(px * 9).toFixed(2)}deg) rotateX(${(-py * 7).toFixed(2)}deg) scale(1.02)`;
                });
            }, { passive: true });
            cover.addEventListener('pointerleave', () => {
                coverRect = null;
                if (coverRaf) { cancelAnimationFrame(coverRaf); coverRaf = 0; }
                cover.style.transform = '';
            });
        });
    }

    // ── 8. Signature Set-Piece: X-Ray / Tensor Lens Architecture Mode (X key / LENS pill) ──
    const lensBtn = document.getElementById('tensor-lens-btn');
    const tlhNode = document.getElementById('tlh-node');
    const tlhMeta = document.getElementById('tlh-meta');
    const tlhFps = document.getElementById('tlh-fps');
    let lensActive = false;
    let lastXrayEl = null;
    let lensRaf = null, lensFrames = 0, lensLastTick = 0;

    const clearXrayHighlight = () => {
        if (lastXrayEl) {
            lastXrayEl.removeAttribute('data-xray-active');
            lastXrayEl = null;
        }
    };

    const tickLensFps = (now) => {
        if (!lensActive || document.hidden) { lensRaf = null; return; }
        lensFrames++;
        if (now - lensLastTick >= 500) {
            if (tlhFps) tlhFps.textContent = `${Math.min(120, Math.round((lensFrames * 1000) / (now - lensLastTick)))} FPS`;
            lensFrames = 0;
            lensLastTick = now;
        }
        lensRaf = requestAnimationFrame(tickLensFps);
    };

    document.addEventListener('visibilitychange', () => {
        if (!document.hidden && lensActive && !lensRaf) {
            lensFrames = 0;
            lensLastTick = performance.now();
            lensRaf = requestAnimationFrame(tickLensFps);
        }
    });

    window.__toggleTensorLens = (force) => {
        lensActive = typeof force === 'boolean' ? force : !lensActive;
        document.documentElement.classList.toggle('is-tensor-lens', lensActive);
        if (lensBtn) lensBtn.setAttribute('aria-pressed', lensActive ? 'true' : 'false');
        if (lensActive) {
            lensFrames = 0;
            lensLastTick = performance.now();
            if (!lensRaf) lensRaf = requestAnimationFrame(tickLensFps);
            showToast('X-Ray Tensor Lens · Active (X / Esc)');
        } else {
            clearXrayHighlight();
            showToast('X-Ray Tensor Lens · Off');
        }
        if (window.__pkSound) window.__pkSound.tick();
    };

    lensBtn?.addEventListener('click', () => window.__toggleTensorLens());
    document.addEventListener('keydown', (e) => {
        if (e.metaKey || e.ctrlKey || e.altKey) return;
        const tag = (e.target?.tagName || '').toLowerCase();
        if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.target?.isContentEditable) return;
        if (e.key.toLowerCase() === 'x') {
            window.__toggleTensorLens();
        } else if (e.key === 'Escape' && lensActive) {
            window.__toggleTensorLens(false);
        }
    });

    let lensMoveRaf = 0, lensMx = 0, lensMy = 0, lensTarget = null;
    window.addEventListener('pointermove', (e) => {
        if (!lensActive) return;
        lensMx = e.clientX;
        lensMy = e.clientY;
        lensTarget = e.target;
        if (lensMoveRaf) return;
        lensMoveRaf = requestAnimationFrame(() => {
            lensMoveRaf = 0;
            const target = lensTarget?.closest?.('section, .project-content, .spec-card, .exp-card, .edu-card, .accordion-item') || lensTarget;
            if (target && target !== lastXrayEl && target.nodeType === 1) {
                clearXrayHighlight();
                lastXrayEl = target;
                lastXrayEl.setAttribute('data-xray-active', '1');
            }
            if (target && target.getBoundingClientRect) {
                const r = target.getBoundingClientRect();
                const idPart = target.id ? `#${target.id}` : (target.classList?.[0] ? `.${target.classList[0]}` : '');
                if (tlhNode) tlhNode.textContent = `${target.tagName}${idPart}`;
                const pct = __cachedMaxScroll > 0 ? Math.round((window.scrollY / __cachedMaxScroll) * 100) : 0;
                if (tlhMeta) tlhMeta.textContent = `XY ${Math.round(lensMx)},${Math.round(lensMy)} · ${Math.round(r.width)}×${Math.round(r.height)} · ${String(pct).padStart(2, '0')}%`;
            }
        });
    }, { passive: true });
})();
