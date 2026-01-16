import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import Particles from './Particles'
import { WebcamSourceHandle } from './WebcamSource'

interface ExperienceProps {
    webcamRef: React.RefObject<WebcamSourceHandle>
}

export default function Experience({ webcamRef }: ExperienceProps) {
    return (
        <Canvas
            camera={{ position: [0, 0, 10], fov: 50 }}
            className="w-full h-full bg-black"
            gl={{ antialias: true }}
        >
            <color attach="background" args={['#050505']} />

            {/* Lights */}
            <ambientLight intensity={0.5} />

            {/* Content */}
            <Particles webcamRef={webcamRef} />

            {/* Controls for debugging, maybe remove later */}
            <OrbitControls makeDefault />
        </Canvas>
    )
}
