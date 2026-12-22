(function () {
  'use strict';
  var root = document.documentElement;
  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  var arrow = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6" stroke="currentColor" stroke-width="1.5"/></svg>';

  document.querySelectorAll('a[href="#links"]').forEach(function (link) {
    link.addEventListener('click', function () { document.getElementById('skip').click(); });
  });

  document.querySelectorAll('.shot').forEach(function (figure) {
    var image = figure.querySelector('img');
    if (image) {
      var button = document.createElement('button');
      var caption = figure.querySelector('figcaption');
      button.type = 'button';
      button.className = 'preview-trigger';
      button.dataset.preview = figure.closest('#flowers') ? 'flowers' : 'vyrii';
      button.dataset.captionUk = caption.querySelector('[data-uk]').textContent;
      button.dataset.captionEn = caption.querySelector('[data-en]').textContent;
      image.before(button);
      button.appendChild(image);
      button.insertAdjacentHTML('beforeend', '<svg class="preview-expand" width="28" height="28" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5" stroke="currentColor" stroke-width="1.5"/></svg>');
    }
  });

  var triggers = Array.from(document.querySelectorAll('[data-preview]'));
  var viewer = document.createElement('dialog');
  viewer.className = 'image-viewer';
  viewer.setAttribute('aria-labelledby', 'viewer-title');
  viewer.innerHTML = '<div class="viewer-shell"><header class="viewer-top"><h2 id="viewer-title"></h2>' +
    '<button type="button" class="viewer-button" data-viewer-close autofocus><span data-uk>Закрити</span><span data-en>Close</span><svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" stroke="currentColor" stroke-width="1.5"/></svg></button></header>' +
    '<div class="viewer-canvas"><img alt=""></div><footer class="viewer-bottom"><span aria-live="polite"></span><div class="viewer-controls">' +
    '<button class="viewer-button" type="button" data-viewer-previous><span style="transform:rotate(180deg);display:flex">' + arrow + '</span></button>' +
    '<button class="viewer-button" type="button" data-viewer-size aria-pressed="false"><span data-uk>Деталі</span><span data-en>Details</span></button>' +
    '<button class="viewer-button" type="button" data-viewer-next>' + arrow + '</button></div></footer></div>';
  document.body.appendChild(viewer);
  var title = viewer.querySelector('#viewer-title');
  var canvas = viewer.querySelector('.viewer-canvas');
  var fullImage = canvas.querySelector('img');
  var counter = viewer.querySelector('[aria-live]');
  var previous = viewer.querySelector('[data-viewer-previous]');
  var next = viewer.querySelector('[data-viewer-next]');
  var size = viewer.querySelector('[data-viewer-size]');
  var collection = [], current = 0;

  function translated(element) {
    return root.lang === 'en' ? element.dataset.captionEn : element.dataset.captionUk;
  }

  function showImage(index) {
    current = index;
    var entry = collection[current];
    fullImage.src = entry.querySelector('img').getAttribute('src');
    fullImage.alt = translated(entry);
    title.textContent = translated(entry);
    counter.textContent = (current + 1) + ' / ' + collection.length;
    previous.disabled = current === 0;
    next.disabled = current === collection.length - 1;
    previous.setAttribute('aria-label', root.lang === 'en' ? 'Previous screenshot' : 'Попередній знімок');
    next.setAttribute('aria-label', root.lang === 'en' ? 'Next screenshot' : 'Наступний знімок');
    canvas.classList.remove('is-full');
    size.setAttribute('aria-pressed', 'false');
    canvas.scrollTop = 0;
  }

  function openImage(trigger) {
    document.getElementById('skip').click();
    var seen = new Set();
    collection = triggers.filter(function (item) {
      var src = item.querySelector('img').getAttribute('src');
      var match = item.dataset.preview === trigger.dataset.preview && !seen.has(src);
      if (match) seen.add(src);
      return match;
    });
    var src = trigger.querySelector('img').getAttribute('src');
    showImage(collection.findIndex(function (item) { return item.querySelector('img').getAttribute('src') === src; }));
    root.classList.add('preview-open');
    viewer.showModal();
  }

  function closeImage() {
    viewer.close();
  }

  triggers.forEach(function (trigger) {
    trigger.addEventListener('click', function () { openImage(trigger); });
    trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.setAttribute('aria-label', translated(trigger));
  });
  viewer.querySelector('[data-viewer-close]').addEventListener('click', closeImage);
  viewer.addEventListener('close', function () { root.classList.remove('preview-open'); });
  viewer.addEventListener('click', function (event) { if (event.target === viewer) closeImage(); });
  previous.addEventListener('click', function () { if (current > 0) showImage(current - 1); });
  next.addEventListener('click', function () { if (current < collection.length - 1) showImage(current + 1); });
  size.addEventListener('click', function () {
    var expanded = canvas.classList.toggle('is-full');
    size.setAttribute('aria-pressed', String(expanded));
    canvas.scrollTop = 0;
  });
  viewer.addEventListener('keydown', function (event) {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      var index = current + (event.key === 'ArrowLeft' ? -1 : 1);
      if (index >= 0 && index < collection.length) showImage(index);
    }
  });
  new MutationObserver(function () {
    triggers.forEach(function (trigger) { trigger.setAttribute('aria-label', translated(trigger)); });
  }).observe(root, { attributes: true, attributeFilter: ['lang'] });

  if (finePointer.matches && location.protocol !== 'file:') {
    var portrait = document.querySelector('.portrait');
    var photo = portrait.querySelector('img');
    var portraitCanvas = document.createElement('canvas');
    portraitCanvas.className = 'portrait-canvas';
    portraitCanvas.setAttribute('aria-hidden', 'true');
    photo.after(portraitCanvas);
    var portraitContext = portraitCanvas.getContext('2d');
    var points = [], portraitWidth = 0, portraitHeight = 0;
    var scanX = 0, scanY = 0, scanTarget = 0, scanEnergy = 0, scanFrame = 0;

    function drawPortrait() {
      scanFrame = 0;
      scanEnergy += (scanTarget - scanEnergy) * 0.15;
      portraitContext.clearRect(0, 0, portraitWidth, portraitHeight);
      points.forEach(function (point) {
        var dx = point.x - scanX, dy = point.y - scanY;
        var distance = Math.hypot(dx, dy);
        var force = Math.max(0, 1 - distance / 110) * scanEnergy;
        var offset = force * force * 42;
        var denominator = Math.max(1, distance);
        portraitContext.fillStyle = point.color;
        portraitContext.fillRect(point.x + dx / denominator * offset, point.y + dy / denominator * offset, 3.5, 3.5);
      });
      if (scanEnergy > 0.01) {
        portraitContext.strokeStyle = 'rgba(13,153,255,' + (scanEnergy * 0.6).toFixed(2) + ')';
        portraitContext.lineWidth = 1;
        portraitContext.beginPath();
        portraitContext.moveTo(0, scanY);
        portraitContext.lineTo(portraitWidth, scanY);
        portraitContext.moveTo(scanX, 0);
        portraitContext.lineTo(scanX, portraitHeight);
        portraitContext.stroke();
        portraitContext.strokeRect(scanX - 14, scanY - 14, 28, 28);
      }
      if (Math.abs(scanTarget - scanEnergy) > 0.002) scanFrame = requestAnimationFrame(drawPortrait);
    }

    function samplePortrait() {
      if (!photo.naturalWidth || reducedMotion.matches) return;
      var rect = portrait.getBoundingClientRect();
      portraitWidth = Math.round(rect.width);
      portraitHeight = Math.round(rect.height);
      var sample = document.createElement('canvas');
      sample.width = portraitWidth; sample.height = portraitHeight;
      var sampleContext = sample.getContext('2d', { willReadFrequently: true });
      var scale = Math.min(portraitWidth / photo.naturalWidth, portraitHeight / photo.naturalHeight);
      var width = photo.naturalWidth * scale, height = photo.naturalHeight * scale;
      sampleContext.drawImage(photo, (portraitWidth - width) / 2, portraitHeight - height, width, height);
      var pixels = sampleContext.getImageData(0, 0, portraitWidth, portraitHeight).data;
      points = [];
      for (var y = 0; y < portraitHeight; y += 5) {
        for (var x = 0; x < portraitWidth; x += 5) {
          var index = (y * portraitWidth + x) * 4;
          if (pixels[index + 3] > 60) points.push({x: x, y: y, color: 'rgb(' + pixels[index] + ',' + pixels[index + 1] + ',' + pixels[index + 2] + ')'});
        }
      }
      var density = Math.min(devicePixelRatio, 2);
      portraitCanvas.width = portraitWidth * density;
      portraitCanvas.height = portraitHeight * density;
      portraitContext.setTransform(density, 0, 0, density, 0, 0);
      cancelAnimationFrame(scanFrame);
      drawPortrait();
    }

    function stopScan() {
      scanTarget = 0;
      portrait.classList.remove('is-scanning');
      if (!scanFrame) scanFrame = requestAnimationFrame(drawPortrait);
    }

    portrait.addEventListener('pointermove', function (event) {
      if (!reducedMotion.matches && !root.classList.contains('build') && points.length) {
        var rect = portrait.getBoundingClientRect();
        scanX = (event.clientX - rect.left) * portraitWidth / rect.width;
        scanY = (event.clientY - rect.top) * portraitHeight / rect.height;
        scanTarget = 1;
        portrait.classList.add('is-scanning');
        if (!scanFrame) scanFrame = requestAnimationFrame(drawPortrait);
      }
    }, { passive: true });
    portrait.addEventListener('pointerleave', stopScan);
    reducedMotion.addEventListener('change', stopScan);
    document.addEventListener('visibilitychange', function () { if (document.hidden) stopScan(); });
    new IntersectionObserver(function (entries) { if (!entries[0].isIntersecting) stopScan(); }).observe(portrait);
    new ResizeObserver(samplePortrait).observe(portrait);
    photo.addEventListener('load', samplePortrait);
    if (photo.complete) samplePortrait();
  }

  document.querySelectorAll('[data-depth-scene]').forEach(function (scene) {
    var frame = 0, x = 0, y = 0;
    function drawDepth() {
      scene.style.setProperty('--depth-x', x.toFixed(2) + 'deg');
      scene.style.setProperty('--depth-y', y.toFixed(2) + 'deg');
      frame = 0;
    }
    function resetDepth() {
      cancelAnimationFrame(frame);
      x = 0; y = 0;
      drawDepth();
    }
    scene.addEventListener('pointermove', function (event) {
      if (finePointer.matches && !reducedMotion.matches && !root.classList.contains('build')) {
        var rect = scene.getBoundingClientRect();
        x = (0.5 - (event.clientY - rect.top) / rect.height) * 5;
        y = ((event.clientX - rect.left) / rect.width - 0.5) * 7;
        if (!frame) frame = requestAnimationFrame(drawDepth);
      }
    }, { passive: true });
    scene.addEventListener('pointerleave', resetDepth);
    reducedMotion.addEventListener('change', resetDepth);
  });

  document.querySelectorAll('[data-demo-video]').forEach(function (holder) {
    var video = holder.querySelector('video');
    var toggle = holder.querySelector('button');
    var wanted = !reducedMotion.matches, visible = false;

    function label() {
      var playing = !video.paused;
      holder.classList.toggle('is-playing', playing);
      toggle.setAttribute('aria-label', root.lang === 'en' ? (playing ? 'Pause demo' : 'Play demo') : (playing ? 'Зупинити демо' : 'Відтворити демо'));
    }
    function update() {
      if (visible && wanted) {
        video.play().catch(label);
      } else {
        video.pause();
      }
    }
    video.addEventListener('play', label);
    video.addEventListener('pause', label);
    toggle.addEventListener('click', function () { wanted = video.paused; update(); });
    reducedMotion.addEventListener('change', function () { wanted = !reducedMotion.matches; update(); });
    new MutationObserver(label).observe(root, { attributes: true, attributeFilter: ['lang'] });
    new IntersectionObserver(function (entries) {
      visible = entries[entries.length - 1].isIntersecting;
      update();
    }, { threshold: 0.25 }).observe(holder);
    label();
  });
})();
