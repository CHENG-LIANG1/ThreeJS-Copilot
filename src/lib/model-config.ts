import { z } from "zod";

export const providerOptions = [
  { value: "openai", label: "OpenAI", baseUrl: "https://api.openai.com/v1" },
  { value: "openrouter", label: "OpenRouter", baseUrl: "https://openrouter.ai/api/v1" },
  { value: "groq", label: "Groq", baseUrl: "https://api.groq.com/openai/v1" },
  { value: "deepseek", label: "DeepSeek", baseUrl: "https://api.deepseek.com/v1" },
  { value: "siliconflow", label: "SiliconFlow", baseUrl: "https://api.siliconflow.cn/v1" },
  { value: "custom", label: "Custom", baseUrl: "" },
] as const;

export const providerSchema = z.enum([
  "openai",
  "openrouter",
  "groq",
  "deepseek",
  "siliconflow",
  "custom",
]);

export const customModelConfigSchema = z.object({
  id: z.string(),
  name: z.string().trim().min(1).max(40),
  provider: providerSchema,
  model: z.string().trim().min(1).max(120),
  baseUrl: z.string().trim().url(),
  apiKey: z.string().trim().min(1).max(300),
  enabled: z.boolean().optional(),
});

export const sceneGenerationRequestSchema = z.object({
  prompt: z.string().trim().max(400).default(""),
  imageDataUrl: z.string().trim().startsWith("data:image/").max(8_000_000).optional(),
  config: customModelConfigSchema,
}).superRefine((value, context) => {
  if (value.prompt.length > 0 || value.imageDataUrl) {
    return;
  }

  context.addIssue({
    code: z.ZodIssueCode.custom,
    message: "Prompt or image is required.",
    path: ["prompt"],
  });
});

export type Provider = z.infer<typeof providerSchema>;
export type CustomModelConfig = z.infer<typeof customModelConfigSchema>;
export type SceneGenerationRequest = z.infer<typeof sceneGenerationRequestSchema>;

export function createEmptyModelConfig(index: number) {
  return {
    id: `slot-${index + 1}`,
    name: "",
    provider: "openai" as Provider,
    model: "",
    baseUrl: providerOptions[0].baseUrl,
    apiKey: "",
    enabled: true,
  };
}

export function isConfiguredModel(
  config: Partial<CustomModelConfig> | null | undefined,
): config is CustomModelConfig {
  return customModelConfigSchema.safeParse(config).success;
}

export function getProviderDefaults(provider: Provider) {
  return providerOptions.find((item) => item.value === provider) ?? providerOptions[0];
}

export function normalizeBaseUrl(baseUrl: string) {
  return baseUrl.trim().replace(/\/+$/, "");
}

export function maskApiKey(apiKey: string) {
  if (apiKey.length <= 8) {
    return "••••••••";
  }

  return `${apiKey.slice(0, 4)}••••${apiKey.slice(-4)}`;
}
