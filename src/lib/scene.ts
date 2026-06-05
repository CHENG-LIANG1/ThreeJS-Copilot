import { z } from "zod";

export const sceneObjectSchema = z.object({
  id: z.string(),
  type: z.enum(["box", "sphere", "cylinder", "torus", "cone"]),
  position: z.tuple([z.number(), z.number(), z.number()]),
  rotation: z.tuple([z.number(), z.number(), z.number()]),
  scale: z.tuple([z.number(), z.number(), z.number()]),
  color: z.string(),
  roughness: z.number().min(0).max(1),
  metalness: z.number().min(0).max(1),
});

export const sceneLightSchema = z.object({
  id: z.string(),
  type: z.enum(["ambient", "directional", "point"]),
  position: z.tuple([z.number(), z.number(), z.number()]),
  intensity: z.number().min(0),
  color: z.string(),
});

export const generatedSceneSchema = z.object({
  prompt: z.string(),
  palette: z.array(z.string()).min(3).max(5),
  environment: z.enum(["studio", "sunset", "night"]),
  camera: z.object({
    position: z.tuple([z.number(), z.number(), z.number()]),
    fov: z.number().min(20).max(90),
  }),
  objects: z.array(sceneObjectSchema).min(1),
  lights: z.array(sceneLightSchema).min(1),
  summary: z.string(),
});

export type SceneObject = z.infer<typeof sceneObjectSchema>;
export type SceneLight = z.infer<typeof sceneLightSchema>;
export type GeneratedScene = z.infer<typeof generatedSceneSchema>;
