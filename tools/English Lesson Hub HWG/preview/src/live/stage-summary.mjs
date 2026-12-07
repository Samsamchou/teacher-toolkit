import { answerStatus } from './review.mjs';

// Pure helpers for the Wayground-style teacher stage (tested in node).
export const COUNTDOWN_CHOICES = [0, 20, 30, 60, 90];

// Latest attempt per student for the current opening.
export function latestByStudent(active) {
  const latest = new Map();
  for (const r of active) latest.set(r.uid, r);
  return latest;
}

export function responseSummary(block, participants, active) {
  const latest = latestByStudent(active);
  const counts = { correct: 0, incorrect: 0, other: 0, missing: 0 };
  for (const p of participants) {
    const r = latest.get(p.uid);
    const status = answerStatus(block, r);
    if (status === 'missing') counts.missing++;
    else if (status === 'full') counts.correct++;
    else if (status === 'partial' || status === 'wrong') counts.incorrect++;
    else counts.other++;
  }
  // Students who left still count toward what was submitted.
  for (const [uid, r] of latest) if (!participants.some(p => p.uid === uid)) {
    const status = answerStatus(block, r);
    if (status === 'full') counts.correct++;
    else if (status === 'partial' || status === 'wrong') counts.incorrect++;
    else counts.other++;
  }
  const graded = counts.correct + counts.incorrect;
  const options = ['choice', 'multiselect'].includes(block.type) && Array.isArray(block.options)
    ? block.options.map((text, i) => ({
        text, i,
        correct: Array.isArray(block.answer) && block.answer.includes(i),
        count: [...latest.values()].filter(r => (Array.isArray(r.answer) ? r.answer : [r.answer]).includes(i)).length,
      }))
    : null;
  return { ...counts, graded, rate: graded ? Math.round(counts.correct / graded * 100) : null, options };
}

