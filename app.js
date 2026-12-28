// HW GAMING — сайт студии: снег, reveal, счётчики, таймер, фильтр, лайтбокс, меню.
(function(){
  var doc = document.documentElement;
  doc.classList.add('js');
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- снег на canvas ---------- */
  (function snow(){
    var cv = document.getElementById('fx');
    if (!cv || reduce) return;
    var ctx = cv.getContext('2d');
    var W = 0, H = 0, dpr = 1, parts = [], raf = 0;
    function count(){ return Math.max(18, Math.min(46, Math.round(W / 30))); }
    function spawn(any){
      return {
        x: Math.random() * W,
        y: any ? Math.random() * H : -8,
        r: .8 + Math.random() * 1.9,
        vy: .18 + Math.random() * .42,
        vx: (Math.random() - .5) * .22,
        a: .14 + Math.random() * .34,
        ph: Math.random() * 6.28
      };
    }
    function resize(){
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      var r = cv.getBoundingClientRect();
      W = r.width; H = r.height;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      parts = []; for (var i = 0, n = count(); i < n; i++) parts.push(spawn(true));
    }
    function tick(){
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = '#F3ECDD';
      for (var i = 0; i < parts.length; i++){
        var p = parts[i];
        p.ph += .018; p.x += p.vx + Math.sin(p.ph) * .22; p.y += p.vy;
        if (p.y > H + 10){ parts[i] = spawn(false); continue; }
        if (p.x < -12) p.x = W + 10; else if (p.x > W + 12) p.x = -10;
        ctx.globalAlpha = p.a;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
      }
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(tick);
    }
    resize();
    raf = requestAnimationFrame(tick);
    var rt; window.addEventListener('resize', function(){ clearTimeout(rt); rt = setTimeout(resize, 150); });
    document.addEventListener('visibilitychange', function(){
      if (document.hidden){ cancelAnimationFrame(raf); raf = 0; }
      else if (!raf){ raf = requestAnimationFrame(tick); }
    });
  })();

  /* ---------- появление при скролле ---------- */
  (function reveal(){
    var els = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
    if (!els.length) return;
    if (reduce || !('IntersectionObserver' in window)){ els.forEach(function(e){ e.classList.add('in'); }); return; }
    var io = new IntersectionObserver(function(entries){
      entries.forEach(function(en){ if (en.isIntersecting){ en.target.classList.add('in'); io.unobserve(en.target); } });
    }, {threshold: .08, rootMargin: '0px 0px -5% 0px'});
    els.forEach(function(el){
      var sibs = el.parentElement ? Array.prototype.filter.call(el.parentElement.children, function(c){ return c.classList.contains('reveal'); }) : [el];
      var i = sibs.indexOf(el);
      el.style.setProperty('--d', Math.min(i, 4) * 40 + 'ms');
      io.observe(el);
    });
  })();

  /* ---------- счётчики ---------- */
  (function counters(){
    var els = Array.prototype.slice.call(document.querySelectorAll('[data-count]'));
    if (!els.length) return;
    function run(el){
      var end = parseFloat(el.getAttribute('data-count'));
      if (reduce){ el.textContent = end; return; }
      var st = performance.now(), dur = 1300;
      (function step(now){
        var p = Math.min(1, (now - st) / dur), e = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.round(end * e);
        if (p < 1) requestAnimationFrame(step);
      })(st);
    }
    if (!('IntersectionObserver' in window)){ els.forEach(run); return; }
    var io = new IntersectionObserver(function(entries){
      entries.forEach(function(en){ if (en.isIntersecting){ run(en.target); io.unobserve(en.target); } });
    }, {threshold: .4});
    els.forEach(function(e){ io.observe(e); });
  })();

  /* ---------- таймер до Нового года ---------- */
  (function timer(){
    var root = document.getElementById('nyTimer');
    if (!root) return;
    var c = { d: root.querySelector('[data-t="d"]'), h: root.querySelector('[data-t="h"]'), m: root.querySelector('[data-t="m"]'), s: root.querySelector('[data-t="s"]') };
    var end = new Date('2027-01-01T00:00:00+03:00').getTime();
    function pad(n){ return (n < 10 ? '0' : '') + n; }
    var done = false;
    function upd(){
      var ms = end - Date.now();
      if (ms <= 0){
        if (!done){
          done = true;
          root.classList.add('is-over');
          var eb = root.querySelector('.eyebrow');
          if (eb) eb.textContent = 'Новый год наступил — старт января';
          clearInterval(iv);
        }
        return;
      }
      var d = Math.floor(ms / 86400000); ms -= d * 86400000;
      var h = Math.floor(ms / 3600000); ms -= h * 3600000;
      var m = Math.floor(ms / 60000); ms -= m * 60000;
      c.d.textContent = pad(d); c.h.textContent = pad(h); c.m.textContent = pad(m); c.s.textContent = pad(Math.floor(ms / 1000));
    }
    upd();
    var iv = setInterval(upd, 1000);
  })();

  /* ---------- прогресс скролла и кнопка наверх ---------- */
  (function scrollUI(){
    var bar = document.getElementById('progress');
    var top = document.getElementById('totop');
    var ticking = false;
    function upd(){
      ticking = false;
      var de = document.documentElement;
      var h = de.scrollHeight - window.innerHeight;
      var y = window.scrollY;
      if (bar) bar.style.transform = 'scaleX(' + (h > 0 ? Math.min(1, y / h) : 0).toFixed(4) + ')';
      if (top) top.classList.toggle('show', y > 700);
    }
    function on(){ if (!ticking){ ticking = true; requestAnimationFrame(upd); } }
    window.addEventListener('scroll', on, {passive:true});
    window.addEventListener('resize', on);
    upd();
  })();

  /* ---------- FAQ: аккордеон ---------- */
  (function faq(){
    var items = document.querySelectorAll('#faqList .faq-it');
    if (!items.length) return;
    items.forEach(function(it){
      var q = it.querySelector('.faq-q');
      if (!q) return;
      q.addEventListener('click', function(){
        var isOpen = it.classList.contains('open');
        items.forEach(function(o){
          o.classList.remove('open');
          var b = o.querySelector('.faq-q'); if (b) b.setAttribute('aria-expanded', 'false');
        });
        if (!isOpen){ it.classList.add('open'); q.setAttribute('aria-expanded', 'true'); }
      });
    });
  })();

  /* ---------- шапка и меню ---------- */
  (function header(){
    var hdr = document.getElementById('hdr');
    var burger = document.getElementById('burger');
    var nav = document.getElementById('nav');
    var main = document.querySelector('main');
    var foot = document.querySelector('footer');
    if (hdr){
      var onScroll = function(){ hdr.classList.toggle('scrolled', window.scrollY > 24); };
      onScroll(); window.addEventListener('scroll', onScroll, {passive:true});
    }
    if (burger && nav){
      var setMenu = function(open){
        nav.classList.toggle('open', open);
        burger.setAttribute('aria-expanded', open ? 'true' : 'false');
        document.body.style.overflow = open ? 'hidden' : '';
        document.body.classList.toggle('menu-open', open);
        if (main) main.inert = open;
        if (foot) foot.inert = open;
      };
      burger.addEventListener('click', function(){ setMenu(!nav.classList.contains('open')); });
      nav.querySelectorAll('a').forEach(function(a){ a.addEventListener('click', function(){ setMenu(false); }); });
      document.addEventListener('keydown', function(e){ if (e.key === 'Escape' && nav.classList.contains('open')){ setMenu(false); burger.focus(); } });
    }
  })();

  /* ---------- фильтр кейсов ---------- */
  (function filter(){
    var btns = document.querySelectorAll('.f');
    var cards = Array.prototype.slice.call(document.querySelectorAll('#grid .case'));
    var counter = document.getElementById('f-count');
    if (!btns.length || !cards.length) return;
    function setCount(n){
      if (!counter) return;
      counter.innerHTML = 'Показано <b>' + n + '</b> из ' + cards.length;
      counter.classList.remove('is-pulse'); void counter.offsetWidth; counter.classList.add('is-pulse');
    }
    btns.forEach(function(b){
      b.addEventListener('click', function(){
        if (b.classList.contains('is-on')) return;
        var f = b.getAttribute('data-f');
        var first = {}, last = {}, vis = [];
        cards.forEach(function(c){
          if (!c.classList.contains('is-hide')){ first[c] = c.getBoundingClientRect(); vis.push(c); }
        });
        btns.forEach(function(x){
          var on = x === b;
          x.classList.toggle('is-on', on);
          x.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        var shown = 0;
        cards.forEach(function(c){
          var show = f === 'all' || c.getAttribute('data-cat') === f;
          c.classList.toggle('is-hide', !show);
          if (show){ shown++; last[c] = c.getBoundingClientRect(); }
        });
        setCount(shown);
        if (reduce || !vis.length) return;
        vis.forEach(function(c, i){
          if (c.classList.contains('is-hide')) return;
          var a = first[c], z = last[c];
          var dx = a.left - z.left, dy = a.top - z.top;
          if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
          c.animate([
            {transform: 'translate(' + dx + 'px,' + dy + 'px)', opacity: .55},
            {transform: 'translate(0,0)', opacity: 1}
          ], {duration: 380, delay: Math.min(i * 20, 140), easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'none'});
        });
      });
    });
    setCount(cards.length);
  })();

  /* ---------- лайтбокс ---------- */
  (function lightbox(){
    var lb = document.getElementById('lb');
    if (!lb || !lb.showModal) return;
    var img = document.getElementById('lb-img'), cap = document.getElementById('lb-cap'), x = lb.querySelector('.lb-x');
    var prev = lb.querySelector('.lb-prev'), next = lb.querySelector('.lb-next');
    var items = Array.prototype.slice.call(document.querySelectorAll('[data-full]'));
    var cur = -1, t = 0;
    function show(i){
      cur = (i + items.length) % items.length;
      var el = items[cur];
      var pic = el.querySelector('img');
      img.style.animation = 'none';
      void img.offsetWidth;
      img.style.animation = '';
      img.src = el.getAttribute('data-full');
      img.alt = (pic ? pic.alt : '') || el.getAttribute('data-cap') || '';
      cap.textContent = (el.getAttribute('data-cap') || '') + ' · ' + (cur + 1) + ' / ' + items.length;
    }
    function open(i){
      clearTimeout(t);
      show(i);
      if (!lb.open){ lb.showModal(); requestAnimationFrame(function(){ lb.classList.add('is-in'); }); }
    }
    function close(){
      lb.classList.remove('is-in');
      t = setTimeout(function(){ if (lb.open) lb.close(); }, 220);
    }
    x.addEventListener('click', close);
    lb.addEventListener('click', function(e){ if (e.target === lb) close(); });
    lb.addEventListener('close', function(){ lb.classList.remove('is-in'); img.removeAttribute('src'); });
    if (prev) prev.addEventListener('click', function(e){ e.stopPropagation(); show(cur - 1); });
    if (next) next.addEventListener('click', function(e){ e.stopPropagation(); show(cur + 1); });
    document.addEventListener('keydown', function(e){
      if (!lb.open) return;
      if (e.key === 'ArrowLeft') show(cur - 1);
      else if (e.key === 'ArrowRight') show(cur + 1);
    });
    var tx = null;
    lb.addEventListener('touchstart', function(e){ tx = e.touches[0].clientX; }, {passive:true});
    lb.addEventListener('touchend', function(e){
      if (tx === null) return;
      var dx = e.changedTouches[0].clientX - tx; tx = null;
      if (Math.abs(dx) > 48) show(cur + (dx < 0 ? 1 : -1));
    }, {passive:true});
    items.forEach(function(el, i){
      el.addEventListener('click', function(){ open(i); });
    });
  })();

  /* ---------- scrollspy: активный раздел в меню ---------- */
  (function scrollspy(){
    var links = Array.prototype.slice.call(document.querySelectorAll('.nav a[href^="#"]'));
    if (!links.length || !('IntersectionObserver' in window)) return;
    var map = {};
    links.forEach(function(a){ var id = a.getAttribute('href').slice(1); var sec = document.getElementById(id); if (sec) map[id] = a; });
    var io = new IntersectionObserver(function(entries){
      entries.forEach(function(en){
        if (!en.isIntersecting) return;
        links.forEach(function(a){ a.classList.remove('is-act'); a.removeAttribute('aria-current'); });
        var a = map[en.target.id];
        if (a){ a.classList.add('is-act'); a.setAttribute('aria-current', 'location'); }
      });
    }, {rootMargin: '-45% 0px -50% 0px'});
    var secs = document.querySelectorAll('main > section[id]');
    Array.prototype.forEach.call(secs, function(s){ io.observe(s); });
  })();

  /* ---------- таймлайн процесса ---------- */
  (function timeline(){
    var steps = document.querySelector('.steps');
    if (!steps) return;
    var lis = Array.prototype.slice.call(steps.children);
    var raf = 0;
    function upd(){
      raf = 0;
      var r = steps.getBoundingClientRect(), vh = window.innerHeight || 800;
      var p = (vh * 0.8 - r.top) / (r.height + vh * 0.15);
      p = Math.max(0, Math.min(1, p));
      steps.style.setProperty('--tl', (p * 100).toFixed(1) + '%');
      lis.forEach(function(li, i){ li.classList.toggle('is-done', p > (i + 0.35) / lis.length); });
    }
    function onScroll(){ if (!raf) raf = requestAnimationFrame(upd); }
    window.addEventListener('scroll', onScroll, {passive:true});
    window.addEventListener('resize', onScroll);
    upd();
  })();
})();
