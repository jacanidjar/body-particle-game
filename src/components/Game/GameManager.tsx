import { useRef, useState, useCallback } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

interface Ball {
    id: number
    position: THREE.Vector3
    velocity: number
    color: THREE.Color
    size: number
    alive: boolean
}

interface GameManagerProps {
    webcamRef: React.RefObject<any>
    onScoreChange: (score: number) => void
    onBallBurst: () => void  // Callback to play sound
    isPlaying: boolean
}

const SPAWN_INTERVAL = 2000 // ms between spawns (slower for easier game)
const BALL_SPEED = 0.008 // Much slower falling
const GAME_BOUNDS = { x: 1.8, y: 2.0 } // Match particle spread area

export default function GameManager({ webcamRef, onScoreChange, onBallBurst, isPlaying }: GameManagerProps) {
    const [balls, setBalls] = useState<Ball[]>([])
    const [score, setScore] = useState(0)
    const nextIdRef = useRef(0)
    const lastSpawnRef = useRef(0)

    // Spawn a new ball
    const spawnBall = useCallback(() => {
        const newBall: Ball = {
            id: nextIdRef.current++,
            position: new THREE.Vector3(
                (Math.random() - 0.5) * GAME_BOUNDS.x * 2,
                GAME_BOUNDS.y + 0.5, // Start above visible area
                0.5 // Slightly in front
            ),
            velocity: BALL_SPEED + Math.random() * 0.01,
            color: new THREE.Color().setHSL(Math.random(), 0.8, 0.6),
            size: 0.15 + Math.random() * 0.1,
            alive: true
        }
        setBalls(prev => [...prev, newBall])
    }, [])

    // Check if a position collides with the user's silhouette
    const checkCollision = useCallback((worldPos: THREE.Vector3): boolean => {
        if (!webcamRef.current) return false

        const canvas = webcamRef.current.getCanvas()
        if (!canvas || canvas.width === 0) return false

        // Convert world position to UV coordinates (0-1 range)
        // World bounds are approximately -GAME_BOUNDS.x to +GAME_BOUNDS.x
        const u = (worldPos.x / (GAME_BOUNDS.x * 2)) + 0.5
        const v = 1 - ((worldPos.y / (GAME_BOUNDS.y * 2)) + 0.5) // Flip Y

        // Clamp to valid range
        if (u < 0 || u > 1 || v < 0 || v > 1) return false

        // Sample the mask at this position
        const ctx = canvas.getContext('2d', { willReadFrequently: true })
        if (!ctx) return false

        const pixelX = Math.floor(u * canvas.width)
        const pixelY = Math.floor(v * canvas.height)

        try {
            const pixel = ctx.getImageData(pixelX, pixelY, 1, 1).data
            // If the pixel is bright (user's silhouette), it's a collision
            return pixel[0] > 128
        } catch {
            return false
        }
    }, [webcamRef])

    // Game loop
    useFrame((state) => {
        if (!isPlaying) return

        const time = state.clock.getElapsedTime() * 1000

        // Spawn new balls
        if (time - lastSpawnRef.current > SPAWN_INTERVAL) {
            spawnBall()
            lastSpawnRef.current = time
        }

        // Update balls
        setBalls(prev => {
            const updated = prev.map(ball => {
                if (!ball.alive) return ball

                // Move down
                const newPos = ball.position.clone()
                newPos.y -= ball.velocity

                // Check collision with silhouette
                if (checkCollision(newPos)) {
                    // BURST!
                    onBallBurst()
                    setScore(s => {
                        const newScore = s + 1
                        onScoreChange(newScore)
                        return newScore
                    })
                    return { ...ball, alive: false }
                }

                // Remove if fell below screen
                if (newPos.y < -GAME_BOUNDS.y - 1) {
                    return { ...ball, alive: false }
                }

                return { ...ball, position: newPos }
            })

            // Clean up dead balls
            return updated.filter(b => b.alive)
        })
    })

    return (
        <group>
            {balls.map(ball => (
                <mesh key={ball.id} position={ball.position}>
                    <sphereGeometry args={[ball.size, 16, 16]} />
                    <meshBasicMaterial
                        color={ball.color}
                        transparent
                        opacity={0.9}
                    />
                    {/* Glow effect */}
                    <pointLight
                        color={ball.color}
                        intensity={0.5}
                        distance={1}
                    />
                </mesh>
            ))}
        </group>
    )
}
