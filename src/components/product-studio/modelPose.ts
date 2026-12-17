import * as THREE from "three";
import type { ViewPreset } from "../../types/productStudio";
export function modelParts(model: THREE.Object3D) {
  const parts: {
    node: THREE.Object3D;
    key: string;
    label: string;
    position: THREE.Vector3;
    rotation: THREE.Euler;
  }[] = [];
  function visit(node: THREE.Object3D, path: string) {
    if (path)
      parts.push({
        node,
        key: `path:${path}`,
        label: node.name || node.type,
        position: node.position.clone(),
        rotation: node.rotation.clone(),
      });
    node.children.forEach((child, i) =>
      visit(child, path ? `${path}/${i}` : String(i)),
    );
  }
  visit(model, "");
  return parts;
}
export function movementFor(
  preset: ViewPreset,
  part: ReturnType<typeof modelParts>[number],
) {
  const normalize = (s: string) => s.replace(/[^a-z0-9]/gi, "").toLowerCase();
  return (
    preset.movements.find((m) => m.node === part.key) ||
    preset.movements.find(
      (m) =>
        !m.node.startsWith("path:") &&
        normalize(m.node) === normalize(part.node.name),
    )
  );
}
export function modelBounds(model: THREE.Object3D) {
  const box = new THREE.Box3().setFromObject(model);
  const scale =
    2.8 / Math.max(...box.getSize(new THREE.Vector3()).toArray(), 0.001);
  return {
    scale,
    offset: box.getCenter(new THREE.Vector3()).multiplyScalar(-scale),
  };
}
