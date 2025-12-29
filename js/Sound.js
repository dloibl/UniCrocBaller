/**
 * Sound System using Web Audio API
 * Generates retro-style sound effects programmatically
 */

class SoundManager {
    constructor() {
        this.audioContext = null;
        this.enabled = true;
        this.volume = 0.7;
        this.initialized = false;
    }
    
    init() {
        if (this.initialized) return true;
        
        try {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            if (!AudioContext) {
                console.warn('Web Audio API not supported');
                this.enabled = false;
                return false;
            }
            
            this.audioContext = new AudioContext();
            this.initialized = true;
            console.log('Sound system initialized');
            
            // Resume immediately if suspended
            if (this.audioContext.state === 'suspended') {
                this.audioContext.resume();
            }
            
            return true;
        } catch (e) {
            console.error('Sound init error:', e);
            this.enabled = false;
            return false;
        }
    }
    
    resume() {
        if (this.audioContext && this.audioContext.state === 'suspended') {
            this.audioContext.resume().then(() => {
                console.log('Audio context resumed');
            });
        }
    }
    
    /**
     * Play cannon fire sound - Deep boom
     */
    playCannonFire() {
        if (!this.enabled) return;
        if (!this.init()) return;
        this.resume();
        
        try {
            const ctx = this.audioContext;
            const now = ctx.currentTime;
            
            // Master volume
            const master = ctx.createGain();
            master.gain.value = this.volume;
            master.connect(ctx.destination);
            
            // Low frequency boom oscillator
            const osc = ctx.createOscillator();
            const oscGain = ctx.createGain();
            
            osc.type = 'sine';
            osc.frequency.setValueAtTime(150, now);
            osc.frequency.exponentialRampToValueAtTime(40, now + 0.3);
            
            oscGain.gain.setValueAtTime(1, now);
            oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
            
            osc.connect(oscGain);
            oscGain.connect(master);
            
            osc.start(now);
            osc.stop(now + 0.4);
            
            // Add some noise for texture
            this.playNoiseBurst(master, 0.3, 0.2);
            
        } catch (e) {
            console.error('playCannonFire error:', e);
        }
    }
    
    /**
     * Play impact sound - BOOM explosion with debris
     */
    playImpact() {
        if (!this.enabled) return;
        if (!this.init()) return;
        this.resume();
        
        try {
            const ctx = this.audioContext;
            const now = ctx.currentTime;
            
            // Master volume
            const master = ctx.createGain();
            master.gain.value = this.volume;
            master.connect(ctx.destination);
            
            // === DEEP BOOM (low frequency punch) ===
            const boom = ctx.createOscillator();
            const boomGain = ctx.createGain();
            boom.type = 'sine';
            boom.frequency.setValueAtTime(150, now);
            boom.frequency.exponentialRampToValueAtTime(30, now + 0.3);
            boomGain.gain.setValueAtTime(1, now);
            boomGain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
            boom.connect(boomGain);
            boomGain.connect(master);
            boom.start(now);
            boom.stop(now + 0.4);
            
            // === MID CRUNCH (adds body) ===
            const crunch = ctx.createOscillator();
            const crunchGain = ctx.createGain();
            crunch.type = 'sawtooth';
            crunch.frequency.setValueAtTime(200, now);
            crunch.frequency.exponentialRampToValueAtTime(50, now + 0.15);
            crunchGain.gain.setValueAtTime(0.4, now);
            crunchGain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
            crunch.connect(crunchGain);
            crunchGain.connect(master);
            crunch.start(now);
            crunch.stop(now + 0.2);
            
            // === HIGH CRACK (initial impact) ===
            const crack = ctx.createOscillator();
            const crackGain = ctx.createGain();
            crack.type = 'square';
            crack.frequency.setValueAtTime(800, now);
            crack.frequency.exponentialRampToValueAtTime(100, now + 0.05);
            crackGain.gain.setValueAtTime(0.3, now);
            crackGain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
            crack.connect(crackGain);
            crackGain.connect(master);
            crack.start(now);
            crack.stop(now + 0.08);
            
            // === EXPLOSION NOISE (the "scheppern") ===
            this.playExplosionNoise(master, 0.6, 0.5);
            
        } catch (e) {
            console.error('playImpact error:', e);
        }
    }
    
    /**
     * Explosion noise - harsh filtered noise
     */
    playExplosionNoise(destination, volume, duration) {
        const ctx = this.audioContext;
        const now = ctx.currentTime;
        
        const bufferSize = ctx.sampleRate * duration;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        
        for (let i = 0; i < bufferSize; i++) {
            data[i] = (Math.random() * 2 - 1);
        }
        
        const noise = ctx.createBufferSource();
        noise.buffer = buffer;
        
        // Bandpass filter for explosion character
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(500, now);
        filter.frequency.exponentialRampToValueAtTime(100, now + duration);
        filter.Q.value = 2;
        
        // Distortion for extra crunch
        const distortion = ctx.createWaveShaper();
        distortion.curve = this.makeDistortionCurve(50);
        
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(volume, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
        
        noise.connect(filter);
        filter.connect(distortion);
        distortion.connect(gain);
        gain.connect(destination);
        
        noise.start(now);
        noise.stop(now + duration);
    }
    
    /**
     * Create distortion curve for wave shaper
     */
    makeDistortionCurve(amount) {
        const samples = 44100;
        const curve = new Float32Array(samples);
        const deg = Math.PI / 180;
        
        for (let i = 0; i < samples; i++) {
            const x = (i * 2) / samples - 1;
            curve[i] = ((3 + amount) * x * 20 * deg) / (Math.PI + amount * Math.abs(x));
        }
        
        return curve;
    }
    
    /**
     * Play noise burst for explosion/debris effect
     */
    playNoiseBurst(destination, volume, duration) {
        const ctx = this.audioContext;
        const now = ctx.currentTime;
        
        // Create noise buffer
        const bufferSize = ctx.sampleRate * duration;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        
        for (let i = 0; i < bufferSize; i++) {
            data[i] = (Math.random() * 2 - 1);
        }
        
        const noise = ctx.createBufferSource();
        noise.buffer = buffer;
        
        // Filter the noise
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(3000, now);
        filter.frequency.exponentialRampToValueAtTime(100, now + duration);
        
        // Envelope
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(volume, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
        
        noise.connect(filter);
        filter.connect(gain);
        gain.connect(destination);
        
        noise.start(now);
        noise.stop(now + duration);
    }
    
    /**
     * Play victory fanfare
     */
    playVictory() {
        if (!this.enabled) return;
        if (!this.init()) return;
        this.resume();
        
        try {
            const ctx = this.audioContext;
            const now = ctx.currentTime;
            
            // Master volume
            const master = ctx.createGain();
            master.gain.value = this.volume * 0.5;
            master.connect(ctx.destination);
            
            // Simple ascending melody
            const notes = [
                { freq: 523, time: 0 },      // C5
                { freq: 659, time: 0.15 },   // E5
                { freq: 784, time: 0.30 },   // G5
                { freq: 1047, time: 0.45 }   // C6
            ];
            
            notes.forEach(note => {
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                
                osc.type = 'square';
                osc.frequency.value = note.freq;
                
                const startTime = now + note.time;
                gain.gain.setValueAtTime(0.001, startTime);
                gain.gain.linearRampToValueAtTime(0.5, startTime + 0.02);
                gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.15);
                
                osc.connect(gain);
                gain.connect(master);
                
                osc.start(startTime);
                osc.stop(startTime + 0.15);
            });
            
        } catch (e) {
            console.error('playVictory error:', e);
        }
    }
    
    /**
     * Play flight sound - descending "Weeeeeooooo" whistle
     * Returns an object with stop() method to end the sound on impact
     */
    startFlightSound() {
        if (!this.enabled) return { stop: () => {} };
        if (!this.init()) return { stop: () => {} };
        this.resume();
        
        try {
            const ctx = this.audioContext;
            const now = ctx.currentTime;
            
            // Master volume for flight sound
            const master = ctx.createGain();
            master.gain.value = this.volume * 0.1;
            master.connect(ctx.destination);
            
            // Main descending oscillator - the "weeeeooooo"
            const osc = ctx.createOscillator();
            const oscGain = ctx.createGain();
            
            osc.type = 'sine';
            // Start high, descend over ~4 seconds (typical max flight time)
            osc.frequency.setValueAtTime(800, now);
            osc.frequency.exponentialRampToValueAtTime(180, now + 4);
            
            // Fade in quickly, then sustain
            oscGain.gain.setValueAtTime(0.001, now);
            oscGain.gain.linearRampToValueAtTime(1, now + 0.05);
            
            osc.connect(oscGain);
            oscGain.connect(master);
            
            osc.start(now);
            
            // Return control object
            return {
                stop: () => {
                    try {
                        const stopTime = ctx.currentTime;
                        
                        // Quick fade out
                        oscGain.gain.cancelScheduledValues(stopTime);
                        oscGain.gain.setValueAtTime(oscGain.gain.value, stopTime);
                        oscGain.gain.exponentialRampToValueAtTime(0.001, stopTime + 0.05);
                        
                        // Stop oscillator after fade
                        osc.stop(stopTime + 0.06);
                    } catch (e) {
                        // Oscillator might already be stopped
                    }
                }
            };
            
        } catch (e) {
            console.error('startFlightSound error:', e);
            return { stop: () => {} };
        }
    }
    
    toggle() {
        this.enabled = !this.enabled;
        console.log('Sound:', this.enabled ? 'ON' : 'OFF');
        return this.enabled;
    }
    
    setVolume(vol) {
        this.volume = Math.max(0, Math.min(1, vol));
    }
}

// Export singleton
export const Sound = new SoundManager();
