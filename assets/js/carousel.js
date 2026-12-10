// Carousels: <div class="carousel" data-carousel="x"> + <div class="dots" data-dots="x">.
// Builds one dot per slide and marks the slide nearest the left edge as active.
(function () {
  document.querySelectorAll('[data-carousel]').forEach(function (track) {
    var dots = document.querySelector('[data-dots="' + track.getAttribute('data-carousel') + '"]');
    if (!dots) return;
    var slides = Array.prototype.slice.call(track.children);
    dots.innerHTML = slides.map(function (_, i) { return '<i' + (i === 0 ? ' class="is-active"' : '') + '></i>'; }).join('');
    var marks = dots.children;
    var ticking = false;
    track.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        ticking = false;
        var left = track.scrollLeft, best = 0, bestGap = Infinity;
        slides.forEach(function (slide, i) {
          var gap = Math.abs(slide.offsetLeft - track.offsetLeft - 16 - left);
          if (gap < bestGap) { bestGap = gap; best = i; }
        });
        if (track.scrollLeft + track.clientWidth >= track.scrollWidth - 2) best = slides.length - 1;
        for (var i = 0; i < marks.length; i++) marks[i].classList.toggle('is-active', i === best);
      });
    }, {passive: true});
  });
})();
