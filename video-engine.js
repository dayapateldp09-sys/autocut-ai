// AutoCut AI - Video Engine v0.1
// Calculate which video segments should be kept.

function getKeepSegments(duration, silences) {
  if (!Number.isFinite(duration) || duration <= 0) {
    throw new Error("Invalid video duration");
  }

  const validSilences = silences
    .filter(s =>
      Number.isFinite(s.start) &&
      Number.isFinite(s.end) &&
      s.end > s.start &&
      s.end - s.start >= 1
    )
    .map(s => ({
      start: Math.max(0, Math.min(duration, s.start)),
      end: Math.max(0, Math.min(duration, s.end))
    }))
    .sort((a, b) => a.start - b.start);

  const keep = [];
  let cursor = 0;

  for (const silence of validSilences) {
    if (silence.start > cursor) {
      keep.push({
        start: cursor,
        end: silence.start
      });
    }

    cursor = Math.max(cursor, silence.end);
  }

  if (cursor < duration) {
    keep.push({
      start: cursor,
      end: duration
    });
  }

  return keep.filter(s => s.end - s.start >= 0.2);
}

window.AutoCutEngine = {
  getKeepSegments
};
