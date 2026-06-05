import { NextResponse } from "next/server";

import { generateSceneFromPrompt } from "@/lib/generate-scene";
import { generatedSceneSchema } from "@/lib/scene";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { prompt?: string };
    const prompt = body.prompt?.trim();

    if (!prompt) {
      return NextResponse.json(
        { error: "Prompt is required." },
        { status: 400 },
      );
    }

    const scene = generateSceneFromPrompt(prompt);
    const parsedScene = generatedSceneSchema.parse(scene);

    return NextResponse.json(parsedScene);
  } catch {
    return NextResponse.json(
      { error: "Unable to generate a scene right now." },
      { status: 500 },
    );
  }
}
