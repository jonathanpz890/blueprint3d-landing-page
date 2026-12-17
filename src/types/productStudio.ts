export interface ViewPreset {
  camera?: {
    position: [number, number, number];
    target: [number, number, number];
  };
  id: string;
  label: string;
  yaw: number;
  pitch: number;
  zoom: number;
  movements: {
    node: string;
    x: number;
    y: number;
    z: number;
    rotation: number;
    rotationX?: number;
    rotationY?: number;
  }[];
}
export interface ColorOption {
  nodePaths?: string[];
  id: string;
  label: string;
  nodes: string;
  colors: string[];
  previewColor?: string;
}
export interface ProductStudio {
  model: string;
  presets: ViewPreset[];
  options: ColorOption[];
  price: string;
  sections: { id: string; title: string; content: string }[];
}
export type ViewerProduct = Pick<ProductStudio, "model" | "options">;

export function defaultStudio(slug: string): ProductStudio {
  const magic = slug === "stash-box";
  const closed = magic
    ? [
        { node: "Lid", x: 0, y: 0, z: 0, rotation: 0, rotationX: 117.3 },
        { node: "Right door", x: 0, y: 0, z: 0, rotation: -65.35 },
        { node: "Left door", x: 0, y: 0, z: 0, rotation: 65.3 },
      ]
    : [];
  return {
    model: magic ? "/models/product-studio/magic-box.glb" : "",
    price: "",
    sections: [],
    presets: [
      {
        id: "overview",
        label: "Overview",
        yaw: 35,
        pitch: 15,
        zoom: 1,
        movements: closed,
      },
      {
        id: "front",
        label: "Front",
        yaw: 0,
        pitch: 0,
        zoom: 1,
        movements: closed,
      },
      {
        id: "inside",
        label: "Inside",
        yaw: 35,
        pitch: 55,
        zoom: 1.1,
        movements: magic
          ? [
              { node: "occurrence of Tray", x: 0, y: 0, z: 0.07, rotation: 0 },
              {
                node: "occurrence of Drawer",
                x: 0.06,
                y: 0,
                z: 0,
                rotation: 0,
              },
            ]
          : [],
      },
      {
        id: "back",
        label: "Back",
        yaw: 180,
        pitch: 15,
        zoom: 1,
        movements: closed,
      },
    ],
    options: magic
      ? [
          { id: "exterior", label: "Exterior", nodes: "wall,door", colors: [] },
          { id: "interior", label: "Interior", nodes: "*", colors: [] },
          { id: "accent", label: "Accent", nodes: "lid,squeegee", colors: [] },
        ]
      : [],
  };
}
