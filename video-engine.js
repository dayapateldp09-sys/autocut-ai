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

// Experimental AutoCut Renderer
// Uses browser recording where supported.

async function renderAutoCut(video, segments) {
  if (!segments || !segments.length) {
    throw new Error("No video segments selected");
  }

  if (!video.captureStream || !window.MediaRecorder) {
    throw new Error(
      "Browser video recording is not supported"
    );
  }

  const mime = [
    "video/webm;codecs=vp8,opus",
    "video/webm"
  ].find(type => MediaRecorder.isTypeSupported(type));

  if (!mime) {
    throw new Error("WebM recording is not supported");
  }

  video.pause();

  const stream = video.captureStream();
  const chunks = [];

  const recorder = new MediaRecorder(stream, {
    mimeType: mime
  });

  recorder.ondataavailable = event => {
    if (event.data.size > 0) {
      chunks.push(event.data);
    }
  };

  const finished = new Promise((resolve, reject) => {
    recorder.onstop = resolve;
    recorder.onerror = () =>
      reject(new Error("Recording failed"));
  });

  async function seek(time) {
  if (Math.abs(video.currentTime - time) < 0.05) {
    return;
  }

  await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      video.removeEventListener("seeked", onSeeked);
      reject(new Error("Video seek timeout"));
    }, 10000);

    function onSeeked() {
      clearTimeout(timeout);
      resolve();
    }

    video.addEventListener("seeked", onSeeked, {
      once: true
    });

    video.currentTime = time;
  });
}

  recorder.start();

  try {
    for (const segment of segments) {
      await seek(segment.start);
      await video.play();

       await new Promise((resolve, reject) => {
  const started = Date.now();

  const timer = setInterval(() => {
    if (
      video.currentTime >= segment.end ||
      video.ended
    ) {
      clearInterval(timer);
      video.pause();
      resolve();
    }

    if (Date.now() - started > 30000) {
      clearInterval(timer);
      video.pause();
      reject(new Error("Rendering timeout"));
    }
  }, 50);
});
    }
  } finally {
    if (recorder.state !== "inactive") {
      recorder.stop();
    }
    video.pause();
  }

  await finished;

  if (!chunks.length) {
    throw new Error("No video output generated");
  }

  return new Blob(chunks, { type: mime });
}

window.AutoCutEngine.renderAutoCut = renderAutoCut;
