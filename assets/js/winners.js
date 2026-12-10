// Past winners + Winners of 2026: year picker, tabs, winner modal (profile, share), region filter sheet, deep links.
// Load at the end of <body>, after the design harness. Page states: ?event=tab | winner-modal | winner-share |
// winner-profile | region-drawer. Deep link: ?tab=<tab id>&award=<card or award id>, e.g. ?tab=batting&award=batting-batter-leather-5011.
//
// One id scheme (fixes the 2025 TAB_BATTING vs TAB_Batting bug): tab ids are lower-case slugs
// (popularity, batting, bowling, fielding, all-rounder, other); every award group id starts with its tab id,
// and every winner card id is "<award group id>-<awardee id>". The share link carries both.
(function () {
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  var params = new URLSearchParams(window.location.search);
  var design = window.DESIGN || {theme: 'dark', platform: 'web', inApp: false};

  // Keep theme and platform when JS changes page.
  function go(href) {
    var url = new URL(href, window.location.href);
    if (design.theme !== 'dark') url.searchParams.set('theme', design.theme);
    if (design.platform !== 'web') url.searchParams.set('platform', design.platform);
    window.location.href = url.pathname.split('/').pop() + url.search;
  }

  // ---------- Year picker (past winners) ----------
  $$('[data-year]').forEach(function (chip) {
    chip.addEventListener('click', function () {
      if (chip.disabled) return;
      var year = chip.getAttribute('data-year');
      $$('[data-year]').forEach(function (c) {
        var on = c === chip;
        c.classList.toggle('is-selected', on);
        c.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      $$('.year-panel').forEach(function (p) { p.hidden = p.id !== 'year-' + year; });
    });
  });

  // ---------- Tabs ----------
  var tabBar = $('.tabs');
  function showTab(id, keepScroll) {
    var tab = $('.tab[data-tab="' + id + '"]');
    if (!tab) return false;
    $$('.tab').forEach(function (t) {
      var on = t === tab;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
    });
    $$('.winners[role="tabpanel"]').forEach(function (p) { p.hidden = p.id !== 'panel-' + id; });
    tabBar.scrollLeft = tab.offsetLeft - (tabBar.clientWidth - tab.offsetWidth) / 2;
    var info = $('[data-criteria]');
    if (info) info.setAttribute('href', 'selection-criteria.html#' + id);
    if (!keepScroll && window.scrollY > tabBar.offsetTop) window.scrollTo(0, 0);
    return true;
  }
  if (tabBar) {
    $$('.tab').forEach(function (t) { t.addEventListener('click', function () { showTab(t.getAttribute('data-tab')); }); });
    tabBar.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      var tabs = $$('.tab'), i = tabs.indexOf(document.activeElement);
      if (i < 0) return;
      var next = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
      next.focus(); next.click();
    });
  }

  // ---------- Winner modal ----------
  var scrim = $('#winner-scrim'), modal = $('#winner-modal'), current = null;
  var TITLES = {'winner': 'Winner of', 'runner-up': 'Runner Up of', 'second': '2nd Runner Up of'};

  function openWinner(card) {
    if (!card || !scrim) return;
    current = card;
    var photo = $('.avatar img', card);
    var holder = $('.winner-modal__avatar', modal);
    holder.innerHTML = photo ? '<img src="' + photo.getAttribute('src') + '" alt="">' : '';
    holder.classList.toggle('avatar--empty', !photo);
    $('[data-m="rank"]', modal).textContent = TITLES[card.getAttribute('data-rank')] || TITLES.winner;
    $('[data-m="award"]', modal).textContent = card.getAttribute('data-award');
    $('[data-m="name"]', modal).textContent = card.getAttribute('data-name');
    $('[data-m="place"]', modal).textContent = $('.winner-card__place', card).textContent;
    $('[data-m="stats"]', modal).innerHTML = $('.stats', card).innerHTML;
    scrim.classList.add('is-open');
    document.body.style.overflow = 'hidden';
    $('.winner-modal__close', modal).focus();
  }
  function closeWinner() {
    if (!scrim || !scrim.classList.contains('is-open')) return;
    scrim.classList.remove('is-open');
    document.body.style.overflow = '';
    if (current) current.focus();
  }
  $$('.winner-card').forEach(function (card) { card.addEventListener('click', function () { openWinner(card); }); });
  if (scrim) {
    scrim.addEventListener('click', function (e) { if (e.target === scrim) closeWinner(); });
    $('.winner-modal__close', modal).addEventListener('click', closeWinner);

    // Profile: in the app, the app opens its own profile screen; on the web, the profile opens in a new tab.
    $('[data-m="profile"]', modal).addEventListener('click', function () {
      if (!current) return;
      var type = current.getAttribute('data-profile-type') || 'PLAYER';
      var id = parseInt(current.getAttribute('data-id'), 10);
      var name = current.getAttribute('data-person');
      if (design.inApp) {
        window.sendToApp('in-app-redirection', {
          message: name + ' (' + type.toLowerCase() + ' ' + id + ')',
          redirection_type: type, redirection_id: id, redirection_for: current.getAttribute('data-profile-for') || ''
        });
      } else {
        var slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        window.designNote('profile', 'opens ' + name + '’s CricHeroes profile in a new tab: https://cricheroes.com/'
          + type.toLowerCase() + '-profile/' + id + '/' + slug);
      }
    });

    // Share: app share sheet, phone share sheet, or copy the link on desktop (toast).
    $('[data-m="share"]', modal).addEventListener('click', function () {
      if (!current) return;
      var panel = current.closest('[role="tabpanel"]');
      var url = new URL(window.location.pathname, window.location.href);
      url.searchParams.set('tab', panel ? panel.id.replace('panel-', '') : '');
      url.searchParams.set('award', current.id);
      window.shareLink('Hey! CricHeroes has just recognised me as one of the Award Winners under '
        + current.getAttribute('data-award') + ' in CricHeroes Awards 2026. Check this out', url.href);
    });
  }

  // ---------- Toast ----------
  window.showToast = function (text) {
    var toast = $('.toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.className = 'toast';
      toast.setAttribute('role', 'status');
      document.body.appendChild(toast);
    }
    toast.textContent = text;
    toast.classList.add('is-on');
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { toast.classList.remove('is-on'); }, 2400);
  };

  // ---------- Region filter sheet ----------
  var layer = $('#region-sheet'), picked = '', trigger = null;
  function openSheet(e) {
    if (!layer) return;
    trigger = e && e.currentTarget ? e.currentTarget : $('.winners:not([hidden]) [data-open-regions]');
    picked = '';
    $$('[data-region]', layer).forEach(function (c) {
      if (!c.disabled) { c.classList.remove('is-selected'); c.setAttribute('aria-pressed', 'false'); }
    });
    layer.classList.add('is-open');
    $('.sheet__close', layer).focus();
  }
  function closeSheet() {
    if (!layer || !layer.classList.contains('is-open')) return;
    layer.classList.remove('is-open');
    if (trigger) trigger.focus();
  }
  $$('[data-open-regions]').forEach(function (b) { b.addEventListener('click', openSheet); });
  if (layer) {
    layer.addEventListener('click', function (e) { if (e.target === layer) closeSheet(); });
    $('.sheet__close', layer).addEventListener('click', closeSheet);
    $$('[data-region]', layer).forEach(function (chip) {
      chip.addEventListener('click', function () {
        if (chip.disabled) return;
        $$('[data-region]', layer).forEach(function (c) {
          if (c.disabled) return;
          var on = c === chip;
          c.classList.toggle('is-selected', on);
          c.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        picked = chip.getAttribute('data-region');
      });
    });
    $('[data-apply]', layer).addEventListener('click', function () { if (picked) go(picked); else closeSheet(); });
  }

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    closeWinner(); closeSheet();
  });

  // ---------- Deep link: ?tab=<tab id>&award=<id> ----------
  var tabParam = (params.get('tab') || '').toLowerCase();
  if (tabBar && tabParam && showTab(tabParam, true)) {
    var target = params.get('award') && document.getElementById(params.get('award'));
    if (target) {
      setTimeout(function () {
        // Scroll only when the award is below the fold (Figma W05.3: the first award needs no scroll).
        // A winner card brings its award title with it.
        var group = target.classList.contains('award') ? target : target.closest('.award');
        var el = group && $('.winner-card', group) === target ? group : target;
        if (target.getBoundingClientRect().bottom > window.innerHeight) el.scrollIntoView({behavior: 'smooth', block: 'start'});
      }, 300);
    }
  }

  // ---------- Page states for the design harness ----------
  var events = window.DESIGN_EVENTS = window.DESIGN_EVENTS || {};
  events.tab = function () { var t = $('.tab[data-tab="batting"]'); if (t) t.click(); };
  events['winner-modal'] = function () { openWinner($('.winners:not([hidden]) .winner-card')); };
  events['winner-share'] = function () {
    events['winner-modal']();
    setTimeout(function () { $('[data-m="share"]').click(); }, 400);
  };
  events['winner-profile'] = function () {
    events['winner-modal']();
    setTimeout(function () { $('[data-m="profile"]').click(); }, 400);
  };
  events['region-drawer'] = function () { openSheet(); };
})();

// Back to top (as on the 2025 live winners pages): appears after 300 px of scroll.
(function () {
  if (!document.querySelector('.page--winners')) return;
  var btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'to-top';
  btn.setAttribute('aria-label', 'Back to top');
  btn.innerHTML = '<img src="../assets/img/a060ff31f48a358e.svg" alt="">';
  btn.addEventListener('click', function () {
    var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({top: 0, behavior: calm ? 'auto' : 'smooth'});
  });
  document.body.appendChild(btn);
  function sync() { btn.classList.toggle('is-shown', window.scrollY > 300); }
  window.addEventListener('scroll', sync, {passive: true});
  sync();
})();
