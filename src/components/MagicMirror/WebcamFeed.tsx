import { useEffect, useRef, useState, forwardRef, useImperativeHandle } from 'react'
import { SelfieSegmentation } from '@mediapipe/selfie_segmentation'
import { EFFECTS } from './effects'

interface WebcamFeedProps {
    onFrame?: (image: ImageBitmap | HTMLCanvasElement) => void
    currentEffectId: string
    onEffectChange: (id: string) => void
    onStatus?: (msg: string) => void
}

export interface WebcamSourceHandle {
    getCanvas: () => HTMLCanvasElement | null
    getVideo: () => HTMLVideoElement | null
}

const WebcamFeed = forwardRef<WebcamSourceHandle, WebcamFeedProps>(({ onFrame, currentEffectId, onEffectChange, onStatus }, ref) => {
    const videoRef = useRef<HTMLVideoElement>(null)
    const canvasRef = useRef<HTMLCanvasElement>(null)

    const [devices, setDevices] = useState<MediaDeviceInfo[]>([])
    const [selectedDeviceId, setSelectedDeviceId] = useState<string>('')

    useImperativeHandle(ref, () => ({
        getCanvas: () => canvasRef.current,
        getVideo: () => videoRef.current
    }))

    // 1. Enumerate Devices
    useEffect(() => {
        const getDevices = async () => {
            try {
                const devs = await navigator.mediaDevices.enumerateDevices()
                const videoDevs = devs.filter(d => d.kind === 'videoinput')
                setDevices(videoDevs)
                if (videoDevs.length > 0) {
                    setSelectedDeviceId(videoDevs[0].deviceId)
                }
            } catch (err) {
                console.error("Error enumerating devices:", err)
            }
        }
        getDevices()
    }, [])

    // 2. Setup MediaPipe & Camera
    useEffect(() => {
        const video = videoRef.current
        const canvas = canvasRef.current
        if (!video || !canvas) return

        const ctx = canvas.getContext('2d', { willReadFrequently: true })
        if (!ctx) return

        const selfieSegmentation = new SelfieSegmentation({
            locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/selfie_segmentation/${file}`,
        })

        selfieSegmentation.setOptions({
            modelSelection: 1,
            selfieMode: true,
        })

        selfieSegmentation.onResults((results) => {
            // Check if current effect has trail enabled
            const currentEffect = EFFECTS.find(e => e.id === currentEffectId)
            const hasTrail = currentEffect?.hasTrail ?? false

            if (hasTrail) {
                // TRAIL EFFECT: Fade previous frame instead of clearing completely
                ctx.globalAlpha = 0.1 // Fade amount (lower = longer trails)
                ctx.fillStyle = '#000000'
                ctx.fillRect(0, 0, canvas.width, canvas.height)
                ctx.globalAlpha = 1.0

                // Draw new mask additively on top of faded previous
                ctx.globalCompositeOperation = 'lighter'
                ctx.drawImage(results.segmentationMask, 0, 0, canvas.width, canvas.height)
                ctx.globalCompositeOperation = 'source-over'
            } else {
                // NORMAL: Clear and redraw each frame
                ctx.clearRect(0, 0, canvas.width, canvas.height)

                // Mask
                ctx.drawImage(results.segmentationMask, 0, 0, canvas.width, canvas.height)

                // Force White
                ctx.globalCompositeOperation = 'source-in'
                ctx.fillStyle = '#FFFFFF'
                ctx.fillRect(0, 0, canvas.width, canvas.height)

                // Reset
                ctx.globalCompositeOperation = 'source-over'
            }

            if (onFrame) onFrame(canvas)
        })

        let activeStream: MediaStream | null = null;
        let animationFrameId: number;

        const startWebcam = async () => {
            if (!selectedDeviceId) {
                if (onStatus) onStatus("Waiting for camera selection...")
                return
            }

            try {
                // Stop previous stream if any
                if (video.srcObject) {
                    const oldStream = video.srcObject as MediaStream
                    oldStream.getTracks().forEach(t => t.stop())
                }

                if (onStatus) onStatus("Requesting Camera Access...")

                const stream = await navigator.mediaDevices.getUserMedia({
                    video: {
                        deviceId: { exact: selectedDeviceId },
                        width: 320,
                        height: 240,
                        frameRate: 30
                    }
                })

                if (onStatus) onStatus("Camera Connected.")

                activeStream = stream
                video.srcObject = stream
                await video.play()

                canvas.width = 320
                canvas.height = 240

                // Loop
                const split = async () => {
                    if (!video || video.paused || video.ended) return
                    await selfieSegmentation.send({ image: video })
                    animationFrameId = requestAnimationFrame(split)
                }
                split()
            } catch (err) {
                console.error("Webcam error:", err)
            }
        }

        startWebcam()

        return () => {
            if (activeStream) {
                activeStream.getTracks().forEach(t => t.stop())
            }
            cancelAnimationFrame(animationFrameId)
        }
    }, [selectedDeviceId]) // Restart when device changes

    return (
        <>
            {/* Controls UI */}
            <div className="absolute top-4 right-4 z-50 pointer-events-auto flex flex-col gap-2">
                {/* Camera Selector */}
                <select
                    className="bg-black/50 text-white border border-white/20 px-2 py-1 rounded text-xs backdrop-blur-sm cursor-pointer outline-none hover:bg-black/70"
                    value={selectedDeviceId}
                    onChange={(e) => setSelectedDeviceId(e.target.value)}
                >
                    {devices.map(d => (
                        <option key={d.deviceId} value={d.deviceId}>
                            {d.label || `Camera ${d.deviceId.slice(0, 5)}...`}
                        </option>
                    ))}
                </select>

                {/* Effect Selector */}
                <select
                    className="bg-black/50 text-white border border-white/20 px-2 py-1 rounded text-xs backdrop-blur-sm cursor-pointer outline-none hover:bg-black/70"
                    value={currentEffectId}
                    onChange={(e) => onEffectChange(e.target.value)}
                >
                    {EFFECTS.map(e => (
                        <option key={e.id} value={e.id}>
                            {e.name}
                        </option>
                    ))}
                </select>
            </div>

            {/* 
                STABLE DOM STRUCTURE 
                MediaPipe needs persistent video/canvas refs. 
                We change styling based on mode, but NEVER unmount these elements.
            */}
            <div className={
                currentEffectId === 'natural'
                    ? "absolute inset-0 z-30 flex items-center justify-center pointer-events-none" // Centered Container
                    : "absolute bottom-4 right-4 z-40 flex gap-2 pointer-events-none opacity-0" // Hidden Mode
            }>
                <div className={
                    currentEffectId === 'natural'
                        ? "w-[80vh] h-[80vh] overflow-hidden relative" // Square frame size
                        : "flex gap-2"
                }>
                    <video
                        ref={videoRef}
                        playsInline
                        muted
                        className={
                            currentEffectId === 'natural'
                                ? "w-full h-full object-cover scale-x-[-1]" // Mirrored, fill square
                                : "w-32 h-24 bg-zinc-800 object-cover"       // Debug properties
                        }
                    />
                    <canvas
                        ref={canvasRef}
                        className={
                            currentEffectId === 'natural'
                                ? "hidden" // Hide mask in natural mode
                                : "w-32 h-24 bg-zinc-800 object-cover"
                        }
                    />
                </div>
            </div>
        </>
    )
})

export default WebcamFeed
