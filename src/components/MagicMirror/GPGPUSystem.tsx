import { useRef, useMemo, useEffect } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { GPUComputationRenderer } from 'three/examples/jsm/misc/GPUComputationRenderer.js'
import { updatePositionFragmentShader, particleRenderVertexShader, particleRenderFragmentShader } from './shaders'

import { EffectConfig } from './effects'

interface GPGPUSystemProps {
    webcamRef: React.RefObject<any> // Using any to bypass import error temporarily
    activeEffect: EffectConfig
}

const WIDTH = 256 // Simulation Texture Width (256x256 = 65k particles)
// Try 512 for 260k particles if performance allows

export default function GPGPUSystem({ webcamRef, activeEffect }: GPGPUSystemProps) {
    const { gl } = useThree()
    const gpuCompute = useMemo(() => new GPUComputationRenderer(WIDTH, WIDTH, gl), [gl])

    const pointsRef = useRef<THREE.Points>(null)
    const materialRef = useRef<THREE.ShaderMaterial>(null)

    // Simulation Variables
    const positionVariable = useRef<any>(null)

    // Initialize Simulation
    useEffect(() => {
        // 1. Init Data
        const dtPosition = gpuCompute.createTexture()
        const dataArr = dtPosition.image.data

        for (let i = 0; i < dataArr.length; i += 4) {
            // Initial Pos: Distribute across the grid
            const idx = i / 4
            const u = (idx % WIDTH) / WIDTH
            const v = Math.floor(idx / WIDTH) / WIDTH

            // Map to world space
            const aspect = 1.33
            dataArr[i + 0] = (u - 0.5) * 25.0 * aspect  // x
            dataArr[i + 1] = (v - 0.5) * 25.0            // y
            dataArr[i + 2] = 0                           // z
            dataArr[i + 3] = 0.5                         // life (START VISIBLE)
        }

        // 2. Add Variables
        positionVariable.current = gpuCompute.addVariable('tPosition', updatePositionFragmentShader, dtPosition)

        // 3. Set Dependencies / Uniforms
        gpuCompute.setVariableDependencies(positionVariable.current, [positionVariable.current])

        const posUniforms = positionVariable.current.material.uniforms
        posUniforms['tMask'] = { value: null } // input
        posUniforms['uTime'] = { value: 0 }

        // Dynamic Uniforms (Init)
        posUniforms['uDecay'] = { value: activeEffect.uDecay }
        posUniforms['uSpeed'] = { value: activeEffect.uSpeed }
        posUniforms['uDirection'] = { value: activeEffect.uDirection }
        posUniforms['uNoiseScale'] = { value: activeEffect.uNoiseScale }

        // 4. Check for errors
        const error = gpuCompute.init()
        if (error !== null) {
            console.error(error)
        }
    }, [gpuCompute]) // Fixed: Only init once. Uniforms updated in useFrame.


    // Geometry for Rendering (The Particles)
    const geometry = useMemo(() => {
        const geo = new THREE.BufferGeometry()
        const count = WIDTH * WIDTH

        const positions = new Float32Array(count * 3) // Actual vertices (can be 0, we move them in vertex shader)
        const uvs = new Float32Array(count * 2)       // References to the texture pixel

        for (let i = 0; i < count; i++) {
            positions[i * 3 + 0] = 0
            positions[i * 3 + 1] = 0
            positions[i * 3 + 2] = 0

            // UV to look up in the simulation texture
            const u = (i % WIDTH) / WIDTH
            const v = Math.floor(i / WIDTH) / WIDTH

            uvs[i * 2 + 0] = u
            uvs[i * 2 + 1] = v
        }

        geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
        geo.setAttribute('reference', new THREE.BufferAttribute(uvs, 2))
        return geo
    }, [])

    // Loop
    useFrame((state) => {
        if (!positionVariable.current) return

        const time = state.clock.elapsedTime
        const posUniforms = positionVariable.current.material.uniforms

        // Update Simulation Uniforms (Dynamic)
        posUniforms['uTime'].value = time
        posUniforms['uDecay'].value = activeEffect.uDecay
        posUniforms['uSpeed'].value = activeEffect.uSpeed
        posUniforms['uDirection'].value = activeEffect.uDirection
        posUniforms['uNoiseScale'].value = activeEffect.uNoiseScale

        // Feed Webcam Mask
        if (webcamRef.current) {
            const canvas = webcamRef.current.getCanvas()

            // Ensure we have a valid canvas with data
            if (canvas && canvas.width > 0) {
                let maskTex = posUniforms['tMask'].value

                if (!maskTex) {
                    // Initialize Texture
                    maskTex = new THREE.CanvasTexture(canvas)
                    maskTex.minFilter = THREE.LinearFilter
                    maskTex.magFilter = THREE.LinearFilter
                    posUniforms['tMask'].value = maskTex
                } else {
                    // Update Texture
                    // The CanvasTexture holds a reference to the canvas DOM element.
                    // We just need to tell Three.js to re-upload the data.
                    maskTex.needsUpdate = true
                }
            }
        }

        // Compute
        gpuCompute.compute()

        // Update Render Material with new Position Texture
        if (materialRef.current) {
            materialRef.current.uniforms.tPosition.value = gpuCompute.getCurrentRenderTarget(positionVariable.current).texture

            // Update Visual Uniforms
            materialRef.current.uniforms.uColor1.value = activeEffect.color1
            materialRef.current.uniforms.uColor2.value = activeEffect.color2
            materialRef.current.uniforms.uColor3.value = activeEffect.color3
        }
    })

    return (
        <points ref={pointsRef} geometry={geometry}>
            <shaderMaterial
                ref={materialRef}
                vertexShader={particleRenderVertexShader}
                fragmentShader={particleRenderFragmentShader}
                uniforms={{
                    tPosition: { value: null },
                    uPointSize: { value: 6.0 },
                    uColor1: { value: activeEffect.color1 },
                    uColor2: { value: activeEffect.color2 },
                    uColor3: { value: activeEffect.color3 }
                }}
                transparent={true}
                depthWrite={false}
                blending={THREE.AdditiveBlending}
            />
        </points>
    )
}
