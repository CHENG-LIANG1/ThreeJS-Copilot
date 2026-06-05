import type { GeneratedScene, SceneObject } from "@/lib/scene";

const palettes = {
  warm: ["#ef6c33", "#f5bc63", "#f7efe4", "#49301d"],
  ocean: ["#0f5d73", "#72b7c9", "#d8f0f2", "#163540"],
  neon: ["#ff5c8a", "#3ad1ff", "#fff170", "#20173b"],
  clay: ["#c76f4a", "#dab49d", "#f3ebe2", "#6f4b3e"],
} as const;

type SceneObjectSeed = Omit<
  SceneObject,
  "id" | "color" | "roughness" | "metalness"
>;

const styles: Array<{
  keyword: string;
  summary: string;
  objects: SceneObjectSeed[];
}> = [
  {
    keyword: "car",
    summary: "A layered vehicle-like silhouette with a grounded stance.",
    objects: [
      { type: "box", position: [0, -0.2, 0], rotation: [0, 0.08, 0], scale: [2.6, 0.7, 1.2] },
      { type: "box", position: [0.1, 0.45, 0], rotation: [0, 0.08, 0], scale: [1.4, 0.65, 1.05] },
      { type: "cylinder", position: [-0.95, -0.72, 0.62], rotation: [1.57, 0, 0], scale: [0.42, 0.42, 0.3] },
      { type: "cylinder", position: [0.95, -0.72, 0.62], rotation: [1.57, 0, 0], scale: [0.42, 0.42, 0.3] },
      { type: "cylinder", position: [-0.95, -0.72, -0.62], rotation: [1.57, 0, 0], scale: [0.42, 0.42, 0.3] },
      { type: "cylinder", position: [0.95, -0.72, -0.62], rotation: [1.57, 0, 0], scale: [0.42, 0.42, 0.3] },
    ],
  },
  {
    keyword: "robot",
    summary: "A stacked companion-bot form with limbs and a rounded head.",
    objects: [
      { type: "box", position: [0, 0, 0], rotation: [0, 0.1, 0], scale: [1.5, 2.1, 0.95] },
      { type: "sphere", position: [0, 1.75, 0], rotation: [0, 0, 0], scale: [0.85, 0.85, 0.85] },
      { type: "box", position: [-1.15, 0.15, 0], rotation: [0.15, 0, 0.4], scale: [0.35, 1.45, 0.35] },
      { type: "box", position: [1.15, 0.15, 0], rotation: [-0.15, 0, -0.4], scale: [0.35, 1.45, 0.35] },
      { type: "box", position: [-0.45, -1.7, 0], rotation: [0, 0, 0.1], scale: [0.45, 1.5, 0.45] },
      { type: "box", position: [0.45, -1.7, 0], rotation: [0, 0, -0.1], scale: [0.45, 1.5, 0.45] },
    ],
  },
  {
    keyword: "planet",
    summary: "A floating orbital scene with a main planet and offset rings.",
    objects: [
      { type: "sphere", position: [0, 0.15, 0], rotation: [0, 0, 0], scale: [1.65, 1.65, 1.65] },
      { type: "torus", position: [0, 0.15, 0], rotation: [1.1, 0.2, 0], scale: [1.85, 1.85, 1.85] },
      { type: "sphere", position: [2.45, 1.1, -1.2], rotation: [0, 0, 0], scale: [0.42, 0.42, 0.42] },
      { type: "sphere", position: [-2.2, -0.95, 1.3], rotation: [0, 0, 0], scale: [0.33, 0.33, 0.33] },
    ],
  },
];

function pickPalette(prompt: string) {
  const normalized = prompt.toLowerCase();

  if (normalized.includes("neon") || normalized.includes("cyber")) {
    return palettes.neon;
  }

  if (normalized.includes("ocean") || normalized.includes("water") || normalized.includes("blue")) {
    return palettes.ocean;
  }

  if (normalized.includes("clay") || normalized.includes("beige") || normalized.includes("minimal")) {
    return palettes.clay;
  }

  return palettes.warm;
}

function pickEnvironment(prompt: string): GeneratedScene["environment"] {
  const normalized = prompt.toLowerCase();

  if (normalized.includes("night")) return "night";
  if (normalized.includes("sunset") || normalized.includes("warm")) return "sunset";
  return "studio";
}

function pickStyle(prompt: string) {
  const normalized = prompt.toLowerCase();
  return styles.find((style) => normalized.includes(style.keyword)) ?? styles[1];
}

export function generateSceneFromPrompt(prompt: string): GeneratedScene {
  const palette = [...pickPalette(prompt)];
  const environment = pickEnvironment(prompt);
  const style = pickStyle(prompt);

  const objects = style.objects.map((object, index) => ({
    id: `object-${index + 1}`,
    ...object,
    color: palette[index % palette.length],
    roughness: object.type === "torus" ? 0.35 : 0.62,
    metalness: object.type === "cylinder" ? 0.45 : 0.12,
  }));

  return {
    prompt,
    palette,
    environment,
    camera: {
      position: [6.5, 4.6, 7.4],
      fov: 42,
    },
    objects,
    lights: [
      {
        id: "ambient-1",
        type: "ambient",
        position: [0, 0, 0],
        intensity: environment === "night" ? 0.95 : 0.7,
        color: environment === "night" ? "#aac7ff" : "#fff6df",
      },
      {
        id: "directional-1",
        type: "directional",
        position: [5, 7, 4],
        intensity: environment === "sunset" ? 2.2 : 1.7,
        color: environment === "sunset" ? "#ffd0a6" : "#ffffff",
      },
      {
        id: "point-1",
        type: "point",
        position: [-4, 2, -3],
        intensity: environment === "night" ? 1.6 : 0.9,
        color: palette[1],
      },
    ],
    summary: style.summary,
  };
}
