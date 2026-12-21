// Love Story landing — chuyển động & bản demo nhỏ. Không thư viện ngoài.
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SITE = window.SITE || {};
  const nf = new Intl.NumberFormat('vi-VN');
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  // ---------- Cấu hình chung: email, năm, nút store ----------
  $$('[data-email]').forEach((a) => {
    if (!SITE.contactEmail) return;
    // Chỉ thay địa chỉ, giữ nguyên tiêu đề thư (?subject=...) nếu có
    a.href = a.getAttribute('href').replace(/^mailto:[^?]*/, `mailto:${SITE.contactEmail}`);
    if (!('keepText' in a.dataset)) a.textContent = SITE.contactEmail;
  });
  $$('[data-year]').forEach((n) => (n.textContent = new Date().getFullYear()));
  $$('[data-updated]').forEach((n) => SITE.policyUpdated && (n.textContent = SITE.policyUpdated));
  const storeUrl = { ios: SITE.appStoreUrl, android: SITE.playStoreUrl };
  $$('[data-store]').forEach((a) => {
    const url = storeUrl[a.dataset.store];
    if (url) {
      a.href = url;
      a.rel = 'noopener';
      a.querySelector('small')?.remove();
    }
  });
  if (SITE.appStoreUrl || SITE.playStoreUrl) {
    const note = $('[data-store-note]');
    if (note) note.textContent = 'Tải miễn phí cho iPhone và Android.';
  }

  // ---------- Thanh trên đổi nền khi cuộn ----------
  const top = $('[data-top]');
  if (top) {
    const onScroll = () => top.classList.toggle('is-scrolled', scrollY > 24);
    onScroll();
    addEventListener('scroll', onScroll, { passive: true });
  }

  // ---------- Hiện dần khi cuộn tới ----------
  const io = new IntersectionObserver(
    (entries) => entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add('in');
      io.unobserve(e.target);
    }),
    { rootMargin: '0px 0px -12% 0px', threshold: 0.12 },
  );
  // Các phần tử cùng hàng hiện lần lượt
  $$('section').forEach((sec) => $$('.reveal', sec).forEach((el, i) => el.style.setProperty('--i', i % 6)));
  $$('.reveal').forEach((el) => io.observe(el));

  /** Gọi fn một lần khi phần tử vào màn hình. */
  const onceVisible = (el, fn, threshold = 0.35) => {
    if (!el) return;
    const o = new IntersectionObserver((es) => {
      if (es.some((e) => e.isIntersecting)) { o.disconnect(); fn(); }
    }, { threshold });
    o.observe(el);
  };
  /** Theo dõi phần tử đang hiện hay không (để dừng vòng lặp khi khuất). */
  const watchVisible = (el, cb, threshold = 0.2) => {
    if (!el) return;
    new IntersectionObserver((es) => es.forEach((e) => cb(e.isIntersecting)), { threshold }).observe(el);
  };

  // ---------- Đếm ngày (dùng chung cho màn hình mẫu và phần thử) ----------
  const DAY = 86400000;
  const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const daysBetween = (a, b) => Math.round((startOfDay(b) - startOfDay(a)) / DAY);
  /** Tách thành năm / tháng / ngày như app. */
  const ymd = (from, to) => {
    let y = to.getFullYear() - from.getFullYear();
    let m = to.getMonth() - from.getMonth();
    let d = to.getDate() - from.getDate();
    if (d < 0) { m -= 1; d += new Date(to.getFullYear(), to.getMonth(), 0).getDate(); }
    if (m < 0) { y -= 1; m += 12; }
    return { y, m, d };
  };
  const ymdText = ({ y, m, d }) => [y && `${y} năm`, m && `${m} tháng`, `${d} ngày`].filter(Boolean).join(', ');
  const fmtDate = (d) => d.toLocaleDateString('vi-VN', { day: 'numeric', month: 'long', year: 'numeric' });

  // Màn hình mẫu ở đầu trang: ngày bắt đầu mẫu, đồng hồ chạy theo giây
  const demoStart = new Date(2023, 5, 14);
  const pad = (n) => String(n).padStart(2, '0');
  const tickHero = () => {
    const now = new Date();
    const days = daysBetween(demoStart, now);
    const p = ymd(demoStart, now);
    $$('[data-days]').forEach((n) => (n.textContent = nf.format(days)));
    $$('[data-tick]').forEach((n) => (n.textContent = `${p.y} năm ${p.m} tháng · ${pad(now.getHours())} giờ ${pad(now.getMinutes())} phút ${pad(now.getSeconds())} giây`));
    $$('[data-clock]').forEach((n) => (n.textContent = `${pad(now.getHours())}:${pad(now.getMinutes())}`));
    $$('.small-days').forEach((n) => (n.firstChild.textContent = `${nf.format(days)} `));
  };
  tickHero();
  setInterval(tickHero, 1000);

  // Phần "Mỗi ngày đều được đếm": chọn ngày → số lăn tới kết quả + các mốc sắp tới
  const startInput = $('[data-start]');
  const roll = $('[data-roll]');
  if (startInput && roll) {
    const today = new Date();
    startInput.max = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`;
    let shown = 0;
    let raf = 0;
    const animateTo = (target) => {
      cancelAnimationFrame(raf);
      if (reduce) { shown = target; roll.textContent = nf.format(target); return; }
      const from = shown;
      const t0 = performance.now();
      const dur = 900;
      const step = (t) => {
        const k = easeOut(clamp((t - t0) / dur, 0, 1));
        shown = Math.round(from + (target - from) * k);
        roll.textContent = nf.format(shown);
        if (k < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    };
    const MARKS = [
      [100, '100 ngày'], [365, '1 năm'], [500, '500 ngày'], [730, '2 năm'], [1000, '1.000 ngày'],
      [1095, '3 năm'], [1500, '1.500 ngày'], [1826, '5 năm'], [2000, '2.000 ngày'], [3000, '3.000 ngày'], [3652, '10 năm'],
    ];
    const render = () => {
      const [y, m, d] = (startInput.value || '').split('-').map(Number);
      if (!y) return;
      const start = new Date(y, m - 1, d);
      const now = new Date();
      const days = Math.max(0, daysBetween(start, now));
      animateTo(days);
      $('[data-break]').textContent = days === 0 ? 'Hôm nay là ngày đầu tiên' : ymdText(ymd(start, now));
      const list = $('[data-milestones]');
      const nextIdx = MARKS.findIndex(([n]) => n > days);
      const from = Math.max(0, (nextIdx === -1 ? MARKS.length : nextIdx) - 1);
      const items = MARKS.slice(from, from + 4);
      list.innerHTML = items.map(([n, label]) => {
        const at = new Date(start.getTime() + n * DAY);
        const cls = n <= days ? 'past' : n === MARKS[nextIdx]?.[0] ? 'next' : '';
        const left = n > days ? ` · còn ${nf.format(n - days)} ngày` : '';
        return `<li class="${cls}"><b>${label}</b><span>${fmtDate(at)}${left}</span></li>`;
      }).join('');
    };
    startInput.addEventListener('input', render);
    onceVisible(roll, render, 0.4);
  }

  // ---------- Đường nối máy anh / máy em ----------
  const seamPhone = $('[data-seam]');
  if (seamPhone) {
    const screen = $('.screen', seamPhone);
    const handle = $('.seam-handle', seamPhone);
    let value = 50;
    let touched = false;
    const set = (v) => {
      value = clamp(v, 0, 100);
      seamPhone.style.setProperty('--seam', `${value}%`);
      handle.setAttribute('aria-valuenow', Math.round(value));
      handle.setAttribute('aria-valuetext', value > 92 ? 'Máy anh' : value < 8 ? 'Máy em' : 'Mỗi máy một nửa');
    };
    const fromEvent = (e) => {
      const r = screen.getBoundingClientRect();
      return ((e.clientX - r.left) / r.width) * 100;
    };
    let dragging = false;
    const down = (e) => {
      touched = true;
      dragging = true;
      handle.classList.add('is-drag');
      screen.setPointerCapture?.(e.pointerId);
      set(fromEvent(e));
    };
    screen.addEventListener('pointerdown', down);
    screen.addEventListener('pointermove', (e) => dragging && set(fromEvent(e)));
    const up = () => { dragging = false; handle.classList.remove('is-drag'); };
    screen.addEventListener('pointerup', up);
    screen.addEventListener('pointercancel', up);
    handle.addEventListener('keydown', (e) => {
      const step = e.shiftKey ? 20 : 5;
      const map = { ArrowLeft: -step, ArrowDown: -step, ArrowRight: step, ArrowUp: step };
      if (e.key in map) { e.preventDefault(); touched = true; set(value + map[e.key]); }
      if (e.key === 'Home') { e.preventDefault(); touched = true; set(0); }
      if (e.key === 'End') { e.preventDefault(); touched = true; set(100); }
    });
    // Lướt mẫu một lần để người xem biết kéo được (dừng ngay khi người xem chạm)
    if (!reduce) {
      const keys = [[0, 50], [900, 50], [1900, 78], [3100, 26], [4100, 50]];
      const t0 = performance.now();
      const intro = (t) => {
        if (touched) return;
        // Mốc của rAF có thể sớm hơn t0 một chút → kẹp về 0 để không lấy keys[-1]
        const el = Math.max(0, t - t0);
        const i = keys.findIndex(([at]) => at > el);
        if (i === -1) { set(50); return; }
        const [a, va] = keys[i - 1];
        const [b, vb] = keys[i];
        set(va + (vb - va) * easeInOut((el - a) / (b - a)));
        requestAnimationFrame(intro);
      };
      requestAnimationFrame(intro);
    }
  }

  // ---------- Bản đồ: hai người tiến lại gần nhau ----------
  const mapSec = $('[data-map]');
  if (mapSec) {
    const stage = $('.map-stage', mapSec);
    const svg = $('.map-art', mapSec);
    svg.setAttribute('preserveAspectRatio', 'xMidYMid slice');
    const [routeA, routeE] = $$('.route', svg);
    const pinA = $('[data-pin="a"]', mapSec);
    const pinE = $('[data-pin="e"]', mapSec);
    const heart = $('.meet-heart', mapSec);
    const state = $('[data-map-state]', mapSec);
    const speed = $('[data-map-speed]', mapSec);
    const lenA = routeA.getTotalLength();
    const lenE = routeE.getTotalLength();
    const place = (pin, path, len, t) => {
      const p = path.getPointAtLength(len * t);
      const m = path.getScreenCTM();
      const r = stage.getBoundingClientRect();
      const pt = new DOMPoint(p.x, p.y).matrixTransform(m);
      pin.style.transform = `translate(${pt.x - r.left}px, ${pt.y - r.top}px)`;
      return { x: pt.x - r.left, y: pt.y - r.top };
    };
    let t = reduce ? 1 : 0;
    const draw = () => {
      const a = place(pinA, routeA, lenA, t);
      const e = place(pinE, routeE, lenE, t);
      heart.style.left = `${(a.x + e.x) / 2}px`;
      heart.style.top = `${(a.y + e.y) / 2 - 30}px`;
      const km = 4.2 * (1 - t);
      if (t >= 1) {
        state.textContent = 'Đang ở cạnh nhau';
        speed.textContent = 'vừa xong';
      } else {
        state.textContent = km >= 1 ? `Cách nhau ${km.toFixed(1).replace('.', ',')} km` : `Cách nhau ${Math.round(km * 1000)} m`;
        speed.textContent = `đang đi · ${Math.round(8 + 14 * Math.sin(t * Math.PI))} km/h`;
      }
    };
    draw();
    addEventListener('resize', draw, { passive: true });
    if (!reduce) {
      let running = false;
      let raf = 0;
      let t0 = 0;
      const DUR = 7000;
      const HOLD = 2600;
      const loop = (now) => {
        const el = (now - t0) % (DUR + HOLD);
        t = easeInOut(clamp(el / DUR, 0, 1));
        const met = el >= DUR;
        if (met && !mapSec.classList.contains('met')) mapSec.classList.add('met');
        if (!met) mapSec.classList.remove('met');
        draw();
        if (running) raf = requestAnimationFrame(loop);
      };
      watchVisible(stage, (v) => {
        if (v && !running) { running = true; t0 = performance.now() - t * DUR; raf = requestAnimationFrame(loop); }
        if (!v) { running = false; cancelAnimationFrame(raf); }
      }, 0.25);
    } else {
      mapSec.classList.add('met');
    }
  }

  // ---------- Nhớ em ----------
  const miss = $('[data-miss]');
  if (miss) {
    const tapBtn = $('[data-miss-tap]', miss);
    const target = $('[data-miss-target]', miss);
    const push = $('[data-push]', miss);
    const body = $('[data-push-body]', miss);
    const burst = $('[data-burst]', miss);
    let today = 0;
    let hideTimer = 0;
    const fire = () => {
      today += 1;
      tapBtn.classList.remove('is-hit');
      void tapBtn.offsetWidth;
      tapBtn.classList.add('is-hit');
      // Câu chữ giống thông báo thật của app
      body.textContent = today <= 1 ? 'Chạm vào để gửi lại Anh một cái ôm nhé!' : `Hôm nay Anh đã nhớ bạn ${today} lần rồi đó!`;
      const show = () => {
        push.classList.add('show');
        clearTimeout(hideTimer);
        hideTimer = setTimeout(() => push.classList.remove('show'), 3600);
        if (reduce) return;
        for (let i = 0; i < 7; i++) {
          const h = document.createElement('i');
          burst.appendChild(h);
          const ang = (Math.PI * 2 * i) / 7 + Math.random() * 0.5;
          const dist = 50 + Math.random() * 40;
          h.animate([
            { transform: 'translate(-50%,-50%) scale(.3)', opacity: 1 },
            { transform: `translate(calc(-50% + ${Math.cos(ang) * dist}px), calc(-50% + ${Math.sin(ang) * dist - 20}px)) scale(1)`, opacity: 0 },
          ], { duration: 900 + Math.random() * 300, easing: 'cubic-bezier(.22,1,.36,1)' }).onfinish = () => h.remove();
        }
      };
      if (reduce) { show(); return; }
      const a = tapBtn.getBoundingClientRect();
      const b = target.getBoundingClientRect();
      const fly = document.createElement('img');
      fly.src = 'assets/icons/heart.svg';
      fly.alt = '';
      fly.className = 'fly-heart';
      document.body.appendChild(fly);
      const x0 = a.left + a.width / 2 - 18;
      const y0 = a.top + a.height / 2 - 18;
      const x1 = b.left + b.width / 2 - 18;
      const y1 = b.top + b.height * 0.55 - 18;
      const mx = (x0 + x1) / 2;
      const my = Math.min(y0, y1) - 120;
      fly.animate([
        { transform: `translate(${x0}px, ${y0}px) scale(.6)`, opacity: 0 },
        { transform: `translate(${(x0 + mx) / 2}px, ${(y0 + my) / 2}px) scale(1.2) rotate(-12deg)`, opacity: 1, offset: 0.3 },
        { transform: `translate(${mx}px, ${my}px) scale(1.3) rotate(8deg)`, opacity: 1, offset: 0.55 },
        { transform: `translate(${x1}px, ${y1}px) scale(.9)`, opacity: 1 },
      ], { duration: 950, easing: 'cubic-bezier(.45,0,.2,1)' }).onfinish = () => { fly.remove(); show(); };
    };
    tapBtn.setAttribute('role', 'button');
    tapBtn.tabIndex = 0;
    tapBtn.setAttribute('aria-label', 'Chạm Nhớ');
    tapBtn.addEventListener('click', fire);
    tapBtn.addEventListener('keydown', (e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), fire()));
    $('[data-miss-btn]', miss).addEventListener('click', fire);
    onceVisible($('.miss-stage', miss), () => setTimeout(fire, 700), 0.6);
  }

  // ---------- Thư hẹn giờ: cuộn mở phong bì ----------
  const letter = $('[data-letter]');
  if (letter) {
    const cd = $('[data-countdown]', letter);
    const openAt = new Date(new Date().getFullYear() + 1, 1, 14, 8, 0, 0); // 14/2 năm sau, 8 giờ sáng
    const tickCd = () => {
      const ms = Math.max(0, openAt - new Date());
      const d = Math.floor(ms / DAY);
      const h = Math.floor((ms % DAY) / 3600000);
      const m = Math.floor((ms % 3600000) / 60000);
      const s = Math.floor((ms % 60000) / 1000);
      cd.textContent = `Lá thư mẫu mở vào 8:00 ngày 14/2: còn ${d} ngày ${pad(h)}:${pad(m)}:${pad(s)}`;
    };
    tickCd();
    setInterval(tickCd, 1000);
    const update = () => {
      const r = letter.getBoundingClientRect();
      const total = r.height - innerHeight;
      const p = reduce ? 1 : clamp(-r.top / total, 0, 1);
      const flap = clamp(p / 0.4, 0, 1);
      const lift = clamp((p - 0.42) / 0.4, 0, 1);
      letter.style.setProperty('--p', flap.toFixed(3));
      letter.style.setProperty('--flip', flap > 0.5 ? 1 : 0);
      letter.style.setProperty('--lift', easeOut(lift).toFixed(3));
    };
    update();
    let ticking = false;
    addEventListener('scroll', () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => { update(); ticking = false; });
    }, { passive: true });
    addEventListener('resize', update, { passive: true });
  }

  // ---------- Câu hỏi mỗi ngày ----------
  const q = $('[data-question]');
  if (q) {
    const mine = $('[data-mine] b', q);
    const theirs = $('[data-theirs]', q);
    $$('.q-options button', q).forEach((b) => {
      b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', () => {
        $$('.q-options button', q).forEach((o) => o.setAttribute('aria-pressed', String(o === b)));
        mine.textContent = b.textContent;
        theirs.classList.remove('locked');
      });
    });
  }

  // ---------- Quiz: vòng phần trăm ----------
  const quiz = $('[data-quiz]');
  if (quiz) {
    const ring = $('.ring', quiz);
    const num = $('[data-quiz-v]', quiz);
    onceVisible(quiz, () => {
      const target = 80;
      ring.style.setProperty('--v', target);
      if (reduce) { num.textContent = target; return; }
      const t0 = performance.now();
      const step = (t) => {
        const k = easeOut(clamp((t - t0) / 1800, 0, 1));
        num.textContent = Math.round(target * k);
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }, 0.5);
  }

  // ---------- Album xoè ----------
  const fan = $('.fan');
  if (fan) onceVisible(fan, () => fan.classList.add('in'), 0.3);

  // ---------- Bucket list: đánh dấu lần lượt ----------
  const bucket = $('[data-bucket]');
  if (bucket) {
    const items = $$('.bk-list li', bucket);
    const doneN = $('[data-bk-done]', bucket);
    const bar = $('[data-bk-bar]', bucket);
    const total = items.length;
    const toDo = items.filter((li) => li.hasAttribute('data-done'));
    const mark = (n) => { doneN.textContent = n; bar.style.width = `${(n / total) * 100}%`; };
    onceVisible($('.bucket-card', bucket), () => {
      toDo.forEach((li, i) => {
        const run = () => { li.classList.add('is-done'); mark(i + 1); };
        reduce ? run() : setTimeout(run, 400 + i * 550);
      });
    }, 0.5);
  }

  // ---------- Năm của chúng mình: story tự chạy ----------
  const story = $('.story');
  if (story) {
    const slides = $$('.slide', story);
    const bars = $$('.story-bars i', story);
    const DUR = 3000;
    let idx = 0;
    let t0 = performance.now();
    let running = false;
    let raf = 0;
    const show = (i) => {
      idx = (i + slides.length) % slides.length;
      slides.forEach((s, k) => s.classList.toggle('is-on', k === idx));
      bars.forEach((b, k) => b.style.setProperty('--fill', k < idx ? 1 : 0));
      t0 = performance.now();
    };
    const loop = (now) => {
      const k = clamp((now - t0) / DUR, 0, 1);
      bars[idx].style.setProperty('--fill', k);
      if (k >= 1) show(idx + 1);
      if (running) raf = requestAnimationFrame(loop);
    };
    const next = () => show(idx + 1);
    story.addEventListener('click', next);
    story.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); next(); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); show(idx - 1); }
    });
    if (!reduce) {
      watchVisible(story, (v) => {
        if (v && !running) { running = true; t0 = performance.now(); raf = requestAnimationFrame(loop); }
        if (!v) { running = false; cancelAnimationFrame(raf); }
      }, 0.4);
    }
  }
})();
