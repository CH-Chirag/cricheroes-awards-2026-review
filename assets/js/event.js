// Landing: countdown to the winners reveal and "Add event to calendar" (behaviour from the 2025 build).
(function () {
  var EVENT = {
    name: 'CricHeroes Awards 2026',
    url: 'https://cricheroes.com/awards',
    details: "Celebrating cricket's unsung heroes. Join us for CricHeroes Awards 2026 honouring grassroots cricketers and their community contributions. Learn more at https://cricheroes.com/awards.",
    start: '2027-01-27T12:00:00+05:30',     // 27 Jan 2027 (content doc); 12:00 pm IST is assumed
    calStart: '20270127T120000',
    calEnd: '20270127T123000'
  };

  // Countdown
  var box = document.getElementById('countdown');
  var el = {d: document.getElementById('days'), h: document.getElementById('hours'), m: document.getElementById('minutes'), s: document.getElementById('seconds')};
  if (box && el.d && el.h && el.m && el.s) {
    var target = new Date(EVENT.start).getTime();
    var over = window.DESIGN && window.DESIGN.params.get('event') === 'countdown-over';
    var pad = function (n) { return n < 10 ? '0' + n : String(n); };
    var timer, started = false;
    // New in 2026: days, hours and minutes get .is-tick when they change, which plays a short dip (award-landing-page.css). Not on first paint.
    var set = function (node, text, quiet) {
      if (node.textContent === text) return;
      node.textContent = text;
      if (!started || quiet) return;
      node.classList.remove('is-tick');
      void node.offsetWidth;                 // lets the animation start again
      node.classList.add('is-tick');
    };
    var tick = function () {
      var left = over ? 0 : target - Date.now();
      if (left <= 0) {                       // as in 2025: the countdown goes away once the time has passed
        box.hidden = true;
        clearInterval(timer);
        return;
      }
      set(el.d, pad(Math.floor(left / 864e5)));
      set(el.h, pad(Math.floor(left % 864e5 / 36e5)));
      set(el.m, pad(Math.floor(left % 36e5 / 6e4)));
      set(el.s, pad(Math.floor(left % 6e4 / 1e3)), true);   // seconds change quietly: a dip every second is too busy
      started = true;
    };
    tick();
    timer = setInterval(tick, 1000);
  }

  // Add to calendar: Google Calendar on phones and in Chrome/Safari, the .ics file elsewhere.
  var link = document.getElementById('addEventToCalendar');
  if (link) {
    var google = 'https://www.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(EVENT.name)
      + '&dates=' + EVENT.calStart + '/' + EVENT.calEnd + '&ctz=Asia/Kolkata'
      + '&details=' + encodeURIComponent(EVENT.details) + '&location=' + encodeURIComponent(EVENT.url);
    var useGoogle = /Android|iPhone|iPad|iPod|Chrome|Safari/i.test(navigator.userAgent);
    link.href = useGoogle ? google : link.getAttribute('data-ics');
    if (useGoogle) { link.target = '_blank'; link.rel = 'noopener'; }
    else link.setAttribute('download', 'cricheroes-awards-2026.ics');
  }
})();
