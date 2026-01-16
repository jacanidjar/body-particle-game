import { useRef, useCallback } from 'react'

// Using Web Audio API for sounds
export function useGameAudio() {
    const audioContextRef = useRef<AudioContext | null>(null)
    const bgmRef = useRef<HTMLAudioElement | null>(null)

    // Initialize audio context
    const initAudio = useCallback(() => {
        if (!audioContextRef.current) {
            audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)()
        }
        return audioContextRef.current
    }, [])

    // Play 8-bit burst sound (synthesized)
    const playBurstSound = useCallback(() => {
        const ctx = initAudio()
        if (!ctx) return

        // 8-bit style "blip" sound
        const oscillator = ctx.createOscillator()
        const gainNode = ctx.createGain()

        oscillator.type = 'square' // 8-bit square wave
        oscillator.connect(gainNode)
        gainNode.connect(ctx.destination)

        // Quick pitch sweep down (classic 8-bit explosion)
        oscillator.frequency.setValueAtTime(600, ctx.currentTime)
        oscillator.frequency.exponentialRampToValueAtTime(100, ctx.currentTime + 0.15)

        gainNode.gain.setValueAtTime(0.15, ctx.currentTime)
        gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.2)

        oscillator.start(ctx.currentTime)
        oscillator.stop(ctx.currentTime + 0.2)
    }, [initAudio])

    // Start 8-bit background music
    const bgmIntervalRef = useRef<NodeJS.Timeout | null>(null)

    const startBGM = useCallback(() => {
        const ctx = initAudio()
        if (!ctx) return

        let beatCount = 0

        const playBeat = () => {
            if (!audioContextRef.current) return

            const now = audioContextRef.current.currentTime
            const beat = beatCount % 8

            // Create oscillators for 8-bit melody
            const osc = audioContextRef.current.createOscillator()
            const gain = audioContextRef.current.createGain()

            osc.type = 'square'
            osc.connect(gain)
            gain.connect(audioContextRef.current.destination)

            // Simple 8-bit melody pattern (C major arpeggio style)
            const notes = [262, 330, 392, 523, 392, 330, 262, 196] // C4 E4 G4 C5 etc
            osc.frequency.setValueAtTime(notes[beat], now)

            gain.gain.setValueAtTime(0.08, now)
            gain.gain.exponentialRampToValueAtTime(0.01, now + 0.2)

            osc.start(now)
            osc.stop(now + 0.2)

            beatCount++
        }

        // 140 BPM = ~428ms per beat
        bgmIntervalRef.current = setInterval(playBeat, 300)

        return () => {
            if (bgmIntervalRef.current) {
                clearInterval(bgmIntervalRef.current)
            }
        }
    }, [initAudio])

    // Stop background music
    const stopBGM = useCallback(() => {
        if (bgmRef.current) {
            bgmRef.current.pause()
            bgmRef.current.currentTime = 0
        }
    }, [])

    return {
        playBurstSound,
        startBGM,
        stopBGM,
        initAudio
    }
}
