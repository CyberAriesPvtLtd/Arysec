/**
 * Behaviour for every page of both sites. No dependencies and no inline styles in the markup, so the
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
    if (calm) return el.classList.add('is-drawn');
    whenSeen(el, 0.4, function () {
      setTimeout(function () {
        el.classList.add('is-drawn');
      }, wide.matches ? i * 260 : 0);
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

  // --- Reading progress: a section's marker fills once you have reached it ------------------------
  all('[data-toc]').forEach(function (toc) {
    if (wide.matches) toc.open = true;
    var links = all('a', toc);
    var parts = links.map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); });
    var waiting = false;
    function mark() {
      waiting = false;
      var now = -1;
      parts.forEach(function (part, i) { if (part.getBoundingClientRect().top < innerHeight * 0.4) now = i; });
      // The last section may be too short to reach the line, so the end of the page counts too.
      if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) now = parts.length - 1;
      links.forEach(function (a, i) {
        a.classList.toggle('is-read', i < now);
        if (i === now) a.setAttribute('aria-current', 'true');
        else a.removeAttribute('aria-current');
      });
    }
    window.addEventListener('scroll', function () {
      if (!waiting) { waiting = true; requestAnimationFrame(mark); }
    }, { passive: true });
    mark();
  });

  // --- Links that also do something: open a role, choose it in the form, choose a guide -------------
  function openTarget() {
    // Not decoded: every id is plain letters, and decoding a stray % would stop the whole script.
    var el = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
    if (el && el.tagName === 'DETAILS') {
      el.open = true;
      el.scrollIntoView();
    }
  }
  window.addEventListener('hashchange', openTarget);
  openTarget();
  all('a[href^="#"]').forEach(function (a) {
    // Following a link to the address already shown fires no hashchange.
    a.addEventListener('click', function () { if (a.hash === location.hash) openTarget(); });
  });
  [['data-role', 'c-role'], ['data-resource', 'resource']].forEach(function (pair) {
    all('[' + pair[0] + ']').forEach(function (a) {
      a.addEventListener('click', function () {
        document.getElementById(pair[1]).value = a.getAttribute(pair[0]);
      });
    });
  });

  // --- Forms ---------------------------------------------------------------------------------------------
  /** Keep in step with maxUploadBytes in server/config.js. */
  var MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

  /** What to say under a field the browser finds wrong. Empty means the field is fine. */
  function complaint(input) {
    var v = input.validity;
    if (input.type === 'file' && input.files[0] && input.files[0].size > MAX_UPLOAD_BYTES) return 'This file is larger than 4 MB. Please choose a smaller one.';
    if (v.valid && !(input.required && !String(input.value).trim())) return '';
    if (input.type === 'checkbox') return 'Please tick this box so we can use your details.';
    if (v.typeMismatch && input.type === 'email') return 'Enter an email address like name@company.com.';
    if (v.typeMismatch && input.type === 'url') return 'Enter the full address, starting with https://';
    if (v.tooShort) return 'Please write at least ' + input.minLength + ' characters.';
    if (input.tagName === 'SELECT') return 'Please choose one.';
    return 'Please fill this in.';
  }

  all('form[data-endpoint]').forEach(function (form) {
    var stamp = form.querySelector('input[name="formLoadedAt"]');
    var status = form.querySelector('[data-form-status]');
    var button = form.querySelector('button[type="submit"]');
    var label = button.textContent;
    var inputs = all('[aria-describedby]', form);
    var endpoint = form.getAttribute('data-endpoint');
    // The server uses this to turn away instant, automatic submissions.
    stamp.value = String(Date.now());

    function slot(input) { return form.querySelector('[data-error-for="' + input.name + '"]'); }
    function setError(input, text) {
      slot(input).textContent = text;
      if (text) input.setAttribute('aria-invalid', 'true');
      else input.removeAttribute('aria-invalid');
    }
    function say(text, kind) {
      status.textContent = text;
      status.className = 'form-status' + (kind ? ' is-' + kind : '');
    }
    /** Show every problem and move to the first one. Returns how many there are. */
    function showErrors(errors) {
      var first = null;
      var n = 0;
      inputs.forEach(function (input) {
        var text = errors[input.name] || '';
        setError(input, text);
        if (text) { n += 1; first = first || input; }
      });
      if (first) first.focus();
      return n;
    }
    inputs.forEach(function (input) {
      input.addEventListener(input.type === 'checkbox' || input.tagName === 'SELECT' || input.type === 'file' ? 'change' : 'input', function () {
        if (input.hasAttribute('aria-invalid') && !complaint(input)) setError(input, '');
      });
    });

    /**
     * The server could not deliver the message. Offer a link that opens the visitor's own
     * email app with what they already typed, so the enquiry is not lost.
     */
    function offerEmail(address) {
      var lines = [];
      new FormData(form).forEach(function (value, key) {
        if (typeof value !== 'string' || !value.trim()) return;
        if (['website', 'formLoadedAt', 'consent'].indexOf(key) !== -1) return;
        lines.push(key.charAt(0).toUpperCase() + key.slice(1) + ': ' + value);
      });
      var text = lines.join('\n');
      // Longer links fail in some email apps. Array.from keeps an emoji in one piece.
      var letters = Array.from(text);
      if (letters.length > 1500) text = letters.slice(0, 1500).join('') + '\n\n[Shortened here. Please paste the rest of your message.]';
      var a = document.createElement('a');
      a.href = 'mailto:' + address + '?subject=' + encodeURIComponent('Website enquiry') + '&body=' + encodeURIComponent(text);
      a.textContent = 'Send it by email instead';
      status.appendChild(document.createTextNode(' '));
      status.appendChild(a);
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (button.disabled) return;
      var found = {};
      inputs.forEach(function (input) {
        var text = complaint(input);
        if (text) found[input.name] = text;
      });
      say('');
      if (showErrors(found)) return;

      var upload = form.enctype === 'multipart/form-data';
      var body = new FormData(form);
      var headers = { Accept: 'application/json' };
      if (!upload) {
        var data = {};
        body.forEach(function (value, key) { data[key] = value; });
        body = JSON.stringify(data);
        headers['Content-Type'] = 'application/json';
      }

      button.disabled = true;
      button.textContent = 'Sending';
      say('Sending your message.');

      fetch(endpoint, { method: 'POST', headers: headers, body: body, credentials: 'same-origin' })
        .then(function (response) {
          return response
            .json()
            .catch(function () {
              // The hosting answered instead of our code (a timeout, for example).
              return { ok: false, error: 'We could not deliver your message just now. Please email us or call +91 90048 57727.' };
            })
            .then(function (reply) { return { status: response.status, reply: reply || {} }; });
        })
        .then(function (result) {
          var reply = result.reply;
          if (reply.ok) {
            form.reset();
            stamp.value = String(Date.now());
            say(form.getAttribute('data-success'), 'success');
            status.focus();
            return;
          }
          say(reply.error || 'Something went wrong. Please try again, or email us directly.', 'error');
          if (reply.errors) showErrors(reply.errors);
          // Nothing the visitor can correct: give them another way to reach us.
          if ([413, 429].indexOf(result.status) !== -1 || result.status >= 500) {
            offerEmail(reply.fallbackEmail || (endpoint === '/api/careers' ? 'careers@arysec.in' : 'info@arysec.in'));
          }
        })
        .catch(function () {
          say('We could not reach the server. Please check your connection, or email us at info@arysec.in.', 'error');
        })
        .finally(function () {
          button.disabled = false;
          button.textContent = label;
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
