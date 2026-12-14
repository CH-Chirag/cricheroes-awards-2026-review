// Past winners + Winners of 2026, on the 2025 libraries: jQuery 3.7.1 and jQuery Modal 0.9.1.
// Year picker, tabs, winner pop-up (profile, share), region drawer, deep links, back-to-top.
// Load at the end of <body>, after jquery-min.js, jquery.modal.min.js and awards-common.js.
// Page states for the design copies: ?event=tab | winner-modal | winner-share | winner-profile | region-drawer.
// Deep link: ?tab=<tab id>&award=<card or award id>, e.g. ?tab=batting&award=batting-batter-leather-5011.
//
// One id scheme (fixes the 2025 TAB_BATTING vs TAB_Batting mismatch): tab ids are lower-case slugs
// (popularity, batting, bowling, fielding, all-rounder, other); every award group id starts with its tab id,
// and every winner card id is "<award group id>-<awardee id>". The share link carries both.
$(document).ready(function () {
  var searchParams = new URLSearchParams(window.location.search);

  // New in 2026: winner cards fade up as they come into view (awards-common.js, winners.css)
  revealOnScroll('.winner-card');

  // Design copies only: keep ?theme= and ?platform= when the script changes page. The live site just sets location.
  function go(href) {
    var url = new URL(href, window.location.href);
    var design = window.DESIGN || {theme: 'dark', platform: 'web'};
    if (design.theme !== 'dark') url.searchParams.set('theme', design.theme);
    if (design.platform !== 'web') url.searchParams.set('platform', design.platform);
    window.location.href = url.pathname.split('/').pop() + url.search;
  }

  // ---------- Year picker (past winners) ----------
  $('[data-year]').on('click', function () {
    if ($(this).prop('disabled')) return;
    var year = $(this).data('year');
    $('[data-year]').removeClass('is-selected').attr('aria-pressed', 'false');
    $(this).addClass('is-selected').attr('aria-pressed', 'true');
    $('.year-panel').each(function () { $(this).prop('hidden', this.id !== 'year-' + year); });
  });

  // ---------- Tabs ----------
  var $tabBar = $('.tabs');
  function showTab(id, keepScroll) {
    var $tab = $('.tab[data-tab="' + id + '"]');
    if (!$tab.length) return false;
    $('.tab').removeClass('is-active').attr({'aria-selected': 'false', tabindex: -1});
    $tab.addClass('is-active').attr({'aria-selected': 'true', tabindex: 0});
    $('.winners[role="tabpanel"]').each(function () { $(this).prop('hidden', this.id !== 'panel-' + id); });
    // Centre the chosen tab in the strip (as in 2025)
    $tabBar.scrollLeft($tab[0].offsetLeft - ($tabBar.width() - $tab.outerWidth()) / 2);
    $('#selectionCriteria').attr('href', 'selection-criteria.html#' + id);
    if (!keepScroll && $(window).scrollTop() > $tabBar[0].offsetTop) scrollToTop();
    return true;
  }
  $('.tab').on('click', function () { showTab($(this).data('tab')); });
  $tabBar.on('keydown', function (e) {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    var $tabs = $('.tab'), i = $tabs.index(document.activeElement);
    if (i < 0) return;
    $tabs.eq((i + (e.key === 'ArrowRight' ? 1 : $tabs.length - 1)) % $tabs.length).trigger('focus').trigger('click');
  });

  // ---------- Winner pop-up (jQuery Modal, opened the 2025 way) ----------
  var $modal = $('#winner-modal'), $current = null;
  var TITLES = {'winner': 'Winner of', 'runner-up': 'Runner Up of', 'second': '2nd Runner Up of'};

  function openWinner($card) {
    if (!$card || !$card.length || !$modal.length) return;
    $current = $card;
    var photo = $card.find('.avatar img').attr('src');
    $modal.find('.winner-modal__avatar').html(photo ? '<img src="' + photo + '" alt="">' : '').toggleClass('avatar--empty', !photo);
    $modal.find('[data-m="rank"]').text(TITLES[$card.data('rank')] || TITLES.winner);
    $modal.find('[data-m="award"]').text($card.data('award'));
    $modal.find('[data-m="name"]').text($card.data('name'));
    $modal.find('[data-m="place"]').text($card.find('.winner-card__place').text());
    $modal.find('[data-m="stats"]').html($card.find('.stats').html());
    $modal.show().modal({
      fadeDuration: 250,
      showClose: false,                              // the design has its own close button
      blockerClass: 'jquery-modal blocker--winner'
    });
  }
  $('.winner-card').on('click', function () { openWinner($(this)); });
  if ($modal.length) {
    $modal.find('.winner-modal__close').on('click', function () { $.modal.close(); });
    // Focus moves into the pop-up once it is on screen, and back to the card when it closes
    $modal.on($.modal.OPEN, function () { $modal.find('.winner-modal__close').get(0).focus({preventScroll: true}); });
    $modal.on($.modal.AFTER_CLOSE, function () { if ($current) $current.get(0).focus({preventScroll: true}); });
  }

  // Profile: inside the app, the app opens its own profile screen (userRedirection, as in 2025).
  $modal.find('[data-m="profile"]').on('click', function () {
    if (!$current) return;
    var type = $current.data('profile-type') || 'PLAYER';
    var id = $current.data('id');
    if (['ios', 'android'].includes(deviceType)) {
      userRedirection(String($current.data('award')), type, id);
    } else {
      // Design copies only: on the live site this is a normal link to the profile page.
      var name = String($current.data('person'));
      var slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      window.designNote('profile', 'opens ' + name + '’s CricHeroes profile in a new tab: https://cricheroes.com/'
        + String(type).toLowerCase() + '-profile/' + id + '/' + slug);
    }
  });

  // Share: link back to this winner (tab + card id), through the shared share function.
  $modal.find('[data-m="share"]').on('click', function () {
    if (!$current) return;
    var $panel = $current.closest('[role="tabpanel"]');
    var url = new URL(window.location.pathname, window.location.href);
    url.searchParams.set('tab', $panel.length ? $panel.attr('id').replace('panel-', '') : '');
    url.searchParams.set('award', $current.attr('id'));
    shareContent('CricHeroes Awards 2026', 'Hey! CricHeroes has just recognised me as one of the Award Winners under '
      + $current.data('award') + ' in CricHeroes Awards 2026. Check this out', url.href);
  });

  // ---------- Region drawer ----------
  var $drawer = $('#region-sheet'), selectedUrl = '', $trigger = null;
  function openDrawer($from) {
    if (!$drawer.length) return;
    $trigger = $from && $from.length ? $from : $('.winners:not([hidden]) [data-open-regions]');
    selectedUrl = '';
    $drawer.find('[data-region]').not(':disabled').removeClass('is-selected').attr('aria-pressed', 'false');
    $drawer.addClass('is-open');
    $drawer.find('.sheet__close').trigger('focus');
  }
  function closeDrawer() {
    if (!$drawer.hasClass('is-open')) return;
    $drawer.removeClass('is-open');
    if ($trigger) $trigger.trigger('focus');
  }
  $('[data-open-regions]').on('click', function () { openDrawer($(this)); });
  $drawer.on('click', function (e) { if (e.target === this) closeDrawer(); });
  $drawer.find('.sheet__close').on('click', closeDrawer);
  $drawer.find('[data-region]').on('click', function () {
    if ($(this).prop('disabled')) return;
    $drawer.find('[data-region]').not(':disabled').removeClass('is-selected').attr('aria-pressed', 'false');
    $(this).addClass('is-selected').attr('aria-pressed', 'true');
    selectedUrl = $(this).data('region');
  });
  $drawer.find('[data-apply]').on('click', function () {
    if (selectedUrl) go(selectedUrl); else closeDrawer();
  });
  $(document).on('keydown', function (e) { if (e.key === 'Escape') closeDrawer(); });

  // ---------- Deep link: ?tab=<tab id>&award=<id> ----------
  var tabParam = (searchParams.get('tab') || '').toLowerCase();
  if ($tabBar.length && tabParam && showTab(tabParam, true)) {
    var target = searchParams.get('award') && document.getElementById(searchParams.get('award'));
    if (target) {
      setTimeout(function () {
        // Scroll only when the award is below the fold. A winner card brings its award title with it.
        var $group = $(target).hasClass('award') ? $(target) : $(target).closest('.award');
        var el = $group.find('.winner-card').get(0) === target ? $group.get(0) : target;
        if (target.getBoundingClientRect().bottom > window.innerHeight) el.scrollIntoView({behavior: 'smooth', block: 'start'});
      }, 300);
    }
  }

  // ---------- Back to top (as on the 2025 winners pages): shows after 300 px of scroll ----------
  if ($('.page--winners').length) {
    var $top = $('<button type="button" class="to-top" id="scrollToTopBtn" aria-label="Back to top"><img src="../assets/img/a060ff31f48a358e.svg" alt=""></button>').appendTo('body');
    $top.on('click', scrollToTop);
    $(window).on('scroll', function () {
      $top.toggleClass('is-shown', (document.body.scrollTop > 300 || document.documentElement.scrollTop > 300));
    }).trigger('scroll');
  }

  // ---------- Design copies only: page states opened by ?event= ----------
  var events = window.DESIGN_EVENTS = window.DESIGN_EVENTS || {};
  events.tab = function () { $('.tab[data-tab="batting"]').trigger('click'); };
  events['winner-modal'] = function () { openWinner($('.winners:not([hidden]) .winner-card').first()); };
  events['winner-share'] = function () {
    events['winner-modal']();
    setTimeout(function () { $modal.find('[data-m="share"]').trigger('click'); }, 400);
  };
  events['winner-profile'] = function () {
    events['winner-modal']();
    setTimeout(function () { $modal.find('[data-m="profile"]').trigger('click'); }, 400);
  };
  events['region-drawer'] = function () { openDrawer(); };
});
