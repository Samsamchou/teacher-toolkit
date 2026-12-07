// 2026-12-07 iPad / projector fixes (rdq/RDQ-spec-classroom-layout-fixes-20261207.md).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { canvasFor } from '../src/live/slide-canvas.mjs';

const picture = { id: 'p', kind: 'image', name: 'topic.png' };
const oldSlide = extra => ({ id: 's', type: 'slide', title: "Let's learn today's topic", media: [picture], ...extra });
const media = canvas => canvas.elements.find(e => e.assetId === 'p');
const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');

test('old slides without body text let the picture fill the area under the title', () => {
  const canvas = canvasFor(oldSlide());
  const title = canvas.elements.find(e => e.id === 'legacy-title'), pic = media(canvas);
  assert.ok(pic.y >= title.y + title.h, 'picture stays below the title');
  assert.ok(pic.y < 25 && pic.h > 65, `picture uses the space under the title (y ${pic.y}, h ${pic.h})`);
  assert.ok(pic.y + pic.h <= 100);
});

test('old slides with body text, or pictures the teacher moved, keep their layout', () => {
  assert.deepEqual([media(canvasFor(oldSlide({ text: 'I go to school.' }))).y, media(canvasFor(oldSlide({ text: 'I go to school.' }))).h], [45, 49]);
  const saved = oldSlide(); saved.slideCanvas = canvasFor(oldSlide());
  Object.assign(media(saved.slideCanvas), { y: 45, h: 49 }); // stored before this fix, never moved
  assert.ok(media(canvasFor(saved)).h > 65, 'untouched stored canvas also gets the roomier layout');
  media(saved.slideCanvas).y = 50; // the teacher dragged it
  assert.deepEqual([media(canvasFor(saved)).y, media(canvasFor(saved)).h], [50, 49]);
});

test('student submit controls live in a bar pinned to the bottom of the screen', () => {
  const app = read('../src/live/LiveApp.jsx'), css = read('../src/live/compact.css');
  assert.match(app, /QuestionActionTarget\.Provider value=\{actionDock\}/);
  assert.match(app, /className="lh-live-actions" ref=\{setActionDock\}/);
  assert.match(app, /<QuestionActions><button className="lh-primary"/, 'legacy questions use the shared action dock');
  assert.match(app, /lh-stem-text-only/);
  assert.match(css, /\.lh-live-actions \{ position: sticky; bottom: 0;/);
  assert.match(css, /:has\(> \.lh-stem-text-only\)[^{]*\{ grid-template-rows: auto minmax\(0,1fr\); \}/);
});

test('reward game controls sit on the game picture and the game fills one screen', () => {
  const legacy = read('../src/live/RewardGames.jsx'), sports = read('../src/live/SportRewards.jsx'), css = read('../src/live/reward-fit.css');
  assert.match(legacy, /className="lh-reward-stage"[\s\S]*className="lh-reward-overlay"[\s\S]*投籃 \{n\} 分/);
  assert.equal((sports.match(/className="lh-reward-overlay"/g) || []).length, 3, 'bowling, baseball and soccer');
  assert.match(sports, /const turnButtons=/);
  assert.match(css, /\.lh-reward \.lh-reward-overlay \{ position: absolute;/);
  assert.match(css, /\.lh-live-reward > \.lh-reward \{ height: calc\(100dvh - 12px\);/);
  assert.match(read('../src/live/LiveApp.jsx'), /box\.scrollIntoView\(\{ block: 'start'[\s\S]*new ResizeObserver\(align\)/, 'lazy 3D games re-align once they grow');
});

test('projector shows the answer after 公布答案 for vowel and non-choice questions', () => {
  const app = read('../src/live/LiveApp.jsx'), stage = read('../src/live/TeacherStage.jsx'), vowel = read('../src/live/VowelQuestion.jsx');
  assert.match(app, /<VowelQuestion block=\{room\.block\} preview disabled solution=\{room\.reveal\} \/>/);
  assert.match(app, /room\.reveal&&!\['choice','multiselect'\]\.includes\(room\.block\.type\)&&<StageSolution block=\{room\.block\}\/>/);
  assert.match(vowel, /const selected = solution\s+\? block\.vowelWords\.map\(\(word\) => word\.targets\)/);
  assert.match(stage, /export function StageSolution/);
  assert.match(stage, /block\.type === 'vowel'[\s\S]*vowelComboLabel\(w\.word, g\)/, 'vowel chips read i_e / ar like the iPad tags');
});
