import { useEffect, useRef, forwardRef, useImperativeHandle } from 'react'
import { SelfieSegmentation } from '@mediapipe/selfie_segmentation'

interface WebcamSourceProps {
    onFrame?: (image: ImageBitmap | HTMLCanvasElement) => void
}

export interface WebcamSourceHandle {
    getCanvas: () => HTMLCanvasElement | null
    getVideo: () => HTMLVideoElement | null
}

const WebcamSource = forwardRef<WebcamSourceHandle, WebcamSourceProps>(({ onFrame }, ref) => {
    const videoRef = useRef<HTMLVideoElement>(null)
    const canvasRef = useRef<HTMLCanvasElement>(null)

    useImperativeHandle(ref, () => ({
        getCanvas: () => canvasRef.current,
        getVideo: () => videoRef.current
    }))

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
            modelSelection: 1, // 0: landscape, 1: general
            selfieMode: false,
        })

        selfieSegmentation.onResults((results) => {
            // Clear
            ctx.clearRect(0, 0, canvas.width, canvas.height)

            // Draw segmentation mask
            ctx.drawImage(results.segmentationMask, 0, 0, canvas.width, canvas.height)

            // Overwrite content with white/black logic
            // Actually results.segmentationMask is an ImageBitmap where user is white, bg is black (or vice versa depending on logic)

            // Let's refine drawing to ensure we have a clean BW mask
            ctx.globalCompositeOperation = 'source-over'
            // Draw the mask. It is usually transparent/red or similar. We need to be sure.
            // Standard MP behavior: Mask has pixel values.

            // For simplicity in shader, we just need the raw mask for now.
            // If we want to strictly colorize:
            // ctx.globalCompositeOperation = 'source-in';
            // ctx.fillStyle = 'white';
            // ctx.fillRect(0, 0, canvas.width, canvas.height);

            if (onFrame) onFrame(canvas)
        })

        const startWebcam = async () => {
            try {
                const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 320, height: 240, frameRate: 30 } })
                video.srcObject = stream
                await video.play()

                // Sync canvas size
                canvas.width = 320
                canvas.height = 240

                // Send frames to MediaPipe
                async function split() {
                    if (!video || video.paused || video.ended) return
                    await selfieSegmentation.send({ image: video })
                    requestAnimationFrame(split)
                }
                split()
            } catch (err) {
                console.error("Webcam error:", err)
            }
        }

        startWebcam()
    }, [])

    return (
        <div className="absolute bottom-4 right-4 z-50 flex gap-2 pointer-events-none">
            <div className="relative border-2 border-white/20">
                <p className="absolute top-0 left-0 bg-black/50 text-white text-[10px] px-1">Raw</p>
                <video ref={videoRef} playsInline muted className="w-32 h-24 bg-zinc-800 object-cover" />
            </div>
            <div className="relative border-2 border-white/20">
                <p className="absolute top-0 left-0 bg-black/50 text-white text-[10px] px-1">Mask</p>
                <canvas ref={canvasRef} className="w-32 h-24 bg-zinc-800 object-cover" />
            </div>
        </div>
    )
})

export default WebcamSource
