(function () {
  var base = document.currentScript.src.replace(/assets\/main\.js.*$/, '');
  var root = document.documentElement;
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* одна обработка за кадр: чтение положения не дёргает прокрутку */
  function frame(fn) {
    var queued = false;
    return function () {
      if (queued) return;
      queued = true;
      requestAnimationFrame(function () { queued = false; fn(); });
    };
  }

  /* шапка уплотняется после начала прокрутки */
  var header = document.querySelector('.header');
  function onScroll() { header.classList.toggle('is-scrolled', window.scrollY > 12); }
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* бегущая строка у шапки: сужается в овал и растворяется, не доходя до неё.
     Всё привязано к положению прокрутки, поэтому вверх возвращается само. Без JS строка просто видна. */
  var marquee = document.querySelector('.marquee');
  if (marquee) {
    var queued = false;
    var dock = function () {
      queued = false;
      var gap = marquee.getBoundingClientRect().top - header.getBoundingClientRect().bottom;
      var p = Math.min(Math.max((140 - gap) / (140 - 12), 0), 1); /* 0 далеко, 1 в 12px от шапки */
      marquee.style.opacity = p ? 1 - p : '';
      /* при reduced-motion только растворение, без изменения формы */
      marquee.style.clipPath = p && !calm ? 'inset(0 ' + (p * 18) + '% round ' + Math.min(p * 120, 40) + 'px)' : '';
    };
    var queue = function () {
      if (queued) return;
      queued = true;
      requestAnimationFrame(dock);
    };
    addEventListener('scroll', queue, { passive: true });
    addEventListener('resize', queue);
    dock();
    /* вне экрана строка не крутится */
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        marquee.classList.toggle('is-off', !entries[entries.length - 1].isIntersecting);
      }).observe(marquee);
    }
  }

  /* мобильное меню: плавное закрытие, Esc и клик мимо */
  var menu = document.querySelector('.menu');
  if (menu) {
    var summary = menu.querySelector('summary');
    var timer;
    var close = function () {
      if (!menu.open) return;
      if (calm) { menu.open = false; return; }
      menu.classList.add('is-closing');
      clearTimeout(timer);
      timer = setTimeout(function () { menu.open = false; menu.classList.remove('is-closing'); }, 160);
    };
    summary.addEventListener('click', function (e) {
      if (!menu.open) return;
      e.preventDefault();
      if (menu.classList.contains('is-closing')) { clearTimeout(timer); menu.classList.remove('is-closing'); } else close();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && menu.open) { close(); summary.focus(); }
    });
    document.addEventListener('click', function (e) { if (!menu.contains(e.target)) close(); });
  }

  /* телефон в шапке: наведение и фокус открывают, на тач-экране нажатие; Esc, уход и клик мимо закрывают */
  var phone = document.querySelector('.phone');
  if (phone) {
    var bell = phone.querySelector('.phone__bell');
    var row = phone.parentNode;
    var leaveTimer, wasOpen, quiet;
    var opened = function () { return phone.classList.contains('is-open'); };
    var show = function (open) {
      clearTimeout(leaveTimer);
      phone.classList.toggle('is-open', open);
      row.classList.toggle('is-shifted', open);
      bell.setAttribute('aria-expanded', String(open));
    };
    phone.classList.add('is-js');
    phone.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') show(true); });
    phone.addEventListener('pointerleave', function (e) {
      if (e.pointerType !== 'mouse') return;
      clearTimeout(leaveTimer);
      leaveTimer = setTimeout(function () { show(false); }, 350);
    });
    bell.addEventListener('pointerdown', function (e) { wasOpen = e.pointerType !== 'mouse' && opened(); });
    bell.addEventListener('click', function (e) {
      show(e.detail === 0 ? !opened() : !wasOpen);
    });
    phone.addEventListener('focusin', function (e) {
      /* только фокус с клавиатуры, чтобы нажатие не открывало и тут же не закрывало */
      if (!quiet && e.target.matches(':focus-visible')) show(true);
    });
    phone.addEventListener('focusout', function (e) { if (!phone.contains(e.relatedTarget) && !phone.matches(':hover')) show(false); });
    document.addEventListener('pointerdown', function (e) { if (!phone.contains(e.target)) show(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape' || !opened()) return;
      quiet = true;
      if (phone.contains(document.activeElement)) bell.focus({ preventScroll: true });
      quiet = false;
      show(false);
    });
    addEventListener('resize', function () { show(false); });
  }

  /* на телефоне закреплённый звонок выезжает, когда бегущая строка ушла под шапку, и прячется при возврате вверх */
  var bar = document.querySelector('.callbar');
  var callBlock = document.querySelector('.call-wrap');
  if (bar && marquee) {
    var park = function () {
      /* виден после бегущей строки и уходит, когда начался блок «Заказать звонок» */
      var early = marquee.getBoundingClientRect().bottom > header.getBoundingClientRect().bottom;
      var late = callBlock && callBlock.getBoundingClientRect().top < innerHeight - 80;
      bar.classList.toggle('is-away', early || !!late);
    };
    var parkSoon = frame(park);
    addEventListener('scroll', parkSoon, { passive: true });
    addEventListener('resize', parkSoon);
    park();
    requestAnimationFrame(function () { requestAnimationFrame(function () { bar.classList.add('is-ready'); }); });
  }

  /* соцсети в шапке на телефоне: клик мимо и Esc закрывают. Без JS это обычный details */
  var msg = document.querySelector('.msg');
  if (msg) {
    var msgSummary = msg.querySelector('summary');
    var msgTimer;
    var msgClose = function () {
      if (!msg.open || msg.classList.contains('is-closing')) return;
      if (calm) { msg.open = false; return; }
      msg.classList.add('is-closing');
      msgTimer = setTimeout(function () { msg.open = false; msg.classList.remove('is-closing'); }, 160);
    };
    msgSummary.addEventListener('click', function (e) {
      if (!msg.open) return;
      e.preventDefault();
      if (msg.classList.contains('is-closing')) { clearTimeout(msgTimer); msg.classList.remove('is-closing'); } else msgClose();
    });
    /* pointerdown для iOS, click для клавиатуры */
    var msgOutside = function (e) { if (!msg.contains(e.target)) msgClose(); };
    document.addEventListener('pointerdown', msgOutside);
    document.addEventListener('click', msgOutside);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && msg.open) { msgClose(); msgSummary.focus({ preventScroll: true }); }
    });
    msg.addEventListener('focusout', function (e) { if (e.relatedTarget && !msg.contains(e.relatedTarget)) msgClose(); });
    msg.querySelector('ul').addEventListener('click', function (e) { if (e.target.closest('a')) msgClose(); });
  }

  /* кнопка связи: видна, когда посетитель дошёл до блока серий, и ниже него */
  var social = document.querySelector('.social');
  var series = document.querySelector('.series-section');
  if (social && series) {
    var toggle = social.querySelector('.social__toggle');
    var setOpen = function (open) {
      social.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
    };
    var isOpen = function () { return social.classList.contains('is-open'); };
    var place = function () {
      var shown = series.getBoundingClientRect().top < innerHeight * 0.65;
      social.classList.toggle('is-shown', shown);
      if (!shown && isOpen()) setOpen(false);
    };
    var placeSoon = frame(place);
    addEventListener('scroll', placeSoon, { passive: true });
    addEventListener('resize', placeSoon);
    place();
    toggle.addEventListener('click', function () { setOpen(!isOpen()); });
    /* pointerdown, а не click: iOS не шлёт click с пустых мест страницы */
    document.addEventListener('pointerdown', function (e) { if (isOpen() && !social.contains(e.target)) setOpen(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape' || !isOpen()) return;
      setOpen(false);
      toggle.focus({ preventScroll: true });
    });
    social.addEventListener('focusout', function (e) { if (e.relatedTarget && !social.contains(e.relatedTarget)) setOpen(false); });
    social.querySelector('.social__list').addEventListener('click', function (e) { if (e.target.closest('a')) setOpen(false); });
  }

  /* мягкая маска телефона +7 (___) ___-__-__.
     Скобки и дефисы добавляются только перед следующей цифрой, поэтому стирание не застревает. */
  function national(value) {
    var d = value.replace(/\D/g, '');
    if (/^\s*\+7/.test(value) || /^[78]/.test(d)) d = d.slice(1);
    return d.slice(0, 10);
  }
  function format(d) {
    var out = '+7 (' + d.slice(0, 3);
    if (d.length > 3) out += ') ' + d.slice(3, 6);
    if (d.length > 6) out += '-' + d.slice(6, 8);
    if (d.length > 8) out += '-' + d.slice(8, 10);
    return out;
  }
  /* позиция курсора сразу после n-й цифры номера (семёрка из +7 не считается) */
  function caretAfter(text, n) {
    if (!n) return Math.min(4, text.length);
    for (var i = 2, seen = 0; i < text.length; i++) {
      if (/\d/.test(text[i]) && ++seen === n) return i + 1;
    }
    return text.length;
  }
  function isPhone(el) { return el.matches && el.matches('input[type="tel"]'); }
  function put(el, d, n) {
    el.value = format(d);
    el.dataset.digits = d;
    var pos = caretAfter(el.value, n);
    if (document.activeElement === el) el.setSelectionRange(pos, pos);
  }
  document.addEventListener('input', function (e) {
    var el = e.target;
    if (!isPhone(el)) return;
    var raw = el.value;
    var type = e.inputType || '';
    var deleting = type.indexOf('delete') === 0;
    if (raw === '' || raw === '+') { el.dataset.digits = ''; return; }
    var d = national(raw);
    var head = raw.slice(0, el.selectionStart);
    var n = head.replace(/\D/g, '').length;
    if (n && raw.replace(/\D/g, '').length > d.length && (/^\s*\+7/.test(raw) || /^\D*[78]/.test(raw))) n -= 1;
    /* стёрли только скобку, пробел или дефис: убираем соседнюю цифру */
    if (deleting && d === el.dataset.digits) {
      if (type === 'deleteContentForward') d = d.slice(0, n) + d.slice(n + 1);
      else if (n) { d = d.slice(0, n - 1) + d.slice(n); n -= 1; }
    }
    if (deleting && !d) { el.value = ''; el.dataset.digits = ''; return; }
    put(el, d, Math.min(n, d.length));
  });
  /* вставка целого номера заменяет содержимое поля в любом написании */
  document.addEventListener('paste', function (e) {
    var el = e.target;
    if (!isPhone(el) || !e.clipboardData) return;
    var d = e.clipboardData.getData('text').replace(/\D/g, '');
    if (d.length === 11 && /^[78]/.test(d)) d = d.slice(1);
    if (d.length !== 10) return;
    e.preventDefault();
    put(el, d, 10);
  });

  /* Формы ничего никуда не отправляют. Адрес получения заявок: [уточнить].
     Поэтому у полей нет name, кнопки type="button", сообщения об успехе нет. */
  function guard(form, button, error, note, status) {
    var box = form.querySelector('input[type="checkbox"]');
    function submit() {
      if (!box.checked) {
        error.textContent = 'Чтобы отправить заявку, отметьте согласие на обработку персональных данных.';
        box.setAttribute('aria-invalid', 'true');
        box.focus();
        return;
      }
      note.classList.add('is-flagged');
      if (status) status.textContent = note.textContent;
    }
    button.addEventListener('click', submit);
    form.addEventListener('submit', function (e) { e.preventDefault(); submit(); });
    form.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && e.target.matches('input')) { e.preventDefault(); submit(); }
    });
    box.addEventListener('change', function () {
      if (box.checked) { error.textContent = ''; box.removeAttribute('aria-invalid'); }
    });
  }

  var callForm = document.querySelector('[data-consent-form]');
  if (callForm) {
    guard(callForm, document.getElementById('call-button'), document.getElementById('call-error'),
      document.getElementById('call-note'), document.getElementById('call-status'));
  }

  /* окно заявки (тексты из content/legal.md). Без JS ссылки ведут на pages/zayavka.html */
  {
    var modal = document.createElement('dialog');
    modal.className = 'modal';
    modal.setAttribute('aria-labelledby', 'modal-title');
    modal.innerHTML =
      '<div class="modal__body">' +
        '<div class="modal__head"><h2 id="modal-title">Оставить заявку</h2>' +
          '<button class="modal__close" type="button" aria-label="Закрыть"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>' +
        '<form novalidate>' +
          '<label class="field">Имя <input type="text" autocomplete="name"></label>' +
          '<label class="field">Телефон <input type="tel" autocomplete="tel" inputmode="tel" placeholder="+7 (___) ___-__-__"></label>' +
          '<label class="consent"><input type="checkbox" aria-describedby="modal-error"><span>Даю <a href="' + base + 'pages/soglasie.html" target="_blank" rel="noopener">согласие на обработку персональных данных</a></span></label>' +
          '<p class="consent__more">Как мы обращаемся с данными, описано в <a href="' + base + 'pages/politika.html" target="_blank" rel="noopener">политике обработки персональных данных</a>.</p>' +
          '<p class="form-error" id="modal-error" role="alert"></p>' +
          '<button class="btn" type="button" data-send>Отправить заявку</button>' +
        '</form>' +
        '<p class="modal__note">Отправка заявок пока не подключена, введённые данные никуда не передаются. Позвоните нам: <a href="tel:+79959352500">+7&nbsp;(995)&nbsp;935-25-00</a></p>' +
        '<p class="call__status" role="status"></p>' +
      '</div>';
    document.body.appendChild(modal);
    /* старые браузеры без <dialog> (iOS Safari до 15.4): то же окно обычным слоем поверх страницы */
    if (typeof modal.showModal !== 'function') {
      modal.className += ' modal--plain';
      Object.defineProperty(modal, 'open', { get: function () { return modal.hasAttribute('open'); } });
      modal.showModal = function () { modal.setAttribute('open', ''); };
      modal.close = function () { modal.removeAttribute('open'); modal.dispatchEvent(new Event('close')); };
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape' || e.key === 'Esc') shut(); });
    }

    var opener, closing;
    guard(modal.querySelector('form'), modal.querySelector('[data-send]'), modal.querySelector('.form-error'),
      modal.querySelector('.modal__note'), modal.querySelector('[role="status"]'));

    var shut = function () {
      if (!modal.open || closing) return;
      if (calm) { modal.close(); return; }
      modal.classList.add('is-closing');
      closing = setTimeout(function () { modal.close(); }, 170);
    };
    modal.addEventListener('close', function () {
      clearTimeout(closing);
      closing = 0;
      modal.classList.remove('is-closing');
      if (opener) opener.focus({ preventScroll: true });
    });
    modal.addEventListener('cancel', function (e) { e.preventDefault(); shut(); });
    modal.querySelector('.modal__close').addEventListener('click', shut);
    /* клик по фону: нажали и отпустили вне содержимого */
    var downOutside = false;
    modal.addEventListener('pointerdown', function (e) { downOutside = e.target === modal; });
    modal.addEventListener('click', function (e) { if (e.target === modal && downOutside) shut(); });

    document.addEventListener('click', function (e) {
      var link = e.target.closest('a[href$="zayavka.html"]');
      if (!link || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      opener = link;
      modal.showModal();
      /* на телефоне клавиатуру сразу не открываем */
      (matchMedia('(pointer: fine)').matches ? modal.querySelector('input') : modal.querySelector('.modal__close')).focus();
    });
  }

  /* пила: разгон при наведении и фокусе, после ухода тормозит по инерции с текущего угла.
     Кадры запрашиваются только пока она крутится. */
  var sawCard = document.querySelector('.why__saw');
  if (sawCard && !calm) {
    var disc = sawCard.querySelector('.saw');
    var angle = 0, speed = 0, last = 0, frame = 0, burstUntil = 0, over = false, focused = false, pointer = '';
    var spin = function (now) {
      var dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
      var on = over || focused || now < burstUntil;
      last = now;
      speed += ((on ? 480 : 0) - speed) * (1 - Math.exp(-dt / (on ? 0.45 : 0.9)));
      if (!on && speed < 6) { speed = last = frame = 0; return; }
      angle = (angle + speed * dt) % 360;
      disc.style.transform = 'rotate(' + angle + 'deg)';
      frame = requestAnimationFrame(spin);
    };
    var wake = function () { if (!frame) frame = requestAnimationFrame(spin); };
    sawCard.tabIndex = 0;
    sawCard.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { over = true; wake(); } });
    sawCard.addEventListener('pointerleave', function () { over = false; });
    sawCard.addEventListener('focus', function () { if (sawCard.matches(':focus-visible')) { focused = true; wake(); } });
    sawCard.addEventListener('blur', function () { focused = false; });
    sawCard.addEventListener('pointerdown', function (e) { pointer = e.pointerType; });
    sawCard.addEventListener('click', function () {
      if (pointer === 'mouse') return;
      burstUntil = performance.now() + 900;
      wake();
    });
  }

  /* фото серий: если ещё не загружено, плавно проявляется, когда придёт */
  if (!calm) document.querySelectorAll('.series__photo img').forEach(function (img) {
    if (img.complete) return;
    img.classList.add('is-pending');
    var done = function () { img.classList.remove('is-pending'); };
    img.addEventListener('load', done);
    img.addEventListener('error', done);
  });

  /* плашки фактов считаются сразу при открытии (без ожидания прокрутки); при reduced-motion и без JS стоят итоговые числа */
  if (!calm) document.querySelectorAll('.facts [data-count]').forEach(function (el) { count(el, 1000, 120); });

  /* появление блоков при прокрутке */
  if (!root.classList.contains('anim')) return;

  function count(el, duration, delay) {
    var text = el.textContent;
    var target = parseInt(text, 10);
    var start;
    el.style.minWidth = el.getBoundingClientRect().width + 'px';
    el.textContent = '0';
    requestAnimationFrame(function step(now) {
      start = start || now;
      var t = Math.min((now - start - (delay || 0)) / (duration || 1200), 1);
      if (t < 0) { requestAnimationFrame(step); return; }
      if (t < 1) {
        el.textContent = Math.round(target * (1 - Math.pow(1 - t, 3)));
        requestAnimationFrame(step);
      } else {
        el.textContent = text; /* итог всегда ровно тот, что в разметке */
        el.style.minWidth = '';
      }
    });
  }

  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      observer.unobserve(entry.target);
      entry.target.classList.add('in');

    });
  }, { rootMargin: '0px 0px 60px 0px' });
  document.querySelectorAll('[data-reveal]').forEach(function (el) { observer.observe(el); });
  window.revealReady = true;
})();
