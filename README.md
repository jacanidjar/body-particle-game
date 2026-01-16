# 🪞 Particle Mirror - Interactive Visual Experience

An interactive particle-based visual experience that uses your webcam to create stunning silhouette effects with thousands of glowing particles.

![Particle Mirror Demo](demo.gif)

## ✨ Features

- **Real-time Silhouette Detection** - Uses MediaPipe for accurate body segmentation
- **147,000+ Particles** - Dense particle field for stunning visuals
- **Multiple Effects** - Choose from different visual styles:
  - 🎮 Normal Camera
  - ✨ Neon Magic
  - 🌟 Golden Dust
  - 🌧️ Cyber Rain
  - 🧪 Lab Mode (with trail effects!)
- **Interactive Game Mode** - Break falling balls with your hands!
- **8-bit Sound Effects** - Retro-style audio feedback
- **Configurable Parameters** - Speed, direction, noise, colors

## 🚀 Quick Start

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Open in browser
# http://localhost:5173
```

## 🎮 How to Use

1. Allow camera access when prompted
2. Select an effect from the dropdown (try "🧪 Lab Mode" for the best experience!)
3. Move in front of the camera to see your particle silhouette
4. Click "🎮 JOGAR" to start the ball-breaking game

## 🛠️ Tech Stack

- **React 18** + TypeScript + Vite
- **Three.js** + React Three Fiber (R3F)
- **MediaPipe Selfie Segmentation**
- **TailwindCSS**
- **Web Audio API** (for 8-bit sounds)

## 📁 Project Structure

```
src/
├── App.tsx                    # Main application
├── components/
│   ├── MagicMirror/
│   │   ├── WebcamFeed.tsx     # Camera + MediaPipe processing
│   │   ├── SimpleParticles.tsx # Particle system (GLSL shaders)
│   │   ├── effects.ts         # Effect configurations
│   │   └── shaders.ts         # GPGPU shaders (unused)
│   └── Game/
│       ├── GameManager.tsx    # Game logic (falling balls)
│       └── useGameAudio.ts    # 8-bit sound effects
└── index.css                  # Global styles
```

## 🎨 Customizing Effects

Edit `src/components/MagicMirror/effects.ts` to create your own effects:

```typescript
{
    id: 'my_effect',
    name: 'My Custom Effect',
    color1: new THREE.Vector3(1.0, 1.0, 1.0),  // Core color
    color2: new THREE.Vector3(0.5, 0.5, 1.0),  // Mid color
    color3: new THREE.Vector3(0.0, 0.0, 0.5),  // Edge color
    uSpeed: 0.3,
    uDirection: new THREE.Vector2(0.0, 1.0),   // Up
    uNoiseScale: 2.0,
    hasTrail: true  // Enable trail effect
}
```

## 📜 License

MIT License - Feel free to use and modify!

## 🙏 Credits

- Inspired by [Pinterest Interactive Shadow Projection](https://br.pinterest.com/pin/2533343538404933/)
- MediaPipe by Google
- Three.js community
