import { Canvas } from '@react-three/fiber'
import { OrbitControls, Environment, ContactShadows } from '@react-three/drei'
import BoxModel from './Box'
import * as THREE from 'three'

/** Direct port of the Magic Box lander's active 3D canvas. */
export default function StashBoxProduct() {
    return (
        <div style={{ width: '100%', minHeight: 'calc(100vh - 9rem)', position: 'relative' }}>
            <div style={{ width: '100%', height: 'calc(100vh - 9rem)', minHeight: '620px', position: 'relative' }}>
                <Canvas
                    shadows
                    camera={{ position: [3, 3, 8], fov: 3 }}
                    gl={{ antialias: true }}
                    onCreated={({ gl }) => { gl.shadowMap.type = THREE.VSMShadowMap }}
                >
                    <ambientLight intensity={0.5} />

                    <directionalLight
                        position={[0, 0, -2]}
                        intensity={2}
                    />
                    <directionalLight
                        position={[0, 1, 0]}
                        intensity={1}
                    />

                    <Environment preset="studio" />
                    <ContactShadows
                        position={[0, -1, 0]}
                        opacity={0.4}
                        scale={10}
                        blur={1}
                        far={4}
                    />

                    <OrbitControls />
                    <BoxModel />
                </Canvas>
            </div>
        </div>
    )
}
