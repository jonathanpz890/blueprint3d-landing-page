import { useLanguage } from "../../context/LanguageContext";
import {
  Component,
  Suspense,
  useEffect,
  useMemo,
  useRef,
  type ReactNode,
} from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Html, OrbitControls, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import {
  cloneColorModel,
  materialColors,
  paintColorSections,
} from "./modelColors";
import { modelBounds, modelParts, movementFor } from "./modelPose";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import type { ViewerProduct, ViewPreset } from "../../types/productStudio";
function Model({
  product,
  preset,
  colors,
  spin,
}: {
  product: ViewerProduct;
  preset: ViewPreset;
  colors: Record<string, string>;
  spin: boolean;
}) {
  const { scene } = useGLTF(product.model);
  const group = useRef<THREE.Group>(null);
  const model = useMemo(() => cloneColorModel(scene), [scene]);
  const parts = useMemo(() => modelParts(model), [model]);
  const bounds = useMemo(() => modelBounds(model), [model]);
  const originals = useMemo(() => materialColors(parts), [parts]);
  useEffect(() => {
    paintColorSections(parts, product.options, colors, originals);
  }, [parts, product.options, colors, originals]);
  useFrame((_, delta) => {
    const blend = 1 - Math.exp(-delta * 7);
    if (group.current) {
      group.current.rotation.x = THREE.MathUtils.lerp(
        group.current.rotation.x,
        (preset.pitch * Math.PI) / 180,
        blend,
      );
      if (spin) group.current.rotation.y += delta * 0.22;
      else
        group.current.rotation.y = THREE.MathUtils.lerp(
          group.current.rotation.y,
          (preset.yaw * Math.PI) / 180,
          blend,
        );
      group.current.scale.lerp(
        new THREE.Vector3().setScalar(preset.zoom),
        blend,
      );
    }
    parts.forEach((part) => {
      const { node, position, rotation } = part;
      const original = { position, rotation };
      const movement = movementFor(preset, part);
      node.position.lerp(
        original.position
          .clone()
          .add(
            new THREE.Vector3(
              movement?.x || 0,
              movement?.y || 0,
              movement?.z || 0,
            ),
          ),
        blend,
      );
      node.rotation.x = THREE.MathUtils.lerp(
        node.rotation.x,
        original.rotation.x + ((movement?.rotationX || 0) * Math.PI) / 180,
        blend,
      );
      node.rotation.y = THREE.MathUtils.lerp(
        node.rotation.y,
        original.rotation.y + ((movement?.rotationY || 0) * Math.PI) / 180,
        blend,
      );
      node.rotation.z = THREE.MathUtils.lerp(
        node.rotation.z,
        original.rotation.z + ((movement?.rotation || 0) * Math.PI) / 180,
        blend,
      );
    });
  });
  return (
    <group ref={group}>
      <group position={bounds.offset}>
        <primitive object={model} scale={bounds.scale} />
      </group>
    </group>
  );
}
function PresetCamera({ preset }: { preset: ViewPreset }) {
  const { camera } = useThree();
  const controls = useRef<OrbitControlsImpl>(null);
  useEffect(() => {
    camera.position.fromArray(preset.camera?.position || [0, 0, 5.5]);
    controls.current?.target.fromArray(preset.camera?.target || [0, 0, 0]);
    controls.current?.update();
  }, [preset, camera]);
  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enablePan={false}
      minDistance={1.5}
      maxDistance={15}
    />
  );
}
class ViewerBoundary extends Component<
  { children: ReactNode; he: boolean },
  { error: boolean }
> {
  state = { error: false };
  static getDerivedStateFromError() {
    return { error: true };
  }
  render() {
    return this.state.error ? (
      <div className="viewer-message">
        We couldn’t load this model. You can still customize and request this
        product.
      </div>
    ) : (
      this.props.children
    );
  }
}
export function ProductViewer(props: {
  product: ViewerProduct;
  preset: ViewPreset;
  colors: Record<string, string>;
  spin: boolean;
}) {
  const { language } = useLanguage();
  const he = language === "he";
  if (!props.product.model)
    return (
      <div className="viewer-message">
        <span className="placeholder-cube">◇</span>
        {he ? "תצוגת תלת ממד בקרוב" : "3D preview coming soon"}
        <span>
          {he ? "המודל עדיין לא נוסף." : "The model has not been added yet."}
        </span>
      </div>
    );
  return (
    <ViewerBoundary key={props.product.model} he={he}>
      <Canvas
        dpr={[1, 1.5]}
        gl={{ antialias: true, alpha: true, preserveDrawingBuffer: true }}
        camera={{ position: [0, 0, 5.5], fov: 42 }}
      >
        <ambientLight intensity={1.5} />
        <directionalLight position={[4, 6, 5]} intensity={3} />
        <directionalLight position={[-4, 1, -2]} intensity={2} />
        <Suspense
          fallback={
            <Html center>
              <span style={{ whiteSpace: "nowrap" }}>
                {he ? "טוען תצוגת תלת ממד…" : "Loading 3D preview…"}
              </span>
            </Html>
          }
        >
          <Model {...props} />
        </Suspense>
        <PresetCamera preset={props.preset} />
      </Canvas>
    </ViewerBoundary>
  );
}
