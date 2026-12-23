/**
 * Behaviour for the new design. No dependencies and no inline styles in the markup, so the
 * strict Content-Security-Policy holds. Everything still reads and works without it.
 */
(function () {
  'use strict';

  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var wide = window.matchMedia('(min-width: 64.01em)');
  var hover = window.matchMedia('(hover: hover) and (min-width: 64.01em)');

  function all(sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  }

  // --- Header ---------------------------------------------------------------
  var top = document.getElementById('top');
  var nav = document.getElementById('nav');
  var menuBtn = document.getElementById('menuBtn');
  var groups = all('.nav-group');

  function onScroll() {
    top.classList.toggle('is-stuck', window.scrollY > 8);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  function setGroup(group, open) {
    var button = group.querySelector('button');
    button.setAttribute('aria-expanded', String(open));
    document.getElementById(button.getAttribute('aria-controls')).hidden = !open;
  }
  function closeGroups(except) {
    groups.forEach(function (g) {
      if (g !== except) setGroup(g, false);
    });
  }
  function setMenu(open) {
    nav.classList.toggle('is-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.querySelector('.menu-word').textContent = open ? 'Close' : 'Menu';
    if (!open) closeGroups();
  }
  menuBtn.addEventListener('click', function () {
    setMenu(menuBtn.getAttribute('aria-expanded') !== 'true');
  });
  // Browsers bring a page back exactly as it was left, so leave it with the menu closed.
  nav.addEventListener('click', function (e) {
    if (e.target.closest('a')) setMenu(false);
  });
  // The open phone menu covers the page, so close it when the keyboard moves on to the page.
  top.addEventListener('focusout', function (e) {
    if (nav.classList.contains('is-open') && e.relatedTarget && !top.contains(e.relatedTarget)) setMenu(false);
  });

  groups.forEach(function (group) {
    var button = group.querySelector('button');
    var timer;
    var openedAt = 0;

    button.addEventListener('click', function () {
      var open = button.getAttribute('aria-expanded') === 'true';
      // A click straight after the pointer opened it means "yes, open", not "close".
      if (open && Date.now() - openedAt < 500) return;
      closeGroups(group);
      setGroup(group, !open);
    });
    group.addEventListener('mouseenter', function () {
      if (!hover.matches) return;
      clearTimeout(timer);
      if (button.getAttribute('aria-expanded') === 'true') return;
      timer = setTimeout(function () {
        closeGroups(group);
        setGroup(group, true);
        openedAt = Date.now();
      }, 90);
    });
    group.addEventListener('mouseleave', function () {
      if (!hover.matches) return;
      clearTimeout(timer);
      timer = setTimeout(function () {
        setGroup(group, false);
      }, 220);
    });
    group.addEventListener('focusout', function (e) {
      if (wide.matches && e.relatedTarget && !group.contains(e.relatedTarget)) setGroup(group, false);
    });
  });

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    var open = groups.filter(function (g) {
      return g.querySelector('button').getAttribute('aria-expanded') === 'true';
    })[0];
    if (open) {
      setGroup(open, false);
      open.querySelector('button').focus();
    } else if (nav.classList.contains('is-open')) {
      setMenu(false);
      menuBtn.focus();
    }
  });
  document.addEventListener('click', function (e) {
    if (!top.contains(e.target)) {
      closeGroups();
      if (nav.classList.contains('is-open')) setMenu(false);
    }
  });

  /** Run fn once, when enough of el is on screen. */
  function whenSeen(el, amount, fn) {
    if (!('IntersectionObserver' in window)) return fn();
    var watch = new IntersectionObserver(
      function (entries) {
        if (!entries[0].isIntersecting) return;
        watch.disconnect();
        fn();
      },
      { threshold: amount }
    );
    watch.observe(el);
  }

  // --- Sample register: open, owner named, evidence held ----------------------
  all('[data-register]').forEach(function (board) {
    var names = board.getAttribute('data-states').split('|');
    var rows = all('[data-state]', board);
    var ready = board.querySelector('[data-ready]');
    var bar = board.querySelector('[data-bar]');

    function show(row, state) {
      row.setAttribute('data-state', String(state));
      row.querySelector('[data-label]').textContent = names[state];
      var done = rows.filter(function (r) {
        return r.getAttribute('data-state') === '2';
      }).length;
      ready.textContent = String(done);
      bar.style.transform = 'scaleX(' + done / rows.length + ')';
    }

    if (calm) return board.classList.add('is-live');
    rows.forEach(function (row) {
      show(row, 0);
    });
    board.classList.add('is-live');
    whenSeen(board, 0.35, function () {
      // Finishes inside five seconds, so it needs no pause control (WCAG 2.2.2).
      [0, 2, 1, 4, 3, 5].forEach(function (index, turn) {
        setTimeout(show, 500 + turn * 330, rows[index], 1);
        setTimeout(show, 1500 + turn * 480, rows[index], 2);
      });
    });
  });

  // --- Step diagram -------------------------------------------------------------
  all('[data-draw]').forEach(function (el, i) {
    whenSeen(el, 0.4, function () {
      setTimeout(function () {
        el.classList.add('is-drawn');
      }, calm || !wide.matches ? 0 : i * 260);
    });
  });

  // --- "What is on your desk?" ---------------------------------------------------
  // On wide screens the answer sits beside the list, so exactly one item stays open and
  // the list is as tall as the longest answer. On narrow screens the answers open in place,
  // and closing one above would carry the page past the one just opened, so none closes.
  all('[data-asks]').forEach(function (list) {
    var items = all('.ask', list);

    function fit() {
      if (!wide.matches) return list.style.removeProperty('--ask-height');
      if (!items.some(function (d) { return d.open; })) items[0].open = true;
      var tallest = 0;
      items.forEach(function (d) {
        var was = d.open;
        d.open = true;
        var body = d.querySelector('.ask-body');
        body.style.bottom = 'auto';
        tallest = Math.max(tallest, body.offsetHeight);
        body.style.bottom = '';
        d.open = was;
      });
      list.style.setProperty('--ask-height', tallest + 'px');
    }

    items.forEach(function (d) {
      d.querySelector('summary').addEventListener('click', function (e) {
        if (wide.matches && d.open) e.preventDefault();
        else list.classList.add('is-used'); // answers only animate once someone picks one
      });
    });
    // `name` makes the group exclusive, so measure with it switched off.
    var name = items[0].getAttribute('name');
    function measure() {
      var open = items.filter(function (d) { return d.open; })[0];
      list.classList.remove('is-used');
      items.forEach(function (d) { d.removeAttribute('name'); });
      fit();
      items.forEach(function (d) {
        if (!wide.matches) return;
        if (open) d.open = d === open;
        d.setAttribute('name', name);
      });
    }
    var timer;
    window.addEventListener('resize', function () {
      clearTimeout(timer);
      timer = setTimeout(measure, 150);
    });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
    else measure();
  });

  // --- Services: say what the pointed-at service is, beside the heading -------------------
  all('[data-note-slot]').forEach(function (slot) {
    var rest = slot.textContent;
    var timer;
    function say(text) {
      clearTimeout(timer);
      timer = setTimeout(function () {
        if (slot.textContent === text) return;
        slot.classList.add('is-swapping');
        setTimeout(function () {
          slot.textContent = text;
          slot.classList.remove('is-swapping');
        }, calm ? 0 : 150);
      }, 60);
    }
    all('a[data-note]').forEach(function (a) {
      ['mouseenter', 'focus'].forEach(function (type) {
        a.addEventListener(type, function () { if (wide.matches) say(a.getAttribute('data-note')); });
      });
      ['mouseleave', 'blur'].forEach(function (type) {
        a.addEventListener(type, function () { if (wide.matches) say(rest); });
      });
    });
  });

  // --- Footer year ------------------------------------------------------------------
  var year = document.getElementById('year');
  if (year) year.textContent = String(new Date().getFullYear());

  // --- Visitor measurement -------------------------------------------------------------
  // Vercel Web Analytics from our own origin. It sets no cookie and stores nothing on the
  // device. The address only exists on Vercel.
  if (!/^(localhost|127\.|.*\.localhost$)/.test(location.hostname)) {
    var s = document.createElement('script');
    s.defer = true;
    s.src = '/_vercel/insights/script.js';
    document.head.appendChild(s);
  }
})();
