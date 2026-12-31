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
  const note = $('[data-store-note]');
  if (note) {
    if (SITE.appStoreUrl && SITE.playStoreUrl) {
      note.textContent = 'Tải miễn phí cho iPhone và Android.';
    } else if (SITE.appStoreUrl) {
      note.textContent = 'Tải miễn phí cho iPhone. Bản Android sắp ra mắt.';
    } else if (SITE.playStoreUrl) {
      note.textContent = 'Tải miễn phí cho Android. Bản iPhone sắp ra mắt.';
    }
  }

  // ---------- Thanh trên đổi nền khi cuộn ----------
  const top = $('[data-top]');
  if (top) {
    const onScroll = () => top.classList.toggle('is-scrolled', scrollY > 24);
    onScroll();
    addEventListener('scroll', onScroll, { passive: true });
  }

  // ---------- Tiêu đề trồi lên từng từ ----------
  // Bọc mỗi từ: .w (đường cắt) > .wi (chữ). Chạy trước khi nhân bản lớp đêm ở màn đầu để hai lớp giống nhau.
  const splitWords = (el, baseDelay = 0) => {
    if (!el || el.dataset.split) return;
    el.dataset.split = '1';
    const walk = (node) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 1) { walk(n); return; }
        if (n.nodeType !== 3) return;
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.append(part); return; }
          const w = document.createElement('span');
          w.className = 'w';
          const wi = document.createElement('span');
          wi.className = 'wi';
          wi.textContent = part;
          w.append(wi);
          frag.append(w);
        });
        n.replaceWith(frag);
      });
    };
    walk(el);
    el.style.setProperty('--d', `${baseDelay}ms`);
    $$('.wi', el).forEach((wi, i) => wi.style.setProperty('--w', i));
  };
  if (!reduce) {
    splitWords($('.hero-title'), 60);
    $$('h2.duo').forEach((h) => splitWords(h));
  }
  // Tiêu đề lá thư không có .reveal (section ghim): tự hiện khi vào màn hình
  const letterTitle = $('#letter-title');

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
  if (letterTitle && !letterTitle.classList.contains('reveal')) onceVisible(letterTitle, () => $$('.wi', letterTitle).forEach((w) => w.classList.add('in')), 0.5);

  // ---------- Nghiêng 3D điện thoại theo chuột (chỉ chuột, không chạm) ----------
  if (!reduce && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    $$('.sx .phone').forEach((ph) => {
      let raf = 0;
      ph.addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'mouse') return;
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => {
          const r = ph.getBoundingClientRect();
          const x = (e.clientX - r.left) / r.width - 0.5;
          const y = (e.clientY - r.top) / r.height - 0.5;
          ph.style.setProperty('--rx', `${(-y * 8).toFixed(2)}deg`);
          ph.style.setProperty('--ry', `${(x * 12).toFixed(2)}deg`);
          ph.classList.add('is-tilt', 'was-tilt');
        });
      });
      ph.addEventListener('pointerleave', () => {
        cancelAnimationFrame(raf);
        ph.classList.remove('is-tilt');
        ph.style.removeProperty('--rx');
        ph.style.removeProperty('--ry');
      });
    });
  }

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

  const pad = (n) => String(n).padStart(2, '0');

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
    /** anim = false: chỉ điền chữ và danh sách, không chạy số (dùng lúc tải để chiều cao trang không đổi khi cuộn qua). */
    const render = (anim = true) => {
      const [y, m, d] = (startInput.value || '').split('-').map(Number);
      if (!y) return;
      const start = new Date(y, m - 1, d);
      const now = new Date();
      const days = Math.max(0, daysBetween(start, now));
      if (anim) animateTo(days);
      else roll.textContent = nf.format(days);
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
    startInput.addEventListener('input', () => render());
    render(false);
    // Số lăn từ 0 khi phần này vào màn hình (chỉ đổi chữ, không đổi chiều cao)
    if (!reduce) onceVisible(roll, () => { shown = 0; render(); }, 0.4);
  }

  // ---------- Màn đầu: lớp đêm nhân bản từ lớp ngày, cắt theo đường nối --cut ----------
  const hero = $('[data-hero]');
  if (hero) {
    const day = $('[data-hero-day]', hero);
    // Nhân bản để chữ chỉ viết một lần; bản đêm chỉ để nhìn (aria-hidden + inert, chuột đi xuyên qua)
    const night = day.cloneNode(true);
    night.classList.replace('on-day', 'on-night');
    night.removeAttribute('data-hero-day');
    night.setAttribute('aria-hidden', 'true');
    night.inert = true;
    $$('[id]', night).forEach((n) => n.removeAttribute('id'));
    // Lớp đêm dùng ảnh chụp giao diện tối trên máy Linh
    $$('img[data-night-src]', night).forEach((img) => { img.src = img.dataset.nightSrc; img.alt = ''; img.removeAttribute('fetchpriority'); });
    const h1 = $('h1', night);
    if (h1) {
      const p = document.createElement('p');
      p.className = h1.className;
      p.innerHTML = h1.innerHTML;
      h1.replaceWith(p);
    }
    day.after(night);

    const handle = $('.seam-handle', hero);
    const phone = $('[data-seam-screen]', day);
    handle.hidden = false;
    let value = 100;
    let touched = false;
    const set = (v) => {
      value = clamp(v, 0, 100);
      hero.style.setProperty('--cut', `${value}%`);
      handle.setAttribute('aria-valuenow', Math.round(value));
      handle.setAttribute('aria-valuetext', value > 92 ? 'Máy Minh' : value < 8 ? 'Máy Linh' : 'Mỗi máy một nửa');
    };
    // Tay nắm nằm ở dải chuyển màu dưới đồng hồ giây, không che số ngày hay nút
    // Đo theo bố cục (offsetTop), không theo getBoundingClientRect: lúc tải điện thoại đang trồi lên
    // (transform dịch 48px, scale .94) nên đo theo khung nhìn sẽ đặt tay nắm và đường nối lệch chỗ
    const docTop = (el) => { let y = 0; for (let n = el; n; n = n.offsetParent) y += n.offsetTop; return y; };
    const placeHandle = () => {
      const top = docTop(phone) - docTop(hero);
      const height = phone.offsetHeight;
      hero.style.setProperty('--hy', `${Math.round(top + height * 0.72)}px`);
      // Đường nối chỉ dài bằng điện thoại
      hero.style.setProperty('--sy', `${Math.round(top)}px`);
      hero.style.setProperty('--sh', `${Math.round(height)}px`);
    };
    placeHandle();
    addEventListener('resize', placeHandle, { passive: true });
    document.fonts?.ready.then(placeHandle);

    const touch = () => { touched = true; handle.classList.add('is-touched'); };
    const fromEvent = (e) => {
      const r = hero.getBoundingClientRect();
      return ((e.clientX - r.left) / r.width) * 100;
    };
    // Kéo: bắt đầu từ tay nắm, từ dải 72px quanh đường nối, hoặc từ màn điện thoại.
    // Bắt pointer ở cả khối hero nên kéo nhanh ra ngoài tay nắm vẫn theo; chặn kéo-thả ảnh mặc định của trình duyệt.
    let dragging = false;
    let grabDx = 0;
    const screen = $('.screen', phone);
    const canGrab = (e) => {
      if (e.target.closest('a, button:not(.seam-handle), input')) return false;
      if (e.target.closest('.seam-handle') || screen.contains(e.target)) return true;
      const r = hero.getBoundingClientRect();
      return Math.abs(e.clientX - (r.left + (r.width * value) / 100)) < 36;
    };
    // Ngón tay đặt trên màn điện thoại: chờ xem là vuốt ngang (kéo đường nối) hay vuốt dọc (cuộn trang)
    let pending = null;
    const start = (e, fromHandle) => {
      touch();
      dragging = true;
      pending = null;
      // Kéo từ tay nắm thì giữ nguyên khoảng lệch để tay nắm không giật về dưới ngón tay
      grabDx = fromHandle ? fromEvent(e) - value : 0;
      hero.classList.add('is-dragging');
      handle.classList.add('is-drag');
      hero.setPointerCapture?.(e.pointerId);
      set(fromEvent(e) - grabDx);
    };
    hero.addEventListener('pointerdown', (e) => {
      if (e.button > 0 || !canGrab(e)) return;
      const onHandle = !!e.target.closest('.seam-handle');
      const r = hero.getBoundingClientRect();
      const nearSeam = Math.abs(e.clientX - (r.left + (r.width * value) / 100)) < 36;
      e.preventDefault();
      if (e.pointerType === 'touch' && !onHandle && !nearSeam) {
        pending = { id: e.pointerId, x: e.clientX, y: e.clientY };
        return;
      }
      start(e, onHandle);
    });
    hero.addEventListener('pointermove', (e) => {
      if (pending && e.pointerId === pending.id) {
        const dx = Math.abs(e.clientX - pending.x);
        const dy = Math.abs(e.clientY - pending.y);
        if (dy > 8 && dy > dx) pending = null;
        else if (dx > 8) start(e, false);
        return;
      }
      if (dragging) set(fromEvent(e) - grabDx);
    });
    const up = (e) => {
      // Chạm nhẹ lên màn điện thoại (không vuốt): đường nối nhảy tới chỗ chạm
      if (pending && e.type === 'pointerup') { touch(); set(fromEvent(e)); }
      pending = null;
      if (!dragging) return;
      dragging = false;
      hero.classList.remove('is-dragging');
      handle.classList.remove('is-drag');
    };
    hero.addEventListener('pointerup', up);
    hero.addEventListener('pointercancel', up);
    // Chạm bằng ngón tay: phần tử con giữ pointer ngầm định, khi chuyển sang hero thì con phát lostpointercapture (nổi bọt lên đây), bỏ qua
    hero.addEventListener('lostpointercapture', (e) => { if (e.target === hero) up(e); });
    hero.addEventListener('dragstart', (e) => e.preventDefault());
    handle.addEventListener('keydown', (e) => {
      const step = e.shiftKey ? 20 : 5;
      const map = { ArrowLeft: -step, ArrowDown: -step, ArrowRight: step, ArrowUp: step };
      if (e.key in map) { e.preventDefault(); touch(); set(value + map[e.key]); }
      if (e.key === 'Home') { e.preventDefault(); touch(); set(0); }
      if (e.key === 'End') { e.preventDefault(); touch(); set(100); }
    });

    // Bật chuỗi xuất hiện của màn đầu ở khung hình kế tiếp (để trạng thái ban đầu kịp vẽ)
    requestAnimationFrame(() => requestAnimationFrame(() => hero.classList.add('is-ready')));

    // Chuyển động chính: màn đêm trượt từ mép phải vào giữa điện thoại (700ms), dừng ngay khi người xem chạm
    if (reduce) {
      set(50);
    } else {
      // Bắt đầu từ mép phải điện thoại (không phải mép phải trang) để tay nắm hiện ra ngay trên máy
      const hr = hero.getBoundingClientRect();
      const pr = phone.getBoundingClientRect();
      const from = hr.width ? clamp(((pr.right - hr.left) / hr.width) * 100 - 1, 51, 100) : 100;
      set(from);
      const DUR = 700;
      let t0 = 0;
      const intro = (t) => {
        if (touched) return;
        if (!t0) t0 = t;
        const k = clamp((t - t0) / DUR, 0, 1);
        set(from - (from - 50) * easeOut(k));
        if (k < 1) requestAnimationFrame(intro);
      };
      // Chờ điện thoại nổi lên xong rồi mới quét màn tối vào
      setTimeout(() => requestAnimationFrame(intro), 950);
    }
  }

  // ---------- Bản đồ: hai người tiến lại gần nhau ----------
  const mapSec = $('[data-map]');
  if (mapSec) {
    const stage = $('.map-stage', mapSec);
    const svg = $('.map-art', mapSec);
    const [routeA, routeE] = $$('.route', svg);
    const pinA = $('[data-pin="a"]', mapSec);
    const pinE = $('[data-pin="e"]', mapSec);
    const heart = $('.meet-heart', mapSec);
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

  // ---------- Nhớ: bấm trên máy Minh, tim bay qua đường nối sang máy Linh ----------
  const miss = $('[data-miss]');
  if (miss) {
    const tapBtn = $('[data-miss-tap]', miss);
    const target = $('[data-miss-target]', miss);
    const push = $('[data-push]', miss);
    const body = $('[data-push-body]', miss);
    const burst = $('[data-burst]', miss);
    const got = $('[data-got]', miss);
    const count = $('[data-miss-n]', miss);
    let today = 0;
    let hideTimer = 0;
    const restart = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };
    const arrive = () => {
      count.textContent = today;
      // Câu chữ giống thông báo thật của app
      body.textContent = today <= 1 ? 'Chạm vào để gửi lại Minh một cái ôm nhé!' : `Hôm nay Minh đã nhớ bạn ${today} lần rồi đó!`;
      push.classList.add('show');
      clearTimeout(hideTimer);
      hideTimer = setTimeout(() => push.classList.remove('show'), 3600);
      restart(got, 'is-beat');
      if (reduce) return;
      for (let i = 0; i < 7; i++) {
        const h = document.createElement('i');
        burst.appendChild(h);
        const ang = (Math.PI * 2 * i) / 7 + Math.random() * 0.4;
        const dist = 44 + Math.random() * 22;
        h.animate([
          { transform: 'translate(-50%,-50%) scale(.3)', opacity: 0 },
          { transform: `translate(calc(-50% + ${Math.cos(ang) * dist * 0.5}px), calc(-50% + ${Math.sin(ang) * dist * 0.5}px)) scale(1)`, opacity: 1, offset: 0.35 },
          { transform: `translate(calc(-50% + ${Math.cos(ang) * dist}px), calc(-50% + ${Math.sin(ang) * dist - 10}px)) scale(.7)`, opacity: 0 },
        ], { duration: 820, delay: 120, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' }).onfinish = () => h.remove();
      }
    };
    let flying = 0;
    /** Máy Linh có nằm trọn trong màn hình không (trên điện thoại hai máy xếp dọc). */
    const gotInView = () => { const r = got.getBoundingClientRect(); return r.top >= 60 && r.bottom <= innerHeight - 20; };
    const fire = () => {
      today += 1;
      restart(tapBtn, 'is-hit');
      if (reduce) { arrive(); return; }
      if (gotInView()) { launch(); return; }
      // Chỉ chạy khi người xem tự bấm: chưa thấy máy Linh thì cuộn tới trước, tim bay vào từ phía máy Minh
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      let done = false;
      const go = () => { if (done) return; done = true; removeEventListener('scrollend', go); launch(); };
      addEventListener('scrollend', go, { once: true });
      setTimeout(go, 900);
    };
    const launch = () => {
      const a = tapBtn.getBoundingClientRect();
      const b = got.getBoundingClientRect();
      const fly = document.createElement('img');
      fly.src = 'assets/icons/heart.svg';
      fly.alt = '';
      fly.className = 'fly-heart';
      document.body.appendChild(fly);
      flying += 1;
      // Bắt đầu ở icon tim của nút (mép trái nút), kết thúc giữa vòng số ngày bên máy Linh
      const x1 = b.left + b.width / 2 - 18;
      const y1 = b.top + b.height / 2 - 18;
      const x0 = a.left + a.height * 0.55 - 18;
      // Nút Nhớ đã trôi khỏi màn hình (điện thoại): tim vào từ mép trên, cong nhẹ về đích
      const off = a.bottom < 0;
      const y0 = off ? -48 : a.top + a.height / 2 - 18;
      const mx = off ? x1 - 70 : (x0 + x1) / 2;
      const my = off ? (y0 + y1) / 2 : Math.min(y0, y1) - Math.min(160, Math.abs(x1 - x0) * 0.25 + 60);
      // Đường cong bậc hai qua đường nối: tính sẵn 12 điểm để tim đi theo cung tròn trịa
      const frames = [];
      for (let k = 0; k <= 12; k++) {
        const t = k / 12;
        const x = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * mx + t * t * x1;
        const y = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * my + t * t * y1;
        const sc = 0.6 + 0.6 * Math.sin(Math.PI * t) + 0.3 * t;
        frames.push({ transform: `translate(${x}px, ${y}px) scale(${sc.toFixed(3)}) rotate(${(-12 + 24 * t).toFixed(1)}deg)`, opacity: t === 0 ? 0 : 1 });
      }
      fly.animate(frames, { duration: 760, easing: 'cubic-bezier(.45,0,.2,1)' }).onfinish = () => {
        fly.remove();
        flying -= 1;
        arrive();
      };
    };
    tapBtn.setAttribute('role', 'button');
    tapBtn.tabIndex = 0;
    tapBtn.setAttribute('aria-label', 'Chạm Nhớ Linh');
    tapBtn.addEventListener('click', fire);
    tapBtn.addEventListener('keydown', (e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), fire()));
    $('[data-miss-btn]', miss).addEventListener('click', fire);
    // Tự bay một lần cho người xem thấy; bỏ qua nếu họ đã cuộn đi (vd. bấm menu nhảy qua) để không bao giờ giật trang
    onceVisible(target, () => setTimeout(() => { if (!flying && !today && gotInView()) fire(); }, 600), 0.6);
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

  // ---------- Album xoè ----------
  const fan = $('.fan');
  if (fan) onceVisible(fan, () => fan.classList.add('in'), 0.3);

  // ---------- Năm của chúng mình: ảnh các slide thật, tự chuyển, chạm để sang ----------
  const story = $('.story');
  if (story) {
    const slides = $$('.slide', story);
    const bar = $('.story-time i', story.parentElement);
    const DUR = 3400;
    let idx = 0;
    let t0 = performance.now();
    let running = false;
    let raf = 0;
    const show = (i) => {
      idx = (i + slides.length) % slides.length;
      slides.forEach((s, k) => s.classList.toggle('is-on', k === idx));
      // Nạp trước ảnh slide kế tiếp để lúc chuyển không bị trắng
      const nxt = slides[(idx + 1) % slides.length];
      if (nxt.loading === 'lazy') nxt.loading = 'eager';
      t0 = performance.now();
      bar?.style.setProperty('--fill', 0);
    };
    const loop = (now) => {
      const k = clamp((now - t0) / DUR, 0, 1);
      bar?.style.setProperty('--fill', k.toFixed(3));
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
