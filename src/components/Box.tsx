import { useGLTF } from '@react-three/drei'
import { useEffect, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

type RotatingPart = {
    obj?: THREE.Object3D
    openRotation?: THREE.Euler
    closedRotation?: THREE.Euler
}

export default function BoxModel() {
    const { scene } = useGLTF('/MagicBox.glb')
    const [isClosed, setIsClosed] = useState(true)
    const parts = useRef<Record<string, RotatingPart>>({})

    // toggle open/close
    useEffect(() => {
        const onClick = () => setIsClosed(v => !v)
        window.addEventListener('click', onClick)
        return () => window.removeEventListener('click', onClick)
    }, [])

    // set up references
    useEffect(() => {
        const leftDoor = scene.getObjectByName('Left_door')
        const rightDoor = scene.getObjectByName('Right_door')
        const lid = scene.getObjectByName('Lid')
        const leftWall = scene.getObjectByName('Left_wall')
        const rightWall = scene.getObjectByName('Right_wall')

        parts.current = {
            leftWall: {
                obj: leftWall,
                openRotation: leftWall?.rotation.clone(),
                closedRotation: new THREE.Euler(0, 0, Math.PI / 2.26)
            },
            rightWall: {
                obj: rightWall,
                openRotation: rightWall?.rotation.clone(),
                closedRotation: new THREE.Euler(0, 0, 0)
            },
            leftDoor: {
                obj: leftDoor,
                openRotation: leftDoor?.rotation.clone(),
                closedRotation: new THREE.Euler(0, 0, Math.PI / 2.74)
            },
            rightDoor: {
                obj: rightDoor,
                openRotation: rightDoor?.rotation.clone(),
                closedRotation: new THREE.Euler(0, 0, -Math.PI / 900)
            },
            lid: {
                obj: lid,
                openRotation: lid?.rotation.clone(),
                closedRotation: new THREE.Euler(-Math.PI / 900, 0, 0)
            }
        }
    }, [scene])

    // smoothly animate between open and closed
    useFrame((_, delta) => {
        const s = 8 * delta
        const s2 = 4 * delta
        // Object.values(parts.current).forEach(p => {
        const p = parts.current['lid'];
        if (!p.obj || !p.openRotation || !p.closedRotation) return

        const from = p.openRotation
        const to = p.closedRotation
        const target = isClosed ? to : from

        p.obj.rotation.x += (target.x - p.obj.rotation.x) * s2
        p.obj.rotation.y += (target.y - p.obj.rotation.y) * s
        p.obj.rotation.z += (target.z - p.obj.rotation.z) * s
        // })
    })

    return (
        <group position={[0, -.75, 0]} rotation={[-.5, .35, .175]} scale={6}>
            <primitive object={scene} />
        </group>
    )
}
