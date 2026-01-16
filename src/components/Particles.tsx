import { useFrame } from '@react-three/fiber'
import { useRef, useMemo } from 'react'
import * as THREE from 'three'
import { WebcamSourceHandle } from './WebcamSource'

const COUNT = 150 * 100 // 15,000 particles (Balanced)
const GRID_W = 150
const GRID_H = 100

const vertexShader = `
  uniform sampler2D uMask;
  uniform float uTime;
  
  attribute vec3 aGridPos; 
  
  varying float vAlpha;
  varying vec2 vUv;

  void main() {
    vUv = aGridPos.xy;
    
    vec4 maskColor = texture2D(uMask, vec2(aGridPos.x, 1.0 - aGridPos.y));
    float presence = maskColor.r; 
    
    vec3 pos = position; 
    
    float aspect = 4.0 / 3.0;
    float spreadX = 14.0 * aspect;
    float spreadY = 14.0;
    
    vec3 targetPos = vec3(
      (aGridPos.x - 0.5) * spreadX, 
      (aGridPos.y - 0.5) * spreadY, 
      0.0
    );
    
    // Idle Animation (Wave)
    float idleZ = sin(uTime + aGridPos.x * 10.0) * 0.5;
    
    // Active Animation (Silhouette)
    float activeZ = presence * 2.0; 
    
    // Mix based on presence
    // If presence is low, we use idleZ. If high, we use activeZ.
    float activation = smoothstep(0.1, 0.4, presence);
    
    vec3 finalPos = targetPos;
    finalPos.z = mix(idleZ, activeZ, activation);
    
    // Scale Logic
    // Idle: Small dots (0.3)
    // Active: Large dots (1.0)
    float baseScale = 0.3 + (sin(uTime * 2.0 + aGridPos.y * 20.0) * 0.1); 
    float activeScale = 1.0;
    
    float scale = mix(baseScale, activeScale, activation);
    
    vAlpha = scale;
    
    vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(finalPos, 1.0);
    gl_PointSize = (60.0 * scale) / -mvPosition.z;
    gl_Position = projectionMatrix * mvPosition;
  }
`

const fragmentShader = `
  varying float vAlpha;
  
  void main() {
    // Determine opacity:
    // If vAlpha > 0.8 (Active), full opacity.
    // If vAlpha < 0.8 (Idle), low opacity (0.2).
    float opacity = smoothstep(0.3, 0.8, vAlpha);
    opacity = max(opacity, 0.15); // Min opacity for idle state
    
    vec2 coord = gl_PointCoord - vec2(0.5);
    float dist = length(coord);
    if(dist > 0.5) discard;
    
    // Soft edge for glowy look
    float glow = 1.0 - (dist * 2.0);
    glow = pow(glow, 1.5);
    
    // Pure white with variable opacity
    gl_FragColor = vec4(1.0, 1.0, 1.0, vAlpha * glow);
  }
`

// We will use InstancedBufferGeometry but manually managed or a nice ShaderMaterial on Points?
// Actually, InstancedMesh is good for cubes/spheres. 
// For "Particles" (millions), Points is better. 
// Let's use Points with a custom shader first, it's faster for this "Grid" approach.

interface ParticlesProps {
    webcamRef: React.RefObject<WebcamSourceHandle>
}

export default function Particles({ webcamRef }: ParticlesProps) {
    const pointsRef = useRef<THREE.Points>(null)

    // Create Geometry
    const geometry = useMemo(() => {
        const geo = new THREE.BufferGeometry()

        const positions = new Float32Array(COUNT * 3)
        const gridPos = new Float32Array(COUNT * 3)

        for (let i = 0; i < COUNT; i++) {
            // x, y index
            const gx = i % GRID_W
            const gy = Math.floor(i / GRID_W)

            // Normalized 0..1
            const nx = gx / (GRID_W - 1)
            const ny = gy / (GRID_H - 1)

            // Initial pos (center)
            positions[i * 3 + 0] = 0
            positions[i * 3 + 1] = 0
            positions[i * 3 + 2] = 0

            // Grid attribute
            gridPos[i * 3 + 0] = nx
            gridPos[i * 3 + 1] = ny
            gridPos[i * 3 + 2] = 0
        }

        geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
        geo.setAttribute('aGridPos', new THREE.BufferAttribute(gridPos, 3))

        return geo
    }, [])

    // Create Material
    const material = useMemo(() => {
        return new THREE.ShaderMaterial({
            uniforms: {
                uMask: { value: new THREE.Texture() }, // Placeholder
                uTime: { value: 0 }
            },
            vertexShader,
            fragmentShader,
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending
        })
    }, [])

    // Texture Management
    const textureRef = useRef<THREE.Texture | null>(null)

    useFrame((state) => {
        if (!webcamRef.current) return
        const canvas = webcamRef.current.getCanvas()
        if (!canvas) return

        // Initialize texture if needed
        if (!textureRef.current) {
            textureRef.current = new THREE.CanvasTexture(canvas)
            textureRef.current.minFilter = THREE.LinearFilter
            textureRef.current.magFilter = THREE.LinearFilter
            material.uniforms.uMask.value = textureRef.current
        }

        // Update texture
        if (textureRef.current) {
            textureRef.current.needsUpdate = true
        }

        material.uniforms.uTime.value = state.clock.elapsedTime
    })

    return (
        <points ref={pointsRef} args={[geometry, material]} />
    )
}
