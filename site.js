(function () {
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Navigation wird beim Scrollen zur dunklen Pille */
  var onScroll = function () { root.classList.toggle('is-scrolled', window.scrollY > 40); };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* Menü */
  var menu = document.getElementById('menu');
  var opener = document.querySelector('[data-menu-open]');
  if (menu && opener) {
    var close = function () {
      menu.classList.remove('is-open');
      document.body.classList.remove('menu-open');
      opener.setAttribute('aria-expanded', 'false');
      setTimeout(function () { menu.hidden = true; }, reduce ? 0 : 400);
      opener.focus();
    };
    opener.addEventListener('click', function () {
      menu.hidden = false;
      requestAnimationFrame(function () { menu.classList.add('is-open'); });
      document.body.classList.add('menu-open');
      opener.setAttribute('aria-expanded', 'true');
      menu.querySelector('[data-menu-close]').focus();
    });
    menu.querySelector('[data-menu-close]').addEventListener('click', close);
    menu.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', function () { if (a.getAttribute('href').charAt(0) === '#') close(); }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !menu.hidden) close(); });
  }

  /* Hero-Bildwechsel */
  var slides = document.querySelectorAll('[data-slides] > li');
  if (slides.length > 1) {
    var i = 0, timer = null, playing = !reduce;
    var show = function (n) {
      slides[i].classList.remove('is-active');
      i = (n + slides.length) % slides.length;
      slides[i].classList.add('is-active');
      var img = slides[i].querySelector('img'); if (img) img.loading = 'eager';
    };
    var start = function () { stop(); timer = setInterval(function () { show(i + 1); }, 6000); };
    var stop = function () { if (timer) clearInterval(timer); timer = null; };
    var toggle = document.querySelector('[data-hero-toggle]');
    var setToggle = function () {
      if (!toggle) return;
      toggle.setAttribute('aria-label', playing ? 'Bildwechsel anhalten' : 'Bildwechsel starten');
      toggle.querySelector('[data-icon-pause]').hidden = !playing;
      toggle.querySelector('[data-icon-play]').hidden = playing;
    };
    if (playing) start();
    setToggle();
    var prev = document.querySelector('[data-hero-prev]'), next = document.querySelector('[data-hero-next]');
    if (prev) prev.addEventListener('click', function () { show(i - 1); if (playing) start(); });
    if (next) next.addEventListener('click', function () { show(i + 1); if (playing) start(); });
    if (toggle) toggle.addEventListener('click', function () { playing = !playing; playing ? start() : stop(); setToggle(); });
    document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); else if (playing) start(); });
  }

  /* Bildkarussell im dunklen Band */
  document.querySelectorAll('[data-carousel]').forEach(function (c) {
    var imgs = c.querySelectorAll('.carousel__frame img');
    var dotsBox = c.querySelector('[data-dots]');
    var k = 0;
    var dots = Array.prototype.map.call(imgs, function (img, n) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'dot'; b.setAttribute('aria-label', 'Bild ' + (n + 1) + ' von ' + imgs.length);
      b.addEventListener('click', function () { go(n); });
      dotsBox.appendChild(b);
      return b;
    });
    var go = function (n) {
      imgs[k].classList.remove('is-active'); dots[k].removeAttribute('aria-current');
      k = (n + imgs.length) % imgs.length;
      imgs[k].loading = 'eager';
      imgs[k].classList.add('is-active'); dots[k].setAttribute('aria-current', 'true');
    };
    go(0);
    c.querySelector('[data-prev]').addEventListener('click', function () { go(k - 1); });
    c.querySelector('[data-next]').addEventListener('click', function () { go(k + 1); });
  });

  /* Karte erst nach Klick laden (Datenschutz) */
  var mapBtn = document.querySelector('[data-map-load]');
  if (mapBtn) mapBtn.addEventListener('click', function () {
    var box = document.querySelector('[data-map]');
    var f = document.createElement('iframe');
    f.src = 'https://maps.google.com/maps?q=Trappentreustra%C3%9Fe%2031%2C%2080339%20M%C3%BCnchen&z=16&output=embed';
    f.title = 'Karte: Trappentreustraße 31, München';
    f.loading = 'lazy';
    f.referrerPolicy = 'no-referrer-when-downgrade';
    box.innerHTML = '';
    box.appendChild(f);
  });

  /* Heute geöffnet? Zeile markieren und Hinweis setzen */
  var hours = { 2: [11, 23], 3: [11, 23], 4: [11, 23], 5: [11, 26], 6: [11, 26] };
  var names = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
  var wd = { So: 0, Mo: 1, Di: 2, Mi: 3, Do: 4, Fr: 5, Sa: 6 };
  var day = 0, h = 0;
  new Intl.DateTimeFormat('de-DE', { timeZone: 'Europe/Berlin', weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' })
    .formatToParts(new Date()).forEach(function (p) {
      if (p.type === 'weekday') day = wd[p.value.replace('.', '').slice(0, 2)];
      if (p.type === 'hour') h += Number(p.value);
      if (p.type === 'minute') h += Number(p.value) / 60;
    });
  var prevDay = (day + 6) % 7, text;
  if (hours[prevDay] && hours[prevDay][1] > 24 && h < hours[prevDay][1] - 24) text = 'Jetzt geöffnet, bis ' + (hours[prevDay][1] - 24) + ' Uhr.';
  else if (hours[day] && h >= hours[day][0] && h < hours[day][1]) text = 'Jetzt geöffnet, bis ' + (hours[day][1] % 24) + ' Uhr.';
  else if (hours[day] && h < hours[day][0]) text = 'Heute ab ' + hours[day][0] + ' Uhr geöffnet.';
  else { var n = (day + 1) % 7; while (!hours[n]) n = (n + 1) % 7; text = 'Wieder geöffnet am ' + names[n] + ' ab ' + hours[n][0] + ' Uhr.'; }
  var s = document.querySelector('[data-status]'); if (s) s.textContent = text;
  var row = document.querySelector('.hours tr[data-day="' + day + '"]');
  if (row) { row.classList.add('is-today'); row.setAttribute('aria-current', 'date'); }

  /* Einblenden beim Scrollen */
  var items = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* Galerie-Lightbox */
  var lb = document.querySelector('[data-lightbox]');
  if (lb) {
    var lbImg = lb.querySelector('img'), lbClose = lb.querySelector('button'), last = null;
    var closeLb = function () { lb.hidden = true; document.body.classList.remove('menu-open'); if (last) last.focus(); };
    document.querySelectorAll('[data-full]').forEach(function (b) {
      b.addEventListener('click', function () {
        last = b; lbImg.src = b.getAttribute('data-full'); lbImg.alt = b.querySelector('img').alt;
        lb.hidden = false; document.body.classList.add('menu-open'); lbClose.focus();
      });
    });
    lbClose.addEventListener('click', closeLb);
    lb.addEventListener('click', function (e) { if (e.target === lb) closeLb(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !lb.hidden) closeLb(); });
  }
})();
