/**
 * KnobController - Handles knob interactions with improved sensitivity
 */
class KnobController {
    constructor(audioEngine) {
        this.audioEngine = audioEngine;
        this.knobs = new Map();
        this.activeKnob = null;
        this.isDragging = false;
        this.lastY = 0;
        this.sensitivity = 0.005; // Improved sensitivity
        this.fineSensitivity = 0.001; // Fine control when shift is held
        
        this.parameterRanges = {
            roomSize: { min: 0.1, max: 1.0, default: 0.5, step: 0.01 },
            decayTime: { min: 0.1, max: 5.0, default: 2.0, step: 0.1 },
            wetLevel: { min: 0.0, max: 1.0, default: 0.3, step: 0.01 },
            dryLevel: { min: 0.0, max: 1.0, default: 0.7, step: 0.01 }
        };
        
        this.initializeKnobs();
        this.setupEventListeners();
    }
    
    initializeKnobs() {
        const knobElements = document.querySelectorAll('.knob');
        
        knobElements.forEach(knobElement => {
            const param = knobElement.dataset.param;
            const range = this.parameterRanges[param];
            
            if (range) {
                const knobData = {
                    element: knobElement,
                    param: param,
                    value: range.default,
                    range: range,
                    angle: this.valueToAngle(range.default, range)
                };
                
                this.knobs.set(param, knobData);
                this.updateKnobVisual(knobData);
                this.updateValueDisplay(param, range.default);
            }
        });
    }
    
    setupEventListeners() {
        // Mouse events
        document.addEventListener('mousedown', this.handleMouseDown.bind(this));
        document.addEventListener('mousemove', this.handleMouseMove.bind(this));
        document.addEventListener('mouseup', this.handleMouseUp.bind(this));
        
        // Touch events for mobile
        document.addEventListener('touchstart', this.handleTouchStart.bind(this), { passive: false });
        document.addEventListener('touchmove', this.handleTouchMove.bind(this), { passive: false });
        document.addEventListener('touchend', this.handleTouchEnd.bind(this));
        
        // Scroll wheel support
        this.knobs.forEach((knobData) => {
            knobData.element.addEventListener('wheel', (e) => {
                e.preventDefault();
                this.handleWheelChange(knobData, e.deltaY);
            });
        });
        
        // Double-click to reset to default
        this.knobs.forEach((knobData) => {
            knobData.element.addEventListener('dblclick', () => {
                this.resetToDefault(knobData);
            });
        });
    }
    
    handleMouseDown(e) {
        const knobElement = e.target.closest('.knob');
        if (!knobElement) return;
        
        const param = knobElement.dataset.param;
        const knobData = this.knobs.get(param);
        
        if (knobData) {
            this.startDrag(knobData, e.clientY);
            e.preventDefault();
        }
    }
    
    handleMouseMove(e) {
        if (this.isDragging && this.activeKnob) {
            this.updateDrag(e.clientY, e.shiftKey);
            e.preventDefault();
        }
    }
    
    handleMouseUp(e) {
        this.endDrag();
    }
    
    handleTouchStart(e) {
        const knobElement = e.target.closest('.knob');
        if (!knobElement) return;
        
        const param = knobElement.dataset.param;
        const knobData = this.knobs.get(param);
        
        if (knobData && e.touches.length === 1) {
            this.startDrag(knobData, e.touches[0].clientY);
            e.preventDefault();
        }
    }
    
    handleTouchMove(e) {
        if (this.isDragging && this.activeKnob && e.touches.length === 1) {
            this.updateDrag(e.touches[0].clientY, false);
            e.preventDefault();
        }
    }
    
    handleTouchEnd(e) {
        this.endDrag();
    }
    
    startDrag(knobData, startY) {
        this.activeKnob = knobData;
        this.isDragging = true;
        this.lastY = startY;
        
        knobData.element.classList.add('active');
        document.body.style.cursor = 'grabbing';
    }
    
    updateDrag(currentY, isShiftHeld) {
        if (!this.activeKnob) return;
        
        const deltaY = this.lastY - currentY; // Inverted for intuitive control
        const sensitivity = isShiftHeld ? this.fineSensitivity : this.sensitivity;
        const range = this.activeKnob.range;
        
        // Calculate value change
        const valueRange = range.max - range.min;
        const valueChange = deltaY * sensitivity * valueRange;
        
        // Update value with clamping
        let newValue = this.activeKnob.value + valueChange;
        newValue = Math.max(range.min, Math.min(range.max, newValue));
        
        // Snap to step if defined
        if (range.step) {
            newValue = Math.round(newValue / range.step) * range.step;
        }
        
        // Update if value changed
        if (newValue !== this.activeKnob.value) {
            this.setKnobValue(this.activeKnob.param, newValue);
        }
        
        this.lastY = currentY;
    }
    
    endDrag() {
        if (this.activeKnob) {
            this.activeKnob.element.classList.remove('active');
            this.activeKnob = null;
        }
        
        this.isDragging = false;
        document.body.style.cursor = 'default';
    }
    
    handleWheelChange(knobData, deltaY) {
        const range = knobData.range;
        const valueRange = range.max - range.min;
        const valueChange = -deltaY * 0.001 * valueRange; // Negative for intuitive scrolling
        
        let newValue = knobData.value + valueChange;
        newValue = Math.max(range.min, Math.min(range.max, newValue));
        
        if (range.step) {
            newValue = Math.round(newValue / range.step) * range.step;
        }
        
        this.setKnobValue(knobData.param, newValue);
    }
    
    resetToDefault(knobData) {
        this.setKnobValue(knobData.param, knobData.range.default);
        
        // Visual feedback for reset
        knobData.element.classList.add('processing');
        setTimeout(() => {
            knobData.element.classList.remove('processing');
        }, 300);
    }
    
    setKnobValue(param, value) {
        const knobData = this.knobs.get(param);
        if (!knobData) return;
        
        knobData.value = value;
        knobData.angle = this.valueToAngle(value, knobData.range);
        
        this.updateKnobVisual(knobData);
        this.updateValueDisplay(param, value);
        
        // Update audio engine
        this.audioEngine.updateParameter(param, value);
    }
    
    valueToAngle(value, range) {
        const normalizedValue = (value - range.min) / (range.max - range.min);
        // Map to 270 degrees of rotation (-135 to +135 degrees)
        return (normalizedValue * 270) - 135;
    }
    
    updateKnobVisual(knobData) {
        const rotation = knobData.angle;
        knobData.element.style.setProperty('--rotation', `${rotation}deg`);
    }
    
    updateValueDisplay(param, value) {
        const valueDisplay = document.getElementById(`${param}Value`);
        if (valueDisplay) {
            // Format value based on parameter type
            let displayValue;
            if (param === 'decayTime') {
                displayValue = value.toFixed(1) + 's';
            } else if (param === 'roomSize') {
                displayValue = (value * 100).toFixed(0) + '%';
            } else {
                displayValue = (value * 100).toFixed(0) + '%';
            }
            
            valueDisplay.textContent = displayValue;
            
            // Add visual feedback
            valueDisplay.style.transform = 'scale(1.1)';
            setTimeout(() => {
                valueDisplay.style.transform = 'scale(1)';
            }, 150);
        }
    }
    
    getKnobValue(param) {
        const knobData = this.knobs.get(param);
        return knobData ? knobData.value : null;
    }
    
    getAllValues() {
        const values = {};
        this.knobs.forEach((knobData, param) => {
            values[param] = knobData.value;
        });
        return values;
    }
    
    setPreset(presetValues) {
        Object.entries(presetValues).forEach(([param, value]) => {
            this.setKnobValue(param, value);
        });
    }
}