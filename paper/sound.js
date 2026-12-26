// every sound is made here, so there are no audio files to load
const Snd = (() => {
  let ac = null, out = null, noise = null, on = true, next = 0, beat = 0, playing = false;
  function start() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const A = window.AudioContext || window.webkitAudioContext;
    if (!A) return;
    ac = new A();
    out = ac.createGain();
    out.gain.value = on ? .8 : 0;
    const c = ac.createDynamicsCompressor();
    out.connect(c); c.connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  function tone(f0, f1, len, vol, type = 'sine', at = 0) {
    if (!ac) return;
    const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + len);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(.001, t + len);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + len + .02);
  }
  function hiss(freq, len, vol, q = 1, type = 'bandpass', at = 0) {
    if (!ac) return;
    const t = ac.currentTime + at, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noise; s.loop = true;
    f.type = type; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(.001, t + len);
    s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random() * .8); s.stop(t + len + .02);
  }
  const S = {
    swing: () => hiss(900, .14, .22, .8),
    punch: () => { tone(170, 60, .14, .7); hiss(1500, .07, .4); },
    kick: () => { tone(130, 45, .2, .9); hiss(700, .1, .5); },
    slash: () => { tone(110, 40, .26, .9); hiss(3800, .22, .5, 2); hiss(900, .16, .5); },
    block: () => { tone(420, 300, .09, .3, 'triangle'); hiss(2400, .06, .35, 3); },
    jump: () => hiss(500, .16, .16, .7),
    land: () => { tone(90, 50, .1, .4); hiss(300, .09, .25); },
    cast: () => { tone(240, 620, .2, .22, 'triangle'); hiss(1800, .2, .25); },
    ink: () => { for (let i = 0; i < 6; i++) tone(150 + Math.random() * 200, 420 + Math.random() * 300, .09, .16, 'sine', i * .06 + Math.random() * .03); hiss(260, .5, .35, .8, 'lowpass'); },
    quill: () => hiss(3400 + Math.random() * 900, .05, .09, 3),
    burn: () => { hiss(700, .8, .5, .5); tone(330, 660, .5, .16, 'triangle'); tone(440, 880, .6, .12, 'triangle', .1); },
    big: () => { tone(80, 28, .7, 1); hiss(220, .6, .7, .7, 'lowpass'); },
    march: () => { for (let i = 0; i < 6; i++) { tone(100, 50, .09, .5, 'sine', i * .11); hiss(1200, .05, .2, 1, 'bandpass', i * .11); } },
    win: () => [330, 415, 494, 660].forEach((f, i) => tone(f, f, .7, .16, 'triangle', i * .13)),
    lose: () => [220, 196, 165, 110].forEach((f, i) => tone(f, f * .98, .8, .18, 'triangle', i * .18))
  };
  // a slow war drum under the fight
  function tick(hot) {
    if (!ac || !playing) return;
    while (next < ac.currentTime + .15) {
      const at = Math.max(0, next - ac.currentTime), b = beat % 16, n = [57, 57, 60, 64, 62, 60, 57, 55][(beat >> 2) % 8];
      if (b % 4 === 0 || b === 6 || b === 14) tone(74, 40, .24, b % 4 ? .3 : .5, 'sine', at);
      if (b % 2 && hot) hiss(2600, .03, .06, 2, 'bandpass', at);
      if (b % 4 === 2) tone(180, 120, .06, .12, 'triangle', at);
      if (beat % 4 === 0 && beat % 64 > 15) { const f = 220 * 2 ** ((n - 57) / 12); tone(f, f, .5, .05, 'sawtooth', at); }
      next += .15; beat++;
    }
  }
  return {
    start, tick,
    play: k => { if (ac && on) S[k](); },
    music: v => { playing = v; if (ac) next = ac.currentTime + .05; },
    toggle: () => { on = !on; if (out) out.gain.value = on ? .8 : 0; return on; }
  };
})();
