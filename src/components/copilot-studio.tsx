"use client";

import { useEffect, useState, useTransition } from "react";

import type { GeneratedScene } from "@/lib/scene";
import { ScenePreview } from "@/components/scene-preview";

const starterPrompts = [
  "A friendly orange robot mascot in a studio setup",
  "A neon planet with rings floating in night light",
  "A compact concept car with a warm sunset palette",
];

const defaultScene: GeneratedScene = {
  prompt: starterPrompts[0],
  palette: ["#ef6c33", "#f5bc63", "#f7efe4", "#49301d"],
  environment: "studio",
  camera: { position: [6.5, 4.6, 7.4], fov: 42 },
  summary: "A stacked companion-bot form with limbs and a rounded head.",
  lights: [
    { id: "ambient-1", type: "ambient", position: [0, 0, 0], intensity: 0.7, color: "#fff6df" },
    { id: "directional-1", type: "directional", position: [5, 7, 4], intensity: 1.7, color: "#ffffff" },
  ],
  objects: [
    {
      id: "object-1",
      type: "box",
      position: [0, 0, 0],
      rotation: [0, 0.1, 0],
      scale: [1.5, 2.1, 0.95],
      color: "#ef6c33",
      roughness: 0.62,
      metalness: 0.12,
    },
    {
      id: "object-2",
      type: "sphere",
      position: [0, 1.75, 0],
      rotation: [0, 0, 0],
      scale: [0.85, 0.85, 0.85],
      color: "#f5bc63",
      roughness: 0.62,
      metalness: 0.12,
    },
    {
      id: "object-3",
      type: "box",
      position: [-1.15, 0.15, 0],
      rotation: [0.15, 0, 0.4],
      scale: [0.35, 1.45, 0.35],
      color: "#49301d",
      roughness: 0.62,
      metalness: 0.12,
    },
    {
      id: "object-4",
      type: "box",
      position: [1.15, 0.15, 0],
      rotation: [-0.15, 0, -0.4],
      scale: [0.35, 1.45, 0.35],
      color: "#49301d",
      roughness: 0.62,
      metalness: 0.12,
    },
  ],
};

export function CopilotStudio() {
  const [prompt, setPrompt] = useState(defaultScene.prompt);
  const [scene, setScene] = useState<GeneratedScene>(defaultScene);
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  async function generateScene(nextPrompt: string) {
    setError("");

    const response = await fetch("/api/generate-scene", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ prompt: nextPrompt }),
    });

    if (!response.ok) {
      const payload = (await response.json().catch(() => ({}))) as { error?: string };
      throw new Error(payload.error ?? "Failed to generate scene.");
    }

    const payload = (await response.json()) as GeneratedScene;
    setScene(payload);
  }

  useEffect(() => {
    startTransition(() => {
      void generateScene(defaultScene.prompt).catch((caughtError: unknown) => {
        setError(
          caughtError instanceof Error
            ? caughtError.message
            : "Failed to generate scene.",
        );
      });
    });
  }, []);

  function handleSubmit(formData: FormData) {
    const nextPrompt = String(formData.get("prompt") ?? "").trim();
    if (!nextPrompt) {
      setError("Please enter a prompt first.");
      return;
    }

    setPrompt(nextPrompt);
    startTransition(() => {
      void generateScene(nextPrompt).catch((caughtError: unknown) => {
        setError(
          caughtError instanceof Error
            ? caughtError.message
            : "Failed to generate scene.",
        );
      });
    });
  }

  return (
    <main className="mesh-bg min-h-screen overflow-hidden px-4 py-4 text-foreground sm:px-6 lg:px-8">
      <div className="glass-panel relative mx-auto grid min-h-[calc(100vh-2rem)] max-w-[1600px] grid-cols-1 overflow-hidden rounded-[28px] lg:grid-cols-[440px_minmax(0,1fr)]">
        <div className="relative border-b border-line p-6 lg:border-r lg:border-b-0 lg:p-8">
          <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-white/60 to-transparent" />
          <div className="relative flex h-full flex-col">
            <div className="mb-8 space-y-4">
              <div className="inline-flex items-center gap-2 rounded-full border border-line bg-white/60 px-3 py-1 text-xs uppercase tracking-[0.24em] text-muted">
                3D Copilot
              </div>
              <div className="space-y-3">
                <h1 className="max-w-sm text-4xl leading-none font-semibold tracking-tight sm:text-5xl">
                  Turn text into Three.js-ready 3D scenes.
                </h1>
                <p className="max-w-md text-sm leading-6 text-muted sm:text-base">
                  A mainstream AI-creation workflow: prompt on the left,
                  interactive viewport on the right, structured scene data
                  underneath.
                </p>
              </div>
            </div>

            <form
              action={handleSubmit}
              className="space-y-4 rounded-[24px] border border-line bg-white/70 p-4 shadow-[0_18px_50px_rgba(82,44,9,0.08)]"
            >
              <label className="block space-y-2">
                <span className="text-sm font-medium">Scene prompt</span>
                <textarea
                  name="prompt"
                  rows={5}
                  value={prompt}
                  onChange={(event) => setPrompt(event.target.value)}
                  className="w-full resize-none rounded-[18px] border border-line bg-[#fffdf9] px-4 py-3 text-sm outline-none transition focus:border-accent"
                  placeholder="Describe a stylized object, mood, and color direction..."
                />
              </label>

              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="rounded-[18px] border border-line bg-[#fffaf4] p-3">
                  <p className="text-xs uppercase tracking-[0.22em] text-muted">
                    Output
                  </p>
                  <p className="mt-2 text-base font-medium">Scene JSON</p>
                </div>
                <div className="rounded-[18px] border border-line bg-[#fffaf4] p-3">
                  <p className="text-xs uppercase tracking-[0.22em] text-muted">
                    Render
                  </p>
                  <p className="mt-2 text-base font-medium">Live in WebGL</p>
                </div>
              </div>

              <button
                type="submit"
                disabled={isPending}
                className="inline-flex w-full items-center justify-center rounded-full bg-accent px-5 py-3 text-sm font-medium text-white transition hover:bg-accent-strong disabled:cursor-wait disabled:opacity-70"
              >
                {isPending ? "Generating scene..." : "Generate 3D concept"}
              </button>

              {error ? (
                <p className="text-sm text-[#b4491f]">{error}</p>
              ) : (
                <p className="text-sm text-muted">
                  The API currently returns structured demo data. You can later
                  swap it for a real LLM call without changing the viewer.
                </p>
              )}
            </form>

            <div className="mt-6 space-y-3">
              <p className="text-xs uppercase tracking-[0.24em] text-muted">
                Starter prompts
              </p>
              <div className="space-y-2">
                {starterPrompts.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setPrompt(item)}
                    className="w-full rounded-[18px] border border-line bg-white/55 px-4 py-3 text-left text-sm transition hover:border-accent hover:bg-white/80"
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-auto grid grid-cols-3 gap-3 pt-6 text-xs text-muted">
              <div>
                <p className="uppercase tracking-[0.2em]">Objects</p>
                <p className="mt-2 text-2xl font-semibold text-foreground">
                  {scene.objects.length}
                </p>
              </div>
              <div>
                <p className="uppercase tracking-[0.2em]">Palette</p>
                <p className="mt-2 text-2xl font-semibold text-foreground">
                  {scene.palette.length}
                </p>
              </div>
              <div>
                <p className="uppercase tracking-[0.2em]">Env</p>
                <p className="mt-2 text-2xl font-semibold capitalize text-foreground">
                  {scene.environment}
                </p>
              </div>
            </div>
          </div>
        </div>

        <section className="relative flex min-h-[58vh] flex-col bg-[linear-gradient(180deg,rgba(255,252,247,0.84),rgba(241,231,220,0.96))]">
          <div className="flex items-center justify-between border-b border-line px-5 py-4 sm:px-6">
            <div>
              <p className="text-xs uppercase tracking-[0.22em] text-muted">
                Viewport
              </p>
              <h2 className="mt-1 text-lg font-medium">Generated concept</h2>
            </div>
            <div className="flex items-center gap-2">
              {scene.palette.map((color) => (
                <span
                  key={color}
                  className="h-4 w-4 rounded-full border border-black/10"
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
          </div>

          <div className="relative flex-1">
            <div className="absolute inset-0">
              <ScenePreview scene={scene} />
            </div>
            <div className="pointer-events-none absolute inset-x-6 top-6 flex justify-between text-xs uppercase tracking-[0.2em] text-muted">
              <span>Orbit enabled</span>
              <span>Three.js live canvas</span>
            </div>
          </div>

          <div className="grid gap-4 border-t border-line bg-white/48 px-5 py-5 sm:grid-cols-[1.25fr_0.9fr] sm:px-6">
            <div className="space-y-2">
              <p className="text-xs uppercase tracking-[0.22em] text-muted">
                Scene summary
              </p>
              <p className="max-w-2xl text-sm leading-6 text-foreground/80">
                {scene.summary}
              </p>
              <p className="text-sm leading-6 text-muted">
                Prompt: {scene.prompt}
              </p>
            </div>
            <div className="rounded-[20px] border border-line bg-[#fffaf4] p-4">
              <p className="text-xs uppercase tracking-[0.22em] text-muted">
                Next integration
              </p>
              <pre className="mt-3 overflow-x-auto text-xs leading-6 text-foreground/75">
                {`POST /api/generate-scene
{
  "prompt": "${scene.prompt.slice(0, 34)}${scene.prompt.length > 34 ? "..." : ""}"
}`}
              </pre>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
