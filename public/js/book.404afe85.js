/**
 * Booking page. The server decides what is free and what is booked; this only shows it.
 * "Your call is booked" appears in one place, and only for an { ok: true, booking } answer.
 */
(function () {
  'use strict';

  var page = document.querySelector('[data-book]');
  var form = document.getElementById('bookForm');
  var booked = document.querySelector('[data-booked]');
  if (!page || !form || !booked || !window.fetch) return;

  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var PHONE = '+91 90048 57727';
  var MAIL = 'info@arysec.in';

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var all = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var button = $('button[type="submit"]', form);
  var problem = $('[data-problem]', form);
  var openedAt = Date.now();
  var free = [];
  var minutes = 30;
  var requestId = null;
  var unsure = ''; // the day and time of a try whose result nobody knows
  var sending = false;

  function el(tag, props, children) {
    var node = document.createElement(tag);
    Object.keys(props || {}).forEach(function (k) {
      if (k === 'text') node.textContent = props[k];
      else node.setAttribute(k, props[k]);
    });
    (children || []).forEach(function (c) { node.appendChild(c); });
    return node;
  }

  // Dates arrive as plain India dates ("2027-01-05"), so they are never run through the
  // visitor's own time zone.
  function dayOf(date) { return new Date(date + 'T00:00:00Z'); }
  function longDay(date) {
    var d = dayOf(date);
    return DAYS[d.getUTCDay()] + ' ' + d.getUTCDate() + ' ' + MONTHS[d.getUTCMonth()];
  }
  function clock(time) {
    var h = Number(time.slice(0, 2));
    return (h % 12 || 12) + time.slice(2) + (h < 12 ? ' am' : ' pm');
  }
  function chosen(name) {
    var input = $('input[name="' + name + '"]:checked', form);
    return input ? input.value : '';
  }

  // --- Ways to reach a person ----------------------------------------------------------
  function ways(fallback) {
    var f = fallback || { phone: PHONE, email: MAIL };
    var items = [
      el('li', {}, [el('a', { href: 'tel:' + f.phone.replace(/\s/g, ''), text: 'Call ' + f.phone })]),
      el('li', {}, [el('a', { href: 'mailto:' + f.email, text: 'Email ' + f.email })]),
    ];
    if (f.link) items.push(el('li', {}, [el('a', { href: f.link, rel: 'noopener', text: 'Book on our Google page' })]));
    return items;
  }
  function tell(message, fallback) {
    problem.textContent = '';
    if (!message) return;
    problem.appendChild(el('p', { text: message }));
    if (fallback) problem.appendChild(el('ul', { class: 'ways' }, ways(fallback)));
  }

  // --- "Your call" summary ----------------------------------------------------------------
  function slip(key, text) {
    var row = $('[data-slip="' + key + '"]', form);
    $('dd', row).textContent = text || (key === 'name' ? 'Not filled in yet' : 'Not chosen yet');
    $('.tri', row).classList.toggle('is-done', Boolean(text));
  }
  function refresh() {
    var type = chosen('type');
    var date = chosen('date');
    var time = chosen('time');
    slip('type', type && (type === 'phone' ? 'Phone call' : 'Video call'));
    slip('date', date && longDay(date));
    slip('time', time && clock(time) + ', ' + minutes + ' minutes');
    slip('name', form.elements.name.value.trim());

    var phone = type === 'phone';
    form.elements.phone.required = phone;
    $('[data-phone-need]').textContent = phone ? '' : '(optional)';
    $('[data-phone-hint]').textContent = (phone ? 'We will call this number.' : 'In case the video call drops.') + ' Outside India, start with + and the country code.';
  }

  // --- Days and times ------------------------------------------------------------------------
  function radio(name, value, inner, disabled) {
    var input = el('input', { type: 'radio', name: name, value: value, 'aria-describedby': name + '-error' });
    input.disabled = Boolean(disabled);
    return el('label', { class: 'opt' + (disabled ? ' is-off' : '') }, [input, inner]);
  }

  function showDays() {
    var box = $('[data-days]', form);
    var columns = free.map(function (d) { return dayOf(d.date).getUTCDay(); })
      .filter(function (d, i, list) { return list.indexOf(d) === i; })
      .sort(function (a, b) { return ((a + 6) % 7) - ((b + 6) % 7); });
    var keep = chosen('date');
    var month = -1;
    box.textContent = '';
    box.className = 'days days-' + columns.length;
    columns.forEach(function (d) {
      box.appendChild(el('span', { class: 'day-name', 'aria-hidden': 'true', text: DAYS[d].slice(0, 3) }));
    });
    free.forEach(function (d, i) {
      var when = dayOf(d.date);
      if (i === 0) for (var n = columns.indexOf(when.getUTCDay()); n > 0; n -= 1) box.appendChild(el('span', { class: 'day-gap' }));
      var full = !d.times.length;
      var newMonth = when.getUTCMonth() !== month;
      if (!full) month = when.getUTCMonth(); // a full day says "None", so the next one names the month
      var option = radio('date', d.date, el('span', {}, [
        el('span', { class: 'sr', text: longDay(d.date) + (full ? ', no free times' : '') }),
        el('b', { 'aria-hidden': 'true', text: String(when.getUTCDate()) }),
        el('small', { 'aria-hidden': 'true', text: full ? 'None' : newMonth ? MONTHS[when.getUTCMonth()].slice(0, 3) : '' }),
      ]), full);
      if (d.date === keep && !full) $('input', option).checked = true;
      box.appendChild(option);
    });
  }

  function showTimes() {
    var box = $('[data-times]', form);
    var date = chosen('date');
    var keep = chosen('time');
    var day = free.filter(function (d) { return d.date === date; })[0];
    box.textContent = '';
    $('[data-time-hint]').hidden = Boolean(day);
    if (!day) return;
    [['Morning', '00:00', '12:00'], ['Afternoon', '12:00', '24:00']].forEach(function (part) {
      var times = day.times.filter(function (t) { return t >= part[1] && t < part[2]; });
      if (!times.length) return;
      box.appendChild(el('p', { class: 'time-part', text: part[0] }));
      box.appendChild(el('div', { class: 'times' }, times.map(function (t) {
        var option = radio('time', t, el('span', { text: clock(t) }));
        if (t === keep) $('input', option).checked = true;
        return option;
      })));
    });
  }

  function load() {
    return fetch('/api/booking/slots', { headers: { Accept: 'application/json' } })
      .then(function (res) { return res.json(); })
      .catch(function () { return {}; })
      .then(function (data) {
        var open = data.ok && data.days.some(function (d) { return d.times.length; });
        $('[data-wait]').hidden = true;
        $('[data-closed]').hidden = open;
        form.hidden = !open;
        if (!open) {
          var list = $('[data-ways]');
          list.textContent = '';
          ways(data.fallback).concat(el('li', {}, [el('a', { href: '/contact/', text: 'Send an enquiry' })]))
            .forEach(function (li) { list.appendChild(li); });
          return;
        }
        // Days already gone need no box; a full day in the middle keeps its place.
        var first = data.days.findIndex(function (d) { return d.times.length; });
        free = data.days.slice(first);
        minutes = data.minutes;
        showDays();
        showTimes();
        refresh();
      });
  }

  // --- Errors ---------------------------------------------------------------------------------
  function mark(name, message) {
    var line = document.getElementById(name + '-error');
    if (!line) return;
    line.textContent = message || '';
    line.hidden = !message;
    all('[name="' + name + '"]', form).forEach(function (input) {
      if (message) input.setAttribute('aria-invalid', 'true');
      else input.removeAttribute('aria-invalid');
    });
  }
  function showErrors(errors) {
    var names = ['type', 'date', 'time', 'name', 'email', 'phone', 'company', 'topic', 'note', 'consent'];
    names.forEach(function (n) { mark(n, errors[n]); });
    var first = names.filter(function (n) { return errors[n]; })[0];
    if (!first) return;
    var target = $('[name="' + first + '"]:not(:disabled)', form) || problem;
    target.focus({ preventScroll: true });
    document.getElementById(first + '-error').scrollIntoView({ block: 'center' });
  }
  /** Quick answers in the page. The server checks everything again. */
  function missing() {
    var v = form.elements;
    var errors = {};
    if (!chosen('type')) errors.type = 'Choose a video call or a phone call.';
    if (!chosen('date')) errors.date = 'Pick a day.';
    if (!chosen('time')) errors.time = chosen('date') ? 'Pick a time.' : 'Pick a day first, then a time.';
    if (v.name.value.trim().length < 2) errors.name = 'Enter your name.';
    var email = v.email.value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || /\.\.|^\.|\.@|@\./.test(email)) errors.email = 'Enter an email address, like name@company.com.';
    var phone = v.phone.value.trim();
    if (!phone && chosen('type') === 'phone') errors.phone = 'We need a number to call you on.';
    else if (phone && phone.replace(/\D/g, '').length < 8) errors.phone = 'Enter the full number.';
    if (!v.consent.checked) errors.consent = 'Please tick this box so we can arrange the call.';
    return errors;
  }

  // --- Confirmation ----------------------------------------------------------------------------
  function stamp(iso) { return new Date(iso).toISOString().replace(/[-:]|\.\d{3}/g, ''); }

  function confirm(b) {
    var date = b.start.slice(0, 10);
    var phone = b.type === 'phone';
    var where = phone ? 'Phone call to ' + b.phone : b.meetLink || 'Google Meet';
    var about = (phone ? 'Arysec will call you on ' + b.phone + '.' : b.meetLink ? 'Join: ' + b.meetLink : 'Arysec will send the video link by email.') +
      ' To change or cancel, call ' + PHONE + '.';

    $('[data-when-day]').textContent = longDay(date);
    $('[data-when-time]').textContent = clock(b.start.slice(11, 16));
    $('[data-when-note]').textContent = 'India time. ' + b.minutes + '-minute ' + (phone ? 'phone' : 'video') + ' call.';
    $('[data-sent-to]').textContent = b.email;
    $('[data-prep]').textContent = phone
      ? 'Keep your phone close. The call may come from a number you do not know.'
      : 'Open the link a few minutes early to check your sound.';

    var join = $('[data-join]');
    join.textContent = '';
    if (phone) {
      join.appendChild(el('p', { text: 'We will call you on' }));
      join.appendChild(el('p', { class: 'booked-key', text: b.phone }));
    } else if (b.meetLink) {
      join.appendChild(el('p', { text: 'Open this Google Meet link at the time of the call.' }));
      join.appendChild(el('p', { class: 'booked-key' }, [el('a', { href: b.meetLink, target: '_blank', rel: 'noopener', text: b.meetLink.replace('https://', '') })]));
    } else {
      join.appendChild(el('p', { text: 'Your video link is not ready yet. We will email it to you before the call. If it has not arrived an hour before, call ' + PHONE + '.' }));
    }

    var google = 'https://calendar.google.com/calendar/r/eventedit?' + new URLSearchParams({
      action: 'TEMPLATE',
      text: 'Consultation with Arysec',
      dates: stamp(b.start) + '/' + stamp(b.end),
      stz: 'Asia/Kolkata',
      etz: 'Asia/Kolkata',
      details: about,
      location: where,
    });
    var safe = function (s) { return s.replace(/[\\;,]/g, '\\$&'); };
    var ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Arysec//Booking//EN', 'BEGIN:VEVENT', 'UID:' + stamp(b.start) + '-booking@arysec.in',
      'DTSTAMP:' + stamp(new Date().toISOString()), 'DTSTART:' + stamp(b.start), 'DTEND:' + stamp(b.end), 'SUMMARY:Consultation with Arysec',
      'LOCATION:' + safe(where), 'DESCRIPTION:' + safe(about), 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
    var file = URL.createObjectURL(new Blob([ics], { type: 'text/calendar;charset=utf-8' }));
    var add = $('[data-add]');
    add.textContent = '';
    add.appendChild(el('a', { class: 'btn btn-ink', 'data-google': '', href: google, target: '_blank', rel: 'noopener', text: 'Add to Google Calendar' }));
    add.appendChild(el('a', { class: 'link', 'data-ics': '', href: file, download: 'arysec-consultation.ics', text: 'Download for Outlook or Apple' }));

    page.hidden = true;
    $('[data-instead]').hidden = true;
    booked.hidden = false;
    document.title = 'Your call is booked | Arysec';
    window.scrollTo(0, 0);
    document.getElementById('booked-h').focus({ preventScroll: true });
  }

  // --- Sending ------------------------------------------------------------------------------------
  function newId() {
    if (!window.crypto) return null;
    if (crypto.randomUUID) return crypto.randomUUID();
    var hex = Array.prototype.map.call(crypto.getRandomValues(new Uint8Array(16)), function (n) { return (n + 256).toString(16).slice(1); }).join('');
    return hex.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, '$1-$2-$3-$4-$5');
  }
  function busy(on) {
    sending = on;
    $('[data-sending]').textContent = on ? 'Booking your call. This can take a few seconds.' : '';
    button.setAttribute('aria-disabled', String(on));
    $('[data-send]').textContent = on ? 'Booking your call' : 'Book this call';
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (sending) return;
    tell('');
    var errors = missing();
    showErrors(errors);
    if (Object.keys(errors).length) return;

    // The same id goes with a repeat of the same details, so a retry can never book twice.
    requestId = requestId || newId();
    var body = { formLoadedAt: openedAt, requestId: requestId, consent: 'yes', type: chosen('type'), date: chosen('date'), time: chosen('time') };
    ['name', 'email', 'phone', 'company', 'topic', 'note', 'website'].forEach(function (n) { body[n] = form.elements[n].value; });

    busy(true);
    var stop = window.AbortController ? new AbortController() : null;
    var timer = setTimeout(function () { if (stop) stop.abort(); }, 70000);
    fetch('/api/booking', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(body),
      signal: stop ? stop.signal : undefined,
    })
      .then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (data) { return { status: res.status, data: data }; });
      })
      .catch(function () { return { status: 0, data: {} }; })
      .then(function (answer) {
        clearTimeout(timer);
        busy(false);
        var data = answer.data;
        if (answer.status === 200 && data.ok === true && data.booking && data.booking.start) return confirm(data.booking);
        var us = { phone: PHONE, email: MAIL };
        var slot = body.date + body.time;
        var mayBeTheirs = unsure === slot;
        if (answer.status === 409 && data.taken) {
          var taken = mayBeTheirs
            ? 'That time is no longer free. It may be your own booking from a moment ago. Check your email for our invitation, or call ' + PHONE + ', before you pick another time.'
            : data.error;
          requestId = null;
          return load().then(function () {
            all('[name="time"]', form).forEach(function (i) { i.checked = false; });
            refresh();
            if (!form.hidden) return showErrors(chosen('date') ? { time: taken } : { date: taken });
            // Nothing else to offer. Keep the page where it is and say what happened.
            form.hidden = false;
            $('[data-closed]').hidden = true;
            tell(taken, us);
            problem.focus({ preventScroll: true });
            problem.scrollIntoView({ block: 'center' });
          });
        }
        if (answer.status === 400 && data.errors) {
          showErrors(data.errors);
          return tell(data.error);
        }
        form.elements.website.value = ''; // in case a form filler put something in the hidden field
        if (answer.status === 429 && !data.error) data.error = 'There have been too many tries from your network, so this one was not sent and booked nothing. Please wait 15 minutes, or contact us directly.';
        if (data.error && mayBeTheirs) return tell('We still cannot tell if your call was booked. Check your email for our invitation, or contact us, before you try again.', data.fallback || us);
        if (data.unsure || !data.error) unsure = slot;
        if (data.error) return tell(data.error, data.fallback || us);
        // No readable answer: it may or may not have worked, so say exactly that.
        tell('We did not get an answer, so we do not know if your call was booked. Check your connection and press the button again. It cannot book the same call twice.', us);
      });
  });

  form.addEventListener('input', function (e) {
    requestId = null;
    mark(e.target.name, '');
    if (e.target.name === 'date') showTimes();
    if (e.target.name === 'type') mark('phone', '');
    refresh();
  });

  refresh();
  load();
})();
