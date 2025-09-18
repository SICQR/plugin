/**
 * WaveformDisplay - Handles animated waveform visualization
 */
class WaveformDisplay {
    constructor(canvasId, audioEngine) {
        this.canvas = document.getElementById(canvasId);
        this.ctx = this.canvas.getContext('2d');
        this.audioEngine = audioEngine;
        
        this.animationId = null;
        this.isAnimating = false;
        
        // Visual properties
        this.gradient = null;
        this.waveformColor = '#4ecdc4';
        this.backgroundColor = '#1a1a2e';
        this.gridColor = '#2a2a3e';
        
        // Animation properties
        this.particles = [];
        this.maxParticles = 50;
        this.time = 0;
        
        this.setupCanvas();
        this.createGradient();
        this.initializeParticles();
        this.startAnimation();
    }
    
    setupCanvas() {
        // Set up high DPI canvas
        const rect = this.canvas.getBoundingClientRect();
        const dpr = window.devicePixelRatio || 1;
        
        this.canvas.width = rect.width * dpr;
        this.canvas.height = rect.height * dpr;
        
        this.ctx.scale(dpr, dpr);
        this.canvas.style.width = rect.width + 'px';
        this.canvas.style.height = rect.height + 'px';
        
        // Set initial canvas properties
        this.ctx.lineWidth = 2;
        this.ctx.lineCap = 'round';
        this.ctx.lineJoin = 'round';
    }
    
    createGradient() {
        const width = this.canvas.width / (window.devicePixelRatio || 1);
        const height = this.canvas.height / (window.devicePixelRatio || 1);
        
        // Create gradient for waveform
        this.gradient = this.ctx.createLinearGradient(0, 0, width, 0);
        this.gradient.addColorStop(0, '#ff6b6b');
        this.gradient.addColorStop(0.3, '#4ecdc4');
        this.gradient.addColorStop(0.7, '#45b7d1');
        this.gradient.addColorStop(1, '#96ceb4');
        
        // Background gradient
        this.bgGradient = this.ctx.createRadialGradient(
            width / 2, height / 2, 0,
            width / 2, height / 2, Math.max(width, height) / 2
        );
        this.bgGradient.addColorStop(0, '#2a2a3e');
        this.bgGradient.addColorStop(1, '#1a1a2e');
    }
    
    initializeParticles() {
        const width = this.canvas.width / (window.devicePixelRatio || 1);
        const height = this.canvas.height / (window.devicePixelRatio || 1);
        
        for (let i = 0; i < this.maxParticles; i++) {
            this.particles.push({
                x: Math.random() * width,
                y: Math.random() * height,
                size: Math.random() * 3 + 1,
                speedX: (Math.random() - 0.5) * 0.5,
                speedY: (Math.random() - 0.5) * 0.5,
                opacity: Math.random() * 0.5 + 0.1,
                frequency: Math.random() * 0.02 + 0.01
            });
        }
    }
    
    startAnimation() {
        if (this.isAnimating) return;
        
        this.isAnimating = true;
        this.animate();
    }
    
    stopAnimation() {
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
            this.animationId = null;
        }
        this.isAnimating = false;
    }
    
    animate() {
        this.time += 0.016; // Roughly 60fps
        
        this.drawFrame();
        
        if (this.isAnimating) {
            this.animationId = requestAnimationFrame(() => this.animate());
        }
    }
    
    drawFrame() {
        const width = this.canvas.width / (window.devicePixelRatio || 1);
        const height = this.canvas.height / (window.devicePixelRatio || 1);
        
        // Clear canvas with background
        this.ctx.fillStyle = this.bgGradient;
        this.ctx.fillRect(0, 0, width, height);
        
        // Draw grid
        this.drawGrid(width, height);
        
        // Draw particles
        this.drawParticles(width, height);
        
        // Draw waveform if audio is playing
        if (this.audioEngine.isPlaying) {
            this.drawWaveform(width, height);
            this.drawFrequencyBars(width, height);
        } else {
            this.drawIdleWaveform(width, height);
        }
        
        // Draw playback position indicator
        if (this.audioEngine.isPlaying) {
            this.drawPlaybackIndicator(width, height);
        }
    }
    
    drawGrid(width, height) {
        this.ctx.strokeStyle = this.gridColor;
        this.ctx.lineWidth = 0.5;
        this.ctx.globalAlpha = 0.3;
        
        // Vertical lines
        const gridSpacing = width / 16;
        for (let x = gridSpacing; x < width; x += gridSpacing) {
            this.ctx.beginPath();
            this.ctx.moveTo(x, 0);
            this.ctx.lineTo(x, height);
            this.ctx.stroke();
        }
        
        // Horizontal lines
        const verticalSpacing = height / 8;
        for (let y = verticalSpacing; y < height; y += verticalSpacing) {
            this.ctx.beginPath();
            this.ctx.moveTo(0, y);
            this.ctx.lineTo(width, y);
            this.ctx.stroke();
        }
        
        this.ctx.globalAlpha = 1;
    }
    
    drawParticles(width, height) {
        this.ctx.globalAlpha = 0.6;
        
        this.particles.forEach(particle => {
            // Update particle position
            particle.x += particle.speedX;
            particle.y += particle.speedY;
            
            // Wrap around edges
            if (particle.x < 0) particle.x = width;
            if (particle.x > width) particle.x = 0;
            if (particle.y < 0) particle.y = height;
            if (particle.y > height) particle.y = 0;
            
            // Pulsing effect
            const pulse = Math.sin(this.time * particle.frequency) * 0.5 + 0.5;
            const currentSize = particle.size * (0.5 + pulse * 0.5);
            
            // Draw particle
            this.ctx.fillStyle = `rgba(78, 205, 196, ${particle.opacity * pulse})`;
            this.ctx.beginPath();
            this.ctx.arc(particle.x, particle.y, currentSize, 0, Math.PI * 2);
            this.ctx.fill();
        });
        
        this.ctx.globalAlpha = 1;
    }
    
    drawWaveform(width, height) {
        const timeDomainData = this.audioEngine.getTimeDomainData();
        if (!timeDomainData) return;
        
        const centerY = height / 2;
        const sliceWidth = width / timeDomainData.length;
        
        this.ctx.strokeStyle = this.gradient;
        this.ctx.lineWidth = 2;
        this.ctx.beginPath();
        
        let x = 0;
        for (let i = 0; i < timeDomainData.length; i++) {
            const v = timeDomainData[i] / 128.0;
            const y = v * centerY;
            
            if (i === 0) {
                this.ctx.moveTo(x, centerY + y);
            } else {
                this.ctx.lineTo(x, centerY + y);
            }
            
            x += sliceWidth;
        }
        
        this.ctx.stroke();
        
        // Add glow effect
        this.ctx.shadowColor = this.waveformColor;
        this.ctx.shadowBlur = 10;
        this.ctx.stroke();
        this.ctx.shadowBlur = 0;
    }
    
    drawFrequencyBars(width, height) {
        const frequencyData = this.audioEngine.getAnalyserData();
        if (!frequencyData) return;
        
        const barCount = 32;
        const barWidth = width / barCount;
        const dataStep = Math.floor(frequencyData.length / barCount);
        
        this.ctx.fillStyle = this.gradient;
        
        for (let i = 0; i < barCount; i++) {
            const dataIndex = i * dataStep;
            const barHeight = (frequencyData[dataIndex] / 255) * height * 0.3;
            
            const x = i * barWidth;
            const y = height - barHeight;
            
            // Create bar with rounded top
            this.ctx.globalAlpha = 0.6;
            this.ctx.fillRect(x + 2, y, barWidth - 4, barHeight);
            
            // Add highlight
            this.ctx.globalAlpha = 0.8;
            this.ctx.fillRect(x + 2, y, barWidth - 4, Math.min(barHeight, 4));
        }
        
        this.ctx.globalAlpha = 1;
    }
    
    drawIdleWaveform(width, height) {
        const centerY = height / 2;
        const amplitude = 20;
        const frequency = 0.02;
        
        this.ctx.strokeStyle = `rgba(78, 205, 196, 0.4)`;
        this.ctx.lineWidth = 2;
        this.ctx.beginPath();
        
        for (let x = 0; x < width; x++) {
            const y = centerY + Math.sin((x + this.time * 50) * frequency) * amplitude * 
                     Math.sin(this.time * 0.5);
            
            if (x === 0) {
                this.ctx.moveTo(x, y);
            } else {
                this.ctx.lineTo(x, y);
            }
        }
        
        this.ctx.stroke();
    }
    
    drawPlaybackIndicator(width, height) {
        if (!this.audioEngine.audioBuffer) return;
        
        const playbackTime = this.audioEngine.getPlaybackTime();
        const duration = this.audioEngine.getDuration();
        const progress = playbackTime / duration;
        
        const indicatorX = progress * width;
        
        // Draw playback line
        this.ctx.strokeStyle = '#ff6b6b';
        this.ctx.lineWidth = 2;
        this.ctx.globalAlpha = 0.8;
        
        this.ctx.beginPath();
        this.ctx.moveTo(indicatorX, 0);
        this.ctx.lineTo(indicatorX, height);
        this.ctx.stroke();
        
        // Add glow effect
        this.ctx.shadowColor = '#ff6b6b';
        this.ctx.shadowBlur = 15;
        this.ctx.stroke();
        this.ctx.shadowBlur = 0;
        
        this.ctx.globalAlpha = 1;
    }
    
    resize() {
        this.setupCanvas();
        this.createGradient();
    }
    
    setActiveState(isActive) {
        const container = this.canvas.parentElement;
        if (isActive) {
            container.classList.add('waveform-active');
        } else {
            container.classList.remove('waveform-active');
        }
    }
}