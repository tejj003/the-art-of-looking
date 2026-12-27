import { createArtSphere } from './sphere.js';

const sphereError = document.querySelector('#sphere-error');
const artDialog = document.querySelector('#art-dialog');
const aboutDialog = document.querySelector('#about-dialog');
const shareStatus = document.querySelector('#share-status');
const imageStage = document.querySelector('.detail-image-stage');
const zoomLayer = document.querySelector('.detail-zoom-layer');
const zoomIn = document.querySelector('#zoom-in');
const zoomOut = document.querySelector('#zoom-out');
const zoomReset = document.querySelector('#zoom-reset');
const zoomLevel = document.querySelector('#zoom-level');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
let artworks = [];
let currentArtwork = null;
let openedFromHash = false;
let sphere = null;
let imageRequest = 0;
let closeAnimation = null;
const zoomSteps = [1, 1.5, 2, 3, 4];
let zoomIndex = 0;
let panX = 0;
let panY = 0;
let panPointer = null;
let imageReady = false;

const originalStories = {
  'met-436105': {
    fact: 'The figure seated at the foot of the bed is Plato. He was not present when Socrates died; David included him as the writer who preserved the story.',
    description: 'Socrates reaches for a cup of hemlock after being condemned by an Athenian court. David painted the scene shortly before the French Revolution.',
    credit: 'Based on The Metropolitan Museum of Art collection record.',
  },
};

function setText(selector, text) {
  document.querySelector(selector).textContent = text;
}

function updateZoom() {
  const scale = zoomSteps[zoomIndex];
  const maxX = Math.max(0, (zoomLayer.offsetWidth * scale - imageStage.clientWidth) / 2);
  const maxY = Math.max(0, (zoomLayer.offsetHeight * scale - imageStage.clientHeight) / 2);
  panX = Math.max(-maxX, Math.min(maxX, panX));
  panY = Math.max(-maxY, Math.min(maxY, panY));
  zoomLayer.style.transform = `translate(${panX}px, ${panY}px) scale(${scale})`;
  imageStage.classList.toggle('is-zoomed', zoomIndex > 0);
  zoomLevel.textContent = `${Math.round(scale * 100)}%`;
  zoomOut.disabled = !imageReady || zoomIndex === 0;
  zoomIn.disabled = !imageReady || zoomIndex === zoomSteps.length - 1;
  zoomReset.disabled = !imageReady || zoomIndex === 0;
}

function resetZoom() {
  if (panPointer && imageStage.hasPointerCapture(panPointer.id)) imageStage.releasePointerCapture(panPointer.id);
  panPointer = null;
  imageStage.classList.remove('is-panning');
  zoomIndex = 0;
  panX = 0;
  panY = 0;
  updateZoom();
}

zoomIn.addEventListener('click', () => {
  if (imageReady && zoomIndex < zoomSteps.length - 1) { zoomIndex++; updateZoom(); }
});
zoomOut.addEventListener('click', () => {
  if (imageReady && zoomIndex > 0) { zoomIndex--; updateZoom(); }
});
zoomReset.addEventListener('click', resetZoom);
imageStage.addEventListener('pointerdown', (event) => {
  if (!imageReady || zoomIndex === 0 || !event.isPrimary || event.button !== 0) return;
  panPointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
  imageStage.setPointerCapture(event.pointerId);
  imageStage.classList.add('is-panning');
});
imageStage.addEventListener('pointermove', (event) => {
  if (!panPointer || panPointer.id !== event.pointerId) return;
  panX += event.clientX - panPointer.x;
  panY += event.clientY - panPointer.y;
  panPointer.x = event.clientX;
  panPointer.y = event.clientY;
  updateZoom();
});
function endPan(event) {
  if (!panPointer || panPointer.id !== event.pointerId) return;
  if (imageStage.hasPointerCapture(event.pointerId)) imageStage.releasePointerCapture(event.pointerId);
  panPointer = null;
  imageStage.classList.remove('is-panning');
}
imageStage.addEventListener('pointerup', endPan);
imageStage.addEventListener('pointercancel', endPan);
imageStage.addEventListener('lostpointercapture', endPan);
imageStage.addEventListener('keydown', (event) => {
  if (!imageReady) return;
  if (event.key === '+' || event.key === '=') zoomIndex = Math.min(zoomSteps.length - 1, zoomIndex + 1);
  else if (event.key === '-') zoomIndex = Math.max(0, zoomIndex - 1);
  else if (event.key === '0') { resetZoom(); event.preventDefault(); return; }
  else if (zoomIndex > 0 && event.key === 'ArrowLeft') panX += 50;
  else if (zoomIndex > 0 && event.key === 'ArrowRight') panX -= 50;
  else if (zoomIndex > 0 && event.key === 'ArrowUp') panY += 50;
  else if (zoomIndex > 0 && event.key === 'ArrowDown') panY -= 50;
  else return;
  event.preventDefault();
  updateZoom();
});
new ResizeObserver(() => { if (imageReady && artDialog.open) updateZoom(); }).observe(imageStage);

function openArtwork(item, updateUrl, origin = null) {
  if (closeAnimation) {
    closeAnimation.cancel();
    closeAnimation = null;
  }
  currentArtwork = item;
  const request = ++imageRequest;
  const image = document.querySelector('#detail-image');
  const imageStatus = document.querySelector('#detail-image-status');
  imageReady = false;
  resetZoom();
  image.getAnimations().forEach((animation) => animation.cancel());
  image.classList.remove('is-ready');
  imageStatus.textContent = 'Loading artwork...';
  image.alt = `${item.title}, ${item.artist}, ${item.date}`;
  setText('#detail-title', item.title);
  setText('#detail-artist', item.artist);
  setText('#detail-date', item.date);
  setText('#detail-image-caption', `${item.artist}, ${item.date}`);
  setText('#detail-medium', item.medium);
  setText('#detail-museum', item.museum);
  setText('#detail-location', `${item.location}${item.gallery ? ` / ${item.gallery}` : ''}`);
  const story = originalStories[item.id];
  const fact = story?.fact || item.fact;
  const description = story?.description || item.description;
  document.querySelector('#fact-section').hidden = !fact;
  document.querySelector('#description-section').hidden = !description;
  setText('#detail-fact', fact || '');
  setText('#detail-description', description || '');
  setText('#fact-credit', story?.credit || (fact ? 'From The Cleveland Museum of Art’s open-access collection record.' : ''));
  setText('#description-credit', story?.credit || (description ? 'From The Cleveland Museum of Art’s open-access collection record.' : ''));
  const fallback = document.querySelector('#detail-fallback');
  fallback.hidden = Boolean(fact || description);
  fallback.textContent = `Explore the museum record for the history, interpretation, and details of this work.`;
  const source = document.querySelector('#detail-source');
  source.href = item.source;
  setText('#detail-credit', `Image: ${item.museum}${item.credit ? `, ${item.credit}` : ''}. Open access / ${item.license}. Museum details may change.`);
  shareStatus.textContent = '';
  if (updateUrl) {
    history.pushState({ artwork: item.id }, '', `#art=${encodeURIComponent(item.id)}`);
    openedFromHash = false;
  }
  if (!artDialog.open) artDialog.showModal();
  sphere?.setDialogOpen(true);
  artDialog.scrollTop = 0;
  document.querySelector('.detail-copy').scrollTop = 0;
  image.onload = () => {
    if (request !== imageRequest) return;
    zoomLayer.style.setProperty('--image-ratio', image.naturalWidth / image.naturalHeight);
    imageReady = true;
    updateZoom();
    image.classList.add('is-ready');
    imageStatus.textContent = '';
    if (origin && origin.width && origin.height && !reduceMotion.matches) {
      const target = image.getBoundingClientRect();
      if (target.width && target.height) {
        image.animate([
          { transform: `translate(${origin.left + origin.width / 2 - target.left - target.width / 2}px, ${origin.top + origin.height / 2 - target.top - target.height / 2}px) scale(${origin.width / target.width}, ${origin.height / target.height})`, opacity: 0.65 },
          { transform: 'translate(0, 0) scale(1, 1)', opacity: 1 },
        ], { duration: 720, easing: 'cubic-bezier(.16, 1, .3, 1)' });
      }
    }
    const fullImage = new Image();
    fullImage.onload = () => {
      if (request === imageRequest) {
        image.onload = null;
        image.onerror = null;
        image.src = item.image;
      }
    };
    fullImage.onerror = () => {
      if (request === imageRequest) imageStatus.textContent = 'Full-size image unavailable. Showing preview.';
      console.error(`Could not load artwork image: ${item.id}`);
    };
    fullImage.src = item.image;
  };
  image.onerror = () => {
    if (request === imageRequest) imageStatus.textContent = 'Artwork image could not be loaded.';
    console.error(`Could not load artwork preview: ${item.id}`);
  };
  image.src = item.image.replace('assets/art/', 'assets/thumbs/');
}

function openFromUrl() {
  const hash = new URLSearchParams(location.hash.slice(1));
  const id = hash.get('art');
  sphereError.textContent = '';
  if (!id) {
    if (artDialog.open) artDialog.close();
    return;
  }
  const artwork = artworks.find((item) => item.id === id);
  if (artwork) {
    openedFromHash = true;
    openArtwork(artwork, false);
  } else {
    sphereError.textContent = 'Artwork not found. Explore the sphere instead.';
  }
}

artDialog.addEventListener('close', () => {
  imageRequest++;
  closeAnimation = null;
  sphere?.setDialogOpen(false);
  currentArtwork = null;
  if (location.hash.startsWith('#art=')) {
    if (!openedFromHash && history.state?.artwork) history.back();
    else history.replaceState(null, '', `${location.pathname}${location.search}`);
  }
  openedFromHash = false;
});
function closeArtwork() {
  if (!artDialog.open || closeAnimation) return;
  if (reduceMotion.matches) {
    artDialog.close();
    return;
  }
  closeAnimation = artDialog.animate(
    [{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(.985)' }],
    { duration: 240, easing: 'ease-in', fill: 'forwards' },
  );
  closeAnimation.onfinish = () => {
    artDialog.close();
    closeAnimation?.cancel();
    closeAnimation = null;
  };
}
document.querySelector('#close-art').addEventListener('click', closeArtwork);
artDialog.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    event.preventDefault();
    closeArtwork();
  }
});
artDialog.addEventListener('cancel', (event) => {
  event.preventDefault();
  closeArtwork();
});
window.addEventListener('popstate', openFromUrl);
window.addEventListener('hashchange', openFromUrl);

document.querySelector('#share-art').addEventListener('click', async () => {
  if (!currentArtwork) return;
  const url = new URL(location.href);
  url.hash = `art=${encodeURIComponent(currentArtwork.id)}`;
  try {
    await navigator.clipboard.writeText(url.href);
    shareStatus.textContent = 'Link copied.';
  } catch {
    shareStatus.textContent = `Copy this link from your address bar: ${url.href}`;
  }
});

document.querySelector('#about-button').addEventListener('click', () => {
  aboutDialog.showModal();
  sphere?.setDialogOpen(true);
});
document.querySelector('#close-about').addEventListener('click', () => aboutDialog.close());
aboutDialog.addEventListener('close', () => sphere?.setDialogOpen(false));

try {
  const response = await fetch('./artworks.json');
  if (!response.ok) throw new Error(`Collection request failed (${response.status})`);
  const data = await response.json();
  if (!Array.isArray(data) || !data.length) throw new Error('Collection is empty or invalid');
  artworks = data;
  document.querySelector('#sphere-count').textContent = `${artworks.length} WORKS OF ART`;
  try {
    sphere = createArtSphere(document.querySelector('#art-sphere'), artworks, (item, origin) => openArtwork(item, true, origin));
  } catch (error) {
    document.querySelector('#sphere-status').textContent = `${error.message} Please refresh the page.`;
    console.error('Interactive sphere failed to start:', error);
  }
  openFromUrl();
} catch (error) {
  document.querySelector('#sphere-count').textContent = 'COLLECTION UNAVAILABLE';
  document.querySelector('#sphere-status').textContent = '';
  sphereError.textContent = `The collection could not be loaded. Please refresh the page. ${error.message}`;
  console.error('Collection failed to load:', error);
}

