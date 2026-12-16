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

  /* Options that were chosen before and are no longer available (?gone={section title: option name}): listed first, disabled. */
  var gone = {};
  try { gone = JSON.parse(q.get('gone') || '{}') || {}; } catch (e) { gone = {}; }
  /* ?optional=1: the unavailable customizations are optional. Nothing is required, so no critical state, no Next walk and no
     banner: the section just comes open with the unavailable choice disabled, and Confirm is always possible. */
  var optional = q.get('optional') === '1';
  /* ?live=1 (Currently live): same design, but the button always reads "Confirm changes" and nothing scrolls by itself. */
  var live = q.get('live') === '1';
  function isMiss(s) { return miss.indexOf(s.title) >= 0; }
  function need(s) { return isMiss(s) && !optional ? Math.max(s.min, 1) : s.min; }
  /* A section is an expander: complete ones come collapsed, the ones still to solve come open. */
  var open = sections.map(function (s) { return (optional && isMiss(s)) || ((s.min >= 1 || isMiss(s)) && chosen[s.title].length < need(s)); });
  var host = document.getElementById('pv-sections');
  host.innerHTML = sections.map(function (s, i) {
    var radio = s.max === 1;
    var opts = s.options.map(function (o, j) { return { o: o, j: j }; });
    var g = gone[s.title];
    if (g) opts.unshift({ o: { name: g, price: 0 }, j: -1 });
    return '<section class="cz" data-i="' + i + '"><button type="button" class="cz__head" aria-expanded="false">' +
      '<span class="cz__headtext"><span class="cz__title">' + esc(s.title) + '</span><span class="cz__meta">' +
      '<span class="cz__badge pintxo-tag pintxo-typography-caption-emphasis" data-style="neutral" data-variant="primary" hidden></span>' +
      '<span class="cz__hint">' + hint(s) + '</span></span></span>' +
      '<span class="cz__chev"><img src="assets/icons/chevron-down-24.svg" width="24" height="24" alt="" /></span></button>' +
      '<div class="cz__body"><div class="cz__inner">' +
      opts.map(function (x) {
        var o = x.o, kind = radio ? 'pintxo-radio-button' : 'pintxo-checkbox', isGone = x.j < 0;
        return '<label class="cz__opt ' + kind + (isGone ? ' is-gone' : '') + '" data-align="right" data-j="' + x.j + '">' +
          '<input class="' + kind + '__input" type="' + (radio ? 'radio' : 'checkbox') + '" name="s' + i + '"' + (isGone ? ' disabled' : '') + '>' +
          '<span class="' + kind + '__label"><span class="cz__text"><span class="cz__name">' + esc(o.name) + '</span>' +
          (isGone ? '<span class="cz__gone">Not available</span>' : o.price > 0 ? '<span class="cz__price">+' + money(o.price) + '</span>' : '') + '</span></span></label>';
      }).join('') + '</div></div></section>';
  }).join('');

  function unmet() {
    return sections.filter(function (s) { return s.min >= 1 && chosen[s.title].length < s.min; });
  }
  /* CNA iterations: Pintxo sticky banner on top of the footer, "Required customisations: N" (N = still to fix). */
  var bannerN = null, bannerEl = null, qty = Math.max(parseInt(q.get('qty'), 10) || 1, 1);
  if (miss.length) {
    var foot = document.querySelector('.pv-footer');
    foot.classList.add('pv-footer--banner');
    if (!optional) {
      var banner = document.createElement('div');
      banner.className = 'pintxo-sticky-banner';
      banner.innerHTML = '<p class="pintxo-sticky-banner__text">Required ' + (live ? 'selections' : 'customisations') + ': <b></b></p>';
      bannerN = banner.querySelector('b'); bannerEl = banner;
      foot.insertBefore(banner, foot.firstChild);
    }
    /* Counter on the left of the button (Figma 2783:104302): quantity of this product, minimum 1. */
    var row = document.createElement('div');
    row.className = 'pv-footer__row';
    row.innerHTML = '<div class="pintxo-counter pintxo-counter--l"><button type="button" class="pintxo-counter__button" aria-label="Remove one"><img src="assets/icons/minus-24.svg" alt="" /></button><span class="pintxo-counter__label">1</span><button type="button" class="pintxo-counter__button" aria-label="Add one more"><img src="assets/icons/plus-24.svg" alt="" /></button></div>';
    var conf = document.getElementById('pv-confirm');
    row.appendChild(conf);
    foot.appendChild(row);
    var cBtns = row.querySelectorAll('.pintxo-counter__button'), cLabel = row.querySelector('.pintxo-counter__label');
    function paintQty() { cLabel.textContent = qty; cBtns[0].disabled = qty <= 1; }
    cBtns[0].addEventListener('click', function () { if (qty > 1) { qty--; paintQty(); } });
    cBtns[1].addEventListener('click', function () { qty++; paintQty(); });
    paintQty();
  }
  function pending() { return sections.filter(function (s) { return miss.indexOf(s.title) >= 0 && chosen[s.title].length < Math.max(s.min, 1); }); }
  /* Slower, eased scroll for the first move (the browser's own smooth scroll can't be slowed down). */
  /* ease-in-out-accent: cubic-bezier(.6, 0, .4, 1), 480ms, for every scroll to a target. */
  function bez(t) {
    var x1 = .6, y1 = 0, x2 = .4, y2 = 1, u = t;
    for (var i = 0; i < 8; i++) {
      var cx = 3 * x1 * u * (1 - u) * (1 - u) + 3 * x2 * u * u * (1 - u) + u * u * u - t;
      var dx = 3 * x1 * (1 - u) * (1 - u) - 6 * x1 * u * (1 - u) + 6 * x2 * u * (1 - u) - 3 * x2 * u * u + 3 * u * u;
      if (Math.abs(dx) < 1e-6) break;
      u -= cx / dx;
    }
    return 3 * y1 * u * (1 - u) * (1 - u) + 3 * y2 * u * u * (1 - u) + u * u * u;
  }
  function glideTo(target, ms) {
    var from = scroller.scrollTop, start = null;
    ms = ms || 480;
    function step(t) {
      if (start === null) start = t;
      var p = Math.min((t - start) / ms, 1);
      scroller.scrollTop = from + (target - from) * bez(p);
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  function scrollToSection(s) {
    var el = host.querySelector('.cz[data-i="' + sections.indexOf(s) + '"]');
    glideTo(scroller.scrollTop + el.getBoundingClientRect().top - scroller.getBoundingClientRect().top - 130);
  }
  function sync() {
    host.querySelectorAll('.cz').forEach(function (el) {
      var s = sections[+el.dataset.i];
      var i = +el.dataset.i;
      var set = chosen[s.title];
      var full = s.max > 1 && s.max < 99 && set.length >= s.max;
      var ok = set.length >= need(s);
      var bad = !ok && (isMiss(s) || submitted); /* unavailable choice, or a failed Next / Confirm: every missing required section goes critical */
      el.querySelectorAll('.cz__opt').forEach(function (lab) {
        var input = lab.querySelector('input');
        if (+lab.dataset.j < 0) { /* the choice that is no longer available */
          input.checked = false; input.dataset.checked = 'false'; input.dataset.state = 'unchecked'; input.dataset.disabled = 'true'; input.dataset.error = 'false';
          lab.querySelector('[class$="__label"]').dataset.disabled = 'true';
          return;
        }
        var name = s.options[+lab.dataset.j].name;
        var on = set.indexOf(name) >= 0;
        var off = full && !on;
        input.checked = on;
        input.disabled = off;
        input.dataset.checked = on;
        input.dataset.state = on ? 'checked' : 'unchecked';
        input.dataset.disabled = off;
        input.dataset.error = !ok && submitted && !on;
        lab.classList.toggle('is-disabled', off);
        lab.querySelector('[class$="__label"]').dataset.disabled = off;
      });
      var badge = el.querySelector('.cz__badge');
      var showTag = s.min >= 1 || (isMiss(s) && !optional) || set.length > 0;
      badge.hidden = !showTag;
      if (showTag) {
        var state = ok ? 'ok' : (bad ? 'error' : 'idle');
        badge.dataset.style = state === 'ok' ? 'positive' : state === 'error' ? 'critical' : 'neutral';
        badge.innerHTML = state === 'ok' ? 'Complete' : (state === 'error' ? WARN : '') + 'Required';
      }
      el.dataset.critical = bad;
      el.classList.toggle('is-open', open[i]);
      el.querySelector('.cz__head').setAttribute('aria-expanded', open[i]);
      el.querySelector('.cz__body').inert = !open[i];
    });
    if (bannerN) { /* at zero the banner eases down out of the footer; it comes back if something is cleared again */
      var left = pending().length;
      if (left) bannerN.textContent = left;
      bannerEl.classList.toggle('is-dismissed', !left);
    }
    if (miss.length && optional) {
      document.getElementById('pv-confirm').textContent = 'Confirm';
    } else if (miss.length) {
      var cs = curSection(), lastOne = missOrder[missOrder.length - 1] === cs;
      document.getElementById('pv-confirm').textContent = live ? 'Confirm changes' : (missOrder.length === 1 || (lastOne && isFilled(cs))) ? 'Confirm' : 'Next';
    }
  }

  host.addEventListener('click', function (e) {
    var head = e.target.closest('.cz__head');
    if (!head) return;
    var i = +head.closest('.cz').dataset.i;
    open[i] = !open[i]; sync();
  });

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
    if (miss.indexOf(s.title) >= 0) { cur = s.title; }
    sync();
    /* CNA Iteration 1: once an unavailable section is filled, glide on to the next empty one. */
    clearTimeout(autoTimer);
    var si = sections.indexOf(s);
    if (!optional && s.max === 1 && (s.min >= 1 || isMiss(s)) && chosen[s.title].length >= need(s)) { /* a single choice that completes the section: it folds away */
      autoTimer = setTimeout(function () { open[si] = false; sync(); }, 450);
    }
    if (!optional && miss.indexOf(s.title) >= 0 && isFilled(s)) {
      var from = missOrder.indexOf(s);
      var nx = missOrder.slice(from + 1).concat(missOrder.slice(0, from)).filter(function (x) { return !isFilled(x); })[0];
      if (nx) { cur = nx.title; if (!live) setTimeout(function () { scrollToSection(nx); }, 800); }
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
    if (miss.length && !optional && !live) {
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
      if (!live) glideTo(scroller.scrollTop + first.getBoundingClientRect().top - scroller.getBoundingClientRect().top - 130);
      return;
    }
    send({ type: 'pv-confirm', id: P.id, sel: chosen, qty: qty });
  });

  var scroller0 = pending()[0];
  sync();
  onScroll();
  /* Once the user has landed in the view, glide to the first unavailable section. */
  if (scroller0 && !live) setTimeout(function () {
    var el = host.querySelector('.cz[data-i="' + sections.indexOf(scroller0) + '"]');
    glideTo(scroller.scrollTop + el.getBoundingClientRect().top - scroller.getBoundingClientRect().top - 130);
  }, 450);
})();
