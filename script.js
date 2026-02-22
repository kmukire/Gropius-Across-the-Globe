const titleTrigger = document.querySelector('#titleTrigger');
const homeButton = document.querySelector('#homeButton');
const globeView = document.querySelector('.globe-view');
const pins = document.querySelectorAll('.map-pin');
const mapModeIndicator = document.querySelector('#mapModeIndicator');
const originsModeTab = document.querySelector('#originsModeTab');
const influenceModeTab = document.querySelector('#influenceModeTab');
const locationBackButtons = document.querySelectorAll('.location-back');
const germanyScreen = document.querySelector('.germany-screen');
const germanyColorToggle = document.querySelector('#germanyColorToggle');
const germanyTimelineImages = document.querySelectorAll('.germany-screen .timeline-image-slot img');
const massachusettsScreen = document.querySelector('.massachusetts-screen');
const massachusettsColorToggle = document.querySelector('#massachusettsColorToggle');
const massachusettsTimelineImages = document.querySelectorAll(
  '.massachusetts-screen .timeline-image-slot img'
);
let isLocationTransitioning = false;
let currentMapMode = 'origins';
let lastOriginsPin = null;
let lastInfluencePin = null;
let activeConnectionAnimationFrame = null;

['assets/world-map-print-MapsAsArt-gs-coverS_1200x960.jpeg', 'assets/new inverted.png'].forEach(
  (src) => {
    const img = new Image();
    img.decoding = 'async';
    img.src = src;
  }
);

const setMapMode = (mode) => {
  if (mode !== 'origins' && mode !== 'influence') return;
  currentMapMode = mode;

  document.body.classList.remove('map-mode-origins', 'map-mode-influence');
  document.body.classList.add(`map-mode-${mode}`);

  if (mapModeIndicator) {
    mapModeIndicator.textContent = `Mode: ${mode === 'origins' ? 'Origins' : 'Influence'}`;
  }

  if (originsModeTab) {
    const isOrigins = mode === 'origins';
    originsModeTab.classList.toggle('is-active', isOrigins);
    originsModeTab.setAttribute('aria-selected', String(isOrigins));
  }

  if (influenceModeTab) {
    const isInfluence = mode === 'influence';
    influenceModeTab.classList.toggle('is-active', isInfluence);
    influenceModeTab.setAttribute('aria-selected', String(isInfluence));
  }

  if (mode !== 'origins') {
    clearConnectionOverlay();
  }
};

const clearConnectionOverlay = () => {
  if (!globeView) return;
  if (activeConnectionAnimationFrame) {
    window.cancelAnimationFrame(activeConnectionAnimationFrame);
    activeConnectionAnimationFrame = null;
  }
  const overlay = globeView.querySelector('.connection-overlay');
  if (overlay) {
    overlay.innerHTML = '';
  }
};

const ensureConnectionOverlay = () => {
  if (!globeView) return null;
  let overlay = globeView.querySelector('.connection-overlay');
  if (overlay) return overlay;
  overlay = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  overlay.setAttribute('class', 'connection-overlay');
  overlay.setAttribute('aria-hidden', 'true');
  globeView.appendChild(overlay);
  return overlay;
};

const animateConnectionBetweenPins = (fromPin, toPin) => {
  if (!fromPin || !toPin || !globeView) return Promise.resolve();
  const overlay = ensureConnectionOverlay();
  if (!overlay) return Promise.resolve();

  clearConnectionOverlay();

  const viewWidth = window.innerWidth;
  const viewHeight = window.innerHeight;
  overlay.setAttribute('viewBox', `0 0 ${viewWidth} ${viewHeight}`);
  overlay.setAttribute('width', String(viewWidth));
  overlay.setAttribute('height', String(viewHeight));

  const fromRect = fromPin.getBoundingClientRect();
  const toRect = toPin.getBoundingClientRect();
  const fromX = fromRect.left + fromRect.width / 2;
  const fromY = fromRect.top + fromRect.height / 2;
  const toX = toRect.left + toRect.width / 2;
  const toY = toRect.top + toRect.height / 2;
  const controlX = (fromX + toX) / 2;
  const curveLift = Math.max(70, Math.min(210, Math.abs(toX - fromX) * 0.22 + 70));
  const controlY = Math.min(fromY, toY) - curveLift;

  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('class', 'connection-path');
  path.setAttribute('d', `M ${fromX} ${fromY} Q ${controlX} ${controlY} ${toX} ${toY}`);
  overlay.appendChild(path);

  const arrow = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  arrow.setAttribute('class', 'connection-arrow');
  arrow.setAttribute('d', 'M -8 -5 L 8 0 L -8 5 Z');
  overlay.appendChild(arrow);

  const durationMs = 1150;
  const totalLength = path.getTotalLength();
  path.style.opacity = '0';
  path.style.strokeDashoffset = '28';

  return new Promise((resolve) => {
    const start = performance.now();

    const step = (now) => {
      const progress = Math.min((now - start) / durationMs, 1);
      const eased = 1 - Math.pow(1 - progress, 3);

      path.style.opacity = String(Math.min(1, progress * 2.1));
      path.style.strokeDashoffset = String(28 * (1 - eased));

      const distance = totalLength * eased;
      const point = path.getPointAtLength(distance);
      const aheadPoint = path.getPointAtLength(Math.min(totalLength, distance + 2));
      const angle = (Math.atan2(aheadPoint.y - point.y, aheadPoint.x - point.x) * 180) / Math.PI;
      arrow.setAttribute('transform', `translate(${point.x} ${point.y}) rotate(${angle})`);
      arrow.style.opacity = String(Math.min(1, progress * 2.2));

      if (progress < 1) {
        activeConnectionAnimationFrame = window.requestAnimationFrame(step);
        return;
      }

      activeConnectionAnimationFrame = null;
      window.setTimeout(() => {
        clearConnectionOverlay();
        resolve();
      }, 160);
    };

    activeConnectionAnimationFrame = window.requestAnimationFrame(step);
  });
};

const clearLocationState = () => {
  document.body.classList.remove(
    'location-transition',
    'show-location',
    'location-massachusetts',
    'location-germany',
    'location-tel-aviv',
    'location-brazil',
    'location-chicago'
  );
};

const openLocationFromPin = (pin) => {
  const location = pin.dataset.location;
  if (!location || !globeView || isLocationTransitioning) return;
  isLocationTransitioning = true;

  const pinRect = pin.getBoundingClientRect();
  const zoomX = ((pinRect.left + pinRect.width / 2) / window.innerWidth) * 100;
  const zoomY = ((pinRect.top + pinRect.height / 2) / window.innerHeight) * 100;

  globeView.style.setProperty('--zoom-x', `${zoomX}%`);
  globeView.style.setProperty('--zoom-y', `${zoomY}%`);

  clearLocationState();
  document.body.classList.add(`location-${location}`);

  // Ensure the browser paints the "before zoom" state first.
  void globeView.offsetWidth;
  window.requestAnimationFrame(() => {
    window.requestAnimationFrame(() => {
      document.body.classList.add('location-transition');
    });
  });

  let finished = false;
  const complete = () => {
    if (finished) return;
    finished = true;
    document.body.classList.add('show-location');
    isLocationTransitioning = false;
  };

  const onTransitionEnd = (event) => {
    if (event.target !== globeView || event.propertyName !== 'transform') return;
    globeView.removeEventListener('transitionend', onTransitionEnd);
    complete();
  };

  globeView.addEventListener('transitionend', onTransitionEnd);
  window.setTimeout(() => {
    globeView.removeEventListener('transitionend', onTransitionEnd);
    complete();
  }, 1050);
};

if (titleTrigger) {
  const revealGlobe = () => {
    clearLocationState();
    setMapMode('origins');
    document.body.classList.add('show-globe');
  };

  titleTrigger.addEventListener('click', revealGlobe);

  titleTrigger.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      revealGlobe();
    }
  });
}

if (homeButton) {
  homeButton.addEventListener('click', () => {
    isLocationTransitioning = false;
    clearLocationState();
    clearConnectionOverlay();
    lastOriginsPin = null;
    lastInfluencePin = null;
    document.body.classList.remove('show-globe');
  });
}

pins.forEach((pin) => {
  pin.addEventListener('click', async () => {
    const isOriginsPin = pin.classList.contains('origins-pin');
    const isInfluencePin = pin.classList.contains('influence-pin');

    if (isOriginsPin && currentMapMode !== 'origins') return;
    if (isInfluencePin && currentMapMode !== 'influence') return;
    if (isLocationTransitioning) return;

    if (isOriginsPin && lastOriginsPin && lastOriginsPin !== pin) {
      await animateConnectionBetweenPins(lastOriginsPin, pin);
    }

    if (isInfluencePin && lastInfluencePin && lastInfluencePin !== pin) {
      await animateConnectionBetweenPins(lastInfluencePin, pin);
    }

    if (isOriginsPin) {
      lastOriginsPin = pin;
    }

    if (isInfluencePin) {
      lastInfluencePin = pin;
    }

    openLocationFromPin(pin);
  });
});

if (originsModeTab) {
  originsModeTab.addEventListener('click', () => {
    setMapMode('origins');
  });
}

if (influenceModeTab) {
  influenceModeTab.addEventListener('click', () => {
    setMapMode('influence');
  });
}

locationBackButtons.forEach((button) => {
  button.addEventListener('click', () => {
    isLocationTransitioning = false;
    clearLocationState();
    document.body.classList.add('show-globe');
  });
});

const setupTimelineColorToggle = (toggle, screen, timelineImages) => {
  if (!toggle || !screen || timelineImages.length === 0) return;

  const preloadTasks = [];

  timelineImages.forEach((bwImg) => {
    const colorSrc = bwImg.dataset.colorSrc;
    if (!colorSrc || !bwImg.parentElement) return;

    bwImg.classList.add('timeline-image-bw');

    const colorImg = document.createElement('img');
    colorImg.className = 'timeline-image-color';
    colorImg.alt = bwImg.alt;
    colorImg.src = colorSrc;
    colorImg.decoding = 'async';
    colorImg.loading = 'eager';
    bwImg.parentElement.appendChild(colorImg);

    const decodePromise =
      typeof colorImg.decode === 'function'
        ? colorImg.decode().catch(() => {})
        : new Promise((resolve) => {
            colorImg.addEventListener('load', resolve, { once: true });
            colorImg.addEventListener('error', resolve, { once: true });
          });

    preloadTasks.push(decodePromise);
  });

  let colorAssetsReady = false;
  const readyPromise = Promise.all(preloadTasks).then(() => {
    colorAssetsReady = true;
  });

  toggle.addEventListener('click', async () => {
    const isColorMode = !screen.classList.contains('color-mode');

    if (isColorMode && !colorAssetsReady) {
      toggle.disabled = true;
      await readyPromise;
      toggle.disabled = false;
    }

    await new Promise((resolve) => requestAnimationFrame(resolve));
    screen.classList.toggle('color-mode', isColorMode);
    toggle.setAttribute('aria-checked', String(isColorMode));
  });
};

setupTimelineColorToggle(germanyColorToggle, germanyScreen, germanyTimelineImages);
setupTimelineColorToggle(
  massachusettsColorToggle,
  massachusettsScreen,
  massachusettsTimelineImages
);

setMapMode('origins');
