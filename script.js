const titleTrigger = document.querySelector('#titleTrigger');
const homeButton = document.querySelector('#homeButton');
const globeView = document.querySelector('.globe-view');
const pins = document.querySelectorAll('.map-pin');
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

const clearLocationState = () => {
  document.body.classList.remove(
    'location-transition',
    'show-location',
    'location-massachusetts',
    'location-germany'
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
    document.body.classList.remove('show-globe');
  });
}

pins.forEach((pin) => {
  pin.addEventListener('click', () => {
    openLocationFromPin(pin);
  });
});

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
