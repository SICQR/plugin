/**
 * PresetManager - Handles functional presets for the reverb plugin
 */
class PresetManager {
    constructor(knobController) {
        this.knobController = knobController;
        this.currentPreset = null;
        
        // Define presets with carefully tuned parameters
        this.presets = {
            hall: {
                name: 'Concert Hall',
                description: 'Large concert hall with natural reverb',
                parameters: {
                    roomSize: 0.8,
                    decayTime: 3.5,
                    wetLevel: 0.4,
                    dryLevel: 0.6
                }
            },
            cathedral: {
                name: 'Cathedral',
                description: 'Spacious cathedral with long decay',
                parameters: {
                    roomSize: 0.95,
                    decayTime: 4.8,
                    wetLevel: 0.5,
                    dryLevel: 0.5
                }
            },
            room: {
                name: 'Small Room',
                description: 'Intimate room setting',
                parameters: {
                    roomSize: 0.3,
                    decayTime: 1.2,
                    wetLevel: 0.25,
                    dryLevel: 0.75
                }
            },
            plate: {
                name: 'Plate Reverb',
                description: 'Classic plate reverb sound',
                parameters: {
                    roomSize: 0.6,
                    decayTime: 2.5,
                    wetLevel: 0.35,
                    dryLevel: 0.65
                }
            }
        };
        
        this.initializePresetButtons();
        this.loadSavedPresets();
    }
    
    initializePresetButtons() {
        const presetButtons = document.querySelectorAll('.preset-btn');
        
        presetButtons.forEach(button => {
            const presetKey = button.dataset.preset;
            const preset = this.presets[presetKey];
            
            if (preset) {
                // Set tooltip with description
                button.title = preset.description;
                
                // Add click event listener
                button.addEventListener('click', () => {
                    this.loadPreset(presetKey);
                });
                
                // Add visual feedback
                button.addEventListener('mouseenter', () => {
                    this.showPresetPreview(presetKey);
                });
                
                button.addEventListener('mouseleave', () => {
                    this.hidePresetPreview();
                });
            }
        });
        
        // Add custom preset save functionality
        this.addCustomPresetControls();
    }
    
    addCustomPresetControls() {
        const presetsContainer = document.querySelector('.presets-container');
        
        // Create save preset button
        const saveButton = document.createElement('button');
        saveButton.className = 'preset-btn save-preset';
        saveButton.textContent = 'Save Current';
        saveButton.title = 'Save current settings as a new preset';
        
        saveButton.addEventListener('click', () => {
            this.saveCurrentAsPreset();
        });
        
        presetsContainer.querySelector('.preset-buttons').appendChild(saveButton);
    }
    
    loadPreset(presetKey) {
        const preset = this.presets[presetKey];
        if (!preset) {
            console.error(`Preset '${presetKey}' not found`);
            return;
        }
        
        // Clear any active preset first
        this.clearActivePreset();
        
        // Apply preset parameters with smooth transition
        this.animatePresetTransition(preset.parameters, () => {
            this.currentPreset = presetKey;
            this.updateActivePresetVisual(presetKey);
            this.showPresetNotification(preset.name);
        });
    }
    
    animatePresetTransition(targetParameters, callback) {
        const currentValues = this.knobController.getAllValues();
        const duration = 800; // milliseconds
        const startTime = Date.now();
        
        const animate = () => {
            const elapsed = Date.now() - startTime;
            const progress = Math.min(elapsed / duration, 1);
            
            // Use easeInOutCubic for smooth transition
            const easedProgress = progress < 0.5 
                ? 4 * progress * progress * progress
                : 1 - Math.pow(-2 * progress + 2, 3) / 2;
            
            // Interpolate between current and target values
            Object.entries(targetParameters).forEach(([param, targetValue]) => {
                const currentValue = currentValues[param];
                const interpolatedValue = currentValue + (targetValue - currentValue) * easedProgress;
                this.knobController.setKnobValue(param, interpolatedValue);
            });
            
            if (progress < 1) {
                requestAnimationFrame(animate);
            } else {
                callback && callback();
            }
        };
        
        animate();
    }
    
    clearActivePreset() {
        const activeButton = document.querySelector('.preset-btn.active');
        if (activeButton) {
            activeButton.classList.remove('active');
        }
        this.currentPreset = null;
    }
    
    updateActivePresetVisual(presetKey) {
        const button = document.querySelector(`[data-preset="${presetKey}"]`);
        if (button) {
            button.classList.add('active');
            
            // Add temporary pulse effect
            button.classList.add('processing');
            setTimeout(() => {
                button.classList.remove('processing');
            }, 600);
        }
    }
    
    showPresetPreview(presetKey) {
        const preset = this.presets[presetKey];
        if (!preset || presetKey === this.currentPreset) return;
        
        // Create or update preview tooltip
        let tooltip = document.getElementById('preset-tooltip');
        if (!tooltip) {
            tooltip = document.createElement('div');
            tooltip.id = 'preset-tooltip';
            tooltip.className = 'preset-tooltip';
            document.body.appendChild(tooltip);
        }
        
        // Format parameter preview
        const paramText = Object.entries(preset.parameters)
            .map(([param, value]) => {
                const label = this.getParameterLabel(param);
                const formattedValue = this.formatParameterValue(param, value);
                return `${label}: ${formattedValue}`;
            })
            .join('<br>');
        
        tooltip.innerHTML = `
            <strong>${preset.name}</strong><br>
            <em>${preset.description}</em><br><br>
            ${paramText}
        `;
        
        tooltip.style.display = 'block';
        
        // Position tooltip
        const button = document.querySelector(`[data-preset="${presetKey}"]`);
        const buttonRect = button.getBoundingClientRect();
        tooltip.style.left = `${buttonRect.left}px`;
        tooltip.style.top = `${buttonRect.bottom + 10}px`;
    }
    
    hidePresetPreview() {
        const tooltip = document.getElementById('preset-tooltip');
        if (tooltip) {
            tooltip.style.display = 'none';
        }
    }
    
    saveCurrentAsPreset() {
        const currentValues = this.knobController.getAllValues();
        const presetName = prompt('Enter a name for this preset:');
        
        if (presetName && presetName.trim()) {
            const presetKey = presetName.toLowerCase().replace(/\s+/g, '_');
            
            // Add to presets
            this.presets[presetKey] = {
                name: presetName.trim(),
                description: 'Custom user preset',
                parameters: { ...currentValues },
                isCustom: true
            };
            
            // Save to localStorage
            this.savePresetsToStorage();
            
            // Create new button
            this.createCustomPresetButton(presetKey);
            
            this.showPresetNotification(`Saved preset: ${presetName}`);
        }
    }
    
    createCustomPresetButton(presetKey) {
        const preset = this.presets[presetKey];
        const presetsContainer = document.querySelector('.preset-buttons');
        
        const button = document.createElement('button');
        button.className = 'preset-btn custom-preset';
        button.dataset.preset = presetKey;
        button.textContent = preset.name;
        button.title = preset.description;
        
        // Add event listeners
        button.addEventListener('click', () => {
            this.loadPreset(presetKey);
        });
        
        button.addEventListener('contextmenu', (e) => {
            e.preventDefault();
            this.deleteCustomPreset(presetKey);
        });
        
        // Insert before the save button
        const saveButton = presetsContainer.querySelector('.save-preset');
        presetsContainer.insertBefore(button, saveButton);
    }
    
    deleteCustomPreset(presetKey) {
        const preset = this.presets[presetKey];
        if (!preset || !preset.isCustom) return;
        
        if (confirm(`Delete preset "${preset.name}"?`)) {
            delete this.presets[presetKey];
            this.savePresetsToStorage();
            
            // Remove button
            const button = document.querySelector(`[data-preset="${presetKey}"]`);
            if (button) {
                button.remove();
            }
            
            // Clear if it was the active preset
            if (this.currentPreset === presetKey) {
                this.clearActivePreset();
            }
        }
    }
    
    savePresetsToStorage() {
        const customPresets = {};
        Object.entries(this.presets).forEach(([key, preset]) => {
            if (preset.isCustom) {
                customPresets[key] = preset;
            }
        });
        
        localStorage.setItem('reverb-custom-presets', JSON.stringify(customPresets));
    }
    
    loadSavedPresets() {
        try {
            const saved = localStorage.getItem('reverb-custom-presets');
            if (saved) {
                const customPresets = JSON.parse(saved);
                Object.entries(customPresets).forEach(([key, preset]) => {
                    this.presets[key] = preset;
                    this.createCustomPresetButton(key);
                });
            }
        } catch (error) {
            console.error('Failed to load saved presets:', error);
        }
    }
    
    showPresetNotification(message) {
        // Create or update notification
        let notification = document.getElementById('preset-notification');
        if (!notification) {
            notification = document.createElement('div');
            notification.id = 'preset-notification';
            notification.className = 'preset-notification';
            document.body.appendChild(notification);
        }
        
        notification.textContent = message;
        notification.style.display = 'block';
        notification.style.opacity = '1';
        
        // Auto-hide after 2 seconds
        setTimeout(() => {
            notification.style.opacity = '0';
            setTimeout(() => {
                notification.style.display = 'none';
            }, 300);
        }, 2000);
    }
    
    getParameterLabel(param) {
        const labels = {
            roomSize: 'Room Size',
            decayTime: 'Decay Time',
            wetLevel: 'Wet Level',
            dryLevel: 'Dry Level'
        };
        return labels[param] || param;
    }
    
    formatParameterValue(param, value) {
        if (param === 'decayTime') {
            return value.toFixed(1) + 's';
        } else if (param === 'roomSize') {
            return (value * 100).toFixed(0) + '%';
        } else {
            return (value * 100).toFixed(0) + '%';
        }
    }
    
    getCurrentPreset() {
        return this.currentPreset;
    }
    
    getPresetData(presetKey) {
        return this.presets[presetKey];
    }
}