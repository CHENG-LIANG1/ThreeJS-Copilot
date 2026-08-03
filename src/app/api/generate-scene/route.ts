import { NextResponse } from "next/server";

import { generateSceneFromPrompt } from "@/lib/generate-scene";
import {
  normalizeBaseUrl,
  sceneGenerationRequestSchema,
} from "@/lib/model-config";
import { generatedSceneSchema } from "@/lib/scene";

const sceneJsonInstructions = `
You are a 3D scene planner for a Three.js app.
Return only valid JSON with this shape:
{
  "prompt": string,
  "palette": [string, string, string, string],
  "environment": "studio" | "sunset" | "night",
  "camera": { "position": [number, number, number], "fov": number },
  "objects": [
    {
      "id": string,
      "type": "box" | "sphere" | "cylinder" | "torus" | "cone",
      "position": [number, number, number],
      "rotation": [number, number, number],
      "scale": [number, number, number],
      "color": string,
      "roughness": number,
      "metalness": number
    }
  ],
  "lights": [
    {
      "id": string,
      "type": "ambient" | "directional" | "point",
      "position": [number, number, number],
      "intensity": number,
      "color": string
    }
  ],
  "summary": string
}
Rules:
- Use 3 to 6 objects.
- Colors must be hex strings.
- Keep values practical for a centered scene preview.
- Do not use markdown fences.
`.trim();

function resolveCompletionsUrl(baseUrl: string) {
  const normalized = normalizeBaseUrl(baseUrl);
  if (normalized.endsWith("/chat/completions")) {
    return normalized;
  }
  return `${normalized}/chat/completions`;
}

function extractJsonContent(payload: unknown) {
  const content = (payload as {
    choices?: Array<{
      message?: {
        content?:
          | string
          | Array<{ type?: string; text?: string }>;
      };
    }>;
  })?.choices?.[0]?.message?.content;

  if (typeof content === "string") {
    return content;
  }

  if (Array.isArray(content)) {
    return content
      .map((item) => ("text" in item ? item.text ?? "" : ""))
      .join("");
  }

  return "";
}

function cleanJsonText(content: string) {
  return content
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
}

export async function POST(request: Request) {
  try {
    const rawBody = await request.json();
    const parsedBody = sceneGenerationRequestSchema.safeParse(rawBody);

    if (!parsedBody.success) {
      return NextResponse.json(
        { error: "A prompt or image plus a complete model config is required." },
        { status: 400 },
      );
    }

    const { prompt, imageDataUrl, config } = parsedBody.data;
    const completionsUrl = resolveCompletionsUrl(config.baseUrl);
    const hasImage = Boolean(imageDataUrl);
    const effectivePrompt =
      prompt.trim() || "Analyze the uploaded reference image and build a matching Three.js scene.";

    const userContent = hasImage
      ? [
          {
            type: "text",
            text: `Create a Three.js scene from this image reference. Additional direction: ${effectivePrompt}`,
          },
          {
            type: "image_url",
            image_url: {
              url: imageDataUrl,
            },
          },
        ]
      : `Create a Three.js scene for this prompt: ${effectivePrompt}`;

    const response = await fetch(completionsUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({
        model: config.model,
        temperature: 0.7,
        messages: [
          {
            role: "system",
            content: sceneJsonInstructions,
          },
          {
            role: "user",
            content: userContent,
          },
        ],
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      return NextResponse.json(
        {
          error: `Provider request failed (${response.status}). ${errorText.slice(0, 180)}`,
        },
        { status: 502 },
      );
    }

    const payload = await response.json();
    const content = cleanJsonText(extractJsonContent(payload));

    if (!content) {
      return NextResponse.json(
        { error: "The provider returned an empty response." },
        { status: 502 },
      );
    }

    const scene = JSON.parse(content);
    const parsedScene = generatedSceneSchema.parse({
      ...generateSceneFromPrompt(effectivePrompt),
      ...scene,
      prompt: effectivePrompt,
    });

    return NextResponse.json(parsedScene);
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Unable to generate a scene right now.",
      },
      { status: 500 },
    );
  }
}
