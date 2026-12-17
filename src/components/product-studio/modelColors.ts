import * as THREE from "three";
import type { ColorOption } from "../../types/productStudio";
import type { modelParts } from "./modelPose";
type Part = ReturnType<typeof modelParts>[number];
export function colorSectionFor(
  options: ColorOption[],
  part: Part,
): ColorOption | undefined {
  const exact = options.filter((o) => o.nodePaths?.includes(part.key));
  if (exact.length) return exact[exact.length - 1];
  const matching = options.filter(
    (o) =>
      o.nodePaths === undefined &&
      o.nodes.split(",").some((fragment) => {
        const name = fragment.trim().toLowerCase().replace(/_/g, " ");
        return (
          name === "*" ||
          Boolean(
            name &&
            part.node.name.toLowerCase().replace(/_/g, " ").includes(name),
          )
        );
      }),
  );
  return (
    matching.filter((o) => o.nodes.trim() !== "*").slice(-1)[0] || matching[0]
  );
}
export function meshKeysForPart(parts: Part[], key: string): string[] {
  return parts
    .filter(
      (p) =>
        p.node instanceof THREE.Mesh &&
        (p.key === key || p.key.startsWith(`${key}/`)),
    )
    .map((p) => p.key);
}
/** Resolve legacy name rules once so reassignment has one unambiguous owner per mesh. */
export function assignColorSection(
  options: ColorOption[],
  parts: Part[],
  keys: string[],
  sectionId: string | null,
): ColorOption[] {
  const target = new Set(keys);
  const meshes = parts.filter((p) => p.node instanceof THREE.Mesh);
  return options.map((option) => ({
    ...option,
    nodePaths: meshes
      .filter((part) =>
        target.has(part.key)
          ? option.id === sectionId
          : colorSectionFor(options, part)?.id === option.id,
      )
      .map((p) => p.key),
  }));
}
export function cloneColorModel(scene: THREE.Object3D) {
  const model = scene.clone(true);
  model.traverse((node) => {
    if (node instanceof THREE.Mesh) {
      node.material = Array.isArray(node.material)
        ? node.material.map((m) => m.clone())
        : node.material.clone();
    }
  });
  return model;
}
export function materialColors(parts: Part[]) {
  const originals = new Map<
    THREE.Material,
    { color?: THREE.Color; emissive?: THREE.Color; emissiveIntensity?: number }
  >();
  parts.forEach((part) => {
    if (part.node instanceof THREE.Mesh) {
      const materials = Array.isArray(part.node.material)
        ? part.node.material
        : [part.node.material];
      materials.forEach((material) => {
        const m = material as THREE.MeshStandardMaterial;
        originals.set(material, {
          color: m.color?.clone(),
          emissive: m.emissive?.clone(),
          emissiveIntensity: m.emissiveIntensity,
        });
      });
    }
  });
  return originals;
}
export function paintColorSections(
  parts: Part[],
  options: ColorOption[],
  colors: Record<string, string>,
  originals: ReturnType<typeof materialColors>,
) {
  parts.forEach((part) => {
    if (!(part.node instanceof THREE.Mesh)) return;
    const option = colorSectionFor(options, part);
    const materials = Array.isArray(part.node.material)
      ? part.node.material
      : [part.node.material];
    materials.forEach((material) => {
      const m = material as THREE.MeshStandardMaterial;
      const original = originals.get(material);
      if (m.color && original?.color) m.color.copy(original.color);
      if (m.emissive && original?.emissive) m.emissive.copy(original.emissive);
      if (original?.emissiveIntensity !== undefined)
        m.emissiveIntensity = original.emissiveIntensity;
      const color = option && (colors[option.id] || option.colors[0]);
      if (color && m.color) m.color.set(color);
    });
  });
}
