# Reverse Reverb Plugin

A sophisticated web-based audio plugin featuring reverse reverb effects with real Web Audio API integration, animated waveform display, and intuitive controls.

![Plugin Interface](https://github.com/user-attachments/assets/cb5bf53a-d247-473f-b309-c74e843b7ec7)

## Features

### 🎚️ Enhanced Knob Controls
- **Improved sensitivity** for precise parameter control
- **Fine control mode** when holding Shift key
- **Mouse wheel support** for quick adjustments
- **Double-click to reset** to default values
- **Visual feedback** with smooth animations

### 🎛️ Functional Presets
- **Concert Hall** - Large concert hall with natural reverb
- **Cathedral** - Spacious cathedral with long decay
- **Small Room** - Intimate room setting
- **Plate Reverb** - Classic plate reverb sound
- **Custom presets** - Save and load your own settings
- **Smooth transitions** between presets with animation

### 🌊 Animated Waveform Display
- **Real-time visualization** of audio playback
- **Frequency spectrum bars** showing audio analysis
- **Animated particles** for visual enhancement
- **Playback position indicator** during audio playback
- **Grid overlay** for better visual reference

### 🔊 Web Audio API Integration
- **Real reverse reverb processing** using convolution
- **Dynamic impulse response generation** based on parameters
- **Separate wet/dry signal paths** for precise mixing
- **High-quality audio processing** at 44.1kHz sample rate

### 🎨 Visual Feedback
- **Modular component architecture** for maintainable code
- **Responsive design** that works on mobile and desktop
- **Dark theme** with gradient accents
- **Smooth animations** and transitions
- **Drag & drop** audio file support

## Usage

### Loading Audio Files
1. Click "Choose File" or drag & drop an audio file onto the plugin
2. Supported formats: MP3, WAV, OGG, M4A, and other browser-supported audio formats
3. Once loaded, the Play button will be enabled

### Controlling Parameters
- **Room Size** (10% - 100%): Controls the perceived size of the virtual space
- **Decay Time** (0.1s - 5.0s): How long the reverb tail lasts
- **Wet Level** (0% - 100%): Amount of reverb effect
- **Dry Level** (0% - 100%): Amount of original signal

### Using Presets
- Click any preset button to load predefined settings
- Settings will smoothly animate to the new values
- Active preset is highlighted with a different color
- Click "Save Current" to save your own custom preset

### Keyboard Shortcuts
- **Spacebar**: Play/Pause audio
- **Escape**: Stop audio playback
- **Ctrl/Cmd + R**: Reset all parameters to defaults

## Technical Details

### Architecture
The plugin is built with a modular architecture consisting of:

- **AudioEngine**: Handles Web Audio API integration and reverse reverb processing
- **KnobController**: Manages knob interactions with improved sensitivity
- **WaveformDisplay**: Renders animated waveform visualization
- **PresetManager**: Handles preset loading, saving, and management
- **Main Application**: Coordinates all components and handles UI events

### Audio Processing
The reverse reverb effect is created by:
1. Generating a custom impulse response with reverse decay characteristics
2. Using Web Audio API's ConvolverNode for real-time convolution
3. Mixing dry and wet signals through separate gain nodes
4. Real-time parameter updates that regenerate the impulse response

### Browser Compatibility
- Chrome 66+ (recommended)
- Firefox 60+
- Safari 14.1+
- Edge 79+

**Note**: Due to browser autoplay policies, the audio context requires user interaction before it can be initialized.

## Development

### File Structure
```
plugin/
├── index.html              # Main HTML file
├── styles.css              # CSS styles and animations
├── js/
│   ├── audioEngine.js      # Web Audio API integration
│   ├── knobController.js   # Knob interaction handling
│   ├── waveformDisplay.js  # Waveform visualization
│   ├── presetManager.js    # Preset management
│   └── main.js            # Main application coordination
├── test-audio-generator.html # Tool for generating test audio files
└── README.md              # This file
```

### Running Locally
1. Clone this repository
2. Start a local HTTP server (required for Web Audio API):
   ```bash
   python3 -m http.server 8000
   ```
3. Open http://localhost:8000 in your browser

### Testing
Use the included `test-audio-generator.html` to create test audio files:
1. Open `test-audio-generator.html` in your browser
2. Generate various test tones, chords, or noise
3. Load the generated files into the main plugin

## License

This project is open source and available under the MIT License.
