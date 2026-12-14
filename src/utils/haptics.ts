export type HapticStyle =
  | 'light'
  | 'medium'
  | 'heavy'
  | 'selection'
  | 'success'
  | 'warning'
  | 'error';

interface HapticConfig {
  vibrationEnabled: boolean;
  soundEnabled: boolean;
}

const config: HapticConfig = {
  vibrationEnabled: true,
  soundEnabled: true,
};

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!sharedAudioCtx) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (AudioCtx) {
      try {
        sharedAudioCtx = new AudioCtx();
      } catch {
        return null;
      }
    }
  }
  if (sharedAudioCtx && sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

function playTactileClick(style: HapticStyle) {
  if (!config.soundEnabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;

    const triggerTone = (freq: number, endFreq: number, duration: number, gainPeak: number, delay = 0) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + delay);
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + delay + duration);

      gain.gain.setValueAtTime(0.0001, now + delay);
      gain.gain.linearRampToValueAtTime(gainPeak, now + delay + 0.003);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + delay);
      osc.stop(now + delay + duration + 0.005);
    };

    switch (style) {
      case 'selection':
        triggerTone(520, 260, 0.018, 0.025);
        break;
      case 'light':
        triggerTone(420, 180, 0.024, 0.035);
        break;
      case 'medium':
        triggerTone(320, 120, 0.035, 0.05);
        break;
      case 'heavy':
        triggerTone(210, 75, 0.05, 0.075);
        break;
      case 'success':
        triggerTone(540, 420, 0.028, 0.035, 0);
        triggerTone(780, 620, 0.04, 0.04, 0.045);
        break;
      case 'warning':
        triggerTone(380, 220, 0.035, 0.045, 0);
        triggerTone(310, 180, 0.04, 0.045, 0.06);
        break;
      case 'error':
        triggerTone(220, 110, 0.045, 0.06, 0);
        triggerTone(180, 90, 0.055, 0.06, 0.065);
        break;
    }
  } catch {
    // Ignore audio context errors on restricted browsers
  }
}

const VIBRATION_PATTERNS: Record<HapticStyle, number | number[]> = {
  selection: 6,
  light: 10,
  medium: 18,
  heavy: 28,
  success: [10, 35, 16],
  warning: [16, 35, 16],
  error: [24, 28, 24, 28, 24],
};

export function setHapticPreferences(vibrationEnabled: boolean, soundEnabled: boolean) {
  config.vibrationEnabled = vibrationEnabled;
  config.soundEnabled = soundEnabled;
}

export function triggerHaptic(style: HapticStyle = 'light') {
  if (config.vibrationEnabled && typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(VIBRATION_PATTERNS[style]);
    } catch {
      // Some browsers restrict vibrate in iframes; tactile audio + spring visuals still fire
    }
  }
  playTactileClick(style);
}
