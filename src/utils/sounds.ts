let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    audioCtx = new AudioCtx();
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume();
  }
  return audioCtx;
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = 'sine',
  gainVal = 0.08,
  delay = 0,
  endFreq?: number
) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (endFreq) {
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
  }
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export const hiscordSounds = {
  mute(enabled = true) {
    if (!enabled) return;
    playTone(390, 0.09, 'triangle', 0.08, 0, 260);
  },
  unmute(enabled = true) {
    if (!enabled) return;
    playTone(280, 0.09, 'triangle', 0.08, 0, 440);
  },
  deafen(enabled = true) {
    if (!enabled) return;
    playTone(360, 0.08, 'sine', 0.08, 0);
    playTone(240, 0.11, 'sine', 0.08, 0.06);
  },
  undeafen(enabled = true) {
    if (!enabled) return;
    playTone(260, 0.08, 'sine', 0.08, 0);
    playTone(420, 0.11, 'sine', 0.08, 0.06);
  },
  joinVoice(enabled = true) {
    if (!enabled) return;
    playTone(440, 0.12, 'sine', 0.08, 0);
    playTone(554.37, 0.12, 'sine', 0.08, 0.08);
    playTone(659.25, 0.18, 'sine', 0.09, 0.16);
  },
  leaveVoice(enabled = true) {
    if (!enabled) return;
    playTone(523.25, 0.11, 'sine', 0.08, 0);
    playTone(349.23, 0.18, 'sine', 0.08, 0.09);
  },
  messagePop(enabled = true) {
    if (!enabled) return;
    playTone(620, 0.07, 'sine', 0.05, 0, 780);
  },
  notification(enabled = true) {
    if (!enabled) return;
    playTone(587.33, 0.09, 'sine', 0.08, 0);
    playTone(880, 0.16, 'sine', 0.08, 0.09);
  },
  soundboardAirhorn(enabled = true) {
    if (!enabled) return;
    playTone(349, 0.14, 'sawtooth', 0.07, 0);
    playTone(440, 0.14, 'sawtooth', 0.06, 0.02);
    playTone(349, 0.34, 'sawtooth', 0.08, 0.18);
  },
  soundboardChime(enabled = true) {
    if (!enabled) return;
    playTone(523.25, 0.12, 'triangle', 0.08, 0);
    playTone(659.25, 0.12, 'triangle', 0.08, 0.08);
    playTone(783.99, 0.14, 'triangle', 0.08, 0.16);
    playTone(1046.5, 0.25, 'triangle', 0.09, 0.24);
  },
  soundboardRimshot(enabled = true) {
    if (!enabled) return;
    playTone(220, 0.07, 'square', 0.05, 0);
    playTone(260, 0.07, 'square', 0.05, 0.12);
    playTone(880, 0.22, 'triangle', 0.07, 0.24, 660);
  },
  soundboardBell(enabled = true) {
    if (!enabled) return;
    playTone(880, 0.38, 'sine', 0.1, 0);
    playTone(1318.5, 0.32, 'sine', 0.05, 0);
  },
};
