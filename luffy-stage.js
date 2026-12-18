import { createEngine } from './scene/engine.js';

const POPS = {
  laugh: { kind: 'laugh', text: ['Shishishi!', 'Shishi!', 'Shishishi!'] },
  blush: { kind: 'blush', text: ['Blush...', 'Hehe'] },
  wind: { kind: 'wind', text: ['Woooo!'] },
  hatOff: { kind: 'hat', text: ['Hat!?'] },
  stretch: { kind: 'gomu', text: ['Gomu Gomu no Mi!'] },
  catch: { kind: 'catch', text: ['Catch!'] },
  don: { kind: 'don', text: ['Don!'] },
  meat: { kind: 'meat', text: ['Meat!!', 'Yummy!'] },
  splash: { kind: 'small', text: ['Splash'] },
};

function readTheme() {
  try {
    return localStorage.getItem('luffy-theme') || 'night';
  } catch {
    return 'night';
  }
}

function writeTheme(t) {
  try {
    localStorage.setItem('luffy-theme', t);
  } catch {
    /* ignore */
  }
}

const wrap = document.getElementById('wrap');
const sky = document.getElementById('luffySky');
const sea = document.getElementById('luffySea');
const world = document.getElementById('luffyWorld');
const popsLayer = document.getElementById('popsLayer');
const themeBtn = document.getElementById('luffyThemeBtn');

if (wrap && sky && sea) {
  let theme = readTheme();
  document.documentElement.dataset.theme = theme;

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function addPop(type, at) {
    const def = POPS[type];
    if (!def || !at || !popsLayer) return;
    const el = document.createElement('span');
    const text = def.text[(Math.random() * def.text.length) | 0];
    const rot = def.kind === 'don' ? -6 : (Math.random() * 24 - 12);
    el.className = 'pop pop--' + def.kind;
    el.style.left = at.x + 'px';
    el.style.top = at.y + 'px';
    el.style.setProperty('--rot', rot + 'deg');
    el.textContent = text;
    popsLayer.appendChild(el);
    while (popsLayer.children.length > 10) {
      popsLayer.removeChild(popsLayer.firstChild);
    }
    setTimeout(() => el.remove(), def.kind === 'don' ? 1700 : 1400);
  }

  function updateThemeButton() {
    if (!themeBtn) return;
    themeBtn.textContent = theme === 'day' ? 'Night' : 'Day';
    themeBtn.title = theme === 'day' ? 'Switch to moonlit night' : 'Switch to sunny day';
  }

  const engine = createEngine({
    sky,
    sea,
    root: wrap,
    reduced,
    theme,
    onEvent(type, at) {
      if (type === 'ready') {
        wrap.classList.add('is-ready');
        return;
      }
      if (type === 'theme') {
        setTheme(theme === 'day' ? 'night' : 'day');
        return;
      }
      addPop(type, at);
      if (type === 'don' && !reduced && world) {
        world.classList.remove('is-shaking');
        void world.offsetWidth;
        world.classList.add('is-shaking');
      }
    },
  });

  function setTheme(next) {
    theme = next === 'day' ? 'day' : 'night';
    document.documentElement.dataset.theme = theme;
    writeTheme(theme);
    engine.setTheme(theme);
    updateThemeButton();
  }

  if (world) {
    world.addEventListener('animationend', () => world.classList.remove('is-shaking'));
  }

  if (themeBtn) {
    updateThemeButton();
    themeBtn.addEventListener('click', () => setTheme(theme === 'day' ? 'night' : 'day'));
  }

  // Fallback reveal if sprite sheet takes long
  setTimeout(() => wrap.classList.add('is-ready'), 3500);

  window.luffyEngine = {
    laugh: () => engine.laugh(),
    gust: () => engine.gust(),
    feed: () => engine.feed(),
    setTalking: (on) => engine.setTalking(on),
    pulseMouth: (visemeName) => engine.pulseMouth(visemeName),
    setTheme,
    getTheme: () => theme,
  };
}
