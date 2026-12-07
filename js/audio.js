/* ============================================================================
 * SCALES OF RUIN: PROCEDURAL AUDIO ENGINE (Tone.js)
 * ============================================================================ */

const SoundFX = {
    enabled: true,
    initialized: false,
    roarSynth: null,
    noiseSynth: null,
    hitSynth: null,
    chimeSynth: null,
    hornSynth: null,

    async init() {
        if (this.initialized) return;
        try {
            await Tone.start();
            this.roarSynth = new Tone.MonoSynth({
                oscillator: { type: 'sawtooth' },
                filter: { Q: 3, type: 'lowpass', rolloff: -24 },
                envelope: { attack: 0.04, decay: 0.35, sustain: 0.15, release: 0.4 },
                filterEnvelope: { attack: 0.03, decay: 0.3, sustain: 0.1, release: 0.3, baseFrequency: 75, octaves: 2.4 }
            }).toDestination();
            this.roarSynth.volume.value = -9;

            this.noiseSynth = new Tone.NoiseSynth({
                noise: { type: 'pink' },
                envelope: { attack: 0.05, decay: 0.35, sustain: 0.05, release: 0.25 }
            }).toDestination();
            this.noiseSynth.volume.value = -14;

            this.hitSynth = new Tone.MembraneSynth({
                pitchDecay: 0.04,
                octaves: 3,
                envelope: { attack: 0.002, decay: 0.18, sustain: 0 }
            }).toDestination();
            this.hitSynth.volume.value = -10;

            this.chimeSynth = new Tone.PolySynth(Tone.Synth, {
                oscillator: { type: 'triangle' },
                envelope: { attack: 0.03, decay: 0.4, sustain: 0.1, release: 0.8 }
            }).toDestination();
            this.chimeSynth.volume.value = -12;

            this.hornSynth = new Tone.MonoSynth({
                oscillator: { type: 'sawtooth' },
                filter: { Q: 2, type: 'lowpass', rolloff: -12 },
                envelope: { attack: 0.18, decay: 0.5, sustain: 0.3, release: 0.9 }
            }).toDestination();
            this.hornSynth.volume.value = -13;

            this.initialized = true;
        } catch (err) {
            console.warn('Audio init skipped:', err);
        }
    },
    playBite() {
        if (!this.enabled || !this.initialized) return;
        try {
            this.roarSynth.triggerAttackRelease('C2', '8n');
            this.hitSynth.triggerAttackRelease('G1', '16n');
        } catch (e) {}
    },
    playBreath() {
        if (!this.enabled || !this.initialized) return;
        try {
            this.noiseSynth.triggerAttackRelease('4n');
            this.roarSynth.triggerAttackRelease('E2', '4n');
        } catch (e) {}
    },
    playRoar() {
        if (!this.enabled || !this.initialized) return;
        try {
            this.roarSynth.triggerAttackRelease('A1', '2n');
            this.noiseSynth.triggerAttackRelease('2n');
        } catch (e) {}
    },
    playWing() {
        if (!this.enabled || !this.initialized) return;
        try {
            this.noiseSynth.triggerAttackRelease('16n');
        } catch (e) {}
    },
    playHit() {
        if (!this.enabled || !this.initialized) return;
        try {
            this.hitSynth.triggerAttackRelease('D2', '16n');
        } catch (e) {}
    },
    playMilestone() {
        if (!this.enabled || !this.initialized) return;
        try {
            this.chimeSynth.triggerAttackRelease(['D4', 'A4', 'D5', 'F#5'], '2n');
        } catch (e) {}
    },
    playWarHorn() {
        if (!this.enabled || !this.initialized) return;
        try {
            this.hornSynth.triggerAttackRelease('F2', '1n');
        } catch (e) {}
    },
    playSanctuaryBell() {
        if (!this.enabled || !this.initialized) return;
        try {
            this.chimeSynth.triggerAttackRelease(['E5', 'B5'], '4n');
        } catch (e) {}
    }
};
