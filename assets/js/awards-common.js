// Awards 2026: shared page code, on the same libraries and function names as the 2025 pages.
// Needs jQuery 3.7.1 (assets/js/jquery-min.js). Load it after jQuery, before the page's own script.
//
// Same names as 2025: setCookie, getCookie, handleWebviewActions, userRedirection, scrollToTop.
// shareLinkFunction() stays in each page (title, text and link differ per page) and calls shareContent() here,
// so the long fallback chain is written once instead of on every page.

// On the live site the server writes these two into the page. The design copies read ?platform=.
var deviceType = (window.DESIGN && window.DESIGN.platform) || 'web';   // 'web' | 'android' | 'ios'
var appVersionCode = '400';

function setCookie(name, value, days) {
  document.cookie = name + "=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";
  let expires = "";
  if (days) {
    const date = new Date();
    date.setTime(date.getTime() + (days * 24 * 60 * 60 * 1000));
    expires = "; expires=" + date.toUTCString();
  }
  document.cookie = name + "=" + value + expires + "; path=/;" + ((window.location.protocol === 'https') ? ' Secure' : '');
}

function getCookie(name) {
  const value = `; ${document.cookie}`;
  const parts = value.split(`; ${name}=`);
  if (parts.length === 2) return parts.pop().split(';').shift();
}

// App bridge: unchanged from 2025.
function handleWebviewActions(action, data) {
  const version = parseInt(appVersionCode);
  const actionObj = {};
  if (deviceType.toLowerCase() === 'ios') {
    if (window.webkit === undefined) {
      return;
    }
    if (version < 188) {
      if (data) {
        actionObj.message = data;
      }
      if (action === 'shareContent') {
        actionObj.action = 'share_content'
      }
      if (action === 'statusBarColorChange') {
        actionObj.action = 'status_bar_color_change';
      }
    } else {
      if (data) {
        actionObj.data = data;
      }
      if (action === 'shareContent') {
        actionObj.action = 'share-content'
        actionObj.data = {
          message: data
        };
      }
    }
    if (action === 'socialMedia') {
      actionObj.action = 'social-media';
    }
    if (action === 'backToApp') {
      actionObj.action = 'back-to-app';
    }
    if (action === 'inAppRedirection') {
      actionObj.action = 'in-app-redirection';
      actionObj.data = data;
    }
    if (action === 'statusBarColorChange') {
      actionObj.action = 'status-bar-color-change';
      actionObj.data = data;
    }
    window.webkit.messageHandlers.specialWebViewMessageHandlers.postMessage(actionObj);
  }

  if (deviceType.toLowerCase() === 'android') {
    if (window.Android === undefined) {
      return;
    }
    if (version < 360) {
      if (action === 'backToApp') {
        return window.Android.onBackPressed();
      }
      if (action === 'shareContent') {
        return window.Android.openShareSheet(data);
      }
      if (action === 'socialMedia') {
        window.location.href = data.web_link;
      }
      if (action === 'inAppRedirection') {
        return window.Android.handleInAppRedirection(data.redirection_type, data.redirection_id);
      }
    } else {
      if (data) {
        actionObj.data = data;
      }
      if (action === 'backToApp') {
        actionObj.action = 'back-to-app';
      }
      if (action === 'shareContent') {
        actionObj.action = 'share-content';
        actionObj.data = {
          message: data
        };
      }
      if (action === 'socialMedia') {
        actionObj.action = 'social-media';
      }
      if (action === 'inAppRedirection') {
        actionObj.action = 'in-app-redirection';
      }
      if (action === 'statusBarColorChange') {
        actionObj.action = 'status-bar-color-change';
        actionObj.data = data;
      }
      window.Android.webViewHandler(JSON.stringify(actionObj));
    }
  }
}

// Open a winner's profile inside the app: unchanged from 2025.
function userRedirection(awardName, type, id) {
  let redirectionFor = '';
  if (awardName.indexOf("Scorer") > -1) {
    redirectionFor = 'SCORER';
  } else if (awardName.indexOf('Commentator') > -1) {
    redirectionFor = 'COMMENTATOR';
  } else if (awardName.indexOf('Umpire') > -1) {
    redirectionFor = 'UMPIRE'
  }
  handleWebviewActions("inAppRedirection", {
    redirection_type: type.toUpperCase(),
    redirection_id: parseInt(id),
    redirection_for: redirectionFor
  });
}

// Share, same fallbacks as 2025's shareLinkFunction: app share sheet, phone share sheet, copy to clipboard.
// Two changes from 2025: the app is tried first when the page is inside it, and "Link copied to clipboard!"
// is a small message on the page instead of a browser alert.
async function shareContent(shareTitle, commonShareText, shareLink) {
  try {
    if (['ios', 'android'].includes(deviceType) && typeof handleWebviewActions === 'function') {
      handleWebviewActions('shareContent', commonShareText + ' ' + shareLink);
      return;
    }
  } catch (e) {
    console.warn('handleWebviewActions fallback failed:', e && e.message);
  }

  if (navigator.share && /Mobi/i.test(navigator.userAgent)) {
    try {
      await navigator.share({
        title: shareTitle,
        text: commonShareText,
        url: shareLink
      });
      return;
    } catch (error) {
      console.warn('navigator.share failed, falling back:', error && error.message);
    }
  }

  if (navigator.clipboard && navigator.clipboard.writeText) {
    try {
      await navigator.clipboard.writeText(commonShareText + ' ' + shareLink);
      showCopied('Link copied to clipboard!');
      return;
    } catch (e) {
      console.warn('Clipboard API failed, trying execCommand:', e && e.message);
    }
  }

  try {
    const ta = document.createElement('textarea');
    ta.value = commonShareText + ' ' + shareLink;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    showCopied('Link copied to clipboard!');
  } catch (e) {
    console.error('All share fallbacks failed:', e && e.message);
  }
}

// Small message at the bottom of the page (2025 used alert()).
function showCopied(message) {
  var $toast = $('#copy-toast');
  if (!$toast.length) {
    $toast = $('<div class="copy-toast" id="copy-toast" role="status"></div>').appendTo('body');
  }
  $toast.text(message).addClass('is-on');
  clearTimeout($toast.data('timer'));
  $toast.data('timer', setTimeout(function () { $toast.removeClass('is-on'); }, 2400));
}

// Back arrow: as in 2025, the landing page inside the app hands back to the app; everywhere else it is history.back().
function goBack(isLanding) {
  if (isLanding && ['ios', 'android'].includes(deviceType)) {
    handleWebviewActions('backToApp');
    return;
  }
  window.history.back();
}

// Scroll to the top: unchanged from 2025.
function scrollToTop() {
  document.body.scrollTop = 0; // For Safari
  document.documentElement.scrollTop = 0; // For Chrome, Firefox, IE, and Opera
}

// New in 2026: fade-up on scroll. Matching elements get .is-in once, when they come into view.
// The hidden start state only applies once this has run (html.js-reveal), so nothing stays hidden without it.
function revealOnScroll(selector) {
  if (!('IntersectionObserver' in window)) return;
  var $items = $(selector);
  if (!$items.length) return;
  $('html').addClass('js-reveal');
  var watcher = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      $(entry.target).addClass('is-in');
      watcher.unobserve(entry.target);
    });
  }, {rootMargin: '0px 0px -6% 0px'});
  $items.each(function () { watcher.observe(this); });
}
