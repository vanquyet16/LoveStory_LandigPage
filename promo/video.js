// Video quảng cáo Love Story — mọi thứ trên màn hình là hàm của thời gian t (giây): window.seek(t) dựng đúng khung hình đó.
// Mốc của từng cảnh lấy từ timeline.json (audio.py dùng cùng file để đặt hiệu ứng âm thanh) → hình và tiếng luôn khớp.
(() => {
  'use strict';

  // ---------- Tiện ích thời gian / easing ----------
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, k) => a + (b - a) * k;
  const prog = (t, a, b) => clamp((t - a) / (b - a));
  const outCubic = (k) => 1 - Math.pow(1 - k, 3);
  const inCubic = (k) => k * k * k;
  const inOutCubic = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
  const outExpo = (k) => (k >= 1 ? 1 : 1 - Math.pow(2, -10 * k));
  const outBack = (k, s = 1.70158) => 1 + (s + 1) * Math.pow(k - 1, 3) + s * Math.pow(k - 1, 2);
  // Lò xo tắt dần: 0 → 1 có nảy nhẹ
  const spring = (k, bounce = 0.35) => (k <= 0 ? 0 : k >= 1 ? 1 : 1 - Math.exp(-6 * k) * Math.cos(k * Math.PI * (2 + bounce * 6)));
  // Xung ngắn (nhịp tim, nhún): 0 → 1 → 0 trong d giây
  const pulse = (dt, d = 0.35) => (dt < 0 || dt > d ? 0 : Math.sin((dt / d) * Math.PI) * (1 - dt / d * 0.3));

  // Ngẫu nhiên có hạt giống — mọi khung hình giống nhau mỗi lần dựng
  const rand = (seed) => {
    let x = Math.sin(seed * 9301 + 49297) * 233280;
    return x - Math.floor(x);
  };

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  function css(el, { x = 0, y = 0, s = 1, sx, sy, r = 0, o = 1, blur = 0, rx = 0, ry = 0, extra = '' } = {}) {
    const scale = sx !== undefined || sy !== undefined ? `scale(${sx ?? s}, ${sy ?? s})` : `scale(${s})`;
    el.style.transform = `translate(${x}px, ${y}px) ${rx || ry ? `perspective(1400px) rotateX(${rx}deg) rotateY(${ry}deg) ` : ''}rotate(${r}deg) ${scale} ${extra}`;
    el.style.opacity = String(clamp(o));
    el.style.filter = blur > 0.05 ? `blur(${blur}px)` : 'none';
  }

  // Tách chữ thành từng từ (giữ thẻ <em>) để hiện lần lượt
  function splitWords(el) {
    const words = [];
    const walk = (node, into) => {
      for (const child of Array.from(node.childNodes)) {
        if (child.nodeType === Node.TEXT_NODE) {
          const parts = child.textContent.split(/(\s+)/);
          const frag = document.createDocumentFragment();
          for (const part of parts) {
            if (!part) continue;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); continue; }
            const span = document.createElement('span');
            span.className = 'w';
            span.textContent = part;
            frag.appendChild(span);
            words.push(span);
          }
          child.replaceWith(frag);
        } else if (child.nodeType === Node.ELEMENT_NODE) {
          walk(child, into);
        }
      }
    };
    walk(el);
    el._words = words;
    return words;
  }

  // Từ bay lên lần lượt bắt đầu ở giây `at` (thời gian trong cảnh)
  function animWords(el, lt, at, gap = 0.07, dur = 0.55) {
    (el._words || []).forEach((w, i) => {
      const k = prog(lt, at + i * gap, at + i * gap + dur);
      const e = outExpo(k);
      css(w, { y: lerp(70, 0, e), r: lerp(6, 0, e), o: outCubic(k), blur: lerp(14, 0, e) });
    });
  }

  // Hiện bật (pop) với nảy
  function pop(el, lt, at, dur = 0.5, from = 0.4, extra = {}) {
    const k = prog(lt, at, at + dur);
    css(el, { s: lerp(from, 1, outBack(k, 2.2)), o: outCubic(prog(lt, at, at + dur * 0.5)), ...extra });
    return k;
  }

  // ---------- Dữ liệu ----------
  let TL = null;
  const scenes = {};

  // Bảng màu nền theo cảnh: [trên, dưới, quầng 1, quầng 2]
  const PALETTES = {
    hook: ['#fff3f5', '#ffe1e8', '#ff9fb3', '#c9a7ff'],
    days: ['#fff6f2', '#ffe3e9', '#ffb0c0', '#ffd27a'],
    notes: ['#f7efff', '#ffe3ec', '#c9a7ff', '#ff9fb3'],
    miss: ['#fff1f3', '#ffd6df', '#ff7a97', '#ffb3c4'],
    album: ['#fff8ef', '#ffe6dc', '#ffc58a', '#ff9fb3'],
    map: ['#effbf7', '#e5f3ff', '#7fe3cd', '#9cc3ff'],
    quiz: ['#f5f0ff', '#ffe5ee', '#b49bff', '#ff9fb3'],
    letter: ['#fff5ef', '#ffe2e7', '#ffc2a8', '#ff9fb3'],
    bucket: ['#f1fbf4', '#fff0e6', '#9de6b8', '#ffc58a'],
    calendar: ['#fff4f6', '#ffe8e0', '#ff9fb3', '#ffd27a'],
    wrapped: ['#2a1320', '#0f0a0d', '#8455ee', '#e23f67'],
    outro: ['#fff3f5', '#ffe0e8', '#ff9fb3', '#c9a7ff'],
  };

  const hexToRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, k) => {
    const A = hexToRgb(a), B = hexToRgb(b);
    return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], k))).join(',')})`;
  };

  // ---------- Nền + hạt tim ----------
  const particles = [];
  function buildParticles() {
    const host = $('#particles');
    for (let i = 0; i < 18; i++) {
      const p = document.createElement('div');
      p.className = 'particle';
      host.appendChild(p);
      particles.push({ el: p, x: rand(i + 1) * 1080, y0: rand(i + 50) * 2100, speed: 40 + rand(i + 99) * 70,
        sway: 20 + rand(i + 7) * 40, size: 0.5 + rand(i + 13) * 0.9, phase: rand(i + 3) * 6.28, alpha: 0.12 + rand(i + 21) * 0.22 });
    }
  }

  function updateBackground(t) {
    // Màu nền: nội suy giữa cảnh hiện tại và cảnh kế trong 0,5 giây quanh lúc đổi cảnh
    const list = TL.scenes;
    let i = list.findIndex((s) => t < s.end);
    if (i < 0) i = list.length - 1;
    const cur = PALETTES[list[i].id];
    let pal = cur;
    const prev = i > 0 ? PALETTES[list[i - 1].id] : null;
    if (prev) {
      const k = inOutCubic(prog(t, list[i].start - 0.25, list[i].start + 0.25));
      pal = cur.map((c, j) => (k >= 1 ? c : mix(prev[j], c, k)));
    }
    const asColor = (c) => (c.startsWith('#') ? c : c);
    $('#bg').style.background = `linear-gradient(180deg, ${asColor(pal[0])}, ${asColor(pal[1])})`;
    const g1 = $('#glow1'), g2 = $('#glow2');
    g1.style.background = asColor(pal[2]);
    g2.style.background = asColor(pal[3]);
    g1.style.transform = `translate(${-380 + Math.sin(t * 0.35) * 160}px, ${-260 + Math.cos(t * 0.27) * 140}px)`;
    g2.style.transform = `translate(${300 + Math.cos(t * 0.31) * 150}px, ${1000 + Math.sin(t * 0.23) * 180}px)`;

    const dark = list[i].id === 'wrapped' ? 1 - prog(t, list[i].end - 0.2, list[i].end + 0.2) : 0;
    for (const p of particles) {
      const y = ((p.y0 - t * p.speed) % 2100 + 2100) % 2100 - 100;
      const x = p.x + Math.sin(t * 0.8 + p.phase) * p.sway;
      css(p.el, { x, y, s: p.size, r: Math.sin(t + p.phase) * 15, o: p.alpha * (1 - dark * 0.4) });
    }
  }

  // ---------- Chuyển cảnh chung ----------
  const ENTER = 0.5, EXIT = 0.35;
  function sceneFrame(sc, t) {
    const { el, start, end } = sc;
    const first = start === 0, last = end >= TL.duration;
    const visible = t >= (first ? 0 : start - 0.12) && t <= (last ? TL.duration + 1 : end + EXIT * 0.6);
    el.style.visibility = visible ? 'visible' : 'hidden';
    if (!visible) return false;
    const kIn = first ? 1 : outExpo(prog(t, start - 0.12, start + ENTER));
    const kOut = last ? 0 : inCubic(prog(t, end - EXIT * 0.7, end + EXIT * 0.4));
    // Máy quay trôi chậm trong cảnh (Ken Burns)
    const drift = lerp(1, 1.025, prog(t, start, end));
    css(el, { s: lerp(1.07, 1, kIn) * lerp(1, 0.9, kOut) * drift, y: lerp(60, 0, kIn) + lerp(0, -80, kOut),
      o: Math.min(kIn, 1 - kOut), blur: lerp(18, 0, kIn) + lerp(0, 14, kOut) });
    return true;
  }

  // Tiêu đề + nhãn của mỗi cảnh
  function headFrame(el, lt) {
    const kicker = $('.kicker', el), title = $('.title', el);
    if (kicker) pop(kicker, lt, 0.05, 0.5, 0.6);
    if (title) animWords(title, lt, 0.18);
  }

  function phoneIn(el, lt, at = 0.2) {
    const phone = $('.phone', el);
    if (!phone) return;
    const k = prog(lt, at, at + 0.8);
    css(phone, { y: lerp(420, 0, outBack(k, 1.2)), r: lerp(6, 0, outCubic(k)), o: outCubic(prog(lt, at, at + 0.3)) });
  }

  // ---------- Từng cảnh ----------
  const UPDATE = {
    hook(el, lt, c) {
      const heart = $('.bigheart', el);
      const appear = outBack(prog(lt, 0, 0.45), 2);
      const beat = (at) => pulse(lt - at, 0.22) * 0.2 + pulse(lt - at - 0.24, 0.26) * 0.13; // "thịch thịch"
      const up = outExpo(prog(lt, c.words - 0.2, c.words + 0.5));
      css(heart, { s: (0.4 + 0.6 * appear) * (1 + beat(c.hb1) + beat(c.hb2)) * lerp(1, 0.62, up),
        y: lerp(0, -120, up), o: outCubic(prog(lt, 0, 0.25)) });
      $$('.ring', el).forEach((ring, i) => {
        const at = i === 0 ? c.hb1 : c.hb2;
        const k = prog(lt, at, at + 1.0);
        css(ring, { s: lerp(1, 2.3, outCubic(k)), o: k > 0 && k < 1 ? (1 - k) * 0.7 : 0, y: lerp(0, -120, up) });
      });
      animWords($('.hook-title', el), lt, c.words, 0.08);
      animWords($('.hook-sub', el), lt, c.words + 0.45, 0.08);
      const brand = $('.brand', el);
      const kb = prog(lt, c.logo, c.logo + 0.6);
      brand.style.left = '540px';
      css(brand, { x: -brand.offsetWidth / 2, s: lerp(0.5, 1, outBack(kb, 2.4)), o: outCubic(prog(lt, c.logo, c.logo + 0.25)) });
    },

    days(el, lt, c) {
      headFrame(el, lt);
      phoneIn(el, lt);
      const k = outCubic(prog(lt, c.count, c.done));
      $('#daysNum').textContent = String(Math.round(827 * k));
      const bump = pulse(lt - c.done, 0.3) * 0.12;
      css($('#daysNum'), { s: 1 + bump });
      pop($('#daysTick'), lt, c.done + 0.05, 0.45, 0.5);
      css($('.days-btns', el), { y: lerp(30, 0, outExpo(prog(lt, 0.6, 1.2))), o: prog(lt, 0.6, 1.0) });
    },

    notes(el, lt, c) {
      headFrame(el, lt);
      phoneIn(el, lt);
      const bubble = $('.bubble', el);
      const kIn = prog(lt, c.bubble, c.bubble + 0.5);
      const kFly = inOutCubic(prog(lt, c.widget - 0.55, c.widget));
      css(bubble, { x: lerp(-60, 0, outBack(kIn)) + lerp(0, 40, kFly), y: lerp(120, 0, outBack(kIn)) + lerp(0, -250, kFly),
        s: lerp(0.6, 1, outBack(kIn, 2)) * lerp(1, 0.55, kFly), o: outCubic(prog(lt, c.bubble, c.bubble + 0.25)) * (1 - kFly) });
      const kw = prog(lt, c.widget, c.widget + 0.45);
      css($('.widget .old', el), { y: lerp(0, -20, outCubic(kw)), o: 1 - kw });
      css($('.widget .new', el), { y: lerp(20, -50, outCubic(kw)), o: kw });
      const wb = pulse(lt - c.widget, 0.35) * 0.06;
      css($('.widget', el), { s: 1 + wb });
      $('#wm').style.opacity = String(kw);
      pop($('.status-chip', el), lt, c.status, 0.5, 0.3);
    },

    miss(el, lt, c) {
      headFrame(el, lt);
      const btn = $('.miss-btn', el);
      const kIn = prog(lt, 0.25, 0.85);
      const press = lt < c.press ? 0 : lt < c.press + 0.08 ? prog(lt, c.press, c.press + 0.08) : 1 - spring(prog(lt, c.press + 0.08, c.press + 0.9));
      const breathe = 1 + Math.sin(lt * 5) * 0.015;
      css(btn, { s: lerp(0.3, 1, outBack(kIn, 2)) * (1 - press * 0.14) * breathe, o: outCubic(prog(lt, 0.25, 0.5)) });
      // Tim bay tung
      const layer = $('#burstLayer', el);
      if (!layer._built) {
        layer._built = true;
        for (let i = 0; i < 16; i++) {
          const d = document.createElement('div');
          d.className = 'abs burst';
          d.innerHTML = '<img src="../assets/icons/heart.svg" alt="">';
          layer.appendChild(d);
        }
      }
      $$('.burst', layer).forEach((d, i) => {
        const dt = lt - c.burst - (i % 4) * 0.04;
        if (dt < 0) { d.style.opacity = '0'; return; }
        const ang = (i / 16) * Math.PI * 2 + rand(i) * 0.4;
        const speed = 520 + rand(i + 30) * 380;
        const x = Math.cos(ang) * speed * dt;
        const y = Math.sin(ang) * speed * dt * 0.9 - 260 * dt + 380 * dt * dt;
        css(d, { x, y, s: (0.6 + rand(i + 5)) * (1 - prog(dt, 1.1, 1.5) * 0.5), r: (rand(i + 9) - 0.5) * 120 * dt, o: 1 - prog(dt, 0.9, 1.5) });
      });
      // Thông báo bên máy người ấy + rung
      const toast = $('.toast', el);
      const kt = prog(lt, c.buzz - 0.15, c.buzz + 0.35);
      const shake = lt > c.buzz && lt < c.buzz + 0.5 ? Math.sin((lt - c.buzz) * 70) * 12 * (1 - prog(lt, c.buzz, c.buzz + 0.5)) : 0;
      css(toast, { y: lerp(-180, 0, outBack(kt, 1.6)), x: shake, o: outCubic(kt), s: 1 + pulse(lt - c.toast, 0.3) * 0.04 });
    },

    album(el, lt, c) {
      headFrame(el, lt);
      const spots = [[180, 690, -5], [560, 720, 4], [190, 1150, 3], [565, 1130, -4]];
      const from = [[-500, 300, -40], [600, -200, 35], [-400, 700, 30], [700, 600, -35]];
      const at = [c.p1, c.p2, c.p3, c.p4];
      $$('.photo', el).forEach((p, i) => {
        const k = prog(lt, at[i], at[i] + 0.65);
        const e = outBack(k, 1.3);
        p.style.left = spots[i][0] + 'px';
        p.style.top = spots[i][1] + 'px';
        const float = Math.sin(lt * 1.6 + i) * 6;
        css(p, { x: lerp(from[i][0], 0, e), y: lerp(from[i][1], 0, e) + float, r: lerp(from[i][2], spots[i][2], outCubic(k)), s: lerp(1.25, 1, outCubic(k)), o: outCubic(prog(lt, at[i], at[i] + 0.2)) });
      });
      const rs = [[470, 640], [880, 1090], [470, 1540]];
      $$('.react', el).forEach((r, i) => {
        const a0 = c.react + i * 0.15;
        r.style.left = rs[i][0] + 'px';
        r.style.top = rs[i][1] + 'px';
        const k = pop(r, lt, a0, 0.45, 0.2);
        if (k > 0) css(r, { s: lerp(0.2, 1, outBack(k, 3)), y: -prog(lt, a0, a0 + 2) * 40, o: outCubic(prog(lt, a0, a0 + 0.2)) });
      });
    },

    map(el, lt, c) {
      headFrame(el, lt);
      const map = $('.map', el);
      const km = prog(lt, 0.15, 0.85);
      css(map, { y: lerp(300, 0, outBack(km, 1.1)), s: lerp(0.9, 1, outCubic(km)), o: outCubic(prog(lt, 0.15, 0.4)) });
      const pa = $('#routeA'), pe = $('#routeE');
      const k = inOutCubic(prog(lt, c.move, c.pin));
      for (const [who, path] of [['a', pa], ['e', pe]]) {
        const len = path.getTotalLength();
        const pt = path.getPointAtLength(len * k);
        const av = $(`.mapava[data-who="${who}"]`, el);
        av.style.left = pt.x + (who === 'a' ? -40 : 40) * prog(lt, c.pin - 0.3, c.pin) + 'px';
        av.style.top = pt.y + 'px';
        css(av, { s: 1 + pulse(lt - c.pin, 0.3) * 0.15 + Math.sin(lt * 9) * 0.02 * (k < 1 ? 1 : 0), o: outCubic(prog(lt, 0.5, 0.8)) });
      }
      const pin = $('.pin', el);
      pin.style.left = '450px';
      pin.style.top = '400px';
      const kp = prog(lt, c.pin - 0.2, c.pin + 0.4);
      css(pin, { y: lerp(-500, 0, outBack(kp, 2)), o: outCubic(prog(lt, c.pin - 0.2, c.pin)), sy: 1 - pulse(lt - c.pin - 0.05, 0.2) * 0.2 });
      const card = $('.placecard', el);
      const kc = prog(lt, c.card, c.card + 0.55);
      css(card, { y: lerp(160, 0, outBack(kc, 1.6)), o: outCubic(kc) });
    },

    quiz(el, lt, c) {
      headFrame(el, lt);
      pop($('.qcard', el), lt, c.question, 0.55, 0.6);
      $$('.qans span', el).forEach((s, i) => {
        const k = prog(lt, c.question + 0.4 + i * 0.25, c.question + 0.8 + i * 0.25);
        css(s, { x: lerp(i ? 40 : -40, 0, outBack(k)), o: k });
        s.style.background = lt > c.ring ? '#e7fbf3' : '';
      });
      const ring = $('.ring', el);
      pop(ring, lt, c.ring - 0.4, 0.5, 0.5);
      const k = outCubic(prog(lt, c.ring, c.result));
      $('#ringArc').setAttribute('stroke-dashoffset', String(1194 * (1 - 0.92 * k)));
      $('#ringNum').textContent = Math.round(92 * k) + '%';
      css($('#ringNum'), { s: 1 + pulse(lt - c.result, 0.35) * 0.18 });
    },

    letter(el, lt, c) {
      headFrame(el, lt);
      const env = $('.envelope', el);
      const ke = prog(lt, 0.1, 0.8);
      const shake = lt > c.seal && lt < c.seal + 0.3 ? Math.sin((lt - c.seal) * 60) * 8 * (1 - prog(lt, c.seal, c.seal + 0.3)) : 0;
      css(env, { y: lerp(400, 0, outBack(ke, 1.1)) + shake, o: outCubic(prog(lt, 0.1, 0.35)) });
      css($('.env-letter', el), { y: lerp(-330, 0, inOutCubic(prog(lt, 0.5, 1.15))) });
      const flap = $('.env-flap', el);
      const kf = inOutCubic(prog(lt, 1.0, 1.45));
      css(flap, { rx: lerp(178, 0, kf) });
      flap.style.zIndex = kf > 0.5 ? '3' : '0';
      const seal = $('.seal', el);
      const ks = prog(lt, c.seal - 0.12, c.seal + 0.25);
      const unlock = pulse(lt - c.open, 0.45);
      css(seal, { s: lerp(2.4, 1, outCubic(ks)) * (1 + unlock * 0.25), o: outCubic(prog(lt, c.seal - 0.12, c.seal)), r: lerp(-30, 0, outCubic(ks)) });
      seal.style.boxShadow = lt > c.open ? `0 0 ${40 + unlock * 80}px rgba(231,179,74,${0.5 + unlock * 0.4}), 0 12px 24px rgba(90,10,30,.4)` : '';
      const chip = $('.datechip', el);
      const kc = prog(lt, c.flip - 0.3, c.flip + 0.2);
      chip.style.left = '540px';
      css(chip, { x: -chip.offsetWidth / 2, y: lerp(80, 0, outBack(kc)), o: kc });
      const dates = ['21/12/2026', '01/01/2027', '15/01/2027', '01/02/2027', '10/02/2027', '14/02/2027'];
      const kd = prog(lt, c.flip, c.open - 0.2);
      $('#openDate').textContent = dates[Math.min(dates.length - 1, Math.floor(outCubic(kd) * dates.length))];
      css($('#openDate'), { s: 1 + pulse(lt - c.open, 0.35) * 0.15 });
    },

    bucket(el, lt, c) {
      headFrame(el, lt);
      const list = $('.blist', el);
      css(list, { y: lerp(300, 0, outBack(prog(lt, 0.15, 0.8), 1.1)), o: outCubic(prog(lt, 0.15, 0.4)) });
      const at = [c.c1, c.c2, c.c3];
      $$('.bitem', el).forEach((item, i) => {
        css(item, { x: lerp(-60, 0, outExpo(prog(lt, 0.4 + i * 0.1, 0.9 + i * 0.1))), o: prog(lt, 0.4 + i * 0.1, 0.7 + i * 0.1) });
        const fill = $('.fill', item), path = $('path', item), strike = $('.strike i', item), b = $('.btext b', item);
        if (i >= 3) { fill.style.opacity = '0'; strike.style.width = '0'; return; }
        const k = prog(lt, at[i], at[i] + 0.4);
        css(fill, { s: outBack(k, 2.5), o: k > 0 ? 1 : 0 });
        if (path) { path.style.strokeDasharray = '30'; path.style.strokeDashoffset = String(30 * (1 - outCubic(prog(lt, at[i] + 0.1, at[i] + 0.4)))); }
        strike.style.width = 100 * outCubic(prog(lt, at[i] + 0.1, at[i] + 0.45)) + '%';
        b.style.color = k > 0.5 ? '#8f7b82' : '';
        css($('.bcheck', item), { s: 1 + pulse(lt - at[i], 0.3) * 0.25 });
      });
      // Ghim "hai bạn vừa cùng đến"
      let tag = $('.btag', el);
      if (!tag) {
        tag = document.createElement('div');
        tag.className = 'abs pill btag';
        tag.innerHTML = '<img src="../assets/icons/location.svg" alt="" style="width:40px;height:40px">Hai bạn vừa cùng đến điểm ghim';
        tag.style.top = '1470px';
        el.appendChild(tag);
      }
      tag.style.left = '540px';
      const kt = prog(lt, c.pin, c.pin + 0.5);
      css(tag, { x: -tag.offsetWidth / 2, y: lerp(-200, 0, outBack(kt, 1.8)), o: outCubic(prog(lt, c.pin, c.pin + 0.2)) });
    },

    calendar(el, lt, c) {
      headFrame(el, lt);
      const cal = $('.cal', el);
      css(cal, { y: lerp(300, 0, outBack(prog(lt, 0.15, 0.8), 1.1)), o: outCubic(prog(lt, 0.15, 0.4)) });
      const grid = $('#cgrid');
      if (!grid._built) {
        grid._built = true;
        for (const d of ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']) grid.insertAdjacentHTML('beforeend', `<div class="dn">${d}</div>`);
        for (let d = 1; d <= 28; d++) grid.insertAdjacentHTML('beforeend', `<div class="d" data-d="${d}"><span class="hl"></span><em>${d}</em></div>`);
      }
      const special = { 14: 0, 22: 0.25, 8: 0.5 };
      $$('.d', grid).forEach((cell) => {
        const d = +cell.dataset.d;
        const hl = $('.hl', cell);
        if (!(d in special)) { hl.style.opacity = '0'; return; }
        const k = prog(lt, c.days + special[d], c.days + special[d] + 0.4);
        css(hl, { s: outBack(k, 2.5), o: k > 0 ? 1 : 0 });
        $('em', cell).style.color = k > 0.4 ? '#fff' : '';

      });
      const tops = [1340, 1510];
      $$('.notif', el).forEach((n, i) => {
        const at = i === 0 ? c.n1 : c.n2;
        n.style.top = tops[i] + 'px';
        const k = prog(lt, at - 0.1, at + 0.45);
        css(n, { x: lerp(900, 0, outBack(k, 1.2)), o: outCubic(prog(lt, at - 0.1, at + 0.1)), r: lerp(4, 0, outCubic(k)) });
      });
    },

    wrapped(el, lt, c) {
      headFrame(el, lt);
      const pos = [[90, 700], [550, 700], [90, 1070], [550, 1070]];
      const at = [c.w1, c.w2, c.w3, c.w4];
      const zoom = inCubic(prog(lt, c.riser, 4.8));
      $$('.wcard', el).forEach((w, i) => {
        w.style.left = pos[i][0] + 'px';
        w.style.top = pos[i][1] + 'px';
        const k = prog(lt, at[i], at[i] + 0.7);
        const e = outBack(k, 1.4);
        const drift = Math.sin(lt * 2 + i) * 5;
        css(w, { y: lerp(500, 0, e) + drift, s: lerp(0.6, 1, e) * (1 + zoom * 0.08), ry: lerp(i % 2 ? -50 : 50, 0, outCubic(k)), o: outCubic(prog(lt, at[i], at[i] + 0.25)) });
        const b = $('b', w);
        const n = +b.dataset.n;
        b.textContent = Math.round(n * outCubic(prog(lt, at[i] + 0.15, at[i] + 1.0))).toLocaleString('vi-VN');
      });
      css($('.wyear', el), { y: lerp(40, 0, outExpo(prog(lt, 2.2, 2.8))), o: prog(lt, 2.2, 2.6), s: 1 + zoom * 0.1 });
    },

    outro(el, lt, c) {
      const partOut = inCubic(prog(lt, c.logo - 0.5, c.logo));
      $$('.part-a', el).forEach((p) => { p.style.opacity = String(1 - partOut); });
      headFrame(el, lt);
      css($('.head', el), { s: lerp(1, 0.9, partOut), y: lerp(0, -60, partOut), o: 1 - partOut });
      const qr = $('.qr', el);
      const kq = prog(lt, c.qr, c.qr + 0.55);
      css(qr, { s: lerp(0.4, 1, outBack(kq, 1.8)) * lerp(1, 0.85, partOut), o: outCubic(prog(lt, c.qr, c.qr + 0.2)) * (1 - partOut), r: lerp(-12, 0, outCubic(kq)) });
      // Các ô mã hiện dần theo đường chéo
      const kModules = prog(lt, c.qr + 0.1, c.qr + 0.7);
      $$('#qrSvg rect', el).forEach((r) => { r.style.opacity = +r.dataset.k <= kModules ? '1' : '0'; });
      const scan = $('.scan', el);
      const ks = prog(lt, c.qr + 0.6, c.paired - 0.05);
      scan.style.top = lerp(30, 422, inOutCubic(ks)) + 'px';
      scan.style.opacity = ks > 0 && ks < 1 ? '1' : '0';
      const paired = $('.paired', el);
      paired.style.left = '540px';
      const kp = prog(lt, c.paired, c.paired + 0.5);
      css(paired, { x: -paired.offsetWidth / 2, s: lerp(0.4, 1, outBack(kp, 2.5)), o: outCubic(prog(lt, c.paired, c.paired + 0.2)) * (1 - partOut) });
      const priv = $('.privacy', el);
      const kv = prog(lt, c.privacy, c.privacy + 0.55);
      css(priv, { y: lerp(200, 0, outBack(kv, 1.5)), o: outCubic(kv) * (1 - partOut) });
      // Khung kết
      const fin = $('.final', el);
      fin.style.visibility = lt > c.logo - 0.1 ? 'visible' : 'hidden';
      const icon = $('.ficon', el);
      const ki = prog(lt, c.logo, c.logo + 0.7);
      css(icon, { s: lerp(0.2, 1, outBack(ki, 2)) * (1 + Math.sin(Math.max(0, lt - c.logo - 0.7) * 3) * 0.015), r: lerp(-25, 0, outCubic(ki)), o: outCubic(prog(lt, c.logo, c.logo + 0.2)) });
      animWords($('h1', el), lt, c.logo + 0.25, 0.1, 0.6);
      const p = $('.final p', el);
      css(p, { y: lerp(40, 0, outExpo(prog(lt, c.tag, c.tag + 0.6))), o: prog(lt, c.tag, c.tag + 0.4), blur: lerp(10, 0, prog(lt, c.tag, c.tag + 0.5)) });
      const stores = $('.stores', el);
      css(stores, { y: lerp(40, 0, outBack(prog(lt, c.tag + 0.4, c.tag + 0.9))), o: prog(lt, c.tag + 0.4, c.tag + 0.7) });
      css($('.soon', el), { o: prog(lt, c.tag + 0.7, c.tag + 1.1) });
      css(fin, { s: lerp(1, 1.04, prog(lt, c.logo, 7.2)) });
    },
  };

  function buildQr() {
    // Mã QR thật (ISO/IEC 18004, phiên bản 5, mức sửa lỗi H 30%) trỏ thẳng tới App Store: https://apps.apple.com/app/id6850049783
    // Mức sửa lỗi H giúp quét nhạy kể cả khi đặt biểu tượng trái tim ở chính giữa
    const ROWS = [
      '#######.#.#####.###.#..#......#######',
      '#.....#.##.##..#.....###..###.#.....#',
      '#.###.#.#.##..#.#.#...##...##.#.###.#',
      '#.###.#..###.#.#.....##.##.#..#.###.#',
      '#.###.#....##...#...##.##.#...#.###.#',
      '#.....#.###.#.#####.#..##..##.#.....#',
      '#######.#.#.#.#.#.#.#.#.#.#.#.#######',
      '........##..##......##....#.#........',
      '..###.#.###...####...####....###..###',
      '#####..#.##...#..#.#...#.#####...#...',
      '..###.#.#....#..###...##.##...####..#',
      '#.###..##...#...###.#.#...#.#.##.#.##',
      '#..#.##..####..##.#.##.#.##..####.##.',
      '#.#....##.#..##.###..##..#..##.#.###.',
      '.###.###..#..#####.#....#####.#..#.##',
      '.#.#.#.#.....#..#.###......#..#.....#',
      '...#..#..###.#.###.#.#...##..####.#.#',
      '....#...#..##.#...#...##....##.#.#...',
      '...##.#..#..###.#..#####.###..##..###',
      '##..##.#....##.#.#.##..##..##.#..#.#.',
      '..##.####.##..#.....#.#.##....#######',
      '..##....##.##...##.##..####....#..##.',
      '.##.#####..#....##.##..#####......#.#',
      '##.#.#...######....#...#.#....##....#',
      '#..#.##...###...#....####.#...#####.#',
      '#.#..#.##.#####.##.#.#.....#.#.......',
      '#.#.###..##..#.####.##.##..##.##.#.##',
      '#.###..######...#..#.#.#..#..#..##.#.',
      '#.##.##......##.#......#.########.##.',
      '........#.#.###...#.#..##.###...#..#.',
      '#######..#..#.#..##..##..#..#.#.##.##',
      '#.....#.....##....#.##....#.#...#...#',
      '#.###.#.#..#..#.#.#.###..########.#.#',
      '#.###.#.###.##.#..###...##..#.###.#..',
      '#.###.#.##.###...######.....##.#.##.#',
      '#.....#...#.##.##.#.#.#.#..##.##....#',
      '#######...#.....##...##..#....#..####',
    ];
    const svg = $('#qrSvg');
    const n = ROWS.length;
    const isEye = (x, y) => (x < 7 && y < 7) || (x >= n - 7 && y < 7) || (x < 7 && y >= n - 7);
    let html = '';
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        if (ROWS[y][x] !== '#') continue;
        const fill = isEye(x, y) ? '#ad2d47' : '#1e1418';
        html += `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${fill}" data-k="${((x + y) / (2 * n)).toFixed(3)}"/>`;
      }
    }
    // Tim ở giữa (7×7 chiếm 3,6% diện tích, nhỏ hơn nhiều so với ngưỡng phục hồi 30% của mức H)
    html += '<rect x="15" y="15" width="7" height="7" rx="1.6" fill="#fff" data-k="0"/>';
    svg.innerHTML = html + '<image href="../assets/icons/heart.svg" x="15.6" y="15.6" width="5.8" height="5.8"/>';
  }

  // Chớp sáng (màn trập, cú "hit" đổi cảnh)
  function updateFlash(t) {
    const cue = (id, name) => { const s = TL.scenes.find((x) => x.id === id); return s.start + s.cues[name][0]; };
    let f = 0;
    f = Math.max(f, (1 - prog(t, cue('album', 'p1'), cue('album', 'p1') + 0.25)) * (t >= cue('album', 'p1') ? 0.55 : 0));
    f = Math.max(f, (1 - prog(t, cue('outro', 'in'), cue('outro', 'in') + 0.45)) * (t >= cue('outro', 'in') - 0.05 ? 0.85 : 0));
    f = Math.max(f, (1 - prog(t, cue('outro', 'logo'), cue('outro', 'logo') + 0.35)) * (t >= cue('outro', 'logo') ? 0.35 : 0));
    // Wrapped sáng dần lên trước cú hit
    f = Math.max(f, inCubic(prog(t, cue('wrapped', 'riser') + 1.6, cue('outro', 'in'))) * 0.85 * (t < cue('outro', 'in') ? 1 : 0));
    $('#flash').style.opacity = String(f);
  }

  window.seek = (t) => {
    updateBackground(t);
    for (const sc of Object.values(scenes)) {
      if (!sceneFrame(sc, t)) continue;
      const lt = t - sc.start;
      UPDATE[sc.id](sc.el, lt, sc.cueTimes);
    }
    updateFlash(t);
  };

  window.ready = (async () => {
    TL = await (await fetch('timeline.json')).json();
    for (const s of TL.scenes) {
      const cueTimes = {};
      for (const [k, v] of Object.entries(s.cues)) cueTimes[k] = v[0];
      scenes[s.id] = { ...s, el: document.getElementById(s.id), cueTimes };
    }
    $$('[data-words]').forEach(splitWords);
    $$('.title').forEach((t) => { if (!t._words) splitWords(t); });
    buildParticles();
    buildQr();
    await document.fonts.ready;
    await Promise.all(Array.from(document.images).map((img) => (img.complete ? null : new Promise((r) => { img.onload = img.onerror = r; }))));
    // Ảnh trong SVG / CSS nền: chờ thêm một nhịp cho chắc
    await new Promise((r) => setTimeout(r, 300));
    window.seek(0);
    return TL;
  })();

  // Xem thử trên trình duyệt: ?play (thêm &t=20 để bắt đầu từ giây 20)
  const params = new URLSearchParams(location.search);
  if (params.has('play')) {
    window.ready.then(() => {
      const t0 = performance.now() - (Number(params.get('t')) || 0) * 1000;
      const loop = () => { const t = (performance.now() - t0) / 1000; window.seek(t % 60); requestAnimationFrame(loop); };
      loop();
    });
  }
})();
