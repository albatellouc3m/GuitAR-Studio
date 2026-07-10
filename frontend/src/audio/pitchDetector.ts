const SILENCE_THRESHOLD = 0.01;
const YIN_THRESHOLD = 0.15;
const MIN_FREQ = 60;
const MAX_FREQ = 1400;

function rms(buffer: Float32Array): number {
  let sum = 0;
  for (let i = 0; i < buffer.length; i++) sum += buffer[i] * buffer[i];
  return Math.sqrt(sum / buffer.length);
}

function differenceFunction(buffer: Float32Array, W: number): Float32Array {
  const d = new Float32Array(W);
  for (let tau = 1; tau < W; tau++) {
    for (let j = 0; j < W; j++) {
      const delta = buffer[j] - buffer[j + tau];
      d[tau] += delta * delta;
    }
  }
  return d;
}

function cmndf(d: Float32Array): Float32Array {
  const cmnd = new Float32Array(d.length);
  cmnd[0] = 1;
  let runningSum = 0;
  for (let tau = 1; tau < d.length; tau++) {
    runningSum += d[tau];
    cmnd[tau] = runningSum === 0 ? 0 : d[tau] * tau / runningSum;
  }
  return cmnd;
}

function absoluteThreshold(cmnd: Float32Array, threshold: number): number {
  for (let tau = 2; tau < cmnd.length; tau++) {
    if (cmnd[tau] < threshold) {
      while (tau + 1 < cmnd.length && cmnd[tau + 1] < cmnd[tau]) tau++;
      return tau;
    }
  }
  return -1;
}

function parabolicInterpolation(cmnd: Float32Array, tau: number): number {
  if (tau <= 0 || tau >= cmnd.length - 1) return tau;
  const s0 = cmnd[tau - 1], s1 = cmnd[tau], s2 = cmnd[tau + 1];
  const denom = 2 * s1 - s2 - s0;
  if (Math.abs(denom) < 1e-10) return tau;
  return tau + (s2 - s0) / (2 * denom);
}

export function detectPitch(buffer: Float32Array, sampleRate: number): number | null {
  if (rms(buffer) < SILENCE_THRESHOLD) return null;
  const W = Math.floor(buffer.length / 2);
  const d = differenceFunction(buffer, W);
  const cmnd = cmndf(d);
  const tau = absoluteThreshold(cmnd, YIN_THRESHOLD);
  if (tau === -1) return null;
  const refined = parabolicInterpolation(cmnd, tau);
  if (refined <= 0) return null;
  const freq = sampleRate / refined;
  if (freq < MIN_FREQ || freq > MAX_FREQ) return null;
  return freq;
}
