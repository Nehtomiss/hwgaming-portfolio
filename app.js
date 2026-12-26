// HW GAMING — портал: прелоадер, 3D-карусель, частицы, tilt, reveal, таймер, фильтр, лайтбокс.
(function(){
  var doc = document.documentElement;
  doc.classList.add('js');
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia && window.matchMedia('(pointer: fine)').matches;

  /* ---------- заголовок: разбивка на буквы ---------- */
  (function splitH1(){
    var lines = document.querySelectorAll('#h1 .line');
    lines.forEach(function(line){
      var idx = 0;
      (function walk(node){
        Array.prototype.slice.call(node.childNodes).forEach(function(n){
          if (n.nodeType === 3){
            var frag = document.createDocumentFragment();
            n.textContent.split(/(\s+)/).forEach(function(part){
              if (!part) return;
              if (/^\s+$/.test(part)){ frag.appendChild(document.createTextNode(' ')); return; }
              var w = document.createElement('span'); w.className = 'w';
              Array.from(part).forEach(function(ch){
                var s = document.createElement('span'); s.className = 'ch';
                s.style.setProperty('--i', idx++); s.textContent = ch; w.appendChild(s);
              });
              frag.appendChild(w);
            });
            node.replaceChild(frag, n);
          } else if (n.nodeType === 1){ walk(n); }
        });
      })(line);
    });
  })();

  /* ---------- прелоадер: занавес ---------- */
  var pre = document.getElementById('pre');
  var ready = false;
  function finishPre(){
    if (ready) return; ready = true;
    if (pre){ pre.classList.add('is-done'); setTimeout(function(){ if (pre && pre.parentNode) pre.parentNode.removeChild(pre); }, 1500); }
    setTimeout(function(){ doc.classList.add('is-ready'); }, 420);
  }
  if (reduce){
    if (pre && pre.parentNode) pre.parentNode.removeChild(pre);
    doc.classList.add('is-ready');
  } else {
    var t0 = performance.now();
    var go = function(){ setTimeout(finishPre, Math.max(0, 1150 - (performance.now() - t0))); };
    if (document.readyState === 'complete') go(); else window.addEventListener('load', go, {once:true});
    setTimeout(finishPre, 3600);
  }

  /* ---------- 3D-карусель кейсов ---------- */
  (function ring3d(){
    var ring = document.getElementById('ring');
    var stage = document.getElementById('stage');
    if (!ring || !stage) return;
    if (reduce){ ring.style.transform = 'rotateX(-4deg) rotateY(-18deg)'; return; }
    var ang = -18, vel = 16, targetVel = 16, tilt = -3, targetTilt = -3, hovering = false;
    var last = performance.now();
    stage.addEventListener('pointerenter', function(){ hovering = true; });
    stage.addEventListener('pointerleave', function(){ hovering = false; targetTilt = -3; });
    window.addEventListener('pointermove', function(e){
      if (!hovering) return;
      var r = stage.getBoundingClientRect();
      var ny = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
      targetTilt = -3 + Math.max(-1, Math.min(1, ny)) * -10;
    }, {passive:true});
    function frame(now){
      var dt = Math.min(0.05, (now - last) / 1000); last = now;
      targetVel = hovering ? 3.5 : 16;
      vel += (targetVel - vel) * 0.045;
      tilt += (targetTilt - tilt) * 0.06;
      ang += vel * dt;
      ring.style.transform = 'rotateX(' + tilt.toFixed(2) + 'deg) rotateY(' + ang.toFixed(2) + 'deg)';
      // подсветка кейса, который сейчас ближе всего к зрителю
      if (now - lastFront > 120){
        lastFront = now;
        var n = figs.length, best = 0, bestD = 1e9;
        for (var i = 0; i < n; i++){
          var a = ((i * (360 / n) + ang) % 360 + 360) % 360;
          var d = Math.min(a, 360 - a);
          if (d < bestD){ bestD = d; best = i; }
        }
        if (best !== frontIdx){
          if (figs[frontIdx]) figs[frontIdx].classList.remove('is-front');
          if (figs[best]) figs[best].classList.add('is-front');
          frontIdx = best;
        }
      }
      requestAnimationFrame(frame);
    }
    var figs = Array.prototype.slice.call(ring.querySelectorAll('.rc'));
    var frontIdx = -1, lastFront = 0;
    figs.forEach(function(f){
      function openCase(){
        var src = (f.querySelector('img') || {}).getAttribute ? f.querySelector('img').getAttribute('src') : '';
        var target = document.querySelector('[data-full="' + src + '"]');
        if (target) target.click();
      }
      f.addEventListener('click', openCase);
      f.addEventListener('keydown', function(e){ if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); openCase(); } });
    });
    requestAnimationFrame(frame);
  })();

  /* ---------- частицы: золотые искры и снег ---------- */
  (function fx(){
    var cv = document.getElementById('fx');
    if (!cv || reduce) return;
    var ctx = cv.getContext('2d');
    var W = 0, H = 0, dpr = 1, parts = [], raf = 0;
    // спрайт искры
    var sp = document.createElement('canvas'); sp.width = sp.height = 64;
    var sctx = sp.getContext('2d');
    var gr = sctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(246,227,180,1)'); gr.addColorStop(.28, 'rgba(212,175,106,.6)'); gr.addColorStop(1, 'rgba(212,175,106,0)');
    sctx.fillStyle = gr; sctx.fillRect(0, 0, 64, 64);

    function count(){ return Math.max(28, Math.min(84, Math.round(W / 17))); }
    function spawn(any){
      var snow = Math.random() < 0.42;
      if (snow) return { snow: true, x: Math.random() * W, y: any ? Math.random() * H : -8, r: .7 + Math.random() * 1.7, vy: .22 + Math.random() * .5, vx: (Math.random() - .5) * .28, a: .12 + Math.random() * .3, ph: Math.random() * 6.28 };
      return { snow: false, x: Math.random() * W, y: any ? Math.random() * H : H + 8, r: 1.2 + Math.random() * 2.6, vy: -(.14 + Math.random() * .42), vx: (Math.random() - .5) * .24, a: .25 + Math.random() * .5, ph: Math.random() * 6.28 };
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
      for (var i = 0; i < parts.length; i++){
        var p = parts[i];
        p.ph += .022; p.x += p.vx + Math.sin(p.ph) * .24; p.y += p.vy;
        if (p.y > H + 10){ parts[i] = spawn(false); continue; }
        if (p.y < -10){ parts[i] = spawn(true); parts[i].y = H + 8; continue; }
        if (p.x < -12) p.x = W + 10; else if (p.x > W + 12) p.x = -10;
        if (p.snow){
          ctx.globalAlpha = p.a;
          ctx.fillStyle = '#F3ECDD';
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
        } else {
          var tw = .5 + .5 * Math.sin(p.ph * 2.3);
          var s = p.r * 10;
          ctx.globalAlpha = p.a * (.35 + .65 * tw);
          ctx.drawImage(sp, p.x - s / 2, p.y - s / 2, s, s);
        }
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

  /* ---------- параллакс hero ---------- */
  (function parallax(){
    if (reduce || !fine) return;
    var copy = document.querySelector('.hero-copy'), art = document.getElementById('heroArt');
    if (!copy || !art) return;
    window.addEventListener('pointermove', function(e){
      var nx = e.clientX / window.innerWidth - .5, ny = e.clientY / window.innerHeight - .5;
      copy.style.transform = 'translate3d(' + (-nx * 9).toFixed(1) + 'px,' + (-ny * 5).toFixed(1) + 'px,0)';
      art.style.transform = 'translate3d(' + (nx * 13).toFixed(1) + 'px,' + (ny * 7).toFixed(1) + 'px,0)';
    }, {passive:true});
  })();

  /* ---------- 3D-наклон карточек ---------- */
  (function tilt(){
    if (reduce || !fine) return;
    document.querySelectorAll('.tilt').forEach(function(el){
      el.addEventListener('pointermove', function(e){
        var r = el.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        el.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
        el.style.setProperty('--my', (py * 100).toFixed(1) + '%');
        var rx = ((0.5 - py) * 9).toFixed(2), ry = ((px - 0.5) * 11).toFixed(2);
        el.style.transition = 'transform .08s linear';
        el.style.transform = 'perspective(900px) rotateX(' + rx + 'deg) rotateY(' + ry + 'deg) translateY(-4px)';
      });
      el.addEventListener('pointerleave', function(){
        el.style.transition = 'transform .6s cubic-bezier(.2,.7,.2,1)';
        el.style.transform = '';
      });
    });
  })();

  /* ---------- появление при скролле ---------- */
  (function reveal(){
    var els = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
    if (!els.length) return;
    if (reduce || !('IntersectionObserver' in window)){ els.forEach(function(e){ e.classList.add('in'); }); return; }
    var io = new IntersectionObserver(function(entries){
      entries.forEach(function(en){ if (en.isIntersecting){ en.target.classList.add('in'); io.unobserve(en.target); } });
    }, {threshold: .1, rootMargin: '0px 0px -6% 0px'});
    els.forEach(function(el){
      var sibs = el.parentElement ? Array.prototype.filter.call(el.parentElement.children, function(c){ return c.classList.contains('reveal'); }) : [el];
      var i = sibs.indexOf(el);
      el.style.setProperty('--d', Math.min(i, 8) * 70 + 'ms');
      io.observe(el);
    });
  })();

  /* ---------- счётчики ---------- */
  (function counters(){
    var els = Array.prototype.slice.call(document.querySelectorAll('[data-count]'));
    if (!els.length) return;
    function run(el){
      var end = parseFloat(el.getAttribute('data-count')), suf = el.getAttribute('data-suffix') || '';
      if (reduce){ el.textContent = end + suf; return; }
      var st = performance.now(), dur = 1500;
      (function step(now){
        var p = Math.min(1, (now - st) / dur), e = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.round(end * e) + suf;
        if (p < 1) requestAnimationFrame(step);
      })(st);
    }
    function start(){
      if (!('IntersectionObserver' in window)){ els.forEach(run); return; }
      var io = new IntersectionObserver(function(entries){
        entries.forEach(function(en){ if (en.isIntersecting){ run(en.target); io.unobserve(en.target); } });
      }, {threshold: .4});
      els.forEach(function(e){ io.observe(e); });
    }
    if (doc.classList.contains('is-ready')) start();
    else window.addEventListener('hw-ready', start, {once:true});
    setTimeout(start, 3800); // страховка, если is-ready не наступил
  })();

  /* ---------- таймер до Нового года ---------- */
  (function timer(){
    var root = document.getElementById('nyTimer');
    if (!root) return;
    var c = { d: root.querySelector('[data-t="d"]'), h: root.querySelector('[data-t="h"]'), m: root.querySelector('[data-t="m"]'), s: root.querySelector('[data-t="s"]') };
    var end = new Date('2026-12-31T23:59:59+03:00').getTime();
    function pad(n){ return (n < 10 ? '0' : '') + n; }
    function upd(){
      var ms = end - Date.now();
      if (ms <= 0){ c.d.textContent = '00'; c.h.textContent = '00'; c.m.textContent = '00'; c.s.textContent = '00'; return; }
      var d = Math.floor(ms / 86400000); ms -= d * 86400000;
      var h = Math.floor(ms / 3600000); ms -= h * 3600000;
      var m = Math.floor(ms / 60000); ms -= m * 60000;
      c.d.textContent = pad(d); c.h.textContent = pad(h); c.m.textContent = pad(m); c.s.textContent = pad(Math.floor(ms / 1000));
    }
    upd(); setInterval(upd, 1000);
  })();

  /* ---------- прогресс скролла, кнопка наверх, параллакс водяных знаков ---------- */
  (function scrollUI(){
    var bar = document.getElementById('progress');
    var top = document.getElementById('totop');
    var wms = Array.prototype.slice.call(document.querySelectorAll('[data-par]'));
    var ticking = false;
    function upd(){
      ticking = false;
      var de = document.documentElement;
      var h = de.scrollHeight - window.innerHeight;
      var y = window.scrollY;
      if (bar) bar.style.transform = 'scaleX(' + (h > 0 ? Math.min(1, y / h) : 0).toFixed(4) + ')';
      if (top) top.classList.toggle('show', y > 700);
      if (!reduce && wms.length){
        var vh = window.innerHeight;
        wms.forEach(function(el){
          var host = el.parentElement;
          if (!host) return;
          var r = host.getBoundingClientRect();
          var p = (r.top + r.height / 2 - vh / 2) / vh;
          var sp = parseFloat(el.getAttribute('data-par')) || 0;
          el.style.transform = 'translate3d(0,' + (p * sp * 420).toFixed(1) + 'px,0)';
        });
      }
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
    if (hdr){
      var onScroll = function(){ hdr.classList.toggle('scrolled', window.scrollY > 24); };
      onScroll(); window.addEventListener('scroll', onScroll, {passive:true});
    }
    if (burger && nav){
      burger.addEventListener('click', function(){
        var open = nav.classList.toggle('open');
        burger.setAttribute('aria-expanded', open ? 'true' : 'false');
        document.body.style.overflow = open ? 'hidden' : '';
      });
      nav.querySelectorAll('a').forEach(function(a){
        a.addEventListener('click', function(){
          nav.classList.remove('open'); burger.setAttribute('aria-expanded', 'false'); document.body.style.overflow = '';
        });
      });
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
        btns.forEach(function(x){ x.classList.toggle('is-on', x === b); });
        var shown = 0;
        cards.forEach(function(c){
          var show = f === 'all' || c.getAttribute('data-cat') === f;
          c.classList.toggle('is-hide', !show);
          if (show){ shown++; last[c] = c.getBoundingClientRect(); }
        });
        setCount(shown);
        if (reduce || !vis.length) return;
        // FLIP: карточки, оставшиеся на месте, плавно переезжают на новую позицию
        vis.forEach(function(c, i){
          if (c.classList.contains('is-hide')) return;
          var a = first[c], z = last[c];
          var dx = a.left - z.left, dy = a.top - z.top;
          if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
          c.animate([
            {transform: 'translate(' + dx + 'px,' + dy + 'px)', opacity: .55},
            {transform: 'translate(0,0)', opacity: 1}
          ], {duration: 420, delay: Math.min(i * 22, 180), easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'none'});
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
      img.src = el.getAttribute('data-full'); img.alt = (pic ? pic.alt : '') || el.getAttribute('data-cap') || ''; cap.textContent = el.getAttribute('data-cap') || '';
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
    lb.addEventListener('close', function(){ lb.classList.remove('is-in'); img.src = ''; });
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

  /* ---------- переключатель цен: обычная / −20% ---------- */
  (function priceSwitch(){
    var btns = document.querySelectorAll('.ps-btn');
    if (!btns.length) return;
    var sums = Array.prototype.slice.call(document.querySelectorAll('.price-sum[data-full]'));
    var cards = Array.prototype.slice.call(document.querySelectorAll('.price'));
    btns.forEach(function(b){
      b.addEventListener('click', function(){
        var mode = b.getAttribute('data-mode');
        if (b.classList.contains('is-on')) return;
        btns.forEach(function(x){ x.classList.toggle('is-on', x === b); });
        cards.forEach(function(c){ c.classList.toggle('is-sale', mode === 'sale'); });
        sums.forEach(function(s, i){
          setTimeout(function(){
            s.classList.add('is-flip');
            setTimeout(function(){
              s.textContent = s.getAttribute(mode === 'sale' ? 'data-sale' : 'data-full');
              s.classList.remove('is-flip');
            }, 220);
          }, i * 55);
        });
      });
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
        links.forEach(function(a){ a.classList.remove('is-act'); });
        var a = map[en.target.id]; if (a) a.classList.add('is-act');
      });
    }, {rootMargin: '-45% 0px -50% 0px'});
    Object.keys(map).forEach(function(id){ io.observe(document.getElementById(id)); });
  })();

  /* ---------- магнитные кнопки ---------- */
  (function magnetic(){
    if (reduce || !fine) return;
    document.querySelectorAll('.btn-gold').forEach(function(el){
      el.addEventListener('pointermove', function(e){
        var r = el.getBoundingClientRect();
        var dx = (e.clientX - (r.left + r.width / 2)) / r.width, dy = (e.clientY - (r.top + r.height / 2)) / r.height;
        el.style.transform = 'translate(' + (dx * 7).toFixed(1) + 'px,' + (dy * 5 - 2).toFixed(1) + 'px)';
      });
      el.addEventListener('pointerleave', function(){ el.style.transform = ''; });
    });
  })();


  /* ---------- таймлайн процесса: линия заполняется при скролле ---------- */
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

  // событие готовности для счётчиков
  (function readyEvent(){
    if (reduce){ doc.classList.add('is-ready'); window.dispatchEvent(new Event('hw-ready')); return; }
    var obs = new MutationObserver(function(){
      if (doc.classList.contains('is-ready')){ obs.disconnect(); window.dispatchEvent(new Event('hw-ready')); }
    });
    obs.observe(doc, {attributes: true, attributeFilter: ['class']});
  })();
})();
