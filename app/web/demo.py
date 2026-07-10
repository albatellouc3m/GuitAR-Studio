"""
GET /demo/{analysis_id}  — self-contained chord visualisation demo page.

No external assets.  JWT sourced from localStorage('guitarstudio_jwt') or ?token=.
"""

from fastapi import APIRouter
from fastapi.responses import HTMLResponse

router = APIRouter(tags=["demo"])

# ---------------------------------------------------------------------------
# Inline HTML/CSS/JS — __ANALYSIS_ID__ is replaced at request time.
# ---------------------------------------------------------------------------
_TEMPLATE = """\
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>GuitAR Studio — Chord Visualiser</title>
<style>
*{box-sizing:border-box;margin:0;padding:0}
body{background:#0d0d1a;color:#dde0f5;font-family:system-ui,sans-serif;min-height:100vh;display:flex;flex-direction:column}
a{color:#f5c842}

/* ── header ── */
header{display:flex;align-items:center;gap:12px;padding:14px 24px;border-bottom:1px solid #1e1e3a;background:#10101f}
header h1{font-size:1.1rem;font-weight:700;letter-spacing:.04em;color:#f5c842}
header span{color:#7070a0;font-size:.82rem}
#conn-dot{width:8px;height:8px;border-radius:50%;background:#444;margin-left:auto;transition:background .4s}
#conn-dot.ok{background:#22cc66}
#conn-dot.err{background:#e03535}

/* ── stats bar ── */
#stats{display:flex;gap:12px;padding:14px 24px;flex-wrap:wrap}
.stat-card{background:#181830;border:1px solid #252545;border-radius:8px;padding:10px 18px;min-width:100px;text-align:center}
.stat-card .label{font-size:.68rem;text-transform:uppercase;letter-spacing:.08em;color:#7070a0;margin-bottom:4px}
.stat-card .value{font-size:1.3rem;font-weight:700;font-variant-numeric:tabular-nums;color:#f5c842}

/* ── progress section ── */
#progress-section{padding:18px 24px}
#step-label{font-size:.88rem;color:#9090c0;margin-bottom:10px}
.prog-track{height:6px;background:#1e1e3a;border-radius:3px;overflow:hidden}
.prog-fill{height:100%;border-radius:3px;background:linear-gradient(90deg,#6644cc,#f5c842);transition:width .6s ease}

/* ── steps indicator ── */
#steps-row{display:flex;gap:0;padding:12px 24px;overflow-x:auto}
.step-item{display:flex;flex-direction:column;align-items:center;flex:1;min-width:80px;position:relative}
.step-item::before{content:'';position:absolute;top:8px;left:50%;width:100%;height:2px;background:#1e1e3a;z-index:0}
.step-item:first-child::before{display:none}
.step-dot{width:16px;height:16px;border-radius:50%;background:#1e1e3a;border:2px solid #2a2a4a;z-index:1;transition:all .4s}
.step-dot.active{background:#f5c842;border-color:#f5c842;box-shadow:0 0 8px #f5c84288}
.step-dot.done{background:#22cc66;border-color:#22cc66}
.step-dot.failed{background:#e03535;border-color:#e03535}
.step-name{font-size:.63rem;color:#5050a0;margin-top:5px;text-align:center}
.step-item.active .step-name{color:#f5c842}
.step-item.done .step-name{color:#22cc66}

/* ── playback ── */
#playback{display:none;padding:10px 24px;align-items:center;gap:14px}
#play-btn{background:#f5c842;color:#0d0d1a;border:none;border-radius:6px;padding:8px 22px;font-size:.9rem;font-weight:700;cursor:pointer;transition:opacity .2s}
#play-btn:hover{opacity:.85}
#time-display{font-size:.82rem;font-variant-numeric:tabular-nums;color:#7070a0;margin-left:auto}

/* ── timeline ── */
#timeline-wrap{flex:1;overflow-x:auto;padding:14px 24px;display:none}
#timeline{display:flex;gap:10px;padding-bottom:8px}
.chord-card{flex:0 0 auto;background:#141428;border:2px solid #252545;border-radius:10px;padding:8px 6px 6px;width:88px;cursor:default;transition:border-color .25s,box-shadow .25s}
.chord-card.active{border-color:#f5c842;box-shadow:0 0 14px #f5c84255}
.chord-card .c-name{text-align:center;font-size:.7rem;font-weight:700;color:#9090c0;margin-bottom:4px}
.chord-card .c-time{text-align:center;font-size:.65rem;color:#5050a0;margin-top:5px}

/* ── error / info ── */
#message{display:none;padding:20px 24px;font-size:.88rem}
#message.error{color:#e03535}
#message.info{color:#7070a0}

/* ── scrollbar style ── */
::-webkit-scrollbar{height:4px}::-webkit-scrollbar-track{background:#0d0d1a}
::-webkit-scrollbar-thumb{background:#252545;border-radius:2px}
</style>
</head>
<body>

<header>
  <h1>🎸 GuitAR Studio</h1>
  <span id="analysis-label">analysis&nbsp;<code style="color:#f5c842">__ANALYSIS_ID__</code></span>
  <div id="conn-dot" title="stream status"></div>
</header>

<div id="stats">
  <div class="stat-card"><div class="label">Key</div><div class="value" id="s-key">—</div></div>
  <div class="stat-card"><div class="label">BPM</div><div class="value" id="s-bpm">—</div></div>
  <div class="stat-card"><div class="label">Duration</div><div class="value" id="s-dur">—</div></div>
  <div class="stat-card"><div class="label">Chords</div><div class="value" id="s-chords">—</div></div>
</div>

<div id="steps-row">
  <div class="step-item" data-step="downloading"><div class="step-dot"></div><div class="step-name">Download</div></div>
  <div class="step-item" data-step="separating"><div class="step-dot"></div><div class="step-name">Stems</div></div>
  <div class="step-item" data-step="analyzing"><div class="step-dot"></div><div class="step-name">Chords</div></div>
  <div class="step-item" data-step="extracting"><div class="step-dot"></div><div class="step-name">Melody</div></div>
  <div class="step-item" data-step="done"><div class="step-dot"></div><div class="step-name">Done</div></div>
</div>

<div id="progress-section">
  <div id="step-label">Connecting to stream…</div>
  <div class="prog-track"><div class="prog-fill" id="prog-fill" style="width:0%"></div></div>
</div>

<div id="playback">
  <button id="play-btn">▶ Play</button>
  <div id="time-display">0:00 / 0:00</div>
</div>

<div id="timeline-wrap"><div id="timeline"></div></div>
<div id="message"></div>

<script type="module">
const ANALYSIS_ID = '__ANALYSIS_ID__';
const STEP_ORDER = ['downloading','separating','analyzing','extracting','done'];
const STEP_LABELS = {
  pending:'⏳ Queued…',
  downloading:'⬇ Downloading audio…',
  separating:'🎛 Separating stems (Demucs)…',
  analyzing:'🎵 Detecting chords (madmom)…',
  extracting:'🎹 Extracting melody…',
  done:'✅ Analysis complete!',
  failed:'❌ Analysis failed',
  partial:'⚡ Preview ready — full analysis running…',
};

/* ── token resolution ── */
function getToken() {
  const p = new URLSearchParams(location.search);
  return localStorage.getItem('guitarstudio_jwt') || p.get('token') || '';
}

/* ── SSE consumer ── */
async function connect() {
  const token = getToken();
  let resp;
  try {
    resp = await fetch(`/api/v1/analysis/${ANALYSIS_ID}/stream`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
  } catch (e) {
    showMsg('Connection error: ' + e.message, 'error');
    dot('err');
    return;
  }

  if (!resp.ok) {
    const detail = resp.status === 401
      ? 'Not authenticated. Store your JWT in localStorage("guitarstudio_jwt") or add ?token= to the URL.'
      : `HTTP ${resp.status}`;
    showMsg(detail, 'error');
    dot('err');
    return;
  }

  dot('ok');
  const reader = resp.body.getReader();
  const dec = new TextDecoder();
  let buf = '';

  while (true) {
    let chunk;
    try { chunk = await reader.read(); } catch { break; }
    if (chunk.done) break;
    buf += dec.decode(chunk.value, { stream: true });
    let boundary;
    while ((boundary = buf.indexOf('\\n\\n')) !== -1) {
      onMessage(buf.slice(0, boundary));
      buf = buf.slice(boundary + 2);
    }
  }
  dot('');
}

function onMessage(block) {
  let type = 'message', data = '';
  for (const line of block.split('\\n')) {
    if (line.startsWith('event: ')) type = line.slice(7).trim();
    else if (line.startsWith('data: ')) data = line.slice(6).trim();
  }
  if (!data || data === '{}') {
    if (type === 'timeout') showMsg('Stream timed out — job may still be running. Refresh to reconnect.', 'info');
    return;
  }
  let payload;
  try { payload = JSON.parse(data); } catch { return; }
  if (type === 'update') onUpdate(payload);
  else if (type === 'complete') onComplete(payload);
}

/* ── UI updates during analysis ── */
function onUpdate({ step, progress }) {
  setStep(step, progress);
}

function onComplete({ step, progress, error, result }) {
  dot(step === 'failed' ? 'err' : 'ok');
  setStep(step, progress);
  if (error) { showMsg('Analysis failed: ' + error, 'error'); return; }
  if (result) renderResult(result);
}

function setStep(step, progress) {
  document.getElementById('step-label').textContent = STEP_LABELS[step] || step;
  document.getElementById('prog-fill').style.width = progress + '%';

  const stepIdx = STEP_ORDER.indexOf(step);
  document.querySelectorAll('.step-item').forEach((el, i) => {
    const s = el.dataset.step;
    const idx = STEP_ORDER.indexOf(s);
    el.className = 'step-item';
    el.querySelector('.step-dot').className = 'step-dot';
    if (step === 'failed' && s === step) {
      el.classList.add('failed'); el.querySelector('.step-dot').classList.add('failed');
    } else if (idx < stepIdx || step === 'done') {
      el.classList.add('done'); el.querySelector('.step-dot').classList.add('done');
    } else if (idx === stepIdx) {
      el.classList.add('active'); el.querySelector('.step-dot').classList.add('active');
    }
  });
}

/* ── results rendering ── */
let chords = [], totalMs = 0, audioCtx = null, startCtxTime = 0, startSongMs = 0,
    isPlaying = false, rafId = null, activeCard = -1;

function renderResult(result) {
  chords = result.chords || [];
  totalMs = result.duration_ms || 0;

  document.getElementById('s-key').textContent = result.key || '—';
  document.getElementById('s-bpm').textContent = result.bpm ? result.bpm.toFixed(1) : '—';
  document.getElementById('s-dur').textContent = msToTime(totalMs);
  document.getElementById('s-chords').textContent = chords.length;

  // Build unique chord SVG cache
  const svgCache = {};
  for (const c of chords) {
    if (!svgCache[c.chord_label]) svgCache[c.chord_label] = makeChordSvg(c.chord, c.frets, c.capo);
  }

  const tl = document.getElementById('timeline');
  tl.innerHTML = '';
  chords.forEach((c, i) => {
    const card = document.createElement('div');
    card.className = 'chord-card';
    card.dataset.idx = i;
    card.innerHTML = `<div class="c-name">${esc(c.chord_label)}</div>${svgCache[c.chord_label]}<div class="c-time">${msToTime(c.time_ms)}</div>`;
    tl.appendChild(card);
  });

  document.getElementById('timeline-wrap').style.display = 'block';
  document.getElementById('playback').style.display = 'flex';
  document.getElementById('play-btn').onclick = togglePlay;
  document.getElementById('time-display').textContent = `0:00 / ${msToTime(totalMs)}`;
}

/* ── playback ── */
function togglePlay() {
  if (!audioCtx) audioCtx = new AudioContext();
  if (isPlaying) {
    startSongMs += (audioCtx.currentTime - startCtxTime) * 1000;
    if (rafId) cancelAnimationFrame(rafId);
    isPlaying = false;
    document.getElementById('play-btn').textContent = '▶ Play';
  } else {
    if (startSongMs >= totalMs) startSongMs = 0;
    startCtxTime = audioCtx.currentTime;
    isPlaying = true;
    document.getElementById('play-btn').textContent = '⏸ Pause';
    rafId = requestAnimationFrame(tick);
  }
}

function tick() {
  if (!isPlaying) return;
  const elapsed = startSongMs + (audioCtx.currentTime - startCtxTime) * 1000;
  if (elapsed >= totalMs) {
    startSongMs = 0; isPlaying = false;
    document.getElementById('play-btn').textContent = '▶ Play';
    document.getElementById('time-display').textContent = `0:00 / ${msToTime(totalMs)}`;
    return;
  }
  document.getElementById('time-display').textContent = `${msToTime(elapsed)} / ${msToTime(totalMs)}`;

  // Find active chord
  let idx = -1;
  for (let i = chords.length - 1; i >= 0; i--) {
    if (chords[i].time_ms <= elapsed) { idx = i; break; }
  }
  if (idx !== activeCard) {
    if (activeCard >= 0) {
      const prev = document.querySelector(`.chord-card[data-idx="${activeCard}"]`);
      if (prev) prev.classList.remove('active');
    }
    if (idx >= 0) {
      const el = document.querySelector(`.chord-card[data-idx="${idx}"]`);
      if (el) { el.classList.add('active'); el.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' }); }
    }
    activeCard = idx;
  }
  rafId = requestAnimationFrame(tick);
}

/* ── SVG chord diagram ── */
function makeChordSvg(name, frets, capo) {
  const W = 72, H = 94, mL = 11, mT = 22, ss = 10, fh = 12, nf = 5;
  const played = frets.filter(f => f > 0);
  const hi = played.length ? Math.max(...played) : 0;
  const lo = played.length ? Math.min(...played) : 1;
  const showNut = hi <= nf;
  const sf = showNut ? 1 : lo;
  const nutH = 2.5;
  const topY = mT + (showNut ? nutH : 0);
  const p = [];

  p.push(`<rect width="${W}" height="${H}" fill="#101026" rx="6"/>`);

  if (showNut) {
    p.push(`<rect x="${mL}" y="${mT}" width="${ss*5}" height="${nutH}" fill="#9090b8" rx="1"/>`);
  } else {
    p.push(`<text x="${mL-2}" y="${mT+8}" text-anchor="end" font-size="7" fill="#7070a0">${sf}fr</text>`);
  }

  for (let i = 0; i <= nf; i++) {
    const y = topY + i * fh;
    p.push(`<line x1="${mL}" y1="${y}" x2="${mL+ss*5}" y2="${y}" stroke="#222240" stroke-width="0.7"/>`);
  }
  for (let s = 0; s < 6; s++) {
    const x = mL + s * ss;
    p.push(`<line x1="${x}" y1="${topY}" x2="${x}" y2="${topY+nf*fh}" stroke="#282850" stroke-width="0.7"/>`);
  }

  if (capo > 0 && capo >= sf && capo < sf + nf) {
    const cy = topY + (capo - sf + 0.45) * fh;
    p.push(`<rect x="${mL-1}" y="${cy-4}" width="${ss*5+2}" height="8" fill="#6666bb" rx="4" opacity="0.88"/>`);
  }

  frets.forEach((f, s) => {
    const x = mL + s * ss;
    if (f === -1) {
      p.push(`<text x="${x}" y="${mT-2}" text-anchor="middle" font-size="9" font-weight="700" fill="#e03535">×</text>`);
    } else if (f === 0) {
      p.push(`<circle cx="${x}" cy="${mT-5}" r="3.5" fill="none" stroke="#33aa66" stroke-width="1.5"/>`);
    } else if (f >= sf && f < sf + nf) {
      const isCapo = capo > 0 && f === capo;
      if (!isCapo) {
        const dy = topY + (f - sf + 0.5) * fh;
        p.push(`<circle cx="${x}" cy="${dy}" r="4.5" fill="#f5c842"/>`);
      }
    }
  });

  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">${p.join('')}</svg>`;
}

/* ── utilities ── */
function msToTime(ms) {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
function esc(s) {
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}
function dot(cls) {
  const el = document.getElementById('conn-dot');
  el.className = 'ok err'.split(' ').includes(cls) ? cls : '';
}
function showMsg(msg, cls) {
  const el = document.getElementById('message');
  el.textContent = msg; el.className = cls; el.style.display = 'block';
}

connect();
</script>
</body>
</html>
"""


def _build_demo_html(analysis_id: str) -> str:
    return _TEMPLATE.replace("__ANALYSIS_ID__", analysis_id)


@router.get("/demo/{analysis_id}", include_in_schema=False)
async def demo_page(analysis_id: str) -> HTMLResponse:
    """Self-contained chord visualisation demo page for an analysis."""
    return HTMLResponse(content=_build_demo_html(analysis_id))
