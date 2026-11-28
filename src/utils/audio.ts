// Moteur audio Web Audio complet : musique d'ambiance générative + effets sonores immersifs
// Créé par Hylst - Geoffroy avec l'aide d'une IA

class SoundEngine {
  private ctx: AudioContext | null = null;
  private isMuted: boolean = false;
  private volume: number = 0.65;
  private musicVolume: number = 0.18;
  private rollingOsc: OscillatorNode | null = null;
  private rollingGain: GainNode | null = null;

  // Musique d'ambiance
  private musicNodes: {
    bassOsc: OscillatorNode;
    bassGain: GainNode;
    padOsc1: OscillatorNode;
    padOsc2: OscillatorNode;
    padGain: GainNode;
    leadOsc: OscillatorNode;
    leadGain: GainNode;
    drumGain: GainNode;
    masterGain: GainNode;
  } | null = null;
  private musicInterval: NodeJS.Timeout | null = null;
  private beatInterval: NodeJS.Timeout | null = null;
  private chordIndex: number = 0;

  // Progression d'accords mineurs évolutive (La mineur / Fa majeur / Do majeur / Mi mineur)
  private chords = [
    [110.0, 130.8, 164.8], // Am
    [87.3, 110.0, 130.8],  // F
    [130.8, 164.8, 196.0], // C
    [82.4, 98.0, 123.5],   // Em
  ];
  private leadNotes = [
    [220.0, 261.6, 293.7, 329.6], // A pentatonic
    [174.6, 196.0, 220.0, 261.6], // F pentatonic
    [261.6, 293.7, 329.6, 392.0], // C pentatonic
    [164.8, 196.0, 220.0, 246.9], // E pentatonic
  ];

  private init() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    if (this.rollingGain && this.ctx) {
      this.rollingGain.gain.setValueAtTime(muted ? 0 : this.volume * 0.3, this.ctx.currentTime);
    }
    if (this.musicNodes && this.ctx) {
      const v = muted ? 0 : this.musicVolume;
      this.musicNodes.masterGain.gain.setValueAtTime(v, this.ctx.currentTime);
    }
  }

  public getMuted(): boolean { return this.isMuted; }
  public setVolume(vol: number) { this.volume = Math.max(0, Math.min(1, vol)); }

  // ==== MUSIQUE D'AMBIANCE GÉNÉRATIVE AMÉLIORÉE ====
  public startAmbientMusic() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx) return;

    try {
      this.stopAmbientMusic();

      const masterGain = this.ctx.createGain();
      masterGain.gain.setValueAtTime(this.musicVolume, this.ctx.currentTime);
      masterGain.connect(this.ctx.destination);

      // Basse profonde avec un son plus chaud
      const bassOsc = this.ctx.createOscillator();
      const bassGain = this.ctx.createGain();
      const bassFilter = this.ctx.createBiquadFilter();
      bassOsc.type = 'triangle';
      bassOsc.frequency.setValueAtTime(55, this.ctx.currentTime);
      bassGain.gain.setValueAtTime(0.7, this.ctx.currentTime);
      bassFilter.type = 'lowpass';
      bassFilter.frequency.setValueAtTime(220, this.ctx.currentTime);
      bassOsc.connect(bassFilter);
      bassFilter.connect(bassGain);
      bassGain.connect(masterGain);

      // Pad ambiant riche
      const padOsc1 = this.ctx.createOscillator();
      const padOsc2 = this.ctx.createOscillator();
      const padGain = this.ctx.createGain();
      const padFilter = this.ctx.createBiquadFilter();
      padOsc1.type = 'sine';
      padOsc2.type = 'sine';
      padOsc1.frequency.setValueAtTime(165, this.ctx.currentTime);
      padOsc2.frequency.setValueAtTime(220, this.ctx.currentTime);
      padGain.gain.setValueAtTime(0.5, this.ctx.currentTime);
      padFilter.type = 'lowpass';
      padFilter.frequency.setValueAtTime(500, this.ctx.currentTime);
      padFilter.Q.setValueAtTime(1.2, this.ctx.currentTime);
      padOsc1.connect(padFilter);
      padOsc2.connect(padFilter);
      padFilter.connect(padGain);
      padGain.connect(masterGain);

      // Mélodie lead douce
      const leadOsc = this.ctx.createOscillator();
      const leadGain = this.ctx.createGain();
      const leadFilter = this.ctx.createBiquadFilter();
      leadOsc.type = 'triangle';
      leadOsc.frequency.setValueAtTime(440, this.ctx.currentTime);
      leadGain.gain.setValueAtTime(0, this.ctx.currentTime); // Commence silencieux
      leadFilter.type = 'lowpass';
      leadFilter.frequency.setValueAtTime(900, this.ctx.currentTime);
      leadOsc.connect(leadFilter);
      leadFilter.connect(leadGain);
      leadGain.connect(masterGain);

      // Percussions légères
      const drumGain = this.ctx.createGain();
      drumGain.gain.setValueAtTime(0, this.ctx.currentTime);
      drumGain.connect(masterGain);

      bassOsc.start();
      padOsc1.start();
      padOsc2.start();
      leadOsc.start();

      this.musicNodes = { bassOsc, bassGain, padOsc1, padOsc2, padGain, leadOsc, leadGain, drumGain, masterGain };

      // Changement d'accords toutes les 4 secondes
      this.musicInterval = setInterval(() => {
        if (!this.musicNodes || !this.ctx || this.isMuted) return;
        const now = this.ctx.currentTime;
        this.chordIndex = (this.chordIndex + 1) % this.chords.length;
        const chord = this.chords[this.chordIndex];
        if (chord) {
          this.musicNodes.bassOsc.frequency.exponentialRampToValueAtTime(chord[0], now + 1.5);
          this.musicNodes.padOsc1.frequency.exponentialRampToValueAtTime(chord[1], now + 2);
          this.musicNodes.padOsc2.frequency.exponentialRampToValueAtTime(chord[2], now + 2);
        }
      }, 4000);

      // Mélodie lead toutes les 2 secondes
      setTimeout(() => {
        if (!this.musicNodes || !this.ctx) return;
        let noteTick = 0;
        this.beatInterval = setInterval(() => {
          if (!this.musicNodes || !this.ctx || this.isMuted) return;
          const now = this.ctx.currentTime;
          const notes = this.leadNotes[this.chordIndex];
          if (notes && Math.random() > 0.35) {
            const note = notes[Math.floor(Math.random() * notes.length)];
            this.musicNodes.leadOsc.frequency.setValueAtTime(note * (Math.random() > 0.5 ? 1 : 2), now);
            this.musicNodes.leadGain.gain.cancelScheduledValues(now);
            this.musicNodes.leadGain.gain.setValueAtTime(0, now);
            this.musicNodes.leadGain.gain.linearRampToValueAtTime(this.musicVolume * 0.45, now + 0.08);
            this.musicNodes.leadGain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
          }
          noteTick++;

          // Percussion légère tous les 4 temps
          if (noteTick % 4 === 0 && this.musicNodes) {
            this.playDrumHit(now, 'kick');
          } else if (noteTick % 4 === 2 && this.musicNodes) {
            this.playDrumHit(now, 'hat');
          }
        }, 500);
      }, 1000);
    } catch {
      // ignore
    }
  }

  private playDrumHit(now: number, type: 'kick' | 'hat') {
    if (!this.ctx || !this.musicNodes) return;
    if (type === 'kick') {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.frequency.setValueAtTime(120, now);
      osc.frequency.exponentialRampToValueAtTime(40, now + 0.12);
      gain.gain.setValueAtTime(this.musicVolume * 0.6, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.connect(gain);
      gain.connect(this.musicNodes.drumGain);
      osc.start(now);
      osc.stop(now + 0.15);
    } else {
      // Hi-hat avec bruit filtré
      const bufferSize = this.ctx.sampleRate * 0.05;
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.ctx.sampleRate * 0.015));
      }
      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(6000, now);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(this.musicVolume * 0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicNodes.drumGain);
      noise.start(now);
    }
  }

  public stopAmbientMusic() {
    if (this.musicInterval) { clearInterval(this.musicInterval); this.musicInterval = null; }
    if (this.beatInterval) { clearInterval(this.beatInterval); this.beatInterval = null; }
    if (this.musicNodes) {
      try {
        this.musicNodes.bassOsc.stop();
        this.musicNodes.padOsc1.stop();
        this.musicNodes.padOsc2.stop();
        this.musicNodes.leadOsc.stop();
        this.musicNodes.bassOsc.disconnect();
        this.musicNodes.padOsc1.disconnect();
        this.musicNodes.padOsc2.disconnect();
        this.musicNodes.leadOsc.disconnect();
        this.musicNodes.bassGain.disconnect();
        this.musicNodes.padGain.disconnect();
        this.musicNodes.leadGain.disconnect();
        this.musicNodes.drumGain.disconnect();
        this.musicNodes.masterGain.disconnect();
      } catch { /* ignore */ }
      this.musicNodes = null;
    }
  }

  public setMusicVolume(vol: number) {
    this.musicVolume = Math.max(0, Math.min(0.4, vol));
    if (this.musicNodes && this.ctx) {
      this.musicNodes.masterGain.gain.setValueAtTime(this.isMuted ? 0 : this.musicVolume, this.ctx.currentTime);
    }
  }

  // ==== EFFETS SONORES ====

  public playClick(freq = 600, duration = 0.05) {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx) return;
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.5, this.ctx.currentTime + duration);
      gain.gain.setValueAtTime(this.volume * 0.25, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + duration);
    } catch { /* ignore */ }
  }

  public startRolling(speed: number) {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx) return;
    try {
      this.stopRolling();
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();
      osc.type = 'triangle';
      const baseFreq = 60 + speed * 3;
      osc.frequency.setValueAtTime(baseFreq, this.ctx.currentTime);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(350, this.ctx.currentTime);
      gain.gain.setValueAtTime(this.volume * 0.22, this.ctx.currentTime);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      this.rollingOsc = osc;
      this.rollingGain = gain;
    } catch { /* ignore */ }
  }

  public updateRolling(speed: number, yPos: number) {
    if (!this.rollingOsc || !this.ctx || this.isMuted) return;
    try {
      const baseFreq = 60 + speed * 3;
      this.rollingOsc.frequency.setValueAtTime(baseFreq, this.ctx.currentTime);
      if (yPos > 18 && this.rollingGain) {
        this.rollingGain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.3);
      }
    } catch { /* ignore */ }
  }

  public stopRolling() {
    if (this.rollingOsc) {
      try { this.rollingOsc.stop(); this.rollingOsc.disconnect(); } catch { /* ignore */ }
      this.rollingOsc = null;
      this.rollingGain = null;
    }
  }

  public playPinHit(intensity: number) {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      const pitch = 800 + Math.random() * 500;
      osc.frequency.setValueAtTime(pitch, now);
      osc.frequency.exponentialRampToValueAtTime(180, now + 0.1);
      gain.gain.setValueAtTime(this.volume * Math.min(0.7, intensity * 0.5), now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(now + 0.1);
    } catch { /* ignore */ }
  }

  public playPinCrash(count: number) {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx) return;
    try {
      this.stopRolling();
      const now = this.ctx.currentTime;

      // Impact profond
      const thumpOsc = this.ctx.createOscillator();
      const thumpGain = this.ctx.createGain();
      thumpOsc.type = 'sine';
      thumpOsc.frequency.setValueAtTime(140, now);
      thumpOsc.frequency.exponentialRampToValueAtTime(35, now + 0.35);
      thumpGain.gain.setValueAtTime(this.volume * 0.9, now);
      thumpGain.gain.exponentialRampToValueAtTime(0.01, now + 0.35);
      thumpOsc.connect(thumpGain);
      thumpGain.connect(this.ctx.destination);
      thumpOsc.start();
      thumpOsc.stop(now + 0.35);

      // Cascade de claquements de quilles
      const clackCount = Math.min(20, count * 2 + 4);
      for (let i = 0; i < clackCount; i++) {
        const delay = Math.random() * 0.4;
        const clackOsc = this.ctx.createOscillator();
        const clackGain = this.ctx.createGain();
        const freq = 450 + Math.random() * 800;
        clackOsc.type = 'triangle';
        clackOsc.frequency.setValueAtTime(freq, now + delay);
        clackOsc.frequency.exponentialRampToValueAtTime(freq * 0.3, now + delay + 0.08);
        clackGain.gain.setValueAtTime(this.volume * 0.5 * (1 - delay * 1.6), now + delay);
        clackGain.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.08);
        clackOsc.connect(clackGain);
        clackGain.connect(this.ctx.destination);
        clackOsc.start(now + delay);
        clackOsc.stop(now + delay + 0.08);
      }
    } catch { /* ignore */ }
  }

  public playGutter() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx) return;
    try {
      this.stopRolling();
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(90, now);
      osc.frequency.exponentialRampToValueAtTime(25, now + 0.25);
      gain.gain.setValueAtTime(this.volume * 0.5, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.25);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(now + 0.25);
    } catch { /* ignore */ }
  }

  public playCheer() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const duration = 1.8;
      const bufferSize = this.ctx.sampleRate * duration;
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.ctx.sampleRate * 0.65));
      }
      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1100, now);
      filter.Q.setValueAtTime(1.2, now);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.01, now);
      gain.gain.linearRampToValueAtTime(this.volume * 0.55, now + 0.25);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      noise.start();
    } catch { /* ignore */ }
  }

  public playGroan() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.linearRampToValueAtTime(150, now + 0.9);
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(400, now);
      gain.gain.setValueAtTime(0.01, now);
      gain.gain.linearRampToValueAtTime(this.volume * 0.28, now + 0.12);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.9);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(now + 0.9);
    } catch { /* ignore */ }
  }

  public playPinSlide() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(200 + Math.random() * 150, now);
      osc.frequency.exponentialRampToValueAtTime(60, now + 0.5);
      gain.gain.setValueAtTime(this.volume * 0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(800, now);
      filter.frequency.exponentialRampToValueAtTime(200, now + 0.4);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(now + 0.5);
    } catch { /* ignore */ }
  }

  public playVictoryFanfare() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const notes = [523, 659, 784, 1047, 784, 1047];
      notes.forEach((freq, i) => {
        const osc = this.ctx!.createOscillator();
        const gain = this.ctx!.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + i * 0.15);
        gain.gain.setValueAtTime(0.01, now + i * 0.15);
        gain.gain.linearRampToValueAtTime(this.volume * 0.35, now + i * 0.15 + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.15 + 0.3);
        osc.connect(gain);
        gain.connect(this.ctx!.destination);
        osc.start(now + i * 0.15);
        osc.stop(now + i * 0.15 + 0.3);
      });
    } catch { /* ignore */ }
  }
}

export const soundEngine = new SoundEngine();
