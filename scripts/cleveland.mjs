function plainText(value) {
  return String(value || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}

export function clean(value, fallback = '') {
  return plainText(value) || fallback;
}

export function fromCleveland(record) {
  const image = record.images?.web;
  if (!Number.isSafeInteger(record.id) || record.share_license_status !== 'CC0' || !image?.url || !record.title || !record.url) return null;
  return {
    id: `cma-${record.id}`,
    title: clean(record.title),
    artist: clean(record.creators?.map((creator) => creator.name).filter(Boolean).join(', '), 'Artist unknown'),
    date: clean(record.creation_date, 'Date unknown'),
    year: Number.isFinite(record.creation_date_earliest) ? record.creation_date_earliest : null,
    medium: clean(record.technique, 'Medium not specified'),
    origin: clean(record.culture?.join(', '), 'Origin not specified'),
    museum: 'The Cleveland Museum of Art',
    location: 'Cleveland, Ohio, USA',
    gallery: clean(record.current_location),
    collection: clean(record.department, 'Collection'),
    source: record.url,
    credit: clean(record.creditline),
    license: 'CC0',
    imageSource: image.url,
    width: Number(image.width) || 0,
    height: Number(image.height) || 0,
    fact: clean(record.did_you_know),
    description: clean(record.description),
    isHighlight: Boolean(record.is_highlight),
  };
}
