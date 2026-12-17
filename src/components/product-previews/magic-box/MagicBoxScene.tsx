import React, { useRef, useLayoutEffect, useEffectEvent, Suspense } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { Group } from 'three';
import { Environment, ContactShadows, useGLTF } from '@react-three/drei';

interface MagicBoxSceneProps {
    currentSection: number;
    customColors?: {
        primary: string;
        secondary: string;
        accent: string;
        accentEnabled?: boolean;
    };
    isCustomOpen?: boolean;
    activeFeatureIndex?: number; // New Prop for feature zooming
}

export interface MagicBoxRef {
    triggerSpin: () => void;
}

const Model = React.forwardRef<MagicBoxRef, {
    currentSection: number,
    customColors?: MagicBoxSceneProps['customColors'],
    isCustomOpen?: boolean,
    activeFeatureIndex?: number
}>(({ currentSection, customColors, isCustomOpen, activeFeatureIndex = 0 }, ref) => {
    const groupRef = useRef<Group>(null);
    const { scene } = useGLTF('/models/previews/magic-box/magic-box.glb');
    const { scene: lighterScene } = useGLTF('/models/previews/magic-box/lighter.glb');
    const { scene: lighter2Scene } = useGLTF('/models/previews/magic-box/lighter2.glb');
    const { scene: lighter3Scene } = useGLTF('/models/previews/magic-box/lighter3.glb');
    const { scene: grinderScene } = useGLTF('/models/previews/magic-box/grinder.glb');
    const { scene: paperScene } = useGLTF('/models/previews/magic-box/paper.glb');
    const { scene: scissorsScene } = useGLTF('/models/previews/magic-box/scissors.glb');

    // Clone the scenes so we don't mutate the global cached instances
     
    const modelScene = React.useMemo(() => scene.clone(), [scene]);
     
    const lighterClone = React.useMemo(() => lighterScene.clone(), [lighterScene]);
     
    const lighter2Clone = React.useMemo(() => lighter2Scene.clone(), [lighter2Scene]);
     
    const lighter3Clone = React.useMemo(() => lighter3Scene.clone(), [lighter3Scene]);
     
    const grinderClone = React.useMemo(() => grinderScene.clone(), [grinderScene]);
     
    const paperClone = React.useMemo(() => paperScene.clone(), [paperScene]);
     
    const scissorsClone = React.useMemo(() => scissorsScene.clone(), [scissorsScene]);

    // Store specific parts for animation
    const parts = useRef<{ [key: string]: THREE.Mesh }>({});
    const initialRotations = useRef<{ [key: string]: THREE.Euler }>({});
    const initialPositions = useRef<{ [key: string]: THREE.Vector3 }>({});
    const trayNameRef = useRef<string | null>(null);
    const drawerNameRef = useRef<string | null>(null);
    const grinderHolderNameRef = useRef<string | null>(null);
    const trayPhase = useRef<number>(0);
    const drawerProgress = useRef<number>(0);

    // MANUAL ROTATION CONTROLS
    const manualRotation = useRef({ x: 0, y: 0 });
    const keys = useRef({ w: false, a: false, s: false, d: false });

    React.useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            switch (e.key.toLowerCase()) {
                case 'w': keys.current.w = true; break;
                case 'a': keys.current.a = true; break;
                case 's': keys.current.s = true; break;
                case 'd': keys.current.d = true; break;
            }
        };
        const handleKeyUp = (e: KeyboardEvent) => {
            switch (e.key.toLowerCase()) {
                case 'w': keys.current.w = false; break;
                case 'a': keys.current.a = false; break;
                case 's': keys.current.s = false; break;
                case 'd': keys.current.d = false; break;
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        window.addEventListener('keyup', handleKeyUp);
        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            window.removeEventListener('keyup', handleKeyUp);
        };
    }, []);

    // Spin animation state
    const spinStartRotation = useRef<number>(0);
    const spinTargetRotation = useRef<number>(0);
    const isSpinning = useRef<boolean>(false);
    const spinProgress = useRef<number>(0);
    const baseRotation = useRef<number>(0); // Stores the base Y rotation for non-spinning states

    // Helper to determine color category
    const getColorForPart = (name: string, colors: MagicBoxSceneProps['customColors']) => {
        const defaults = { primary: '#d1d5db', secondary: '#ffffff', accent: '#8b5cf6' };
        const active = { ...defaults, ...colors };
        const accentEnabled = colors?.accentEnabled !== false;

        // ACCENT: Lid, Squeegee (but only if accent is enabled)
        if (name.toLowerCase() === 'lid') {
            return accentEnabled ? active.accent : active.primary; // Lid uses exterior when disabled
        }
        if (name.toLowerCase().includes('squeegee')) {
            return accentEnabled ? active.accent : active.secondary; // Squeegee uses interior when disabled
        }
        // PRIMARY: Walls and Doors (Excluding holders/hangers/interior parts)
        else if (
            (name.toLowerCase().includes('wall') || name.toLowerCase().includes('door')) &&
            !name.toLowerCase().includes('holder') &&
            !name.toLowerCase().includes('hanger') &&
            !name.toLowerCase().includes('tray')
        ) {
            return active.primary;
        }
        // SECONDARY: Everything else (Interior, Holders, Tray)
        return active.secondary;
    };

    // React to Color Changes
    React.useEffect(() => {
        Object.values(parts.current).forEach(mesh => {
            if ((mesh.material as THREE.MeshStandardMaterial)) {
                const newColor = getColorForPart(mesh.name, customColors);
                (mesh.material as THREE.MeshStandardMaterial).color.set(newColor);
            }
        });
    }, [customColors]);

    // Customize materials and capture refs (Initial Setup)
    const layoutSettings = useEffectEvent(() => ({ section: currentSection, colors: customColors }));
    useLayoutEffect(() => {
        const { section, colors } = layoutSettings();
        // 1. Traverse and Setup Materials/Refs
        modelScene.traverse((child) => {
            // Capture ALL named parts (Meshes, Groups, etc.)
            if (child.name) {
                parts.current[child.name] = child as THREE.Mesh; // Type casting for convenience, though might be Group
            }

            if (child instanceof THREE.Mesh) {
                const mesh = child as THREE.Mesh;
                // parts.current[mesh.name] = mesh; // Already captured above

                // Store initial rotation (The Open State)
                if (!initialRotations.current[mesh.name]) {
                    initialRotations.current[mesh.name] = mesh.rotation.clone();
                }

                // Store initial position
                if (!initialPositions.current[mesh.name]) {
                    initialPositions.current[mesh.name] = mesh.position.clone();
                }

                if (mesh.name.toLowerCase().includes('tray')) {
                    trayNameRef.current = mesh.name;
                }

                // Identify Drawer
                if (mesh.name.toLowerCase().includes('drawer')) {
                    drawerNameRef.current = mesh.name;
                }

                // Identify Grinder Holder
                if (mesh.name.toLowerCase().includes('holder')) {
                    grinderHolderNameRef.current = mesh.name;
                }

                const initialColor = getColorForPart(mesh.name, colors);

                mesh.material = new THREE.MeshStandardMaterial({
                    color: initialColor,
                    roughness: 0.4,
                    metalness: 0.6
                });
            }
        });

        // ATTACH LIGHTER TO DRAWER
        if (drawerNameRef.current && parts.current[drawerNameRef.current]) {
            const drawer = parts.current[drawerNameRef.current];
            drawer.add(lighterClone);

            // Adjust Lighter Transform (Guessing values, adjust as needed)
            // Lighter 1
            lighterClone.scale.set(1.2, 1.2, 1.2);
            lighterClone.position.set(0.02, 0.025, 0.025);
            lighterClone.rotation.set(Math.PI / 2, Math.PI / 2, 0);

            // Lighter 2 (lighter2.glb, Next to it)
            drawer.add(lighter2Clone);
            lighter2Clone.scale.set(0.1, 0.1, 0.1);
            lighter2Clone.position.set(-0.05, 0.08, 0.07); // User defined position
            lighter2Clone.rotation.copy(lighterClone.rotation);

            // Lighter 3 (lighter3.glb, Next to that)
            drawer.add(lighter3Clone);
            lighter3Clone.scale.set(0.04, 0.04, 0.04);
            // Offset calculated: 0.01 - 0.025 = -0.015 delta. 
            // 0.01 + (-0.015) = -0.005
            lighter3Clone.position.set(0.026, 0.01, 0.06);
            lighter3Clone.rotation.copy(lighterClone.rotation);
            lighter3Clone.rotation.set(Math.PI / 2, 0, 0);
        }

        // ATTACH GRINDER TO HOLDER
        // ATTACH GRINDER TO LEFT WALL (Retry with potentially Group)
        if (parts.current['Left_wall']) {
            const leftWall = parts.current['Left_wall'];
            leftWall.add(grinderClone);

            // Initial Transform guess relative to Wall
            grinderClone.scale.set(0.03, 0.03, 0.03);
            grinderClone.position.set(0.034, -0.043, -0.033);
            grinderClone.rotation.set(-Math.PI / 2, 0, 0);

            // Color Grinder Blue
            grinderClone.traverse((child) => {
                if (child instanceof THREE.Mesh) {
                    const mesh = child as THREE.Mesh;
                    mesh.material = (mesh.material as THREE.Material).clone();
                    (mesh.material as THREE.MeshStandardMaterial).color.set('#60a5fa');
                }
            });
        }

        // ATTACH PAPER TO LID
        if (parts.current['Lid']) {
            const lid = parts.current['Lid'];
            lid.add(paperClone);

            // Initial Transform guess
            paperClone.scale.set(0.028, 0.028, 0.028);
            paperClone.position.set(-0.092, -0.0265, -0.005); // Position inside lid?
            paperClone.rotation.set(-Math.PI / 2, Math.PI / 1, 0);
        }

        // ATTACH SCISSORS TO RIGHT WALL (Base Wall?)
        if (parts.current['Right_wall']) {
            const rightWall = parts.current['Right_wall'];
            rightWall.add(scissorsClone);

            // Initial Transform guess
            scissorsClone.scale.set(0.1, 0.1, 0.1);
            // Moved to hanging position:
            // Assuming hangers are roughly centered.
            // X: Along the wall? or Normal?
            // Y: Height (Up/Down)
            // Z: Depth (Left/Right on wall surface?)
            // Trying to hang them vertically.
            scissorsClone.position.set(0, 0.08, 0.04);
            scissorsClone.rotation.set(0, 0, -Math.PI / 2);
        }

        // 2. FORCE INSTANT SNAP if starting on Section 0 (Hero)
        if (section === 0) {
            // ... (existing snap logic)
            if (parts.current['Lid']) parts.current['Lid'].rotation.x = 0;
            if (parts.current['Right_door']) parts.current['Right_door'].rotation.z = 0;
            if (parts.current['Right_wall']) parts.current['Right_wall'].rotation.z = 0;

            if (parts.current['Left_door']) {
                parts.current['Left_door'].rotation.z = 1.14;
            }
            if (parts.current['Left_wall']) parts.current['Left_wall'].rotation.z = 1.39;

            if (groupRef.current) {
                groupRef.current.rotation.x = 0.35;
                groupRef.current.scale.set(12.0, 12.0, 12.0);
                groupRef.current.position.set(1.8, -0.2, 0);
                baseRotation.current = 0;
            }
        }

        // 3. REVEAL THE MODEL
        if (groupRef.current) {
            groupRef.current.visible = true;
        }

        // Cleanup removal of lighter
        return () => {
            if (drawerNameRef.current && parts.current[drawerNameRef.current]) {
                 
                parts.current[drawerNameRef.current].remove(lighterClone);
                 
                parts.current[drawerNameRef.current].remove(lighter2Clone);
                 
                parts.current[drawerNameRef.current].remove(lighter3Clone);
            }
            if (parts.current['Left_wall']) {
                 
                parts.current['Left_wall'].remove(grinderClone);
            }
            if (parts.current['Lid']) {
                 
                parts.current['Lid'].remove(paperClone);
            }
            if (parts.current['Right_wall']) {
                // eslint-disable-next-line react-hooks/exhaustive-deps
                parts.current['Right_wall'].remove(scissorsClone);
            }
        };

    }, [modelScene, lighterClone, lighter2Clone, lighter3Clone, grinderClone, paperClone, scissorsClone]); // Run when scenes are ready, only once ideally

    const hasEnforcedInitialState = useRef(false);

    useFrame((state, delta) => {
        if (!groupRef.current) return;

        // Double assurance for Section 0 (Hero) snap
        if (!hasEnforcedInitialState.current && currentSection === 0) {
            // const rightInit = initialRotations.current['Right_door']; // Unused

            if (parts.current['Lid']) parts.current['Lid'].rotation.x = 0;
            if (parts.current['Right_door']) parts.current['Right_door'].rotation.z = 0;
            if (parts.current['Right_wall']) parts.current['Right_wall'].rotation.z = 0;

            if (parts.current['Left_door']) {
                parts.current['Left_door'].rotation.z = 1.14; // Fixed: Matches closed target (was calculated dynamic)
            }
            if (parts.current['Left_wall']) parts.current['Left_wall'].rotation.z = 1.39;

            groupRef.current.rotation.x = 0.35;
            groupRef.current.scale.set(12.0, 12.0, 12.0);
            groupRef.current.position.set(1.8, -0.2, 0);
            baseRotation.current = 0; // Reset base rotation for section 0

            hasEnforcedInitialState.current = true;
        }

        const time = state.clock.elapsedTime;

        // Handle 360° spin animation
        if (isSpinning.current) {
            if (spinProgress.current < 1) {
                spinProgress.current += delta * 0.5; // slow spin up
                // Ease out quadratic
                const t = spinProgress.current * (2 - spinProgress.current);
                // Rotate 360 degrees (2PI)
                // We modify baseRotation directly so the lerp above sees it
                baseRotation.current = spinStartRotation.current + (t * Math.PI * 2);
            } else {
                isSpinning.current = false;
                baseRotation.current = spinStartRotation.current; // Reset to start (full circle done)
            }
        } else {
            // Swaying (position based, not velocity accumulation)
            // This will be overridden by the lerp below if desiredBaseRotY is different from baseRotation.current
            // But it provides a base for the sway.
            groupRef.current.rotation.y = baseRotation.current + Math.sin(time * 0.5) * 0.1;
        }

        // --- POSITIONING & ROTATION LOGIC ---
        // Section 0: Hero (Closed)
        // Section 1: Features (Open, varied zoom)
        // Section 2: Specifications (Open, right side)
        // Section 4: Custom (Interactive)

        const isEven = currentSection % 2 === 0;
        let targetX = isEven ? 1.8 : -1.8;
        let targetRotX = 0;
        let targetScale = 8.5;
        let targetY = -0.2; // Default Y position
        let desiredBaseRotY = 0; // Standard front view

        if (currentSection === 0) {
            targetRotX = 0.35;
            targetScale = 12.0;
            desiredBaseRotY = 0; // Ensure base rotation is 0 for hero
        }
        else if (currentSection === 1) {
            // FEATURE SPECIFIC ZOOMING
            // 0: Houses everything - Standard
            // 1: Tray - Bottom/Side
            // 2: Drawer - Side
            // 3: Squeegee - Top/Lid
            // 4: Jar - Interior Zoom
            // 5: Rolling Paper - Other Side

            // Default feature state
            targetScale = 9.0;
            targetX = -1.5; // Slightly less off-center to allow zoom

            switch (activeFeatureIndex) {
                case 0: // Overview
                    targetScale = 9.0;
                    targetY = -0.2;
                    targetRotX = 0;
                    desiredBaseRotY = 0; // Standard front view
                    break;
                case 1: // Tray (Assuming lower component)
                    targetScale = 18.0; // Zoom in significantly
                    targetY = 0.9; // Move up more to frame bottom tray
                    targetRotX = 0.4; // Better angle to see the tray contents
                    desiredBaseRotY = 0.8; // Rotate left more
                    break;
                case 2: // Drawer (Side view)
                    targetScale = 14.5; // Zoom in more
                    targetY = 0.2; // Move up
                    targetX = -2.5; // Move more left
                    targetRotX = 0.3; // Tilt down to see top
                    desiredBaseRotY = -0.6; // Less extreme side angle
                    break;
                case 3: // The Squeegee (Center focus)
                    targetScale = 27.0; // Zoom in more
                    targetY = -1; // Move up more
                    targetRotX = 0.5; // Look down into the center
                    targetX = -1.5; // Move right (less negative)
                    desiredBaseRotY = 0.2; // Rotate left a bit
                    break;
                case 4: // Jar (Interior)
                    targetScale = 14.0;
                    targetY = 0.5; // Move down
                    targetRotX = 0.4;
                    targetX = -0.5; // Move left
                    desiredBaseRotY = 0.5; // Look towards left side
                    break;
                case 5: // Papers (Lid Focus)
                    targetScale = 18.0;
                    targetY = -2.6; // Move down to see the Lid
                    targetX = -1.5;
                    targetRotX = 0.7; // Steep angle
                    desiredBaseRotY = -0.3;
                    break;
                default:
                    // Fallback
                    break;
            }
        }
        else if (currentSection === 2) {
            targetScale = 10.0;
            desiredBaseRotY = 0;
        }
        else if (currentSection === 4) {
            targetRotX = 0.5; // Show off the Lid more for customization
            targetX = 1.2; // Shift left to center between text box and edge
            desiredBaseRotY = 0;

            if (isCustomOpen === false) {
                targetScale = 12.5; // Bigger zoom when closed
                targetY = -0.2; // Raise up when closed
            } else {
                targetScale = 10.0; // Normal scale when open
                targetY = -0.5; // Keep at original centered position (perfect!)
            }
        }

        // Apply Lerp for smooth transitions to Transform
        const currentX = groupRef.current.position.x;
        groupRef.current.position.x += (targetX - currentX) * delta * 2;

        const currentRotX = groupRef.current.rotation.x;
        groupRef.current.rotation.x += (targetRotX - currentRotX) * delta * 2;

        const floatingOffset = Math.sin(time) * 0.05;
        const targetYWithFloat = targetY + floatingOffset;
        const currentY = groupRef.current.position.y;
        groupRef.current.position.y += (targetYWithFloat - currentY) * delta * 3;

        const currentS = groupRef.current.scale.x;
        groupRef.current.scale.set(
            currentS + (targetScale - currentS) * delta * 2,
            currentS + (targetScale - currentS) * delta * 2,
            currentS + (targetScale - currentS) * delta * 2
        );

        // Feature Rotation (Y) only if not spinning
        if (!isSpinning.current) {
            // Swaying
            const sway = Math.sin(time * 0.5) * 0.05; // Slightly stronger sway

            // Lerp baseRotation.current towards desiredBaseRotY
            // Then apply sway on top of the lerped base.
            baseRotation.current = THREE.MathUtils.lerp(
                baseRotation.current,
                desiredBaseRotY,
                delta * 2
            );
            groupRef.current.rotation.y = baseRotation.current + sway;
        }

        // --- ANIMATE OPENING/CLOSING ---
        let isClosed = currentSection === 0;

        if (currentSection === 4 && isCustomOpen === false) {
            isClosed = true;
        }

        // Lid Animation
        const lid = parts.current['Lid'];
        const lidInit = initialRotations.current['Lid'];
        if (lid && lidInit) {
            const target = isClosed ? 0 : lidInit.x;
            lid.rotation.x += (target - lid.rotation.x) * delta * 2;
        }

        // Doors Animation
        const leftDoor = parts.current['Left_door'];
        const rightDoor = parts.current['Right_door'];
        const leftInit = initialRotations.current['Left_door'];
        const rightInit = initialRotations.current['Right_door'];

        if (leftDoor && rightDoor && leftInit && rightInit) {
            const targetLeft = isClosed ? 1.14 : leftInit.z;
            let targetRight = isClosed ? 0 : rightInit.z;

            // Rotate Right Door slightly when Drawer is active
            if (currentSection === 1 && activeFeatureIndex === 2) {
                targetRight += 0.25;
            }

            leftDoor.rotation.z += (targetLeft - leftDoor.rotation.z) * delta * 6;
            rightDoor.rotation.z += (targetRight - rightDoor.rotation.z) * delta * 6;
        }

        // Walls Animation
        const leftWall = parts.current['Left_wall'];
        const rightWall = parts.current['Right_wall'];
        const leftWallInit = initialRotations.current['Left_wall'];
        const rightWallInit = initialRotations.current['Right_wall'];

        if (leftWall && rightWall && leftWallInit && rightWallInit) {
            let targetLeftWall = isClosed ? 1.39 : leftWallInit.z;
            const targetRightWall = isClosed ? -0.001 : rightWallInit.z;

            // Rotate Left Wall slightly when Tray is active
            if (currentSection === 1 && activeFeatureIndex === 1) {
                targetLeftWall -= 0.25;
            }

            leftWall.rotation.z += (targetLeftWall - leftWall.rotation.z) * delta * 6;
            rightWall.rotation.z += (targetRightWall - rightWall.rotation.z) * delta * 6;
        }

        // --- TRAY ANIMATION ---
        if (trayNameRef.current && parts.current[trayNameRef.current]) {
            const tray = parts.current[trayNameRef.current];
            const initPos = initialPositions.current[trayNameRef.current];

            const isTrayActive = currentSection === 1 && activeFeatureIndex === 1;

            if (!isTrayActive) {
                // Reset to phase 0 and initial position
                trayPhase.current = 0;
                tray.position.x += (initPos.x - tray.position.x) * delta * 4;
                tray.position.y += (initPos.y - tray.position.y) * delta * 4;
            } else {
                // Phase 0: Slide out Left (-0.13)
                if (trayPhase.current === 0) {
                    const targetX = initPos.x - 0.13;
                    tray.position.x += (targetX - tray.position.x) * delta * 4;

                    // Check completion
                    if (Math.abs(tray.position.x - targetX) < 0.01) {
                        trayPhase.current = 1;
                    }
                }
                // Phase 1: Slide back Right (+0.13) and Down (-0.05)
                else if (trayPhase.current === 1) {
                    // "move +0.13 on x" from the -0.13 position brings it back to initPos.x
                    const targetX = initPos.x;
                    const targetY = initPos.y - 0.05;

                    tray.position.x += (targetX - tray.position.x) * delta * 4;
                    tray.position.y += (targetY - tray.position.y) * delta * 4;
                }
            }
        }

        // --- DRAWER ANIMATION ---
        if (drawerNameRef.current && parts.current[drawerNameRef.current]) {
            const drawer = parts.current[drawerNameRef.current];
            const initPos = initialPositions.current[drawerNameRef.current];

            const isDrawerActive = currentSection === 1 && activeFeatureIndex === 2;

            // Delay opening until we are rotated into view (target is -0.6)
            const isInView = Math.abs(baseRotation.current - (-0.6)) < 0.2;

            const shouldOpen = isDrawerActive && isInView;

            // Update Progress (Speed factor 2.0 = ~0.5s duration, maybe 1.5 for slower?)
            // User asked for "tiny bit slower", previous lerp * 4 was fast. 
            // Let's try 1.2 for a gentle ~0.8s open
            const speed = 1.2;
            if (shouldOpen) {
                drawerProgress.current += delta * speed;
            } else {
                drawerProgress.current -= delta * speed;
            }
            drawerProgress.current = THREE.MathUtils.clamp(drawerProgress.current, 0, 1);

            // Ease In Out Cubic
            const t = drawerProgress.current;
            const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

            // Apply position: start at initPos.y, end at initPos.y - 0.06
            // Apply position: start at initPos.y, end at initPos.y - 0.06
            drawer.position.y = initPos.y + (-0.06 * eased);
        }

        // Apply Manual Rotation Offset
        // Apply Manual Rotation Offset
        const speedY = 2.0 * delta;
        const speedX = 0.5 * delta; // Slower for up/down

        if (keys.current.w) manualRotation.current.x -= speedX; // Rotate Up
        if (keys.current.s) manualRotation.current.x += speedX; // Rotate Down
        if (keys.current.a) manualRotation.current.y -= speedY; // Rotate Left
        if (keys.current.d) manualRotation.current.y += speedY; // Rotate Right

        if (groupRef.current) {
            groupRef.current.rotation.x += manualRotation.current.x;
            groupRef.current.rotation.y += manualRotation.current.y;
        }
    });

    // Double-click handler to trigger spin
    const handleDoubleClick = () => {
        if (!isSpinning.current && groupRef.current) {
            // Ensure we start from current visual rotation to avoid jumps
            spinStartRotation.current = groupRef.current.rotation.y;
            // Always add 360 (2PI) to the current rotation for the target
            spinTargetRotation.current = spinStartRotation.current + Math.PI * 2;
            spinProgress.current = 0;
            isSpinning.current = true;
        }
    };

    React.useImperativeHandle(ref, () => ({
        triggerSpin: handleDoubleClick
    }));

    return (
        <primitive
            ref={groupRef}
            object={modelScene}
            scale={[8.5, 8.5, 8.5]}
            position={[1.8, -0.2, 0]}
            visible={false} // Start invisible, reveal in useLayoutEffect after snap
            onDoubleClick={handleDoubleClick}
        />
    );
});

const FallbackBox = () => (
    <mesh>
        <boxGeometry args={[2, 2, 2]} />
        <meshStandardMaterial color="hotpink" wireframe />
    </mesh>
);

export const MagicBoxScene = React.forwardRef<MagicBoxRef, MagicBoxSceneProps>(({ currentSection, customColors, isCustomOpen, activeFeatureIndex }, ref) => {
    // Keep the original desktop scene; fit the same animation beneath the copy on phones.
    const [compact, setCompact] = React.useState(() => window.matchMedia('(max-width: 650px)').matches);
    React.useEffect(() => {
        const query = window.matchMedia('(max-width: 650px)');
        const update = () => setCompact(query.matches);
        query.addEventListener('change', update);
        return () => query.removeEventListener('change', update);
    }, []);
    return (
        <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', zIndex: 0 }}>
            <Canvas camera={{ position: [0, 0, 4.5], fov: compact ? 65 : 45 }}>
                <ambientLight intensity={0.5} />
                <directionalLight position={[10, 10, 5]} intensity={1} />
                <Suspense fallback={null}><Environment preset="city" /></Suspense>
                <ContactShadows position={[0, -2, 0]} opacity={0.5} scale={10} blur={1.5} far={4.5} />
                <Suspense fallback={<FallbackBox />}>
                    <group scale={compact ? 0.6 : 1} position={compact ? [currentSection % 2 === 0 ? -0.65 : 0.65, -0.7, 0] : [0, 0, 0]}>
                        <Model ref={ref} currentSection={currentSection} customColors={customColors} isCustomOpen={isCustomOpen} activeFeatureIndex={activeFeatureIndex} />
                    </group>
                </Suspense>
            </Canvas>
        </div>
    );
});

// Preload the model
useGLTF.preload('/models/previews/magic-box/magic-box.glb');
useGLTF.preload('/models/previews/magic-box/lighter.glb');
useGLTF.preload('/models/previews/magic-box/lighter2.glb');
useGLTF.preload('/models/previews/magic-box/lighter3.glb');
useGLTF.preload('/models/previews/magic-box/grinder.glb');
useGLTF.preload('/models/previews/magic-box/paper.glb');
useGLTF.preload('/models/previews/magic-box/scissors.glb');
