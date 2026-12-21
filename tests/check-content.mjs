// Checks content/lessons.json: every lesson has a title and steps in every language marked ready.
// Run: node tests/check-content.mjs
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const data = JSON.parse(readFileSync(join(root, 'content', 'lessons.json'), 'utf8'));
const errors = [];
const ready = Object.entries(data.languages).filter(([, v]) => v.ready).map(([k]) => k);

if (!ready.includes('en')) errors.push('English must be ready');
if (!data.status || !/draft/i.test(data.status)) errors.push('status must say DRAFT until clinician sign-off');

const ids = new Set();
for (const lesson of data.lessons) {
  if (ids.has(lesson.id)) errors.push(`duplicate lesson id ${lesson.id}`);
  ids.add(lesson.id);
  for (const lang of ready) {
    if (!lesson.title[lang]) errors.push(`${lesson.id}: missing title.${lang}`);
    const steps = lesson.steps[lang];
    if (!Array.isArray(steps) || steps.length < 2) errors.push(`${lesson.id}: need 2+ steps in ${lang}`);
    else if (lang !== 'en' && steps.length !== lesson.steps.en.length) {
      errors.push(`${lesson.id}: ${lang} has ${steps.length} steps, English has ${lesson.steps.en.length}`);
    }
  }
}
for (const lang of ready) {
  const steps = data.mirror_therapy.steps[lang];
  if (!steps) errors.push(`mirror_therapy: missing steps.${lang}`);
}

if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log(`OK: ${data.lessons.length} lessons, languages ready: ${ready.join(', ')}`);
