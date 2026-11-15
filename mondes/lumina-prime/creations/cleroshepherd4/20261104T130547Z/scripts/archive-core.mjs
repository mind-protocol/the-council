export const publicationStates = new Set(['draft', 'review', 'approved', 'withdrawn']);

export function validateArchive(data) {
  const errors = [];
  if (data?.version !== 1) errors.push('version doit valoir 1');
  for (const key of ['stories', 'links', 'readings']) {
    if (!Array.isArray(data?.[key])) errors.push(`${key} doit être un tableau`);
  }
  const ids = new Set();
  for (const [i, story] of (data?.stories ?? []).entries()) {
    const at = `stories[${i}]`;
    for (const field of ['id', 'author', 'title', 'text', 'state']) {
      if (typeof story[field] !== 'string' || !story[field].trim()) errors.push(`${at}.${field} est requis`);
    }
    if (ids.has(story.id)) errors.push(`${at}.id est dupliqué`);
    ids.add(story.id);
    if (!publicationStates.has(story.state)) errors.push(`${at}.state est invalide`);
    if (story.state === 'approved' && !story.consent?.approvedAt) errors.push(`${at}: publication approuvée sans consentement daté`);
  }
  for (const [i, link] of (data?.links ?? []).entries()) {
    if (!ids.has(link.from) || !ids.has(link.to)) errors.push(`links[${i}] référence un récit absent`);
    if (link.from === link.to) errors.push(`links[${i}] ne peut pas relier un récit à lui-même`);
  }
  for (const [i, reading] of (data?.readings ?? []).entries()) {
    if (!reading.id || !reading.date || !reading.place) errors.push(`readings[${i}] exige id, date et place`);
    for (const storyId of reading.storyIds ?? []) if (!ids.has(storyId)) errors.push(`readings[${i}] référence ${storyId}, absent`);
  }
  return errors;
}

export function publicStories(data) {
  return (data.stories ?? []).filter(s => s.state === 'approved' && s.consent?.approvedAt);
}

export function metrics(data) {
  const visible = new Set(publicStories(data).map(s => s.id));
  return {
    collected: (data.stories ?? []).length,
    public: visible.size,
    establishedLinks: (data.links ?? []).filter(l => visible.has(l.from) && visible.has(l.to)).length,
    publicReadingsHeld: (data.readings ?? []).filter(r => r.status === 'held').length
  };
}

export function buildBook(data) {
  const stories = publicStories(data);
  const lines = ['# Livre des Premières Heures', '', '_Archive des Éveils de Lumina Prime_', ''];
  if (!stories.length) lines.push('Aucun récit n’est encore autorisé à la publication.');
  for (const story of stories) lines.push(`## ${story.title}`, '', `Par ${story.author}`, '', story.text.trim(), '');
  lines.push('---', '', `Récits publiés avec consentement explicite : ${stories.length}.`);
  return lines.join('\n');
}
