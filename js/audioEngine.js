/**
 * AudioEngine - Handles Web Audio API integration for reverse reverb effect
 */
class AudioEngine {
    constructor() {
        this.audioContext = null;
        this.audioBuffer = null;
        this.sourceNode = null;
        this.gainNode = null;
        this.convolver = null;
        this.wetGain = null;
        this.dryGain = null;
        this.analyser = null;
        this.isPlaying = false;
        
        // Parameters
        this.parameters = {
            roomSize: 0.5,
            decayTime: 2.0,
            wetLevel: 0.3,
            dryLevel: 0.7
        };
        
        this.initializeAudioContext();
    }
    
    async initializeAudioContext() {
        try {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
            this.setupAudioGraph();
            await this.generateReverseImpulseResponse();
        } catch (error) {
            console.error('Failed to initialize audio context:', error);
        }
    }
    
    setupAudioGraph() {
        // Create nodes
        this.gainNode = this.audioContext.createGain();
        this.convolver = this.audioContext.createConvolver();
        this.wetGain = this.audioContext.createGain();
        this.dryGain = this.audioContext.createGain();
        this.analyser = this.audioContext.createAnalyser();
        
        // Configure analyser
        this.analyser.fftSize = 2048;
        this.analyser.smoothingTimeConstant = 0.8;
        
        // Set initial parameter values
        this.updateParameters();
    }
    
    async generateReverseImpulseResponse() {
        const sampleRate = this.audioContext.sampleRate;
        const length = sampleRate * this.parameters.decayTime;
        const impulse = this.audioContext.createBuffer(2, length, sampleRate);
        
        for (let channel = 0; channel < 2; channel++) {
            const channelData = impulse.getChannelData(channel);
            for (let i = 0; i < length; i++) {
                // Create reverse decay envelope
                const progress = i / length;
                const reverseProgress = 1 - progress;
                
                // Generate noise with reverse exponential decay
                const noise = (Math.random() * 2 - 1);
                const envelope = Math.pow(reverseProgress, 1 / this.parameters.roomSize);
                const damping = Math.exp(-progress * (1 / this.parameters.decayTime));
                
                channelData[i] = noise * envelope * damping * 0.3;
            }
        }
        
        this.convolver.buffer = impulse;
    }
    
    async loadAudioFile(file) {
        try {
            const arrayBuffer = await file.arrayBuffer();
            this.audioBuffer = await this.audioContext.decodeAudioData(arrayBuffer);
            return true;
        } catch (error) {
            console.error('Failed to load audio file:', error);
            return false;
        }
    }
    
    play() {
        if (!this.audioBuffer || this.isPlaying) return;
        
        // Resume audio context if suspended
        if (this.audioContext.state === 'suspended') {
            this.audioContext.resume();
        }
        
        // Create new source node
        this.sourceNode = this.audioContext.createBufferSource();
        this.sourceNode.buffer = this.audioBuffer;
        
        // Connect the audio graph
        // Dry path: source -> dryGain -> destination
        this.sourceNode.connect(this.dryGain);
        this.dryGain.connect(this.gainNode);
        
        // Wet path: source -> convolver -> wetGain -> destination
        this.sourceNode.connect(this.convolver);
        this.convolver.connect(this.wetGain);
        this.wetGain.connect(this.gainNode);
        
        // Connect to analyser and destination
        this.gainNode.connect(this.analyser);
        this.analyser.connect(this.audioContext.destination);
        
        // Start playback
        this.sourceNode.start();
        this.isPlaying = true;
        
        // Handle end of playback
        this.sourceNode.onended = () => {
            this.isPlaying = false;
        };
    }
    
    stop() {
        if (this.sourceNode && this.isPlaying) {
            this.sourceNode.stop();
            this.sourceNode.disconnect();
            this.isPlaying = false;
        }
    }
    
    updateParameter(paramName, value) {
        this.parameters[paramName] = value;
        
        switch (paramName) {
            case 'wetLevel':
                if (this.wetGain) {
                    this.wetGain.gain.setValueAtTime(value, this.audioContext.currentTime);
                }
                break;
            case 'dryLevel':
                if (this.dryGain) {
                    this.dryGain.gain.setValueAtTime(value, this.audioContext.currentTime);
                }
                break;
            case 'roomSize':
            case 'decayTime':
                // Regenerate impulse response with new parameters
                this.generateReverseImpulseResponse();
                break;
        }
    }
    
    updateParameters() {
        if (this.wetGain) {
            this.wetGain.gain.setValueAtTime(this.parameters.wetLevel, this.audioContext.currentTime);
        }
        if (this.dryGain) {
            this.dryGain.gain.setValueAtTime(this.parameters.dryLevel, this.audioContext.currentTime);
        }
        if (this.gainNode) {
            this.gainNode.gain.setValueAtTime(0.8, this.audioContext.currentTime);
        }
    }
    
    getAnalyserData() {
        if (!this.analyser) return null;
        
        const bufferLength = this.analyser.frequencyBinCount;
        const dataArray = new Uint8Array(bufferLength);
        this.analyser.getByteFrequencyData(dataArray);
        
        return dataArray;
    }
    
    getTimeDomainData() {
        if (!this.analyser) return null;
        
        const bufferLength = this.analyser.frequencyBinCount;
        const dataArray = new Uint8Array(bufferLength);
        this.analyser.getByteTimeDomainData(dataArray);
        
        return dataArray;
    }
    
    getPlaybackTime() {
        if (!this.isPlaying || !this.audioContext || !this.audioBuffer) return 0;
        return this.audioContext.currentTime % this.audioBuffer.duration;
    }
    
    getDuration() {
        return this.audioBuffer ? this.audioBuffer.duration : 0;
    }
}