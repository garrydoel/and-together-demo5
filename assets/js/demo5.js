/* &together Demo 5 — Horizontal carousels, click-to-play videos, topic filters & accessible PDF viewer */
(function () {
  'use strict';

  /* ---------- 1. Horizontal scroll-snap carousels (Home YouTube & Insights strips) ---------- */
  Array.prototype.forEach.call(document.querySelectorAll('[data-d5-hcar]'), function (car) {
    var track = car.querySelector('.d5-hcar-track');
    var items = Array.prototype.slice.call(car.querySelectorAll('.d5-hcar-item'));
    var prev = car.querySelector('[data-d5-prev]');
    var next = car.querySelector('[data-d5-next]');
    var meta = car.querySelector('[data-d5-meta]');
    if (!track || !items.length) return;

    function stepSize() {
      var gap = parseFloat(getComputedStyle(track).columnGap || getComputedStyle(track).gap) || 20;
      return items[0].getBoundingClientRect().width + gap;
    }

    function updateState() {
      var maxScroll = Math.max(0, track.scrollWidth - track.clientWidth - 2);
      if (prev) prev.disabled = track.scrollLeft <= 2;
      if (next) next.disabled = track.scrollLeft >= maxScroll;
      if (meta) {
        var step = stepSize();
        var perView = Math.max(1, Math.round((track.clientWidth + 20) / step));
        var first = Math.min(items.length, Math.round(track.scrollLeft / step) + 1);
        var last = Math.min(items.length, first + perView - 1);
        meta.textContent = first + '–' + last + ' of ' + items.length;
      }
    }

    function scrollByOne(dir) {
      var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      track.scrollBy({ left: dir * stepSize(), behavior: reduce ? 'auto' : 'smooth' });
    }

    if (prev) prev.addEventListener('click', function () { scrollByOne(-1); });
    if (next) next.addEventListener('click', function () { scrollByOne(1); });
    car.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { scrollByOne(-1); }
      if (e.key === 'ArrowRight') { scrollByOne(1); }
    });
    track.addEventListener('scroll', updateState, { passive: true });
    window.addEventListener('resize', updateState);
    updateState();
  });

  /* ---------- 2. Click-to-play self-hosted videos (Our Story & Our Approach) ---------- */
  Array.prototype.forEach.call(document.querySelectorAll('[data-d5-vidcard]'), function (card) {
    var trigger = card.querySelector('.d5-vidcard-trigger');
    var video = card.querySelector('video');
    if (!trigger || !video) return;
    video.controls = false;

    trigger.addEventListener('click', function () {
      card.classList.add('is-playing');
      video.controls = true;
      var playPromise = video.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(function () {});
      }
      video.focus();
    });
  });

  /* ---------- 3. Insights written guides topic filters ---------- */
  var filterGroup = document.querySelector('[data-d5-filters]');
  if (filterGroup) {
    var btns = Array.prototype.slice.call(filterGroup.querySelectorAll('[data-d5-filter]'));
    var cards = Array.prototype.slice.call(document.querySelectorAll('[data-d5-topics]'));
    var live = document.getElementById('d5-filter-live');

    function applyFilter(topic) {
      var shown = 0;
      cards.forEach(function (card) {
        var topics = (card.getAttribute('data-d5-topics') || '').split(/\s+/);
        var match = topic === 'all' || topics.indexOf(topic) !== -1;
        card.hidden = !match;
        if (match) shown++;
      });
      btns.forEach(function (b) {
        b.setAttribute('aria-pressed', b.getAttribute('data-d5-filter') === topic ? 'true' : 'false');
      });
      if (live) {
        live.textContent = 'Showing ' + shown + ' ' + (shown === 1 ? 'guide' : 'guides');
      }
    }

    btns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        applyFilter(btn.getAttribute('data-d5-filter') || 'all');
      });
    });
  }

  /* ---------- 4. Accessible PDF Pop-up Viewer Modal ---------- */
  var pdfTriggers = Array.prototype.slice.call(document.querySelectorAll('[data-d5-pdf]'));
  if (pdfTriggers.length) {
    var modal = null;
    var lastFocus = null;

    function getFocusable(root) {
      return Array.prototype.slice.call(
        root.querySelectorAll('a[href], button:not([disabled]), iframe, [tabindex]:not([tabindex="-1"])')
      );
    }

    function ensureModal() {
      if (modal) return modal;
      modal = document.createElement('div');
      modal.className = 'd5-pdf-modal';
      modal.hidden = true;
      modal.setAttribute('role', 'dialog');
      modal.setAttribute('aria-modal', 'true');
      modal.setAttribute('aria-labelledby', 'd5-pdf-modal-title');
      modal.innerHTML =
        '<div class="d5-pdf-dialog">' +
          '<div class="d5-pdf-bar">' +
            '<h2 class="d5-pdf-title" id="d5-pdf-modal-title"></h2>' +
            '<div class="d5-pdf-bar-acts">' +
              '<a class="d5-pdf-dl" href="#" download>Download PDF ↓</a>' +
              '<button type="button" class="d5-pdf-close" aria-label="Close document viewer">×</button>' +
            '</div>' +
          '</div>' +
          '<div class="d5-pdf-frame-wrap"></div>' +
        '</div>';
      document.body.appendChild(modal);

      modal.addEventListener('click', function (e) {
        if (e.target === modal) closeModal();
      });
      modal.querySelector('.d5-pdf-close').addEventListener('click', closeModal);
      document.addEventListener('keydown', function (e) {
        if (!modal || modal.hidden) return;
        if (e.key === 'Escape') {
          e.preventDefault();
          closeModal();
          return;
        }
        if (e.key === 'Tab') {
          var focusables = getFocusable(modal);
          if (!focusables.length) return;
          var first = focusables[0];
          var last = focusables[focusables.length - 1];
          if (e.shiftKey && document.activeElement === first) {
            e.preventDefault();
            last.focus();
          } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }
      });
      return modal;
    }

    function openPdf(el) {
      var m = ensureModal();
      var url = el.getAttribute('data-d5-pdf');
      var title = el.getAttribute('data-d5-pdf-title') || 'Guide';
      var filename = url.split('/').pop() || 'guide.pdf';
      m.querySelector('#d5-pdf-modal-title').textContent = title;
      var dl = m.querySelector('.d5-pdf-dl');
      dl.href = url;
      dl.setAttribute('download', filename);

      var wrap = m.querySelector('.d5-pdf-frame-wrap');
      wrap.innerHTML = '';
      var frame = document.createElement('iframe');
      frame.className = 'd5-pdf-frame';
      frame.src = url + '#view=FitH';
      frame.title = title + ' (PDF document)';
      wrap.appendChild(frame);

      lastFocus = el;
      m.hidden = false;
      document.documentElement.style.overflow = 'hidden';
      m.querySelector('.d5-pdf-close').focus();
    }

    function closeModal() {
      if (!modal) return;
      var wrap = modal.querySelector('.d5-pdf-frame-wrap');
      if (wrap) wrap.innerHTML = '';
      modal.hidden = true;
      document.documentElement.style.overflow = '';
      if (lastFocus) lastFocus.focus({ preventScroll: true });
    }

    pdfTriggers.forEach(function (el) {
      el.addEventListener('click', function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button === 1) return;
        e.preventDefault();
        openPdf(el);
      });
    });
  }
})();
