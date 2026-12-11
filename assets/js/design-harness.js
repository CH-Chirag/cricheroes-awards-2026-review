// Design copies only: stands in for the server, the login cookie and the app, so every state can be seen offline.
// It is not part of the site: the real page code is jQuery in assets/js/awards-common.js and in each page.
// Load it first in <head>:  <script>window.__DESIGN__ = {loggedIn: false, poll: []};</script><script src="../assets/js/design-harness.js"></script>
//
// URL parameters
//   ?theme=dark|light        theme (default dark)
//   ?platform=web|android|ios  web (default) or inside the app's web view
//   ?event=<name>            opens a state on load: a page's own window.DESIGN_EVENTS[name], else a shared one below
//   ?vote=ok|already|closed  the server's reply to a vote
(function () {
  var config = window.__DESIGN__ || {};
  var params = new URLSearchParams(window.location.search);

  // Theme and platform are set before first paint.
  var theme = params.get('theme') === 'light' ? 'light' : 'dark';
  var platform = /^(android|ios)$/.test(params.get('platform')) ? params.get('platform') : 'web';
  document.documentElement.setAttribute('data-theme', theme);
  document.documentElement.setAttribute('data-platform', platform);
  window.DESIGN = {theme: theme, platform: platform, inApp: platform !== 'web', params: params};

  // Keep theme and platform on every link to another design page.
  document.addEventListener('click', function (event) {
    var link = event.target.closest && event.target.closest('a[href]');
    if (!link) return;
    var href = link.getAttribute('href');
    if (!href || /^(https?:|mailto:|tel:|#|javascript:)/.test(href) || !/\.html(\?|#|$)/.test(href)) return;
    var url = new URL(href, window.location.href);
    if (theme !== 'dark' && !url.searchParams.has('theme')) url.searchParams.set('theme', theme);
    if (platform !== 'web' && !url.searchParams.has('platform')) url.searchParams.set('platform', platform);
    if (params.get('v') && !url.searchParams.has('v')) url.searchParams.set('v', params.get('v'));   // review board's build stamp
    link.setAttribute('href', url.pathname.split('/').pop() + url.search + url.hash);
  }, true);


  // Go to another design page, keeping theme and platform.
  window.goPage = function (file) {
    var keep = new URLSearchParams();
    if (theme !== 'dark') keep.set('theme', theme);
    if (platform !== 'web') keep.set('platform', platform);
    if (params.get('v')) keep.set('v', params.get('v'));
    window.location.href = file + (keep.toString() ? '?' + keep.toString() : '');
  };

  var VOTE_REPLIES = {
    ok: {status: true, data: {code: 700003, message: 'Your vote is registered for this category'}},
    already: {status: false, error: {code: 700001, message: 'You have already cast your vote for this category'}},
    closed: {status: false, error: {code: 700002, message: 'Sorry, voting has closed for this year'}}
  };

  function note(title, detail) {
    // Inside the review board the note shows on the board, outside the phone, so the screen stays as designed.
    // Opened as a file (file:///) the browser won't let the preview call the board directly, so the note is posted to it instead.
    if (window.parent !== window) {
      try {
        if (typeof window.parent.boardNote === 'function') { window.parent.boardNote(title, detail); return; }
      } catch (e) {
        try { window.parent.postMessage({awardsDesignNote: {title: String(title), detail: String(detail)}}, '*'); return; } catch (e2) {}
      }
    }
    var box = document.createElement('div');
    box.setAttribute('role', 'status');
    box.setAttribute('style', 'position:fixed;left:12px;right:12px;bottom:12px;z-index:99999;background:#fff;color:#111;max-width:390px;margin:0 auto;'
      + 'border:2px solid #cb8e40;border-radius:10px;padding:12px 14px;font:14px/1.4 sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.5)');
    box.innerHTML = '<b>Design note: ' + title + '</b><br><span style="word-break:break-word">' + detail + '</span>'
      + '<br><small>Tap to close</small>';
    box.onclick = function () { box.remove(); };
    document.body.appendChild(box);
  }
  window.designNote = note;

  function appEvent(payload) {
    var action = payload.action || 'app action';
    if (action === 'status-bar-color-change') return;
    var message = payload.data && payload.data.message ? payload.data.message
      : payload.data && Object.keys(payload.data).length ? JSON.stringify(payload.data) : '';
    var labels = {
      'share-content': 'the app opens its native share sheet with this text',
      'back-to-app': 'the web view closes and the app screen returns',
      'in-app-redirection': 'the app opens this profile screen',
      'social-media': 'the app opens this social page'
    };
    note(action, (labels[action] || 'sent to the app') + (message ? ': ' + message : ''));
  }

  // Stand-ins for the app: handleWebviewActions (assets/js/awards-common.js, unchanged from 2025) calls these.
  window.Android = {webViewHandler: function (json) { appEvent(JSON.parse(json)); }};
  window.webkit = {messageHandlers: {specialWebViewMessageHandlers: {postMessage: appEvent}}};

  if (config.loggedIn) {
    Object.defineProperty(document, 'cookie', {get: function () { return 'user=12345'; }, set: function () {}});
  }

  var realFetch = window.fetch;
  window.fetch = function (url) {
    var path = String(url);
    var reply = path.indexOf('/api/votes/cast-your-vote/') !== -1 ? VOTE_REPLIES[params.get('vote') || 'ok']
      : path.indexOf('/api/categories/poll-result/') !== -1 ? {status: true, data: config.poll || []}
        : null;
    if (!reply) return realFetch.apply(window, arguments);
    return new Promise(function (resolve) {
      setTimeout(function () { resolve({json: function () { return Promise.resolve(reply); }}); }, 700);
    });
  };

  document.addEventListener('click', function (event) {
    var link = event.target.closest && event.target.closest('a[href*="/login"]');
    if (!link) return;
    event.preventDefault();
    note('login', 'a logged-out visitor goes to the CricHeroes login page, then comes back to this category');
  }, true);

  // Shared events; a page adds its own in window.DESIGN_EVENTS = {name: function () {…}}.
  var EVENTS = {
    'back': function () { var back = document.querySelector('[data-back]'); if (back) back.click(); },
    'share': function () { var share = document.querySelector('[data-share]'); if (share) share.click(); },
    'login': function () { var first = document.querySelector('a[href*="/login"]'); if (first) first.click(); }
  };
  // DOMContentLoaded, not load: slow images can hold load back.
  document.addEventListener('DOMContentLoaded', function () {
    var name = params.get('event');
    if (!name) return;
    // Looked up after the delay: page scripts add their events in jQuery's ready, which runs after this.
    setTimeout(function () {
      var fn = (window.DESIGN_EVENTS || {})[name] || EVENTS[name];
      if (fn) fn();
    }, 600);
  });
})();
