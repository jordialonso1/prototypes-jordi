/* Product view for the CNA "change customisations" flow.
   Renders the product's real customisation sections from catalog.js. Sections whose
   previous choice is no longer available come in with nothing selected; the user has
   to pick again before confirming. */
(function () {
  var C = window.CATALOG;
  var q = new URLSearchParams(window.location.search);
  var P = C && C.products[q.get('id')];
  /* Products that are not in the cart's catalog (e.g. replacement options from the store catalog)
     are looked up in the full store catalog; they have no customisation sections. */
  if (!P && window.STORE_CATALOG) {
    window.STORE_CATALOG.sections.some(function (s) {
      return s.products.some(function (p) { if (p.id === q.get('id')) { P = p; return true; } });
    });
  }
  if (!P) return;
  if (q.get('cta')) document.getElementById('pv-confirm').textContent = q.get('cta');

  var sel = {};
  try { sel = JSON.parse(q.get('sel') || '{}') || {}; } catch (e) { sel = {}; }
  var chosen = {};
  var sections = P.customizations || [];
  sections.forEach(function (s) { chosen[s.title] = (sel[s.title] || []).slice(); });
  var submitted = false;
  /* CNA Iteration 1: titles of the sections whose choice is no longer available. The view opens on the first
     one and moves on to the next empty one after each pick. */
  var miss = [];
  try { miss = JSON.parse(q.get('miss') || '[]') || []; } catch (e) { miss = []; }
  /* Iteration 1 flow: "Next" walks through the unavailable sections in order and only moves on when the current one is
     filled (critical tag otherwise); on the last one, once filled, the button becomes "Confirm changes". */
  var missOrder = sections.filter(function (x) { return miss.indexOf(x.title) >= 0; });
  var autoTimer = null;
  var cur = missOrder.length ? missOrder[0].title : null;
  function curSection() { return sections.filter(function (x) { return x.title === cur; })[0]; }
  function isFilled(x) { return chosen[x.title].length >= Math.max(x.min, 1); }

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function money(n) { return n.toFixed(2).replace('.', ',') + ' €'; }
  function hint(s) {
    var req = s.min >= 1;
    if (req && s.max === 1) return 'Choose 1 item';
    if (req) return s.min === s.max ? 'Choose ' + s.min + ' items' : 'Choose at least ' + s.min + (s.min === 1 ? ' item' : ' items');
    if (s.max === 1) return 'Choose only 1 item';
    if (s.max >= 99) return 'Choose as many as you like';
    return 'Choose a maximum of ' + s.max + ' items';
  }
  var CHECK = '<svg viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="M2.5 6.5l2.2 2.2L9.5 3.8" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var WARN = '<svg viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="M6 1.6l4.6 8H1.4l4.6-8z" stroke="currentColor" stroke-width="1" stroke-linejoin="round"/><path d="M6 4.7v2.4M6 8.4v.1" stroke="currentColor" stroke-width="1.1" stroke-linecap="round"/></svg>';

  document.getElementById('pv-photo').src = P.image;
  document.getElementById('pv-name').textContent = P.name;
  document.getElementById('pv-nav-title').textContent = P.name;
  document.getElementById('pv-price').textContent = money(P.price);
  document.getElementById('pv-desc').textContent = P.description;

  var host = document.getElementById('pv-sections');
  host.innerHTML = sections.map(function (s, i) {
    var radio = s.max === 1;
    return '<section class="cz" data-i="' + i + '"><header class="pintxo-section-header"><div class="pintxo-section-header__text">' +
      '<h2 class="pintxo-section-header__title">' + esc(s.title) + '</h2><p class="pintxo-section-header__description">' + hint(s) + '</p></div>' +
      (s.min >= 1 ? '<div class="pintxo-section-header__trailing"><span class="cz__badge pintxo-tag pintxo-typography-caption-emphasis" data-style="neutral" data-variant="primary">Required</span></div>' : '') + '</header>' +
      s.options.map(function (o, j) {
        var kind = radio ? 'pintxo-radio-button' : 'pintxo-checkbox';
        return '<label class="cz__opt ' + kind + '" data-align="right" data-j="' + j + '">' +
          '<input class="' + kind + '__input" type="' + (radio ? 'radio' : 'checkbox') + '" name="s' + i + '">' +
          '<span class="' + kind + '__label"><span class="cz__text"><span class="cz__name">' + esc(o.name) + '</span>' +
          (o.price > 0 ? '<span class="cz__price">+' + money(o.price) + '</span>' : '') + '</span></span></label>';
      }).join('') + '</section>';
  }).join('');

  function unmet() {
    return sections.filter(function (s) { return s.min >= 1 && chosen[s.title].length < s.min; });
  }
  /* CNA Iteration 1: Pintxo progress indicator at the top of the footer (inside its padding), completed unavailable sections out of the total. */
  var bar = null, tag = null;
  if (miss.length) {
    bar = document.createElement('progress');
    bar.className = 'pintxo-progress-indicator';
    bar.max = 100; bar.value = 0;
    bar.dataset.size = 'm'; bar.dataset.style = 'positive';
    bar.setAttribute('aria-label', 'Customizations completed');
    var foot = document.querySelector('.pv-footer');
    foot.classList.add('pv-footer--progress');
    var row = document.createElement('div');
    row.className = 'pv-progress';
    tag = document.createElement('span');
    tag.className = 'pintxo-tag pintxo-typography-caption-emphasis';
    tag.dataset.style = 'neutral'; tag.dataset.variant = 'primary';
    row.appendChild(bar); row.appendChild(tag);
    foot.insertBefore(row, foot.firstChild);
  }
  function pending() { return sections.filter(function (s) { return miss.indexOf(s.title) >= 0 && chosen[s.title].length < Math.max(s.min, 1); }); }
  /* Slower, eased scroll for the first move (the browser's own smooth scroll can't be slowed down). */
  function glideTo(target, ms) {
    var from = scroller.scrollTop, start = null;
    function step(t) {
      if (start === null) start = t;
      var p = Math.min((t - start) / ms, 1), e = p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      scroller.scrollTop = from + (target - from) * e;
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  function scrollToSection(s) {
    var el = host.querySelector('.cz[data-i="' + sections.indexOf(s) + '"]');
    scroller.scrollTo({ top: scroller.scrollTop + el.getBoundingClientRect().top - scroller.getBoundingClientRect().top - 130, behavior: 'smooth' });
  }
  function sync() {
    host.querySelectorAll('.cz').forEach(function (el) {
      var s = sections[+el.dataset.i];
      var set = chosen[s.title];
      var full = s.max > 1 && s.max < 99 && set.length >= s.max;
      var error = s.min >= 1 && set.length < s.min && submitted && (!miss.length || s.title === cur);
      el.querySelectorAll('.cz__opt').forEach(function (lab) {
        var name = s.options[+lab.dataset.j].name;
        var on = set.indexOf(name) >= 0;
        var input = lab.querySelector('input');
        var off = full && !on;
        input.checked = on;
        input.disabled = off;
        input.dataset.checked = on;
        input.dataset.state = on ? 'checked' : 'unchecked';
        input.dataset.disabled = off;
        input.dataset.error = error && !on;
        lab.classList.toggle('is-disabled', off);
        lab.querySelector('[class$="__label"]').dataset.disabled = off;
      });
      var badge = el.querySelector('.cz__badge');
      if (badge) {
        var ok = set.length >= s.min;
        var state = ok ? 'ok' : (submitted && (!miss.length || s.title === cur) ? 'error' : 'idle');
        badge.dataset.style = state === 'ok' ? 'positive' : state === 'error' ? 'critical' : 'neutral';
        badge.innerHTML = (state === 'ok' ? CHECK : state === 'error' ? WARN : '') + 'Required';
        el.querySelector('.pintxo-section-header').dataset.state = state === 'error' ? 'error' : '';
      }
    });
    if (bar) bar.value = Math.round((miss.length - pending().length) / miss.length * 100);
    if (miss.length) {
      var cs = curSection(), lastOne = missOrder[missOrder.length - 1] === cs;
      document.getElementById('pv-confirm').textContent = missOrder.length === 1 || (lastOne && isFilled(cs)) ? 'Confirm changes' : 'Next';
    }
    if (tag) { /* "X selections missing" (neutral); when nothing is missing, "All good" (positive) with a tick */
      var left = pending().length;
      tag.dataset.style = left ? 'neutral' : 'positive';
      tag.innerHTML = left ? left + (left === 1 ? ' selection' : ' selections') + ' missing' : CHECK + 'All good';
    }
  }

  host.addEventListener('change', function (e) {
    var lab = e.target.closest('.cz__opt');
    if (!lab) return;
    var el = lab.closest('.cz');
    var s = sections[+el.dataset.i];
    var name = s.options[+lab.dataset.j].name;
    var set = chosen[s.title];
    if (s.max === 1) {
      chosen[s.title] = [name];
    } else {
      var at = set.indexOf(name);
      if (at >= 0) set.splice(at, 1); else if (set.length < s.max) set.push(name);
    }
    if (miss.indexOf(s.title) >= 0) { cur = s.title; submitted = false; }
    sync();
    /* CNA Iteration 1: once an unavailable section is filled, glide on to the next empty one. */
    clearTimeout(autoTimer);
    if (miss.indexOf(s.title) >= 0 && isFilled(s)) {
      var from = missOrder.indexOf(s);
      var nx = missOrder.slice(from + 1).concat(missOrder.slice(0, from)).filter(function (x) { return !isFilled(x); })[0];
      if (nx) autoTimer = setTimeout(function () { cur = nx.title; submitted = false; scrollToSection(nx); sync(); }, 450);
    }
  });

  var scroller = document.getElementById('pv-scroll');
  var nav = document.getElementById('pv-nav');
  var closeBtn = document.getElementById('pv-close');
  function onScroll() {
    var scrolled = scroller.scrollTop > 330;
    nav.classList.toggle('is-scrolled', scrolled);
    /* Floating (white, bordered) over the photo; neutral once the nav bar is solid. */
    if (miss.length) closeBtn.classList.toggle('is-neutral', scrolled); /* CNA Iteration 1 only */
  }
  scroller.addEventListener('scroll', onScroll, { passive: true });

  function send(msg) { window.parent.postMessage(msg, window.location.origin); }
  document.getElementById('pv-close').addEventListener('click', function () { send({ type: 'pv-close' }); });
  document.getElementById('pv-confirm').addEventListener('click', function () {
    if (miss.length) {
      clearTimeout(autoTimer);
      var cs = curSection(), at = missOrder.indexOf(cs);
      if (!isFilled(cs)) { submitted = true; sync(); scrollToSection(cs); return; } /* critical tag, and back to that section */
      if (at < missOrder.length - 1) { /* "Next": on to the following unavailable section */
        cur = missOrder[at + 1].title; submitted = false;
        scrollToSection(missOrder[at + 1]); sync();
        return;
      }
    }
    var missing = unmet();
    if (missing.length) {
      if (miss.length) cur = missing[0].title;
      submitted = true;
      sync();
      var first = host.querySelector('.cz[data-i="' + sections.indexOf(missing[0]) + '"]');
      scroller.scrollTo({ top: scroller.scrollTop + first.getBoundingClientRect().top - scroller.getBoundingClientRect().top - 130, behavior: 'smooth' });
      return;
    }
    send({ type: 'pv-confirm', id: P.id, sel: chosen });
  });

  var scroller0 = pending()[0];
  sync();
  onScroll();
  /* Once the user has landed in the view, glide to the first unavailable section. */
  if (scroller0) setTimeout(function () {
    var el = host.querySelector('.cz[data-i="' + sections.indexOf(scroller0) + '"]');
    glideTo(scroller.scrollTop + el.getBoundingClientRect().top - scroller.getBoundingClientRect().top - 130, 300);
  }, 450);
})();
