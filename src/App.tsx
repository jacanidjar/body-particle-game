import { useRef, useState, useEffect } from 'react'
import { Canvas } from '@react-three/fiber'
import WebcamFeed, { WebcamSourceHandle } from './components/MagicMirror/WebcamFeed'
import SimpleParticles from './components/MagicMirror/SimpleParticles'
import GameManager from './components/Game/GameManager'
import { useGameAudio } from './components/Game/useGameAudio'
import { EFFECTS, EffectConfig } from './components/MagicMirror/effects'

function App() {
    const webcamRef = useRef<WebcamSourceHandle>(null)
    const [activeEffect, setActiveEffect] = useState<EffectConfig>(EFFECTS[1]) // Start with Neon Magic

    const handleEffectChange = (id: string) => {
        const effect = EFFECTS.find(e => e.id === id)
        if (effect) setActiveEffect(effect)
    }

    const [status, setStatus] = useState<string>("Initializing...")

    // Game State
    const [isGamePlaying, setIsGamePlaying] = useState(false)
    const [score, setScore] = useState(0)

    // Audio
    const { playBurstSound, startBGM, stopBGM, initAudio } = useGameAudio()
    const bgmCleanupRef = useRef<(() => void) | null>(null)

    // Start Game
    const handleStartGame = () => {
        initAudio() // Initialize audio context on user interaction
        setScore(0)
        setIsGamePlaying(true)
        bgmCleanupRef.current = startBGM() || null
    }

    // Stop Game
    const handleStopGame = () => {
        setIsGamePlaying(false)
        stopBGM()
        if (bgmCleanupRef.current) {
            bgmCleanupRef.current()
            bgmCleanupRef.current = null
        }
    }

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            if (bgmCleanupRef.current) bgmCleanupRef.current()
        }
    }, [])

    return (
        <div className="relative w-full h-screen bg-black overflow-hidden">
            {/* 3D Scene */}
            <div className="absolute inset-0 z-10 text-white">
                <Canvas
                    camera={{ position: [0, 0, 5], fov: 50 }} //Closer camera, narrower FOV for better frame match
                    gl={{ preserveDrawingBuffer: true, antialias: true }}
                    dpr={[1, 2]}
                    onCreated={() => setStatus("3D Engine Ready")}
                >
                    <color attach="background" args={['#020210']} />

                    {/* Particles (silhouette) */}
                    {activeEffect.id !== 'natural' && (
                        <SimpleParticles webcamRef={webcamRef} activeEffect={activeEffect} />
                    )}

                    {/* Game: Falling Balls */}
                    {isGamePlaying && (
                        <GameManager
                            webcamRef={webcamRef}
                            onScoreChange={setScore}
                            onBallBurst={playBurstSound}
                            isPlaying={isGamePlaying}
                        />
                    )}
                </Canvas>
            </div>

            {/* MediaPipe Processing + Controls */}
            <WebcamFeed
                ref={webcamRef}
                currentEffectId={activeEffect.id}
                onEffectChange={handleEffectChange}
                onStatus={(msg) => setStatus(prev => prev + " | " + msg)}
            />

            {/* GAME UI - Top Right */}
            <div className="absolute top-4 right-4 z-40 flex flex-col items-end gap-2 mt-16">
                {/* Score Display */}
                {isGamePlaying && (
                    <div className="text-5xl font-bold text-white drop-shadow-lg bg-black/50 px-4 py-2 rounded-lg">
                        🏆 {score}
                    </div>
                )}

                {/* Start/Stop Button */}
                {!isGamePlaying ? (
                    <button
                        onClick={handleStartGame}
                        className="px-6 py-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white text-xl font-bold rounded-full shadow-lg hover:scale-110 transition-transform cursor-pointer"
                    >
                        🎮 JOGAR
                    </button>
                ) : (
                    <button
                        onClick={handleStopGame}
                        className="px-4 py-2 bg-red-500/80 text-white text-sm font-bold rounded-full hover:bg-red-600 cursor-pointer"
                    >
                        ⏹ Parar
                    </button>
                )}
            </div>

            {/* Status Log */}
            <div className="absolute bottom-4 left-4 z-50 text-green-500 font-mono text-xs bg-black/80 p-2 rounded max-w-md pointer-events-none">
                STATUS: {status}
            </div>

            {/* Active Zone Frame */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
                <div className="w-[80vh] h-[80vh] border-2 border-white/10 relative box-border">
                    {/* Corners */}
                    <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-white/50"></div>
                    <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-white/50"></div>
                    <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-white/50"></div>
                    <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-white/50"></div>
                </div>
            </div>

            {/* UI Overlay */}
            <div className="absolute top-4 left-4 z-20 text-white/50 text-xs font-mono pointer-events-none select-none">
                Particle Mirror v2.0 - GAME MODE
                <br />
                {activeEffect.name} Mode
            </div>
        </div>
    )
}

export default App

