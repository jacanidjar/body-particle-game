import { useFrame } from '@react-three/fiber'
import { useRef, useMemo } from 'react'
import * as THREE from 'three'
import { EffectConfig } from './effects'

interface SimpleParticlesProps {
    webcamRef: React.RefObject<any>
    activeEffect: EffectConfig
}

const GRID_SIZE = 384 // 384x384 = 147,456 particles (very dense)
const COUNT = GRID_SIZE * GRID_SIZE

const vertexShader = `
uniform sampler2D uMask;
uniform float uTime;
uniform float uSpread;
uniform float uSpeed;
uniform vec2 uDirection;
uniform float uDecay;
uniform float uNoiseScale;

attribute vec2 aGridUV;

varying float vLife;
varying vec3 vColor;

// Pseudo-random function
float rand(vec2 co) {
    return fract(sin(dot(co.xy, vec2(12.9898, 78.233))) * 43758.5453);
}

void main() {
    // Sample the webcam mask at this particle's grid position
    vec4 maskSample = texture2D(uMask, aGridUV);
    float presence = maskSample.r;
    
    // Random value unique to this particle
    float randomVal = rand(aGridUV);
    
    // SPARSE EFFECT: Only show a fraction of particles
    float visibilityThreshold = 0.3 + (1.0 - presence) * 0.5;
    
    if (randomVal > visibilityThreshold && presence < 0.9) {
        gl_Position = vec4(0.0, 0.0, -1000.0, 1.0);
        gl_PointSize = 0.0;
        vLife = 0.0;
        return;
    }
    
    // Calculate base position from grid UV
    float aspect = 1.33;
    vec3 basePos = vec3(
        (aGridUV.x - 0.5) * uSpread * aspect,
        (aGridUV.y - 0.5) * uSpread,
        0.0
    );
    
    // NOISE: Turbulence based on uNoiseScale
    float noise1 = sin(uTime * 1.5 + aGridUV.x * 15.0 + randomVal * 6.28) * 0.02 * uNoiseScale;
    float noise2 = cos(uTime * 1.2 + aGridUV.y * 12.0 + randomVal * 6.28) * 0.02 * uNoiseScale;
    float noise3 = sin(uTime * 0.8 + randomVal * 10.0) * 0.015 * uNoiseScale;
    
    // DIRECTION: Subtle drift in the direction when present (oscillating, not accumulating)
    float directionStrength = presence * uSpeed * 0.15;
    float oscillation = sin(uTime * 2.0 + randomVal * 6.28);
    vec2 dirOffset = uDirection * directionStrength * oscillation;
    
    // Z position: depth based on presence + subtle floating
    float zOffset = presence * 1.0 + noise3;
    
    vec3 finalPos = basePos + vec3(noise1 + dirOffset.x, noise2 + dirOffset.y, zOffset);
    
    // Life is based on presence
    vLife = presence;
    
    // SPARK EFFECT: Some particles are randomly larger (sparks)
    float isSpark = step(0.97, randomVal); // ~3% of particles are sparks
    float sparkMultiplier = 1.0 + isSpark * 2.0; // Sparks are 3x larger
    
    vec4 mvPosition = modelViewMatrix * vec4(finalPos, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    
    // Particle sizes with spark effect
    float baseSize = 1.5;
    float activeSize = 3.5;
    float size = mix(baseSize, activeSize, presence) * sparkMultiplier;
    gl_PointSize = size * (7.0 / -mvPosition.z);
}
`

const fragmentShader = `
uniform vec3 uColor1;
uniform vec3 uColor2;
uniform vec3 uColor3;

varying float vLife;

void main() {
    // Circular point with soft edges
    vec2 coord = gl_PointCoord - vec2(0.5);
    float dist = length(coord);
    if (dist > 0.5) discard;
    
    // VERY STRONG glow - more visible particles
    float glow = 1.0 - (dist * 2.0);
    glow = pow(glow, 0.3); // Even softer falloff = bigger glow
    
    // Color gradient based on presence intensity
    vec3 color;
    if (vLife > 0.6) {
        // High presence: bright white-ish core
        color = mix(uColor2, uColor1, (vLife - 0.6) / 0.4);
        color *= 2.0; // VERY bright
    } else if (vLife > 0.2) {
        // Medium presence: vibrant color
        color = mix(uColor3, uColor2, (vLife - 0.2) / 0.4);
        color *= 1.5;
    } else {
        // Low presence: dim background particles
        color = uColor3 * 0.4;
    }
    
    // Alpha: dim background, VERY bright foreground
    float alpha = mix(0.08, 1.0, vLife) * glow;
    
    // Extra brightness boost for visible particles
    if (vLife > 0.4) {
        alpha = min(alpha * 1.5, 1.0);
        color *= 1.2; // Also boost color
    }
    
    gl_FragColor = vec4(color, alpha);
}
`

export default function SimpleParticles({ webcamRef, activeEffect }: SimpleParticlesProps) {
    const pointsRef = useRef<THREE.Points>(null)
    const materialRef = useRef<THREE.ShaderMaterial>(null)
    const textureRef = useRef<THREE.CanvasTexture | null>(null)

    // Create geometry with grid UVs
    const geometry = useMemo(() => {
        const geo = new THREE.BufferGeometry()
        const positions = new Float32Array(COUNT * 3)
        const gridUVs = new Float32Array(COUNT * 2)

        for (let i = 0; i < COUNT; i++) {
            const x = i % GRID_SIZE
            const y = Math.floor(i / GRID_SIZE)

            // Normalized UV (0 to 1)
            const u = x / (GRID_SIZE - 1)
            const v = y / (GRID_SIZE - 1)

            // Initial position (will be overridden in shader)
            positions[i * 3 + 0] = 0
            positions[i * 3 + 1] = 0
            positions[i * 3 + 2] = 0

            gridUVs[i * 2 + 0] = u
            gridUVs[i * 2 + 1] = v
        }

        geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
        geo.setAttribute('aGridUV', new THREE.BufferAttribute(gridUVs, 2))

        return geo
    }, [])

    // Create material
    const material = useMemo(() => {
        return new THREE.ShaderMaterial({
            uniforms: {
                uMask: { value: null },
                uTime: { value: 0 },
                uSpread: { value: 2.5 },
                uSpeed: { value: activeEffect.uSpeed },
                uDirection: { value: activeEffect.uDirection },
                uDecay: { value: activeEffect.uDecay },
                uNoiseScale: { value: activeEffect.uNoiseScale },
                uColor1: { value: activeEffect.color1 },
                uColor2: { value: activeEffect.color2 },
                uColor3: { value: activeEffect.color3 },
            },
            vertexShader,
            fragmentShader,
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
        })
    }, [])

    // Update loop
    useFrame((state) => {
        if (!materialRef.current) return

        const time = state.clock.elapsedTime
        materialRef.current.uniforms.uTime.value = time

        // Update ALL effect parameters
        materialRef.current.uniforms.uColor1.value = activeEffect.color1
        materialRef.current.uniforms.uColor2.value = activeEffect.color2
        materialRef.current.uniforms.uColor3.value = activeEffect.color3
        materialRef.current.uniforms.uSpeed.value = activeEffect.uSpeed
        materialRef.current.uniforms.uDirection.value = activeEffect.uDirection
        materialRef.current.uniforms.uDecay.value = activeEffect.uDecay
        materialRef.current.uniforms.uNoiseScale.value = activeEffect.uNoiseScale

        // Update mask texture from webcam
        if (webcamRef.current) {
            const canvas = webcamRef.current.getCanvas()
            if (canvas && canvas.width > 0) {
                if (!textureRef.current) {
                    textureRef.current = new THREE.CanvasTexture(canvas)
                    textureRef.current.minFilter = THREE.LinearFilter
                    textureRef.current.magFilter = THREE.LinearFilter
                    materialRef.current.uniforms.uMask.value = textureRef.current
                } else {
                    textureRef.current.needsUpdate = true
                }
            }
        }
    })

    return (
        <points ref={pointsRef} geometry={geometry}>
            <primitive object={material} ref={materialRef} attach="material" />
        </points>
    )
}
