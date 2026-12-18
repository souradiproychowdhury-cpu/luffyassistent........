/*
  Luffy sprite controller.

  Every atlas frame is placed in one "plate" space (the 1280x720 source frame of
  the front-facing pose), so the controller only decides WHICH frame shows and
  how two frames dissolve; the engine decides where the plate sits on screen.
*/

// head-turn ramps: index 0 is facing front, the last index is the full turn
export const RIGHT = [12, 3, 4, 5, 6];       // head turning toward screen-right
export const LEFT = [12, 23, 22, 17, 19];    // head turning toward screen-left
const FRONT = 12;
const BLINK = [[15, 0.05], [16, 0.075], [15, 0.05]];
const BLUSH = [26, 27, 28];
const LAUGH = range(29, 38);
const LAUGH_LOOP = range(31, 38);
const GUST = range(39, 62);
const GRIN = range(64, 69);
const VISEMES = {
  closed: { open: 0.05, width: 0.95 },
  small:  { open: 0.38, width: 0.65 },
  mid:    { open: 0.65, width: 0.95 },
  wide:   { open: 0.95, width: 1.05 },
  flat:   { open: 0.36, width: 1.24 },
};
const TALK_CYCLE = ['small', 'mid', 'wide', 'mid', 'flat', 'small', 'wide', 'closed'];

function range(a, b) {
  const out = [];
  for (let i = a; i <= b; i++) out.push(i);
  return out;
}

export function createLuffy(emit) {
  const st = {
    mode: 'idle',           // idle | blush | laugh | gust
    shown: FRONT,
    prev: FRONT,
    fade: 1,
    fadeDur: 0.1,
    smooth: false,          // long cross-dissolve for animation steps
    turn: 0,                // signed ramp index, -4..4
    blink: null,            // { step, t }
    blinkAt: 2.4,
    seq: null,              // { frames, fps, i, t, hold, onFrame, done }
    laughMore: 0,
    talking: false,
    talkT: 0,
    talkIdx: 0,
    mouth: { open: 0, width: 1, targetOpen: 0, targetWidth: 1 },
    time: 0,
  };

  function show(f, fadeDur = 0.09, smooth = false) {
    if (f === st.shown) return;
    st.prev = st.fade < 0.5 ? st.prev : st.shown;
    st.shown = f;
    st.fade = fadeDur > 0 ? 0 : 1;
    st.fadeDur = fadeDur;
    st.smooth = smooth;
  }

  function play(frames, fps, opts = {}) {
    st.seq = {
      frames, fps, i: 0, t: 0,
      hold: opts.hold || 0,
      // a short cross-dissolve between drawn frames makes 13–14 fps sequences
      // read as a much smoother, higher-frame-rate animation
      stepFade: opts.stepFade ?? 0,
      onFrame: opts.onFrame,
      done: opts.done,
    };
    st.blink = null;
    show(frames[0], opts.fadeIn ?? 0.05, false);
    if (opts.onFrame) opts.onFrame(frames[0]);
  }

  function backToIdle(fadeDur = 0.16) {
    st.mode = 'idle';
    st.seq = null;
    st.turn = 0;
    show(FRONT, fadeDur);
    st.blinkAt = st.time + 1.6 + Math.random() * 2;
  }

  const api = {
    get mode() { return st.mode; },
    get state() { return st; },
    get mouth() { return st.mouth; },

    laugh() {
      if (st.mode === 'gust') return false;
      if (st.mode === 'laugh') {
        st.laughMore = Math.min(st.laughMore + 1, 2);
        return true;
      }
      st.mode = 'laugh';
      st.laughMore = 0;
      const next = () => {
        if (st.laughMore > 0) {
          st.laughMore--;
          play(LAUGH_LOOP, 14, { fadeIn: 0, stepFade: 0.05, done: next });
        } else {
          backToIdle(0.14);
        }
      };
      play(LAUGH, 14, { stepFade: 0.045, done: next });
      return true;
    },

    gust() {
      if (st.mode === 'gust') return false;
      st.mode = 'gust';
      play(GUST, 13, {
        fadeIn: 0.08,
        stepFade: 0.042,
        onFrame: f => {
          if (f === 39) emit('wind');
          if (f === 43) emit('hatOff');
          if (f === 47) emit('stretch');
          if (f === 56) emit('catch');
        },
        done: () => {
          play([63], 1, {
            fadeIn: 0,
            hold: 0.32,
            onFrame: () => emit('don'),
            done: () => play(GRIN, 9, { fadeIn: 0, stepFade: 0.07, hold: 0.9, done: () => backToIdle(0.26) }),
          });
        },
      });
      return true;
    },

    /** hovering on him long enough: he goes shy */
    blush(on) {
      if (on && st.mode === 'idle' && Math.abs(st.turn) <= 1) {
        st.mode = 'blush';
        play(BLUSH, 9, { fadeIn: 0.12, stepFade: 0.08, hold: Infinity });
        emit('blush');
      } else if (!on && st.mode === 'blush') {
        backToIdle(0.2);
      }
    },

    setTalking(on) {
      st.talking = !!on;
      st.talkT = 0;
      if (st.talking) {
        if (st.mode === 'blush') backToIdle(0.08);
        st.turn = 0;
        const v = VISEMES.mid;
        st.mouth.targetOpen = v.open;
        st.mouth.targetWidth = v.width;
      } else {
        st.mouth.targetOpen = 0;
        st.mouth.targetWidth = 1;
      }
    },

    pulseMouth(visemeName) {
      if (!st.talking || st.mode !== 'idle' || st.seq) return;
      const v = VISEMES[visemeName] || VISEMES[TALK_CYCLE[st.talkIdx % TALK_CYCLE.length]];
      st.talkIdx = (st.talkIdx + 1) % TALK_CYCLE.length;
      st.talkT = 0;
      st.mouth.targetOpen = v.open;
      st.mouth.targetWidth = v.width;
    },

    /** u: -1 (cursor far left) .. 1 (far right), already smoothed by the engine */
    update(dt, u) {
      st.time += dt;

      if (st.fade < 1) st.fade = Math.min(1, st.fade + dt / st.fadeDur);

      // reaction sequences
      const q = st.seq;
      if (q) {
        q.t += dt;
        const step = 1 / q.fps;
        while (q.t >= step && st.seq === q) {
          if (q.i < q.frames.length - 1) {
            q.t -= step;
            q.i++;
            show(q.frames[q.i], q.stepFade, true);
            if (q.onFrame) q.onFrame(q.frames[q.i]);
          } else if (q.t >= step + q.hold) {
            st.seq = null;
            if (q.done) q.done();
          } else {
            break;
          }
        }
        return;
      }

      if (st.mode !== 'idle') return;

      // Smoothly animate talking mouth open/width
      const lerpRate = Math.min(1, dt * 24);
      st.mouth.open += (st.mouth.targetOpen - st.mouth.open) * lerpRate;
      st.mouth.width += (st.mouth.targetWidth - st.mouth.width) * lerpRate;

      if (st.talking) {
        st.talkT += dt;
        if (st.talkT >= 0.11) {
          st.talkT -= 0.11;
          st.talkIdx = (st.talkIdx + 1) % TALK_CYCLE.length;
          const v = VISEMES[TALK_CYCLE[st.talkIdx]];
          st.mouth.targetOpen = v.open;
          st.mouth.targetWidth = v.width;
        }
      }

      // continuous head follow, with hysteresis so it never flickers between two drawings
      // When talking, gently face front so the user sees Luffy speaking directly to them.
      const pos = st.talking ? 0 : Math.max(-1, Math.min(1, u)) * (RIGHT.length - 1);
      if (Math.abs(pos - st.turn) > 0.62) {
        st.turn += Math.sign(pos - st.turn);
      }
      const base = st.turn >= 0 ? RIGHT[st.turn] : LEFT[-st.turn];

      // blinking, only when looking (almost) straight ahead
      if (st.blink) {
        st.blink.t += dt;
        const [, d] = BLINK[st.blink.step];
        if (st.blink.t >= d) {
          st.blink.t = 0;
          st.blink.step++;
          if (st.blink.step >= BLINK.length) {
            st.blink = null;
            st.blinkAt = st.time + 2 + Math.random() * 3.6;
            show(base, 0.05);
            return;
          }
        }
        show(BLINK[st.blink.step][0], 0);
        return;
      }
      if (st.turn === 0 && st.time >= st.blinkAt && st.fade >= 1) {
        st.blink = { step: 0, t: 0 };
        show(BLINK[0][0], 0);
        return;
      }
      if (st.turn !== 0) st.blinkAt = Math.max(st.blinkAt, st.time + 0.8);
      show(base, 0.14);
    },

    /** [[frame, alpha], ...] to draw this instant, back to front */
    layers() {
      if (st.fade >= 1) return [[st.shown, 1]];
      const e = st.fade;
      if (st.smooth) {
        // a long smoothstep cross-dissolve: the previous frame stays whole
        // while the new one fades over it, so animation steps read as motion
        const t = e * e * (3 - 2 * e);
        return [[st.prev, 1], [st.shown, t]];
      }
      // quick dissolve for head turns and blinks, so they never ghost
      return [[st.prev, Math.min(1, 2 * (1 - e))], [st.shown, Math.min(1, 2 * e)]];
    },
  };
  return api;
}
