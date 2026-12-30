import { createArtSphere } from './sphere.js';
import { dailyArtwork, guidedLooking, moods, relatedArtworks, surpriseArtwork } from './discovery.js';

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
const browseDialog = document.querySelector('#browse-dialog');
const browseContent = document.querySelector('#browse-content');
const browseStatus = document.querySelector('#browse-status');
const guideSection = document.querySelector('#guide-section');
const mobileLayout = matchMedia('(max-width: 600px)');
function positionGuide() {
  if (mobileLayout.matches) document.querySelector('.detail').prepend(guideSection);
  else document.querySelector('#fact-section').before(guideSection);
}
mobileLayout.addEventListener('change', positionGuide);
positionGuide();
const exploreMenu = document.querySelector('.explore-menu');
const exploreSummary = exploreMenu.querySelector('summary');
exploreMenu.addEventListener('click', (event) => {
  if (!event.target.closest('.explore-links button')) return;
  exploreMenu.open = false;
  exploreSummary.focus();
}, true);
exploreMenu.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || !exploreMenu.open) return;
  event.preventDefault();
  event.stopPropagation();
  exploreMenu.open = false;
  exploreSummary.focus();
});
document.addEventListener('pointerdown', (event) => {
  if (exploreMenu.open && !exploreMenu.contains(event.target)) exploreMenu.open = false;
});
const storageKey = 'the-art-of-looking';
const discoveryButtons = [...document.querySelectorAll('#mood-button, #guided-button, #grid-button, #daily-button, #surprise-button')];
discoveryButtons.forEach((button) => { button.disabled = true; });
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
let savedIds = [];
let recentIds = [];
let storageAvailable = true;
let currentMood = null;
try {
  const saved = JSON.parse(localStorage.getItem(`${storageKey}:saved`) || '[]');
  const recent = JSON.parse(localStorage.getItem(`${storageKey}:recent`) || '[]');
  if (!Array.isArray(saved) || !Array.isArray(recent) || !saved.every((id) => typeof id === 'string') || !recent.every((id) => typeof id === 'string')) throw new Error('Invalid saved gallery data');
  savedIds = saved;
  recentIds = recent;
} catch (error) {
  storageAvailable = false;
  console.error('Could not read gallery storage:', error);
}

function saveLocal(key, value) {
  if (!storageAvailable) return false;
  try {
    localStorage.setItem(`${storageKey}:${key}`, JSON.stringify(value));
    return true;
  } catch (error) {
    storageAvailable = false;
    console.error('Could not save gallery data:', error);
    sphereError.textContent = 'Browser storage is unavailable. Saved artworks and recently viewed works cannot be kept on this device.';
    return false;
  }
}

function updatePersonalControls() {
  const savedButton = document.querySelector('#saved-button');
  savedButton.hidden = !savedIds.length;
  setText('#saved-count', `(${savedIds.length})`);
  document.querySelector('#recent-button').hidden = !recentIds.length;
  const saveButton = document.querySelector('#save-art');
  const isSaved = currentArtwork && savedIds.includes(currentArtwork.id);
  saveButton.setAttribute('aria-pressed', String(Boolean(isSaved)));
  saveButton.textContent = isSaved ? 'SAVED ✓' : 'SAVE ARTWORK';
  saveButton.disabled = !storageAvailable;
}

function rememberArtwork(item) {
  recentIds = [item.id, ...recentIds.filter((id) => id !== item.id)].slice(0, 20);
  saveLocal('recent', recentIds);
  updatePersonalControls();
}

function renderDescription(text) {
  const container = document.querySelector('#detail-description');
  container.replaceChildren();
  if (!text) return;
  const sentences = typeof Intl.Segmenter === 'function'
    ? [...new Intl.Segmenter('en', { granularity: 'sentence' }).segment(text)].map((part) => part.segment)
    : [text];
  for (let i = 0; i < sentences.length; i += 3) {
    const paragraph = document.createElement('p');
    paragraph.className = 'detail-description';
    paragraph.textContent = sentences.slice(i, i + 3).join('').trim();
    container.append(paragraph);
  }
}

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
  const alreadyOpen = artDialog.open;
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
  const guide = guidedLooking[item.id];
  document.querySelector('#daily-observation').hidden = Boolean(guide) || dailyArtwork(artworks)?.id !== item.id;
  guideSection.hidden = !guide;
  setText('#guide-question', guide?.question || '');
  setText('#guide-prompt', guide?.prompt || '');
  setText('#guide-hint', guide?.hint || '');
  setText('#guide-answer', guide?.answer || '');
  document.querySelector('#guide-hint').hidden = true;
  document.querySelector('#guide-answer').hidden = true;
  document.querySelector('#guide-credit').hidden = true;
  document.querySelector('#guide-hint-button').setAttribute('aria-expanded', 'false');
  document.querySelector('#guide-show-button').setAttribute('aria-expanded', 'false');
  document.querySelector('#guide-show-button').disabled = true;
  document.querySelector('#fact-section').hidden = !fact || Boolean(guide?.hideFact);
  document.querySelector('#description-section').hidden = !description;
  setText('#detail-fact', fact || '');
  renderDescription(description);
  setText('#fact-credit', story?.credit || (fact ? 'From The Cleveland Museum of Art’s open-access collection record.' : ''));
  setText('#description-credit', story?.credit || (description ? 'From The Cleveland Museum of Art’s open-access collection record.' : ''));
  const fallback = document.querySelector('#detail-fallback');
  fallback.hidden = Boolean(fact || description);
  fallback.textContent = `Explore the museum record for the history, interpretation, and details of this work.`;
  const source = document.querySelector('#detail-source');
  source.href = item.source;
  setText('#detail-credit', `Image: ${item.museum}${item.credit ? `, ${item.credit}` : ''}. Open access / ${item.license}. Museum details may change.`);
  shareStatus.textContent = '';
  if (!storageAvailable) shareStatus.textContent = 'Browser storage is unavailable. Saved artworks and recently viewed works cannot be kept on this device.';
  if (updateUrl) {
    if (alreadyOpen) history.replaceState(history.state, '', `#art=${encodeURIComponent(item.id)}`);
    else {
      history.pushState({ artwork: item.id }, '', `#art=${encodeURIComponent(item.id)}`);
      openedFromHash = false;
    }
  }
  if (!artDialog.open) artDialog.showModal();
  const backButton = document.querySelector('#close-art');
  const returnLabel = browseDialog.open ? 'Back to results' : 'Back to gallery';
  backButton.lastChild.textContent = ` ${returnLabel}`;
  backButton.setAttribute('aria-label', returnLabel);
  rememberArtwork(item);
  renderRelated(item);
  sphere?.setDialogOpen(true);
  artDialog.scrollTop = 0;
  const detailCopy = document.querySelector('.detail-copy');
  detailCopy.scrollTop = 0;
  if (alreadyOpen && origin) {
    document.querySelector('#detail-title').focus({ preventScroll: true });
    if (!reduceMotion.matches) {
      detailCopy.getAnimations().forEach((animation) => animation.cancel());
      detailCopy.animate(
        [{ opacity: 0.6, transform: 'translateY(10px)' }, { opacity: 1, transform: 'translateY(0)' }],
        { duration: 480, easing: 'cubic-bezier(.16, 1, .3, 1)' },
      );
    }
  }
  image.onload = () => {
    if (request !== imageRequest) return;
    zoomLayer.style.setProperty('--image-ratio', image.naturalWidth / image.naturalHeight);
    imageReady = true;
    updateZoom();
    document.querySelector('#guide-show-button').disabled = !guide;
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
  sphere?.setDialogOpen(browseDialog.open || aboutDialog.open);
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

function artworkTile(item, reason = '', guided = false) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = guided ? 'artwork-tile is-guided-tile' : 'artwork-tile';
  const image = document.createElement('img');
  image.src = item.image.replace('assets/art/', 'assets/thumbs/');
  image.alt = '';
  image.loading = 'lazy';
  const title = document.createElement('strong');
  title.textContent = item.title;
  const label = document.createElement('span');
  label.textContent = reason ? [item.artist, item.date].filter(Boolean).join(' · ') : item.artist;
  button.append(image, title, label);
  if (reason) {
    const connection = document.createElement('span');
    connection.textContent = reason;
    button.append(connection);
  }
  if (guided) {
    const prompt = document.createElement('span');
    prompt.className = 'artwork-guide-prompt';
    prompt.textContent = guidedLooking[item.id].question;
    button.append(prompt);
  }
  button.addEventListener('click', () => {
    const origin = artDialog.open && !browseDialog.open ? image.getBoundingClientRect() : null;
    if (currentMood && !currentMood.ids.includes(item.id)) setMood(null);
    openArtwork(item, true, origin);
  });
  return button;
}

function renderRelated(item) {
  const container = document.querySelector('#related-artworks');
  container.replaceChildren(...relatedArtworks(item, artworks).map(({ item: related, reason }) => artworkTile(related, reason)));
}

function openBrowse(title, intro) {
  setText('#browse-title', title);
  setText('#browse-intro', intro);
  browseDialog.classList.remove('is-artwork-grid');
  browseContent.replaceChildren();
  browseStatus.textContent = '';
  browseDialog.append(browseStatus);
  browseDialog.showModal();
  sphere?.setDialogOpen(true);
}

function showArtworkGrid(title, intro, items, { guided = false } = {}) {
  openBrowse(title, intro);
  browseDialog.classList.add('is-artwork-grid');
  const searchForm = document.createElement('form');
  searchForm.className = 'browse-search';
  searchForm.setAttribute('role', 'search');
  searchForm.setAttribute('aria-label', 'Search artworks');
  const searchLabel = document.createElement('label');
  searchLabel.className = 'sr-only';
  searchLabel.htmlFor = 'browse-search';
  searchLabel.textContent = 'Search artworks or artists';
  const search = document.createElement('input');
  search.id = 'browse-search';
  search.type = 'search';
  search.placeholder = 'Search art or artist';
  const searchButton = document.createElement('button');
  searchButton.type = 'submit';
  const searchIcon = document.createElement('span');
  searchIcon.className = 'browse-search-icon';
  searchIcon.setAttribute('aria-hidden', 'true');
  searchButton.append(searchIcon, document.createTextNode('Search'));
  const grid = document.createElement('div');
  grid.className = guided ? 'browse-grid is-guided-grid' : 'browse-grid';
  function render() {
    const query = search.value.trim().toLocaleLowerCase();
    const matches = items.filter((item) => `${item.title} ${item.artist}`.toLocaleLowerCase().includes(query));
    grid.replaceChildren(...matches.map((item) => artworkTile(item, '', guided)));
    browseStatus.textContent = matches.length ? `${matches.length} artwork${matches.length === 1 ? '' : 's'}` : 'No artworks found.';
  }
  search.addEventListener('input', render);
  searchForm.addEventListener('submit', (event) => {
    event.preventDefault();
    render();
  });
  searchForm.append(searchLabel, search, searchButton);
  browseContent.append(searchForm, browseStatus, grid);
  render();
}

document.querySelector('#grid-button').addEventListener('click', () => {
  const items = currentMood ? artworks.filter((item) => currentMood.ids.includes(item.id)) : artworks;
  showArtworkGrid(currentMood ? currentMood.label : 'Explore the collection', 'Search by artwork or artist, or select a work to look closer.', items);
});
document.querySelector('#saved-button').addEventListener('click', () => {
  const items = savedIds.map((id) => artworks.find((item) => item.id === id)).filter(Boolean);
  showArtworkGrid('My gallery', 'Your saved artworks stay in this browser on this device. Clearing browser data will remove them.', items);
});
document.querySelector('#recent-button').addEventListener('click', () => {
  const items = recentIds.map((id) => artworks.find((item) => item.id === id)).filter(Boolean);
  showArtworkGrid('Recently viewed', 'The artworks you looked at most recently on this device.', items);
});
document.querySelector('#close-browse').addEventListener('click', () => browseDialog.close());
browseDialog.addEventListener('close', () => sphere?.setDialogOpen(artDialog.open || aboutDialog.open));

function setMood(mood) {
  currentMood = mood;
  const items = mood ? artworks.filter((item) => mood.ids.includes(item.id)) : artworks;
  sphere?.setItems(items);
  const status = document.querySelector('#mood-status');
  status.replaceChildren();
  status.hidden = !mood;
  if (mood) {
    status.append(document.createTextNode(`${mood.label} (${items.length} works)`));
    if (items.some((item) => item.width && item.height && Math.max(item.width / item.height, item.height / item.width) > 2.5)) {
      status.append(document.createTextNode(' · Long works shown as details'));
    }
    const clear = document.createElement('button');
    clear.type = 'button';
    clear.textContent = 'Show all artworks';
    clear.addEventListener('click', () => setMood(null));
    status.append(clear);
  }
}
document.querySelector('#mood-button').addEventListener('click', () => {
  openBrowse('Explore by mood', 'Choose a feeling and the sphere will gather a small selection of artworks.');
  const list = document.createElement('div');
  list.className = 'mood-list';
  moods.forEach((mood, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-pressed', String(currentMood?.id === mood.id));
    button.style.setProperty('--mood-index', index);
    const label = document.createElement('span');
    label.textContent = mood.label;
    const description = document.createElement('span');
    description.textContent = mood.description;
    button.append(label, description);
    button.addEventListener('click', () => { browseDialog.close(); setMood(mood); });
    list.append(button);
  });
  browseContent.append(list);
});
document.querySelector('#guided-button').addEventListener('click', () => {
  const items = Object.keys(guidedLooking).map((id) => artworks.find((item) => item.id === id)).filter(Boolean);
  showArtworkGrid(
    'Guided looking',
    'Choose a painting and follow its question. Hints and reveals help you notice details in the work.',
    items,
    { guided: true },
  );
});

async function openDiscovery(item, animateSphere) {
  if (!item) return;
  if (currentMood && !currentMood.ids.includes(item.id)) setMood(null);
  if (animateSphere && sphere && !artDialog.open) {
    const completed = await sphere.focusArtwork(item);
    if (!completed) return;
  }
  openArtwork(item, true);
}
document.querySelector('#surprise-button').addEventListener('click', async (event) => {
  const button = event.currentTarget;
  button.disabled = true;
  try { await openDiscovery(surpriseArtwork(currentMood ? artworks.filter((item) => currentMood.ids.includes(item.id)) : artworks, recentIds), true); }
  finally { button.disabled = false; }
});
document.querySelector('#surprise-again').addEventListener('click', () => openDiscovery(surpriseArtwork(artworks, recentIds), false));
document.querySelector('#daily-button').addEventListener('click', () => openDiscovery(dailyArtwork(artworks), true));

document.querySelector('#save-art').addEventListener('click', () => {
  if (!currentArtwork) return;
  const next = savedIds.includes(currentArtwork.id) ? savedIds.filter((id) => id !== currentArtwork.id) : [currentArtwork.id, ...savedIds];
  if (saveLocal('saved', next)) {
    savedIds = next;
    updatePersonalControls();
    shareStatus.textContent = savedIds.includes(currentArtwork.id) ? 'Saved in this browser on this device.' : 'Removed from your gallery.';
  } else {
    updatePersonalControls();
    shareStatus.textContent = 'Could not save. Browser storage is unavailable.';
  }
});
function navigateArtwork(direction) {
  const items = currentMood ? artworks.filter((item) => currentMood.ids.includes(item.id)) : artworks;
  const index = items.findIndex((item) => item.id === currentArtwork?.id);
  if (index >= 0 && items.length) openArtwork(items[(index + direction + items.length) % items.length], true);
}
document.querySelector('#previous-art').addEventListener('click', () => navigateArtwork(-1));
document.querySelector('#next-art').addEventListener('click', () => navigateArtwork(1));

document.querySelector('#guide-hint-button').addEventListener('click', (event) => {
  const hint = document.querySelector('#guide-hint');
  hint.hidden = false;
  if (!reduceMotion.matches) hint.animate(
    [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'translateY(0)' }],
    { duration: 280, easing: 'cubic-bezier(.16,1,.3,1)' },
  );
  event.currentTarget.setAttribute('aria-expanded', 'true');
});
document.querySelector('#guide-show-button').addEventListener('click', () => {
  const guide = guidedLooking[currentArtwork?.id];
  if (!guide || !imageReady) return;
  const from = getComputedStyle(zoomLayer).transform;
  zoomIndex = 3;
  const scale = zoomSteps[zoomIndex];
  panX = (.5 - guide.x) * zoomLayer.offsetWidth * scale;
  panY = (.5 - guide.y) * zoomLayer.offsetHeight * scale;
  updateZoom();
  if (!reduceMotion.matches) zoomLayer.animate([{ transform: from }, { transform: zoomLayer.style.transform }], { duration: 650, easing: 'cubic-bezier(.16,1,.3,1)' });
  const answer = document.querySelector('#guide-answer');
  answer.hidden = false;
  if (!reduceMotion.matches) answer.animate(
    [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'translateY(0)' }],
    { duration: 340, easing: 'cubic-bezier(.16,1,.3,1)' },
  );
  document.querySelector('#guide-show-button').setAttribute('aria-expanded', 'true');
  const credit = document.querySelector('#guide-credit');
  credit.hidden = false;
  if (!reduceMotion.matches) credit.animate(
    [{ opacity: 0 }, { opacity: 1 }],
    { duration: 340, delay: 100, easing: 'ease-out' },
  );
  imageStage.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'center' });
});

const fullscreenButton = document.querySelector('#fullscreen-art');
const imageWrap = document.querySelector('.detail-image-wrap');
if (!document.fullscreenEnabled || !imageWrap.requestFullscreen) {
  fullscreenButton.disabled = true;
  fullscreenButton.textContent = 'FULLSCREEN UNAVAILABLE';
}
fullscreenButton.addEventListener('click', async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await imageWrap.requestFullscreen();
  } catch (error) {
    document.querySelector('#detail-image-status').textContent = 'Fullscreen is unavailable on this device.';
    console.error('Fullscreen failed:', error);
  }
});
document.addEventListener('fullscreenchange', () => {
  fullscreenButton.textContent = document.fullscreenElement ? 'EXIT FULLSCREEN' : 'FULLSCREEN';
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
  discoveryButtons.forEach((button) => { button.disabled = false; });
  document.querySelector('#sphere-count').textContent = `${artworks.length} WORKS OF ART`;
  try {
    sphere = createArtSphere(document.querySelector('#art-sphere'), artworks, (item, origin) => openArtwork(item, true, origin));
  } catch (error) {
    document.querySelector('#sphere-status').textContent = `${error.message} Please refresh the page.`;
    console.error('Interactive sphere failed to start:', error);
  }
  openFromUrl();
  updatePersonalControls();
  if (!storageAvailable) sphereError.textContent = 'Browser storage is unavailable. Saved artworks and recently viewed works cannot be kept on this device.';
} catch (error) {
  document.querySelector('#sphere-count').textContent = 'COLLECTION UNAVAILABLE';
  document.querySelector('#sphere-status').textContent = '';
  sphereError.textContent = `The collection could not be loaded. Please refresh the page. ${error.message}`;
  console.error('Collection failed to load:', error);
}

