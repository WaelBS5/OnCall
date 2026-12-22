// Session-only, opt-in. The audio context is created by a user gesture.
let audio: AudioContext | undefined;
const notes = {
  enable: [523, 784],
  open: [740, 988],
  resolved: [523, 659, 784, 1047],
  partial: [523, 659],
  unresolved: [392, 330],
};
export function cue(event: keyof typeof notes) {
  const ctx = audio;
  if (!ctx) return;
  const interval = event === "open" ? 0.065 : 0.12;
  notes[event].forEach((frequency, i) => {
    const start = ctx.currentTime + interval * i;
    const osc = ctx.createOscillator(),
      gain = ctx.createGain();
    osc.frequency.value = frequency;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(0.055, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + interval * 1.8);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + interval * 2);
  });
}
export function soundEnabled() {
  return !!audio;
}
export function toggleSound() {
  if (audio) {
    void audio.close();
    audio = undefined;
  } else {
    audio = new AudioContext();
    cue("enable");
  }
  return soundEnabled();
}
