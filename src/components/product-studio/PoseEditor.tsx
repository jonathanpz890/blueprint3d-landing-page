import {
  Component,
  Suspense,
  useEffect, useCallback,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Canvas, useThree } from "@react-three/fiber";
import {
  Html,
  OrbitControls,
  TransformControls,
  useGLTF,
} from "@react-three/drei";
import {
  Box,
  Button,
  MenuItem,
  TextField,
  Typography,
  Alert,
} from "@mui/material";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import type { ProductStudio, ViewPreset } from "../../types/productStudio";
import { modelBounds, modelParts, movementFor } from "./modelPose";

import { ColorSectionsEditor } from "./ColorSectionsEditor";
import { useFilamentPalette } from "../../hooks/useFilamentPalette";
import { useLanguage } from "../../context/LanguageContext";
import {
  assignColorSection,
  colorSectionFor,
  meshKeysForPart,
  cloneColorModel,
  materialColors,
  paintColorSections,
} from "./modelColors";

type Part = ReturnType<typeof modelParts>[number];
type Props = {
  studio: ProductStudio;
  preset: ViewPreset;
  selected: string;
  mode: "translate" | "rotate" | "colors";
  colors: Record<string, string>;
  onSelect: (key: string) => void;
  onParts: (parts: Part[]) => void;
  onPose: (
    key: string,
    patch: Partial<ViewPreset["movements"][number]>,
  ) => void;
  registerCapture: (capture: (() => NonNullable<ViewPreset["camera"]>) | null) => void;
};
function Scene(props: Props) {
  const { scene } = useGLTF(props.studio.model);
  const model = useMemo(() => cloneColorModel(scene), [scene]);
  const parts = useMemo(() => modelParts(model), [model]);
  const bounds = useMemo(() => modelBounds(model), [model]);
  const originals = useMemo(() => materialColors(parts), [parts]);
  useEffect(() => {
    paintColorSections(
      parts,
      props.studio.options,
      props.colors,
      originals,
    );
  }, [
    parts,
    props.studio.options,
    props.colors,
    originals,
  ]);
  const controls = useRef<OrbitControlsImpl>(null);
  const { camera } = useThree();
  const selected = parts.find((p) => p.key === props.selected);
  const { onParts } = props;
  useEffect(() => {
    onParts(parts);
    return () => onParts([]);
  }, [parts, onParts]);
  useEffect(() => {
    const position = props.preset.camera?.position || [0, 0, 5.5];
    camera.position.fromArray(position);
    controls.current?.target.fromArray(
      props.preset.camera?.target || [0, 0, 0],
    );
    controls.current?.update();
  }, [props.preset.id, props.preset.camera, camera]);
  useEffect(() => {
    parts.forEach((part) => {
      const m = movementFor(props.preset, part);
      part.node.position
        .copy(part.position)
        .add(new THREE.Vector3(m?.x || 0, m?.y || 0, m?.z || 0));
      part.node.rotation.set(
        part.rotation.x + THREE.MathUtils.degToRad(m?.rotationX || 0),
        part.rotation.y + THREE.MathUtils.degToRad(m?.rotationY || 0),
        part.rotation.z + THREE.MathUtils.degToRad(m?.rotation || 0),
        part.rotation.order,
      );
    });
  }, [parts, props.preset]);
  const { registerCapture } = props;
  useEffect(() => {
    registerCapture(() => ({
      position: camera.position.toArray(),
      target: controls.current?.target.toArray() || [0, 0, 0],
    }));
    return () => registerCapture(null);
  }, [camera, registerCapture]);
  function commit() {
    if (!selected) return;
    const n = selected.node;
    props.onPose(selected.key, {
      x: n.position.x - selected.position.x,
      y: n.position.y - selected.position.y,
      z: n.position.z - selected.position.z,
      rotationX: THREE.MathUtils.radToDeg(n.rotation.x - selected.rotation.x),
      rotationY: THREE.MathUtils.radToDeg(n.rotation.y - selected.rotation.y),
      rotation: THREE.MathUtils.radToDeg(n.rotation.z - selected.rotation.z),
    });
  }
  return (
    <>
      <ambientLight intensity={1.5} />
      <directionalLight position={[4, 6, 5]} intensity={3} />
      <directionalLight position={[-4, 1, -2]} intensity={2} />
      <group
        rotation={[
          THREE.MathUtils.degToRad(props.preset.pitch),
          THREE.MathUtils.degToRad(props.preset.yaw),
          0,
        ]}
        scale={props.preset.zoom}
      >
        <group position={bounds.offset}>
          <primitive
            object={model}
            scale={bounds.scale}
            onClick={(e: {
              stopPropagation: () => void;
              object: THREE.Object3D;
              delta: number;
            }) => {
              if (e.delta > 4) return;
              e.stopPropagation();
              const p = parts.find((p) => p.node === e.object);
              if (p) props.onSelect(p.key);
            }}
          />
        </group>
      </group>
      <OrbitControls
        ref={controls}
        makeDefault
        minDistance={1.5}
        maxDistance={15}
      />
      {selected && props.mode !== "colors" && (
        <TransformControls
          object={selected.node}
          mode={props.mode}
          space="local"
          size={0.8}
          onMouseUp={commit}
        />
      )}
    </>
  );
}
class ModelBoundary extends Component<
  { children: ReactNode },
  { error: boolean }
> {
  state = { error: false };
  static getDerivedStateFromError() {
    return { error: true };
  }
  render() {
    return this.state.error ? (
      <Alert severity="error">
        Unable to load the model. Check its URL and try again.
      </Alert>
    ) : (
      this.props.children
    );
  }
}
export function PoseEditor({
  value,
  onChange,
  onPartsChange,
}: {
  value: ProductStudio;
  onChange: (value: ProductStudio) => void;
  onPartsChange?: (parts: Part[]) => void;
}) {
  const { language } = useLanguage();
  const he = language === "he";
  const palette = useFilamentPalette();
  const [sectionId, setSectionId] = useState(value.options[0]?.id || "");
  const activeSection =
    value.options.find((o) => o.id === sectionId)?.id ||
    value.options[0]?.id ||
    "";
  const colors = Object.fromEntries(
    value.options.map((o, i) => [
      o.id,
      o.previewColor ||
        o.colors[0] ||
        palette.colors[i % Math.max(palette.colors.length, 1)]?.hex ||
        "#94a3b8",
    ]),
  );
  const [index, setIndex] = useState(0);
  const [parts, setParts] = useState<Part[]>([]);
  useEffect(() => {
    onPartsChange?.(parts);
  }, [parts, onPartsChange]);
  const [selected, setSelected] = useState("");
  const [mode, setMode] = useState<"translate" | "rotate" | "colors">(
    "translate",
  );
  const [captured, setCaptured] = useState<string | null>(null);
  const capture = useRef<(() => NonNullable<ViewPreset["camera"]>) | null>(
    null,
  );
  const registerCapture = useCallback((handler: typeof capture.current) => {
    capture.current = handler;
  }, []);
  const preset = value.presets[index] || value.presets[0];
  const patch = (changes: Partial<ViewPreset>) =>
    onChange({
      ...value,
      presets: value.presets.map((p) =>
        p.id === preset.id ? { ...p, ...changes } : p,
      ),
    });
  const pose = (
    key: string,
    changes: Partial<ViewPreset["movements"][number]>,
  ) => {
    const part = parts.find((p) => p.key === key);
    if (!part) return;
    const current = movementFor(preset, part);
    patch({
      movements: [
        ...preset.movements.filter((m) => m !== current),
        { x: 0, y: 0, z: 0, rotation: 0, ...current, ...changes, node: key },
      ],
    });
  };
  const currentPart = parts.find((p) => p.key === selected);
  const current = currentPart ? movementFor(preset, currentPart) : undefined;
  return (
    <Box className="pose-workspace">
      <Box className="pose-viewport">
        <Box className="pose-toolbar">
          <Typography sx={{ fontWeight: 700 }}>3D workspace</Typography>
          <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
            <Button
              variant={mode === "translate" ? "contained" : "outlined"}
              onClick={() => setMode("translate")}
            >
              Move
            </Button>
            <Button
              variant={mode === "rotate" ? "contained" : "outlined"}
              onClick={() => setMode("rotate")}
            >
              Rotate
            </Button>
            <Button
              variant={mode === "colors" ? "contained" : "outlined"}
              onClick={() => setMode("colors")}
            >
              {he ? "חלוקת צבעים" : "Color sections"}
            </Button>
            <Button onClick={() => setSelected("")}>Deselect</Button>
          </Box>
        </Box>
        <Box
          sx={{
            height: {
              xs: 360,
              lg: "clamp(360px, calc(100svh - 300px), 560px)",
            },
            position: "relative",
            direction: "ltr",
          }}
        >
          {value.model ? (
            <ModelBoundary key={value.model}>
              <Canvas
                camera={{ position: [0, 0, 5.5], fov: 42 }}
                dpr={[1, 1.5]}
              >
                <Suspense fallback={<Html center>Loading model…</Html>}>
                  <Scene
                    studio={value}
                    preset={preset}
                    selected={selected}
                    mode={mode}
                    onSelect={(key) => {
                      setSelected(key);
                      if (mode === "colors" && activeSection) {
                        const part = parts.find((p) => p.key === key);
                        if (part)
                          onChange({
                            ...value,
                            options: assignColorSection(
                              value.options,
                              parts,
                              meshKeysForPart(parts, key),
                              colorSectionFor(value.options, part)?.id ===
                                activeSection
                                ? null
                                : activeSection,
                            ),
                          });
                      }
                    }}
                    colors={colors}
                    onParts={setParts}
                    onPose={pose}
                    registerCapture={registerCapture}
                  />
                </Suspense>
              </Canvas>
            </ModelBoundary>
          ) : (
            <Box sx={{ p: 6, textAlign: "center" }}>
              Add a GLB model URL to start configuring your product.
            </Box>
          )}
        </Box>
        <Box sx={{ p: 2, borderTop: "1px solid", borderColor: "divider" }}>
          <Typography variant="body2" color="text.secondary">
            Drag empty space to orbit · Scroll to zoom · Right-drag to pan ·
            Select a part and drag its handles
          </Typography>
        </Box>
      </Box>
      <Box className="pose-inspector">
        {mode === "colors" ? (
          <ColorSectionsEditor
            value={value}
            onChange={onChange}
            parts={parts}
            sectionId={activeSection}
            onSection={setSectionId}
            colors={colors}
            onPreviewColor={(id, color) =>
              onChange({
                ...value,
                options: value.options.map((option) =>
                  option.id === id ? { ...option, previewColor: color } : option,
                ),
              })
            }
            palette={palette.colors}
          />
        ) : (
          <>
            <Box className="pose-panel-heading">
              <span className="pose-panel-index">01 / PRESENTATION</span>
              <Typography variant="h6">{he ? "תצוגות מוצר" : "Product views"}</Typography>
              <Typography variant="body2" color="text.secondary">
              Each view stores its own camera and part positions.
              </Typography>
            </Box>
            <Box className="pose-view-list">
              {value.presets.map((p, i) => (
                <Button
                  key={p.id}
                  className="pose-view-button"
                  variant={p.id === preset.id ? "contained" : "outlined"}
                  onClick={() => {
                    setIndex(i);
                    setCaptured(null);
                  }}
                  sx={{ justifyContent: "flex-start" }}
                >
                  <span className="pose-view-number">{String(i + 1).padStart(2, "0")}</span>
                  <span>{p.label}</span>
                  {p.id === preset.id && <span className="pose-view-current">{he ? "נבחרה" : "ACTIVE"}</span>}
                </Button>
              ))}
            </Box>
            <Box className="pose-view-actions">
              <Button
                className="pose-secondary-action"
                disabled={value.presets.length >= 16}
                onClick={() => {
                  const copy = structuredClone(preset);
                  copy.camera = capture.current?.() || copy.camera;
                  onChange({
                    ...value,
                    presets: [
                      ...value.presets,
                      {
                        ...copy,
                        id: crypto.randomUUID(),
                        label: `View ${value.presets.length + 1}`,
                      },
                    ],
                  });
                  setIndex(value.presets.length);
                  setCaptured(null);
                }}
              >
                + Duplicate view
              </Button>
              <Button
                className="pose-delete-action"
                color="error"
                disabled={value.presets.length <= 1}
                onClick={() => {
                  onChange({
                    ...value,
                    presets: value.presets.filter((p) => p.id !== preset.id),
                  });
                  setIndex(0);
                }}
              >
                Delete
              </Button>
            </Box>
            <TextField
              className="pose-preset-name"
              size="small"
              label="Preset name"
              value={preset.label}
              onChange={(e) => patch({ label: e.target.value })}
            />
            <Button
              className="pose-capture-action"
              variant="contained"
              disabled={!value.model}
              onClick={() => {
                const camera = capture.current?.();
                if (camera) {
                  patch({ camera });
                  setCaptured(JSON.stringify(camera));
                }
              }}
            >
              Save current camera to this preset
            </Button>
            {captured && captured === JSON.stringify(preset.camera) && (
              <Typography role="status" variant="caption" color="success.main">
                Camera captured. Save the product to publish changes.
              </Typography>
            )}
            <Box className="pose-panel-heading pose-part-heading">
              <span className="pose-panel-index">02 / MODEL PARTS</span>
              <Typography variant="h6">{he ? "בדיקת חלק" : "Part inspector"}</Typography>
              <Typography variant="body2" color="text.secondary">
                Select a mesh on the model or choose a part below. Rotate around
                the part’s authored pivot.
              </Typography>
            </Box>
            <TextField
              select
              size="small"
              label="Model part"
              value={parts.some((p) => p.key === selected) ? selected : ""}
              onChange={(e) => setSelected(e.target.value)}
            >
              <MenuItem value="">No part selected</MenuItem>
              {parts.map((p) => (
                <MenuItem key={p.key} value={p.key}>
                  {p.label} · {p.key.slice(5)}
                </MenuItem>
              ))}
            </TextField>
            {currentPart && (
              <>
                <TextField
                  select
                  size="small"
                  label={he ? "אזור צבע של החלק" : "Part color section"}
                  value={(() => {
                    const owners = new Set(
                      meshKeysForPart(parts, selected).map((key) => {
                        const p = parts.find((p) => p.key === key)!;
                        return colorSectionFor(value.options, p)?.id || "";
                      }),
                    );
                    return owners.size > 1
                      ? "__mixed"
                      : Array.from(owners)[0] || "";
                  })()}
                  onChange={(e) =>
                    onChange({
                      ...value,
                      options: assignColorSection(
                        value.options,
                        parts,
                        meshKeysForPart(parts, selected),
                        e.target.value || null,
                      ),
                    })
                  }
                >
                  <MenuItem value="">{he ? "ללא שיוך" : "Unassigned"}</MenuItem>
                  <MenuItem value="__mixed" disabled>
                    {he ? "מספר אזורי צבע" : "Mixed sections"}
                  </MenuItem>
                  {value.options.map((option) => (
                    <MenuItem key={option.id} value={option.id}>
                      {option.label}
                    </MenuItem>
                  ))}
                </TextField>
                <Typography variant="caption">
                  Offsets from the original model · rotations in degrees
                </Typography>
                <Box
                  sx={{
                    display: "grid",
                    gridTemplateColumns: "repeat(3,minmax(0,1fr))",
                    gap: 1,
                  }}
                >
                  {(
                    [
                      "x",
                      "y",
                      "z",
                      "rotationX",
                      "rotationY",
                      "rotation",
                    ] as const
                  ).map((field) => (
                    <TextField
                      key={field}
                      size="small"
                      label={
                        {
                          x: "Move X",
                          y: "Move Y",
                          z: "Move Z",
                          rotationX: "Rotate X",
                          rotationY: "Rotate Y",
                          rotation: "Rotate Z",
                        }[field]
                      }
                      type="number"
                      value={Number((current?.[field] || 0).toFixed(4))}
                      slotProps={{
                        htmlInput: {
                          step: field.startsWith("rotation") ? 1 : 0.01,
                          min: -10000,
                          max: 10000,
                        },
                      }}
                      onChange={(e) =>
                        pose(selected, { [field]: Number(e.target.value) })
                      }
                    />
                  ))}
                </Box>
                <Button
                  onClick={() =>
                    patch({
                      movements: preset.movements.filter((m) => m !== current),
                    })
                  }
                >
                  Reset this part in this view
                </Button>
              </>
            )}
          </>
        )}
      </Box>
    </Box>
  );
}
