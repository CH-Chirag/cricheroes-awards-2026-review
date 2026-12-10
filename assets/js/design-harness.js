// Design copies only: stands in for the server, the login cookie and the app bridge, so every state can be seen offline.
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
    var message = payload.data && payload.data.message ? payload.data.message : JSON.stringify(payload.data || {});
    var labels = {
      'share-content': 'the app opens its native share sheet with this text',
      'back-to-app': 'the web view closes and the app screen returns',
      'in-app-redirection': 'the app opens this profile screen',
      'social-media': 'the app opens this social page'
    };
    note(action, (labels[action] || 'sent to the app') + ': ' + message);
  }

  // App bridge, same calls as the 2025 pages.
  window.Android = {webViewHandler: function (json) { appEvent(JSON.parse(json)); }};
  window.webkit = {messageHandlers: {specialWebViewMessageHandlers: {postMessage: appEvent}}};
  window.sendToApp = function (action, data) {
    var payload = {action: action, data: data || {}};
    if (platform === 'android') window.Android.webViewHandler(JSON.stringify(payload));
    else if (platform === 'ios') window.webkit.messageHandlers.specialWebViewMessageHandlers.postMessage(payload);
  };

  // Back: in the app it closes the web view on the landing page, elsewhere it goes back.
  window.goBack = function (isLanding) {
    if (isLanding && platform !== 'web') { window.sendToApp('back-to-app', {message: 'Back tapped on the awards landing'}); return; }
    if (window.history.length > 1) window.history.back();
    else note('back', 'no earlier page in this tab; on the live site this returns to the previous screen');
  };

  // Share: app → native share sheet; web → browser share sheet, or copy the link.
  window.shareLink = function (text, url) {
    url = url || window.location.href;
    if (platform !== 'web') { window.sendToApp('share-content', {message: text + ' ' + url}); return; }
    if (navigator.share && /Mobi/i.test(navigator.userAgent)) { navigator.share({text: text, url: url}).catch(function () {}); return; }
    (navigator.clipboard ? navigator.clipboard.writeText(text + ' ' + url) : Promise.resolve()).finally(function () {
      if (window.showToast) window.showToast('Link copied to clipboard!');
      else note('share', 'Link copied to clipboard!');
    });
  };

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
    var fn = name && ((window.DESIGN_EVENTS || {})[name] || EVENTS[name]);
    if (fn) setTimeout(fn, 600);
  });
})();
