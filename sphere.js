export function moodTileLayout(entry, index, count, width, height, radius) {
  const columns = Math.min(3, count);
  const rows = Math.ceil(count / columns);
  const cellWidth = Math.min(width * .84, radius * 2.1) / columns;
  const cellHeight = Math.min(height * .72, radius * 1.65) / rows;
  const row = Math.floor(index / columns);
  const rowCount = Math.min(columns, count - row * columns);
  const column = index % columns;
  const centerX = width / 2 + (column - (rowCount - 1) / 2) * cellWidth;
  const centerY = height / 2 + (row - (rows - 1) / 2) * cellHeight;
  const image = entry.image || entry.point.image;
  const aspect = image.naturalWidth / image.naturalHeight;
  const previewAspect = aspect > 2.5 ? 1.6 : aspect < 1 / 2.5 ? 1 / 1.6 : aspect;
  const maxWidth = cellWidth * .78;
  const maxHeight = cellHeight * .78;
  const imageWidth = Math.min(maxWidth, maxHeight * previewAspect);
  const imageHeight = imageWidth / previewAspect;
  const offsetX = Math.max(-1, Math.min(1, (entry.x - width / 2) / radius)) * cellWidth * .08;
  const offsetY = Math.max(-1, Math.min(1, (entry.y - height / 2) / radius)) * cellHeight * .08;
  const sourceWidth = Math.min(image.naturalWidth, image.naturalHeight * previewAspect);
  const sourceHeight = Math.min(image.naturalHeight, image.naturalWidth / previewAspect);
  return {
    x: centerX + offsetX - imageWidth / 2,
    y: centerY + offsetY - imageHeight / 2,
    width: imageWidth,
    height: imageHeight,
    sourceX: (image.naturalWidth - sourceWidth) * (aspect > 2.5 ? .2 : .5),
    sourceY: (image.naturalHeight - sourceHeight) / 2,
    sourceWidth,
    sourceHeight,
  };
}

export function createArtSphere(canvas, items, onSelect) {
  const context = canvas.getContext('2d', { alpha: false });
  if (!context) throw new Error('Your browser could not start the interactive gallery.');

  const status = document.querySelector('#sphere-status');
  const hoverLabel = document.querySelector('#sphere-hover');
  const motionButton = document.querySelector('#motion-toggle');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  const points = items.map((item) => ({ item, x: 0, y: 0, z: 0, image: null }));
  let visiblePoints = points;
  let highlightedIds = null;
  let highlightedOrder = new Map();
  let layoutAnimation = null;
  function distribute(list) {
    list.forEach((point, index) => {
      const y = 1 - (index + 0.5) * 2 / list.length;
      const ring = Math.sqrt(1 - y * y);
      const angle = index * goldenAngle;
      Object.assign(point, { x: Math.cos(angle) * ring, y, z: Math.sin(angle) * ring });
    });
  }
  distribute(points);
  let width = 0;
  let height = 0;
  let angleX = 0.16;
  let angleY = 0.35;
  let velocityX = 0;
  let velocityY = 0;
  let lastTime = 0;
  let raf = 0;
  let shown = true;
  let dialogOpen = false;
  let paused = reducedMotion.matches;
  let dragging = null;
  let hovered = null;
  let hitAreas = [];
  let loaded = 0;
  let failed = 0;
  let focusing = false;
  let focusToken = 0;

  function updateMotionButton() {
    motionButton.setAttribute('aria-pressed', String(paused));
    motionButton.innerHTML = paused ? 'RESUME ROTATION <span>▶</span>' : 'PAUSE ROTATION <span>Ⅱ</span>';
  }
  updateMotionButton();

  function invalidate() {
    if (!raf && shown && !document.hidden) raf = requestAnimationFrame(draw);
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    width = rect.width;
    height = rect.height;
    const pixelWidth = Math.round(width * ratio);
    const pixelHeight = Math.round(height * ratio);
    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
    }
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    invalidate();
  }

  function project(point, radius) {
    const sinY = Math.sin(angleY), cosY = Math.cos(angleY);
    const sinX = Math.sin(angleX), cosX = Math.cos(angleX);
    const x = point.x * cosY + point.z * sinY;
    const z1 = -point.x * sinY + point.z * cosY;
    const y = point.y * cosX - z1 * sinX;
    const z = point.y * sinX + z1 * cosX;
    const perspective = 3.4 / (3.4 - z * 0.65);
    return { point, x: width / 2 + x * radius * perspective, y: height / 2 - y * radius * perspective, z, perspective };
  }

  function interpolateSpherePoint(start, target, progress) {
    const dot = Math.max(-1, Math.min(1, start.x * target.x + start.y * target.y + start.z * target.z));
    if (dot > 0.9995) {
      const x = start.x + (target.x - start.x) * progress;
      const y = start.y + (target.y - start.y) * progress;
      const z = start.z + (target.z - start.z) * progress;
      const length = Math.hypot(x, y, z) || 1;
      return { x: x / length, y: y / length, z: z / length };
    }
    if (dot < -0.9995) {
      const basis = Math.abs(start.x) < 0.8 ? { x: 1, y: 0, z: 0 } : { x: 0, y: 1, z: 0 };
      let x = start.y * basis.z - start.z * basis.y;
      let y = start.z * basis.x - start.x * basis.z;
      let z = start.x * basis.y - start.y * basis.x;
      const length = Math.hypot(x, y, z) || 1;
      x /= length;
      y /= length;
      z /= length;
      const angle = Math.PI * progress;
      return { x: start.x * Math.cos(angle) + x * Math.sin(angle), y: start.y * Math.cos(angle) + y * Math.sin(angle), z: start.z * Math.cos(angle) + z * Math.sin(angle) };
    }
    const angle = Math.acos(dot);
    const divisor = Math.sin(angle);
    const from = Math.sin((1 - progress) * angle) / divisor;
    const to = Math.sin(progress * angle) / divisor;
    return {
      x: start.x * from + target.x * to,
      y: start.y * from + target.y * to,
      z: start.z * from + target.z * to,
    };
  }

  function draw(now) {
    raf = 0;
    const dt = lastTime ? Math.min((now - lastTime) / 1000, 0.04) : 0;
    lastTime = now;
    if (layoutAnimation) {
      const progress = layoutAnimation.duration
        ? Math.min(1, (now - layoutAnimation.startedAt) / layoutAnimation.duration)
        : 1;
      const eased = 1 - (1 - progress) ** 3;
      layoutAnimation.points.forEach(({ point, start, target }) => {
        Object.assign(point, progress === 1 ? target : interpolateSpherePoint(start, target, eased));
      });
      if (progress === 1) layoutAnimation = null;
    }
    if (!dialogOpen && !dragging && !focusing) {
      angleX += velocityX * dt;
      angleY += (velocityY + (paused ? 0 : 0.075)) * dt;
      const damping = Math.exp(-3.2 * dt);
      velocityX *= damping;
      velocityY *= damping;
      if (Math.abs(velocityX) < 0.001) velocityX = 0;
      if (Math.abs(velocityY) < 0.001) velocityY = 0;
    }
    context.fillStyle = '#141411';
    context.fillRect(0, 0, width, height);
    const radius = Math.min(width * (width <= 600 ? 0.49 : 0.43), height * 0.43);
    const projected = visiblePoints.filter((point) => point.image).map((point) => project(point, radius)).sort((a, b) => {
      const priority = Number(Boolean(highlightedIds?.has(a.point.item.id))) - Number(Boolean(highlightedIds?.has(b.point.item.id)));
      return priority || a.z - b.z;
    });
    hitAreas = [];
    for (const entry of projected) {
      const highlighted = highlightedIds?.has(entry.point.item.id);
      const image = highlighted && entry.point.moodImage ? entry.point.moodImage : entry.point.image;
      const aspect = image.naturalWidth / image.naturalHeight;
      const size = radius * (highlighted ? .30 : .19) * entry.perspective;
      let imageWidth = aspect > 1 ? size : size * aspect;
      let imageHeight = aspect > 1 ? size / aspect : size;
      let x = entry.x - imageWidth / 2;
      let y = entry.y - imageHeight / 2;
      if (highlighted) {
        const tile = moodTileLayout({ ...entry, image }, highlightedOrder.get(entry.point.item.id), highlightedIds.size, width, height, radius);
        const progress = layoutAnimation
          ? 1 - (1 - Math.min(1, (now - layoutAnimation.startedAt) / layoutAnimation.duration)) ** 3
          : 1;
        x += (tile.x - x) * progress;
        y += (tile.y - y) * progress;
        imageWidth += (tile.width - imageWidth) * progress;
        imageHeight += (tile.height - imageHeight) * progress;
        context.globalAlpha = 1;
        context.drawImage(image, tile.sourceX, tile.sourceY, tile.sourceWidth, tile.sourceHeight, x, y, imageWidth, imageHeight);
        hitAreas.push({ item: entry.point.item, x, y, width: imageWidth, height: imageHeight, z: entry.z });
        continue;
      }
      context.globalAlpha = highlightedIds
        ? .12
        : Math.max(0.25, Math.min(1, 0.52 + entry.z * 0.48));
      context.drawImage(image, x, y, imageWidth, imageHeight);
      if (!highlightedIds || highlighted) hitAreas.push({ item: entry.point.item, x, y, width: imageWidth, height: imageHeight, z: entry.z });
    }
    context.globalAlpha = 1;
    if (shown && !document.hidden && !dialogOpen && (layoutAnimation || !paused || dragging || velocityX || velocityY)) invalidate();
  }

  function imageAt(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    for (let i = hitAreas.length - 1; i >= 0; i--) {
      const box = hitAreas[i];
      const padding = width <= 600 && box.z > 0 ? 4 : 0;
      if (x >= box.x - padding && x <= box.x + box.width + padding && y >= box.y - padding && y <= box.y + box.height + padding) return box;
    }
    return null;
  }

  function showHover(item) {
    if (item === hovered) return;
    hovered = item;
    canvas.style.cursor = item ? 'pointer' : 'grab';
    hoverLabel.textContent = item ? `${item.title} / ${item.artist}` : '';
  }

  canvas.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    focusToken++;
    focusing = false;
    dragging = { x: event.clientX, y: event.clientY, startX: event.clientX, startY: event.clientY, moved: false };
    velocityX = 0;
    velocityY = 0;
    canvas.setPointerCapture(event.pointerId);
    canvas.style.cursor = 'grabbing';
    invalidate();
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!dragging) {
      showHover(imageAt(event.clientX, event.clientY)?.item || null);
      return;
    }
    const dx = event.clientX - dragging.x;
    const dy = event.clientY - dragging.y;
    dragging.moved ||= Math.hypot(event.clientX - dragging.startX, event.clientY - dragging.startY) > 5;
    angleY += dx * 0.006;
    angleX += dy * 0.006;
    velocityY = Math.max(-2.2, Math.min(2.2, dx * 0.045));
    velocityX = Math.max(-2.2, Math.min(2.2, dy * 0.045));
    dragging.x = event.clientX;
    dragging.y = event.clientY;
    invalidate();
  });
  function finishPointer(event, cancelled = false) {
    if (!dragging) return;
    const wasClick = !dragging.moved;
    dragging = null;
    if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
    const area = !cancelled && wasClick ? imageAt(event.clientX, event.clientY) : null;
    if (paused) { velocityX = 0; velocityY = 0; }
    canvas.style.cursor = 'grab';
    if (area) onSelect(area.item, viewportRect(area));
    invalidate();
  }
  canvas.addEventListener('pointerup', (event) => finishPointer(event));
  canvas.addEventListener('pointercancel', (event) => finishPointer(event, true));
  canvas.addEventListener('pointerleave', () => { if (!dragging) showHover(null); });
  canvas.addEventListener('wheel', (event) => {
    event.preventDefault();
    const factor = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? height : 1;
    if (paused) {
      angleY += event.deltaY * factor * 0.0015;
      angleX += event.deltaX * factor * 0.0015;
    } else {
      velocityY = Math.max(-3, Math.min(3, velocityY + event.deltaY * factor * 0.004));
      velocityX = Math.max(-2, Math.min(2, velocityX + event.deltaX * factor * 0.004));
    }
    invalidate();
  }, { passive: false });
  canvas.addEventListener('keydown', (event) => {
    const step = 0.2;
    if (event.key === 'ArrowLeft') angleY -= step;
    else if (event.key === 'ArrowRight') angleY += step;
    else if (event.key === 'ArrowUp') angleX -= step;
    else if (event.key === 'ArrowDown') angleX += step;
    else if (event.key === 'Enter' || event.key === ' ') {
      const centered = hitAreas.filter((area) => highlightedIds || area.z > 0).sort((a, b) => {
        const dist = (area) => Math.hypot(area.x + area.width / 2 - width / 2, area.y + area.height / 2 - height / 2);
        return dist(a) - dist(b);
      })[0];
      if (centered) onSelect(centered.item, viewportRect(centered));
    } else return;
    event.preventDefault();
    invalidate();
  });
  motionButton.addEventListener('click', () => {
    paused = !paused;
    velocityX = 0;
    velocityY = 0;
    updateMotionButton();
    invalidate();
  });

  function viewportRect(area) {
    const rect = canvas.getBoundingClientRect();
    return { left: rect.left + area.x, top: rect.top + area.y, width: area.width, height: area.height };
  }
  reducedMotion.addEventListener('change', (event) => {
    paused = event.matches;
    velocityX = 0;
    velocityY = 0;
    updateMotionButton();
    invalidate();
  });

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas);
  window.addEventListener('resize', resize);
  let resolutionQuery;
  function watchPixelRatio() {
    if (resolutionQuery) resolutionQuery.removeEventListener('change', watchPixelRatio);
    resolutionQuery = matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`);
    resolutionQuery.addEventListener('change', watchPixelRatio);
    resize();
  }
  watchPixelRatio();
  document.addEventListener('visibilitychange', () => {
    lastTime = 0;
    if (!document.hidden) { resize(); invalidate(); }
  });
  const visibilityObserver = new IntersectionObserver(([entry]) => {
    shown = entry.isIntersecting;
    lastTime = 0;
    if (shown) invalidate();
  });
  visibilityObserver.observe(canvas);

  const loadQueue = points.slice().sort((a, b) => project(b, 1).z - project(a, 1).z);
  let next = 0;
  function loadNext() {
    if (next >= loadQueue.length) return;
    const point = loadQueue[next++];
    const image = new Image();
    image.decoding = 'async';
    image.onload = () => {
      point.image = image;
      loaded++;
      status.textContent = loaded === points.length - failed
        ? (failed ? `${failed} artwork images could not be loaded.` : '')
        : `Loading artworks ${loaded} / ${points.length}`;
      invalidate();
      loadNext();
    };
    image.onerror = () => {
      failed++;
      console.error(`Could not load artwork thumbnail: ${point.item.id}`);
      status.textContent = `${failed} artwork image${failed === 1 ? '' : 's'} could not be loaded.`;
      loadNext();
    };
    image.src = point.item.image.replace('assets/art/', 'assets/thumbs/');
  }
  for (let i = 0; i < Math.min(12, points.length); i++) loadNext();
  resize();
  return {
    setItems(selected) {
      focusToken++;
      focusing = false;
      const starts = points.map((point) => ({ point, start: { x: point.x, y: point.y, z: point.z } }));
      const ids = new Set(selected.map((item) => item.id));
      highlightedIds = ids.size === points.length ? null : ids;
      highlightedOrder = new Map(selected.map((item, index) => [item.id, index]));
      visiblePoints = points;
      distribute(points);
      if (highlightedIds) {
        const selectedPoints = points.filter((point) => ids.has(point.item.id));
        for (const point of selectedPoints) {
          const { item } = point;
          if (!item.width || !item.height || Math.max(item.width / item.height, item.height / item.width) <= 2.5 || point.moodImageRequested) continue;
          point.moodImageRequested = true;
          const image = new Image();
          image.decoding = 'async';
          image.onload = () => { point.moodImage = image; invalidate(); };
          image.onerror = () => {
            point.moodImageRequested = false;
            if (highlightedIds?.has(item.id)) document.querySelector('#sphere-error').textContent = 'A detailed mood preview could not be loaded. Showing its thumbnail instead.';
            console.error(`Could not load detailed mood preview: ${item.id}`);
          };
          image.src = item.image;
        }
        const candidates = points.filter((point) => !ids.has(point.item.id)).map((point) => project(point, 1)).filter((entry) => entry.z > .2)
          .sort((a, b) => Math.hypot(a.x - width / 2, a.y - height / 2) - Math.hypot(b.x - width / 2, b.y - height / 2));
        const chosen = [];
        for (const candidate of candidates) {
          if (chosen.every((entry) => Math.hypot(entry.x - candidate.x, entry.y - candidate.y) > .27)) chosen.push(candidate);
          if (chosen.length === selectedPoints.length) break;
        }
        selectedPoints.forEach((point, index) => {
          if (!chosen[index]) return;
          const target = chosen[index].point;
          for (const axis of ['x', 'y', 'z']) [point[axis], target[axis]] = [target[axis], point[axis]];
        });
      }
      layoutAnimation = {
        startedAt: performance.now(),
        duration: reducedMotion.matches ? 0 : 680,
        points: starts.map(({ point, start }) => ({
          point,
          start,
          target: { x: point.x, y: point.y, z: point.z },
        })),
      };
      starts.forEach(({ point, start }) => Object.assign(point, start));
      hitAreas = [];
      showHover(null);
      invalidate();
    },
    focusArtwork(item) {
      const point = visiblePoints.find((entry) => entry.item.id === item.id);
      if (!point) return Promise.resolve(false);
      const token = ++focusToken;
      const targetY = Math.atan2(-point.x, point.z);
      const targetX = Math.atan2(point.y, Math.hypot(point.x, point.z));
      const deltaY = Math.atan2(Math.sin(targetY - angleY), Math.cos(targetY - angleY));
      const startX = angleX;
      const startY = angleY;
      const start = performance.now();
      const duration = reducedMotion.matches ? 0 : 650;
      focusing = true;
      velocityX = 0;
      velocityY = 0;
      return new Promise((resolve) => {
        function step(now) {
          if (token !== focusToken) { resolve(false); return; }
          const progress = duration ? Math.min(1, (now - start) / duration) : 1;
          const eased = 1 - (1 - progress) ** 3;
          angleX = startX + (targetX - startX) * eased;
          angleY = startY + deltaY * eased;
          invalidate();
          if (progress < 1) requestAnimationFrame(step);
          else { focusing = false; resolve(true); }
        }
        requestAnimationFrame(step);
      });
    },
    setDialogOpen(open) {
      dialogOpen = open;
      lastTime = 0;
      if (!open) invalidate();
    },
  };
}
