/**
 * Main application - Coordinates all components
 */
class ReverseReverbPlugin {
    constructor() {
        this.audioEngine = null;
        this.knobController = null;
        this.waveformDisplay = null;
        this.presetManager = null;
        
        this.isInitialized = false;
        
        this.initializeApplication();
    }
    
    async initializeApplication() {
        try {
            // Initialize audio engine
            this.audioEngine = new AudioEngine();
            
            // Wait for audio context to be ready
            await this.waitForAudioContext();
            
            // Initialize controllers
            this.knobController = new KnobController(this.audioEngine);
            this.waveformDisplay = new WaveformDisplay('waveformCanvas', this.audioEngine);
            this.presetManager = new PresetManager(this.knobController);
            
            // Setup UI event listeners
            this.setupUIEventListeners();
            
            // Setup window event listeners
            this.setupWindowEventListeners();
            
            this.isInitialized = true;
            
            console.log('Reverse Reverb Plugin initialized successfully');
            
        } catch (error) {
            console.error('Failed to initialize plugin:', error);
            this.showErrorMessage('Failed to initialize audio system. Please refresh the page.');
        }
    }
    
    async waitForAudioContext() {
        let attempts = 0;
        const maxAttempts = 50;
        
        while (attempts < maxAttempts) {
            if (this.audioEngine.audioContext && this.audioEngine.audioContext.state !== 'suspended') {
                return;
            }
            
            await new Promise(resolve => setTimeout(resolve, 100));
            attempts++;
        }
        
        throw new Error('Audio context failed to initialize');
    }
    
    setupUIEventListeners() {
        // File input
        const audioFileInput = document.getElementById('audioFile');
        audioFileInput.addEventListener('change', this.handleFileLoad.bind(this));
        
        // Play/Stop buttons
        const playBtn = document.getElementById('playBtn');
        const stopBtn = document.getElementById('stopBtn');
        
        playBtn.addEventListener('click', this.handlePlay.bind(this));
        stopBtn.addEventListener('click', this.handleStop.bind(this));
        
        // Keyboard shortcuts
        document.addEventListener('keydown', this.handleKeyDown.bind(this));
        
        // Add drag and drop support
        this.setupDragAndDrop();
    }
    
    setupWindowEventListeners() {
        // Handle window resize
        window.addEventListener('resize', () => {
            this.waveformDisplay.resize();
        });
        
        // Handle visibility change (pause when tab is hidden)
        document.addEventListener('visibilitychange', () => {
            if (document.hidden && this.audioEngine.isPlaying) {
                // Optionally pause when tab is hidden
                // this.handleStop();
            }
        });
        
        // Prevent accidental page reload while audio is playing
        window.addEventListener('beforeunload', (e) => {
            if (this.audioEngine.isPlaying) {
                e.preventDefault();
                e.returnValue = 'Audio is currently playing. Are you sure you want to leave?';
            }
        });
    }
    
    setupDragAndDrop() {
        const container = document.querySelector('.plugin-container');
        
        ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
            container.addEventListener(eventName, this.preventDefaults, false);
        });
        
        ['dragenter', 'dragover'].forEach(eventName => {
            container.addEventListener(eventName, this.highlightDrop.bind(this), false);
        });
        
        ['dragleave', 'drop'].forEach(eventName => {
            container.addEventListener(eventName, this.unhighlightDrop.bind(this), false);
        });
        
        container.addEventListener('drop', this.handleDrop.bind(this), false);
    }
    
    preventDefaults(e) {
        e.preventDefault();
        e.stopPropagation();
    }
    
    highlightDrop() {
        const container = document.querySelector('.plugin-container');
        container.classList.add('drag-over');
    }
    
    unhighlightDrop() {
        const container = document.querySelector('.plugin-container');
        container.classList.remove('drag-over');
    }
    
    handleDrop(e) {
        const dt = e.dataTransfer;
        const files = dt.files;
        
        if (files.length > 0) {
            this.loadAudioFile(files[0]);
        }
    }
    
    async handleFileLoad(event) {
        const file = event.target.files[0];
        if (file) {
            await this.loadAudioFile(file);
        }
    }
    
    async loadAudioFile(file) {
        if (!file.type.startsWith('audio/')) {
            this.showErrorMessage('Please select an audio file');
            return;
        }
        
        try {
            this.showLoadingState(true);
            
            const success = await this.audioEngine.loadAudioFile(file);
            
            if (success) {
                this.enablePlaybackControls(true);
                this.showSuccessMessage(`Loaded: ${file.name}`);
                this.waveformDisplay.setActiveState(true);
            } else {
                this.showErrorMessage('Failed to load audio file');
            }
            
        } catch (error) {
            console.error('Error loading audio file:', error);
            this.showErrorMessage('Error loading audio file');
        } finally {
            this.showLoadingState(false);
        }
    }
    
    handlePlay() {
        if (!this.audioEngine.audioBuffer) {
            this.showErrorMessage('Please load an audio file first');
            return;
        }
        
        try {
            this.audioEngine.play();
            this.updatePlaybackUI(true);
            this.waveformDisplay.setActiveState(true);
        } catch (error) {
            console.error('Error starting playback:', error);
            this.showErrorMessage('Failed to start playback');
        }
    }
    
    handleStop() {
        try {
            this.audioEngine.stop();
            this.updatePlaybackUI(false);
        } catch (error) {
            console.error('Error stopping playback:', error);
        }
    }
    
    handleKeyDown(event) {
        // Prevent shortcuts when typing in input fields
        if (event.target.tagName === 'INPUT') return;
        
        switch (event.code) {
            case 'Space':
                event.preventDefault();
                if (this.audioEngine.isPlaying) {
                    this.handleStop();
                } else {
                    this.handlePlay();
                }
                break;
                
            case 'Escape':
                this.handleStop();
                break;
                
            case 'KeyR':
                if (event.ctrlKey || event.metaKey) {
                    event.preventDefault();
                    this.resetAllParameters();
                }
                break;
        }
    }
    
    resetAllParameters() {
        // Reset all knobs to their default values
        Object.keys(this.knobController.parameterRanges).forEach(param => {
            const range = this.knobController.parameterRanges[param];
            this.knobController.setKnobValue(param, range.default);
        });
        
        this.presetManager.clearActivePreset();
        this.showSuccessMessage('Parameters reset to defaults');
    }
    
    enablePlaybackControls(enabled) {
        const playBtn = document.getElementById('playBtn');
        const stopBtn = document.getElementById('stopBtn');
        
        playBtn.disabled = !enabled;
        if (enabled) {
            playBtn.textContent = 'Play';
        }
    }
    
    updatePlaybackUI(isPlaying) {
        const playBtn = document.getElementById('playBtn');
        const stopBtn = document.getElementById('stopBtn');
        
        if (isPlaying) {
            playBtn.textContent = 'Playing...';
            playBtn.disabled = true;
            stopBtn.disabled = false;
        } else {
            playBtn.textContent = 'Play';
            playBtn.disabled = false;
            stopBtn.disabled = true;
        }
    }
    
    showLoadingState(isLoading) {
        const container = document.querySelector('.plugin-container');
        
        if (isLoading) {
            container.classList.add('loading');
        } else {
            container.classList.remove('loading');
        }
    }
    
    showErrorMessage(message) {
        this.showNotification(message, 'error');
    }
    
    showSuccessMessage(message) {
        this.showNotification(message, 'success');
    }
    
    showNotification(message, type = 'info') {
        // Remove existing notifications
        const existing = document.querySelectorAll('.notification');
        existing.forEach(el => el.remove());
        
        // Create notification
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.textContent = message;
        
        // Add to page
        document.body.appendChild(notification);
        
        // Show with animation
        setTimeout(() => {
            notification.classList.add('show');
        }, 10);
        
        // Auto-hide after delay
        const delay = type === 'error' ? 5000 : 3000;
        setTimeout(() => {
            notification.classList.remove('show');
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.remove();
                }
            }, 300);
        }, delay);
    }
}

// Initialize the plugin when the page loads
document.addEventListener('DOMContentLoaded', () => {
    window.reverseReverbPlugin = new ReverseReverbPlugin();
});

// Handle page visibility for better performance
document.addEventListener('visibilitychange', () => {
    if (window.reverseReverbPlugin && window.reverseReverbPlugin.waveformDisplay) {
        if (document.hidden) {
            // Reduce animation when page is hidden
            window.reverseReverbPlugin.waveformDisplay.stopAnimation();
        } else {
            // Resume animation when page is visible
            window.reverseReverbPlugin.waveformDisplay.startAnimation();
        }
    }
});