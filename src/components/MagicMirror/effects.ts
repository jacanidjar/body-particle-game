import * as THREE from 'three'

export interface EffectConfig {
    id: string
    name: string
    // Visuals
    color1: THREE.Vector3 // Core
    color2: THREE.Vector3 // Mid
    color3: THREE.Vector3 // Edge
    // Physics
    uSpeed: number
    uDirection: THREE.Vector2 // x, y (e.g. 0,1 is up)
    uDecay: number
    uNoiseScale: number
    // Special effects
    hasTrail?: boolean // Only enabled for Lab Mode
}

export const EFFECTS: EffectConfig[] = [
    {
        id: 'natural',
        name: 'Normal Camera', // or 'Câmera Normal'
        color1: new THREE.Vector3(0, 0, 0),
        color2: new THREE.Vector3(0, 0, 0),
        color3: new THREE.Vector3(0, 0, 0),
        uSpeed: 0,
        uDirection: new THREE.Vector2(0, 0),
        uDecay: 0,
        uNoiseScale: 0
    },
    {
        id: 'neon_fire',
        name: 'Neon Magic',
        color1: new THREE.Vector3(1.5, 1.5, 2.0),   // Bright White/Blue
        color2: new THREE.Vector3(1.2, 0.0, 1.0),   // Hot Magenta
        color3: new THREE.Vector3(0.0, 0.5, 1.2),   // Electric Blue
        uSpeed: 0.2,
        uDirection: new THREE.Vector2(0.0, 1.0),    // Up
        uDecay: 0.05,
        uNoiseScale: 1.0
    },
    {
        id: 'golden_dust',
        name: 'Golden Dust',
        color1: new THREE.Vector3(1.0, 1.0, 0.8),   // Bright Yellow
        color2: new THREE.Vector3(1.0, 0.8, 0.2),   // Gold
        color3: new THREE.Vector3(0.5, 0.3, 0.0),   // Dark Orange
        uSpeed: 0.05,
        uDirection: new THREE.Vector2(0.0, 0.0),    // Omnidirectional / Float
        uDecay: 0.02,                               // Lasts longer
        uNoiseScale: 2.0
    },
    {
        id: 'matrix_rain',
        name: 'Cyber Rain',
        color1: new THREE.Vector3(0.8, 1.0, 0.8),   // White Green
        color2: new THREE.Vector3(0.0, 1.0, 0.2),   // Pure Green
        color3: new THREE.Vector3(0.0, 0.2, 0.0),   // Dark Green
        uSpeed: 0.3,
        uDirection: new THREE.Vector2(0.0, -1.0),   // Down
        uDecay: 0.08,
        uNoiseScale: 0.5
    },
    {
        id: 'lab_mode',
        name: '🧪 Lab Mode',
        // Pinterest-style: vivid fire/plasma colors
        color1: new THREE.Vector3(1.5, 1.5, 1.8),   // Super bright white-blue core
        color2: new THREE.Vector3(1.2, 0.4, 0.1),   // Vivid orange
        color3: new THREE.Vector3(0.8, 0.1, 0.3),   // Deep magenta-red
        uSpeed: 0.3,                                 // Moderate movement
        uDirection: new THREE.Vector2(0.0, 0.5),    // Gentle upward drift
        uDecay: 0.02,                               // Slow decay
        uNoiseScale: 2.0,                           // Good turbulence
        hasTrail: true                              // ENABLE TRAIL EFFECT
    }
]
