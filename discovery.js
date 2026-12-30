export const guidedLooking = {
  'cma-125234': {
    question: 'Can you spot the people?',
    prompt: 'Look along the shoreline beneath the cliffs.',
    hint: 'Look for tiny dark marks near the water.',
    answer: 'Those narrow black strokes represent bathers, according to the museum.',
    x: .59, y: .56, hideFact: true,
  },
  'cma-124089': {
    question: 'How does the lace differ from her skin?',
    prompt: 'Look closely at the different textures in this portrait.',
    hint: 'Compare her face with the collar beneath it.',
    answer: 'The museum describes smooth strokes for the skin and thicker, textured strokes for the lace and jewelry.',
    x: .52, y: .48,
  },
  'cma-140476': {
    question: 'How was the tree bark made?',
    prompt: 'Notice the irregular patches across the trunk.',
    hint: 'Look for the pale markings on the dark bark.',
    answer: 'The artist let ink and color pool on the surface, a technique known as tarashikomi, or dripping-in.',
    x: .68, y: .39,
  },
  'cma-147144': {
    question: 'Who is looking at whom?',
    prompt: 'Look at the figures on the balcony and in the courtyard.',
    hint: 'Follow the faces of the couple on the balcony.',
    answer: 'The museum describes the king and his beloved looking at one another while musicians play below.',
    x: .29, y: .44,
  },
  'cma-111789': {
    question: 'What do you notice about the rider?',
    prompt: 'Find the rider on the left side of the painting.',
    hint: 'Look closely at the rider near the upper left.',
    answer: 'The museum identifies a Khitan hairstyle, with the head shaved on top and thin braids below.',
    x: .14, y: .34, hideFact: true,
  },
  'cma-127571': {
    question: 'What tells you this sitter was wealthy?',
    prompt: 'Look at his clothes and the objects he wears.',
    hint: 'Follow the gold chain down his chest.',
    answer: 'The museum points to his fur-lined velvet and satin clothing and expensive gold jewelry.',
    x: .36, y: .40, hideFact: true,
  },
  'cma-113202': {
    question: 'Which color was once more expensive than gold?',
    prompt: 'Look for a striking color repeated across the clothing.',
    hint: 'Notice the blue robes.',
    answer: 'The blue pigment, ultramarine, was many times more expensive than gold during the Renaissance.',
    x: .48, y: .53, hideFact: true,
  },
  'cma-144961': {
    question: 'Can you find the tiny figure?',
    prompt: 'Look near Green Tara’s outstretched hand.',
    hint: 'Look just below the hand on the left side of the image.',
    answer: 'The small monastic figure beneath her right hand commissioned the painting.',
    x: .23, y: .68, hideFact: true,
  },
  'cma-138464': {
    question: 'Can you find a butterfly?',
    prompt: 'There are two butterflies in this painting.',
    hint: 'Look above the sleeping figure.',
    answer: 'One butterfly is above Psyche; the museum identifies another on the base of the bed frame.',
    x: .37, y: .12, hideFact: true,
  },
  'cma-117032': {
    question: 'Can a painting show the artist changing their mind?',
    prompt: 'Look closely at the angel.',
    hint: 'Compare the shapes around the angel’s legs.',
    answer: 'The museum notes two visible sets of legs, evidence that the artist revised the angel’s position.',
    x: .73, y: .19, hideFact: true,
  },
  'cma-149768': {
    question: 'Can you spot the city gate?',
    prompt: 'Look beyond the figure into the landscape.',
    hint: 'Find the red building beside the water.',
    answer: 'The museum identifies it as the Blacksmith’s Gate in Bruges, originally built in 1297.',
    x: .35, y: .35, hideFact: true,
  },
  'cma-128842': {
    question: 'Why is a rooster beside Peter?',
    prompt: 'Look at the bird sitting near the figure.',
    hint: 'Think about what a rooster does at dawn.',
    answer: 'The rooster refers to Jesus’s prediction that Peter would deny knowing him before it crowed.',
    x: .20, y: .34, hideFact: true,
  },
  'cma-122338': {
    question: 'Can you find the world outside?',
    prompt: 'Look beyond the room at the far left.',
    hint: 'There is a narrow view through the opening.',
    answer: 'A sliver of landscape appears at the left, an example of the detailed observation noted by the museum.',
    x: .07, y: .24, hideFact: true,
  },
  'cma-170835': {
    question: 'Who is in the portrait within the portrait?',
    prompt: 'Look at the image Nur Jahan is holding.',
    hint: 'It shows someone close to her.',
    answer: 'She holds a portrait of her husband, the Mughal emperor Jahangir.',
    x: .33, y: .45,
  },
  'cma-150389': {
    question: 'What is the child offering?',
    prompt: 'Look at the hands of the two children.',
    hint: 'Find the small round fruit between them.',
    answer: 'Saint John offers an apple to the Christ child. The museum links it to the story of the Garden of Eden.',
    x: .43, y: .52,
  },
};

export const moods = [
  { id: 'quiet', label: 'I need some quiet', description: 'Still water, soft light, and unhurried places.', ids: ['cma-135964', 'cma-153663', 'cma-155097', 'cma-139454', 'cma-125234'] },
  { id: 'strange', label: 'Something strange', description: 'Unusual creatures, symbols, and unexpected scenes.', ids: ['cma-136668', 'cma-149108', 'cma-151967', 'cma-110180', 'cma-137890'] },
  { id: 'romantic', label: "I'm feeling romantic", description: 'Love, longing, and moments between people.', ids: ['cma-147144', 'cma-154756', 'cma-146196', 'cma-113026', 'cma-143304'] },
  { id: 'travel', label: 'Take me somewhere', description: 'Distant landscapes, streets, and open horizons.', ids: ['cma-149112', 'cma-93014', 'cma-145426', 'cma-95272', 'cma-125234'] },
  { id: 'melancholy', label: 'A little melancholy', description: 'Quiet figures, muted colors, and reflective scenes.', ids: ['cma-149665', 'cma-153339', 'cma-146196', 'cma-132015', 'cma-110180'] },
  { id: 'smile', label: 'Make me smile', description: 'Playful scenes, animals, and small surprises.', ids: ['cma-136759', 'cma-159482', 'cma-136295', 'cma-125884', 'cma-130391'] },
];

export function dailyArtwork(items, now = new Date()) {
  const stable = items.filter((item) => !item.addedMonth).slice().sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  if (!stable.length) return null;
  const day = Math.floor(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) / 86400000);
  return stable[((day % stable.length) + stable.length) % stable.length];
}

export function surpriseArtwork(items, recent, random = Math.random) {
  const unseen = items.filter((item) => !recent.includes(item.id));
  const pool = unseen.length ? unseen : items.filter((item) => item.id !== recent[0]);
  const choices = pool.length ? pool : items;
  return choices.length ? choices[Math.floor(random() * choices.length)] : null;
}

export function relatedArtworks(item, items) {
  const others = items.filter((candidate) => candidate.id !== item.id);
  const result = [];
  function add(candidate, reason) {
    if (candidate && !result.some((entry) => entry.item.id === candidate.id)) result.push({ item: candidate, reason });
  }
  const available = (candidate) => !result.some((entry) => entry.item.id === candidate.id);
  function closest(predicate) {
    const matches = others.filter((candidate) => available(candidate) && predicate(candidate));
    if (Number.isFinite(item.year)) {
      matches.sort((a, b) => {
        const distance = (candidate) => Number.isFinite(candidate.year) ? Math.abs(candidate.year - item.year) : Infinity;
        return distance(a) - distance(b);
      });
    }
    return matches[0];
  }
  if (item.artist && item.artist !== 'Artist unknown') {
    add(closest((candidate) => candidate.artist === item.artist), `Also by ${item.artist}`);
  }
  for (const mood of moods.filter((entry) => entry.ids.includes(item.id))) {
    const candidate = closest((entry) => mood.ids.includes(entry.id));
    if (candidate) {
      add(candidate, `Also in “${mood.label}”`);
      break;
    }
  }
  if (item.origin) add(closest((candidate) => candidate.origin === item.origin), `Also from ${item.origin}`);
  if (Number.isFinite(item.year)) {
    const candidate = closest((entry) => entry.date && Number.isFinite(entry.year) && Math.abs(entry.year - item.year) <= 20);
    if (candidate) add(candidate, `A similar period: ${candidate.date}`);
  }
  if (item.medium) add(closest((candidate) => candidate.medium === item.medium), `Same medium: ${item.medium}`);
  if (item.collection) add(closest((candidate) => candidate.collection === item.collection), `Also in ${item.collection}`);
  for (const candidate of others) {
    if (result.length >= 3) break;
    add(candidate, [candidate.artist, candidate.date].filter(Boolean).join(' · ') || candidate.title);
  }
  return result.slice(0, 3);
}
