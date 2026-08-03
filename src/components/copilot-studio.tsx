"use client";

import Image from "next/image";
import {
  ChevronLeft,
  ChevronRight,
  Expand,
  Pencil,
  Pin,
  PinOff,
  Plus,
  SlidersHorizontal,
  Trash2,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { STLExporter } from "three/addons/exporters/STLExporter.js";

import { ScenePreview } from "@/components/scene-preview";
import { createSceneExportGroup, disposeExportGroup } from "@/lib/scene-mesh";
import {
  createEmptyModelConfig,
  getProviderDefaults,
  isConfiguredModel,
  maskApiKey,
  providerOptions,
  type CustomModelConfig,
  type Provider,
} from "@/lib/model-config";
import type { GeneratedScene, SceneObject } from "@/lib/scene";

type Locale = "zh" | "en";
type DragTarget = "left" | "right" | null;
type SettingsSection = "general" | "models" | "storage";
type ModelEditorMode = "create" | "edit";
type ProjectSession = {
  id: string;
  title: string;
  pinned: boolean;
  updatedAt: number;
  prompt: string;
  scene: GeneratedScene;
  imageDataUrl: string;
  imageName: string;
  selectedObjectId: string;
  selectedModelId: string;
};
type ModelDraft = Partial<CustomModelConfig> & {
  enabled?: boolean;
  planLabel?: string;
};

const starterPrompts = [
  "A friendly orange robot mascot in a studio setup",
  "A neon planet with rings floating in night light",
  "A compact concept car with a warm sunset palette",
];

const storageKey = "three-copilot-models";
const localeStorageKey = "three-copilot-locale";
const projectStorageKey = "three-copilot-projects";
const maxModelSlots = 10;
const desktopBreakpoint = 1024;
const leftPanelMinWidth = 180;
const leftPanelDefaultWidth = 288;
const rightPanelMinWidth = 300;
const rightPanelDefaultWidth = 360;
const centerPanelMinWidth = 520;

const starterPromptsByLocale: Record<Locale, string[]> = {
  en: starterPrompts,
  zh: [
    "一个友好的橙色机器人吉祥物，置于摄影棚布光环境中",
    "一颗带行星环的霓虹星球，漂浮在夜色灯光里",
    "一台紧凑型概念车，采用温暖日落配色",
  ],
};

const uiCopy = {
  en: {
    heroTitle: "Make a 3D model.",
    heroBody: "",
    language: "中文",
    modelSettings: "Settings",
    settingsTitle: "3D Copilot settings",
    settingsHeadline: "Settings",
    settingsDescription: "Manage your providers, language, and local workspace preferences here.",
    model: "Model",
    pickModel: "Pick a model where you chat",
    modelFlow: "Like leading AI IDEs, quick model switching stays near the prompt while deeper setup lives in settings.",
    ready: "ready",
    setup: "setup",
    slot: "Slot",
    draft: "Draft",
    manageModels: "Manage models",
    configured: "configured",
    connectModel: "Connect one model to unlock live generation",
    prompt: "Create",
    generateWith: "Generate with",
    tryDemo: "Try a starter idea",
    liveModel: "Live model",
    demoMode: "Demo mode",
    scenePrompt: "What do you want to make?",
    scenePromptPlaceholder: "e.g. a robot toy",
    referenceImage: "Reference image",
    referenceHelp: "",
    uploadImage: "Upload image",
    referenceReady: "Reference image ready",
    referenceSend: "",
    remove: "Remove",
    generating: "Generating scene...",
    analyzeImage: "Analyze image and generate scene",
    generateActive: "Generate with active model",
    openSettings: "Open settings to connect a model",
    homepageHint: "Your settings stay in this browser, and this page stays focused on making things.",
    objects: "Objects",
    profiles: "Profiles",
    env: "Env",
    viewport: "Viewport",
    generatedConcept: "Generated concept",
    demoConcept: "Demo concept",
    liveOutput: "Live provider output",
    orbitEnabled: "Orbit enabled",
    liveCanvas: "Three.js live canvas",
    demoLocked: "Demo locked",
    demoLockedBody: "Complete provider, model, base URL, and API key in settings, then come back and generate.",
    sceneSummary: "Result summary",
    promptLine: "Your idea",
    activeRouting: "Active routing",
    demoPreviewOnly: "Demo preview only",
    openSettingsFirst: "Open settings first",
    thenGenerate: "Then generate live scenes",
    quickInspector: "Quick edit",
    tweakObject: "Fine-tune parts of the model",
    tweakObjectBody: "Pick a part on the right, then adjust its color, feel, size, and position.",
    selectedObject: "Selected part",
    roughness: "Roughness",
    metalness: "Metalness",
    position: "Position",
    rotation: "Rotation",
    scale: "Scale",
    modelSettingsTitle: "Add models first, then pick one in chat",
    close: "Close",
    settingsCenter: "Settings",
    settingsGeneral: "General",
    settingsModels: "Models",
    settingsStorage: "Local storage",
    settingsAdd: "Add",
    settingsOpenDocs: "Docs",
    settingsEnabled: "Enabled",
    settingsDisabled: "Disabled",
    editModel: "Edit model",
    noModelsYet: "No models yet. Add one to start.",
    modelProviderHint: "Bring your own API key and keep model management here.",
    selectModelToEdit: "Select a model to edit its connection details.",
    projects: "Projects",
    newProject: "New project",
    projectMenu: "Project actions",
    pinProject: "Pin project",
    unpinProject: "Unpin project",
    renameProject: "Rename project",
    deleteProject: "Delete project",
    untitledProject: "Untitled project",
    activeProject: "Current project",
    projectCount: "project(s)",
    renamePlaceholder: "Project name",
    projectListHint: "Each conversation is a project. Click to switch.",
    interface: "Interface",
    languageLabel: "Language",
    storageLabel: "Local storage",
    storedLocally: "All models are stored only in this browser.",
    clearCache: "Clear cache",
    clearCacheHint: "Removes local model profiles, prompt drafts, and uploaded reference images.",
    modelsList: "Sidebar",
    modelsListHint: "Use the left side like chat history: switch projects, pin the important ones, and keep the center focused.",
    useModel: "Use",
    localOnly: "Local only",
    workspace: "Create",
    workspaceHint: "",
    previewPanel: "Preview",
    previewPanelHint: "The live preview and export tools stay on the right.",
    hideLeftPanel: "Hide left panel",
    showLeftPanel: "Show left panel",
    hideRightPanel: "Hide right panel",
    showRightPanel: "Show right panel",
    dragHandle: "Resize panel",
    configuredModels: "Configured models",
  readyToUse: "ready to use",
  newModel: "New model",
    addModel: "Add model",
    addModelTitle: "Add model",
    editModelTitle: "Edit model",
    saveModel: "Save",
    createModel: "Add",
    emptyModelsTitle: "No models yet",
    emptyModelsBody: "Add a model to make it appear here.",
    noModelSelected: "No model selected",
    quickStart: "Quick start",
    pickProvider: "1. Pick a provider",
    connectionDetails: "2. Connection details",
    untitledModel: "Untitled model",
    connectionBody: "Set this up once here, then just use the main page normally.",
    displayName: "Display name",
    displayNamePlaceholder: "Optional, e.g. OpenAI · GPT-4.1",
    provider: "Provider",
    modelName: "Model name",
    baseUrl: "Base URL",
    apiKey: "API key",
    activeProfile: "This profile is active. Key:",
    fillFields: "Fill all fields to make this profile available on the homepage.",
    modelsReady: "model(s) ready. You’ll switch between them beside the prompt box.",
    noReadyModels: "No ready models yet. Add one to unlock live generation.",
    saveAndUse: "Save and use this model",
    exportStl: "Export STL",
    exportStlHint: "Downloads a 3D-printing-friendly STL for slicers and printing platforms.",
    exporting: "Exporting...",
    exportFailed: "Export failed. Please try again.",
    refreshPreview: "Refresh preview",
    fullscreenPreview: "Fullscreen",
    closeFullscreen: "Close fullscreen",
    openInspector: "Adjust",
    closeInspector: "Close adjust panel",
    loadingPreview: "Loading preview",
    promptOrImageRequired: "Please enter a prompt or upload an image first.",
    configRequired: "Configure and select a complete model profile before generating.",
    uploadImageError: "Please upload an image file.",
    readImageError: "Unable to read this image file.",
  },
  zh: {
    heroTitle: "做一个 3D 模型。",
    heroBody: "",
    language: "EN",
    modelSettings: "设置",
    settingsTitle: "3D Copilot 设置",
    settingsHeadline: "设置",
    settingsDescription: "把模型接入、语言和本地偏好都收在这里统一管理。",
    model: "模型",
    pickModel: "在聊天区旁边直接切换模型",
    modelFlow: "参考主流 AI IDE，把高频模型切换放在提示词附近，把详细接入流程收进设置面板。",
    ready: "就绪",
    setup: "待配置",
    slot: "槽位",
    draft: "草稿",
    manageModels: "管理模型",
    configured: "已配置",
    connectModel: "先接入一个模型，再开启实时生成",
    prompt: "创作",
    generateWith: "使用以下模型生成",
    tryDemo: "先试试示例想法",
    liveModel: "实时模型",
    demoMode: "演示模式",
    scenePrompt: "你想做什么？",
    scenePromptPlaceholder: "比如：一个机器人摆件",
    referenceImage: "参考图片",
    referenceHelp: "",
    uploadImage: "上传图片",
    referenceReady: "参考图已就绪",
    referenceSend: "",
    remove: "移除",
    generating: "正在生成场景…",
    analyzeImage: "分析图片并生成场景",
    generateActive: "使用当前模型生成",
    openSettings: "打开设置接入模型",
    homepageHint: "设置会保存在当前浏览器里，这一页只保留最常用的创作动作。",
    objects: "物体",
    profiles: "模型",
    env: "环境",
    viewport: "视图",
    generatedConcept: "生成结果",
    demoConcept: "演示场景",
    liveOutput: "实时模型输出",
    orbitEnabled: "支持轨道旋转",
    liveCanvas: "Three.js 实时画布",
    demoLocked: "演示锁定中",
    demoLockedBody: "先在设置里补全 provider、model、base URL 和 API key，再回来直接生成。",
    sceneSummary: "结果说明",
    promptLine: "你的想法",
    activeRouting: "当前路由",
    demoPreviewOnly: "当前仅为演示预览",
    openSettingsFirst: "请先打开设置",
    thenGenerate: "然后再生成实时场景",
    quickInspector: "快速调整",
    tweakObject: "微调模型的各个部分",
    tweakObjectBody: "点右边的某个部分后，可以改颜色、质感、大小和位置。",
    selectedObject: "当前部分",
    roughness: "粗糙度",
    metalness: "金属度",
    position: "位置",
    rotation: "旋转",
    scale: "缩放",
    modelSettingsTitle: "先添加模型，再回聊天区选择",
    close: "关闭",
    settingsCenter: "设置",
    settingsGeneral: "通用",
    settingsModels: "模型",
    settingsStorage: "本地存储",
    settingsAdd: "添加",
    settingsOpenDocs: "文档",
    settingsEnabled: "已启用",
    settingsDisabled: "已停用",
    editModel: "编辑模型",
    noModelsYet: "还没有模型，先添加一个。",
    modelProviderHint: "使用你自己的 API Key 来管理自定义模型。",
    selectModelToEdit: "先从上面选一个模型，再编辑它的连接信息。",
    projects: "项目",
    newProject: "新建项目",
    projectMenu: "项目操作",
    pinProject: "置顶项目",
    unpinProject: "取消置顶",
    renameProject: "重命名",
    deleteProject: "删除项目",
    untitledProject: "未命名项目",
    activeProject: "当前项目",
    projectCount: "个项目",
    renamePlaceholder: "项目名称",
    projectListHint: "每个对话就是一个项目，点一下就切换。",
    interface: "界面",
    languageLabel: "语言",
    storageLabel: "本地存储",
    storedLocally: "所有模型文件目前只保存在这个浏览器里。",
    clearCache: "清空缓存",
    clearCacheHint: "删除本地模型配置、提示词草稿和已上传的参考图片。",
    modelsList: "侧边栏",
    modelsListHint: "左边改成像聊天记录一样：切换项目、置顶重要项目，中间专心创作。",
    useModel: "使用",
    localOnly: "仅本地",
    workspace: "创作",
    workspaceHint: "",
    previewPanel: "预览",
    previewPanelHint: "右边放实时预览和导出工具。",
    hideLeftPanel: "隐藏左侧栏",
    showLeftPanel: "显示左侧栏",
    hideRightPanel: "隐藏右侧栏",
    showRightPanel: "显示右侧栏",
    dragHandle: "拖拽调整宽度",
    configuredModels: "已配置模型",
    readyToUse: "可直接使用",
    newModel: "新建模型",
    addModel: "添加模型",
    addModelTitle: "添加模型",
    editModelTitle: "编辑模型",
    saveModel: "保存",
    createModel: "添加",
    emptyModelsTitle: "还没有模型",
    emptyModelsBody: "点右上角添加，配置完成后才会出现在列表里。",
    noModelSelected: "未选择模型",
    quickStart: "快速开始",
    pickProvider: "1. 选择 Provider",
    connectionDetails: "2. 填写连接信息",
    untitledModel: "未命名模型",
    connectionBody: "这里只需要配一次，之后回到首页正常使用就行。",
    displayName: "显示名称",
    displayNamePlaceholder: "可选，例如 OpenAI · GPT-4.1",
    provider: "Provider",
    modelName: "模型名称",
    baseUrl: "Base URL",
    apiKey: "API Key",
    activeProfile: "当前配置已激活。Key：",
    fillFields: "补全所有字段后，这个模型才会出现在首页可用列表里。",
    modelsReady: "个模型已就绪，你可以在提示词框旁边直接切换。",
    noReadyModels: "还没有可用模型，先添加一个再开启实时生成。",
    saveAndUse: "保存并使用这个模型",
    exportStl: "导出 STL",
    exportStlHint: "下载适合导入切片软件和 3D 打印平台的 STL 文件。",
    exporting: "导出中…",
    exportFailed: "导出失败，请重试。",
    refreshPreview: "刷新预览",
    fullscreenPreview: "全屏预览",
    closeFullscreen: "关闭全屏",
    openInspector: "调整",
    closeInspector: "关闭调整面板",
    loadingPreview: "预览加载中",
    promptOrImageRequired: "请先输入提示词或上传图片。",
    configRequired: "请先配置并选中一个完整的模型。",
    uploadImageError: "请上传图片文件。",
    readImageError: "图片读取失败。",
  },
} as const;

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

function buildDefaultModelName(model: Partial<CustomModelConfig>) {
  const provider = providerOptions.find((item) => item.value === model.provider);
  const providerLabel = provider?.label ?? "Custom";
  const modelName = model.model?.trim();

  if (!modelName) {
    return model.name?.trim() || "";
  }

  return `${providerLabel} · ${modelName}`;
}

function loadStoredModels() {
  if (typeof window === "undefined") {
    return {
      models: [] as ModelDraft[],
      selectedId: "",
    };
  }

  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) {
      return {
        models: [] as ModelDraft[],
        selectedId: "",
      };
    }

    const parsed = JSON.parse(raw) as {
      models?: ModelDraft[];
      selectedId?: string;
    };

    const models = (parsed.models ?? [])
      .slice(0, maxModelSlots)
      .map((model, index) => ({
        ...createEmptyModelConfig(index),
        enabled: true,
        ...model,
      }));

    return {
      models,
      selectedId: parsed.selectedId ?? models[0]?.id ?? "",
    };
  } catch {
    return {
      models: [] as ModelDraft[],
      selectedId: "",
    };
  }
}

function buildProjectTitle(prompt: string, locale: Locale) {
  const title = prompt.trim().replace(/\s+/g, " ").slice(0, 32);
  return title || (locale === "zh" ? "未命名项目" : "Untitled project");
}

function createProjectSession(
  id: string,
  locale: Locale,
  selectedModelId = "",
  prompt = defaultScene.prompt,
): ProjectSession {
  return {
    id,
    title: buildProjectTitle(prompt, locale),
    pinned: false,
    updatedAt: Date.now(),
    prompt,
    scene: {
      ...defaultScene,
      prompt,
      objects: defaultScene.objects.map((object) => ({ ...object })),
      lights: defaultScene.lights.map((light) => ({ ...light })),
      palette: [...defaultScene.palette],
      camera: { ...defaultScene.camera, position: [...defaultScene.camera.position] as [number, number, number] },
    },
    imageDataUrl: "",
    imageName: "",
    selectedObjectId: defaultScene.objects[0]?.id ?? "",
    selectedModelId,
  };
}

function loadStoredProjects(defaultLocale: Locale) {
  if (typeof window === "undefined") {
    const initial = createProjectSession("project-1", defaultLocale);
    return { projects: [initial], selectedId: initial.id };
  }

  try {
    const raw = window.localStorage.getItem(projectStorageKey);
    if (!raw) {
      const initial = createProjectSession("project-1", defaultLocale);
      return { projects: [initial], selectedId: initial.id };
    }

    const parsed = JSON.parse(raw) as {
      projects?: Partial<ProjectSession>[];
      selectedId?: string;
    };

    const projects = (parsed.projects ?? []).map((item, index) => {
      const fallback = createProjectSession(`project-${index + 1}`, defaultLocale, item.selectedModelId ?? "");
      return {
        ...fallback,
        ...item,
        title: item.title?.trim() || fallback.title,
        prompt: item.prompt ?? fallback.prompt,
        imageDataUrl: item.imageDataUrl ?? "",
        imageName: item.imageName ?? "",
        selectedObjectId: item.selectedObjectId ?? fallback.selectedObjectId,
        selectedModelId: item.selectedModelId ?? fallback.selectedModelId,
        scene: item.scene
          ? {
              ...fallback.scene,
              ...item.scene,
              palette: Array.isArray(item.scene.palette) ? item.scene.palette : fallback.scene.palette,
              objects: Array.isArray(item.scene.objects) ? item.scene.objects : fallback.scene.objects,
              lights: Array.isArray(item.scene.lights) ? item.scene.lights : fallback.scene.lights,
              camera: item.scene.camera
                ? {
                    ...fallback.scene.camera,
                    ...item.scene.camera,
                    position: Array.isArray(item.scene.camera.position)
                      ? item.scene.camera.position
                      : fallback.scene.camera.position,
                  }
                : fallback.scene.camera,
            }
          : fallback.scene,
      } satisfies ProjectSession;
    });

    if (projects.length === 0) {
      const initial = createProjectSession("project-1", defaultLocale);
      return { projects: [initial], selectedId: initial.id };
    }

    return {
      projects,
      selectedId: parsed.selectedId ?? projects[0].id,
    };
  } catch {
    const initial = createProjectSession("project-1", defaultLocale);
    return { projects: [initial], selectedId: initial.id };
  }
}

function loadInitialProject(defaultLocale: Locale) {
  const store = loadStoredProjects(defaultLocale);
  return store.projects.find((item) => item.id === store.selectedId) ?? store.projects[0];
}

export function CopilotStudio() {
  const [locale, setLocale] = useState<Locale>(() => {
    if (typeof window === "undefined") {
      return "zh";
    }

    const stored = window.localStorage.getItem(localeStorageKey);
    return stored === "en" ? "en" : "zh";
  });
  const [prompt, setPrompt] = useState(() => loadInitialProject("zh").prompt);
  const [scene, setScene] = useState<GeneratedScene>(() => loadInitialProject("zh").scene);
  const [error, setError] = useState("");
  const [isConfigOpen, setIsConfigOpen] = useState(false);
  const [imageDataUrl, setImageDataUrl] = useState(() => loadInitialProject("zh").imageDataUrl);
  const [imageName, setImageName] = useState(() => loadInitialProject("zh").imageName);
  const [selectedObjectId, setSelectedObjectId] = useState(() => loadInitialProject("zh").selectedObjectId);
  const [isExporting, setIsExporting] = useState(false);
  const [previewKey, setPreviewKey] = useState(0);
  const [previewLoading, setPreviewLoading] = useState(true);
  const [previewProgress, setPreviewProgress] = useState(0);
  const [viewportWidth, setViewportWidth] = useState(() =>
    typeof window === "undefined" ? 1440 : window.innerWidth,
  );
  const [leftPanelOpen, setLeftPanelOpen] = useState(() =>
    typeof window === "undefined" ? true : window.innerWidth >= desktopBreakpoint,
  );
  const [rightPanelOpen, setRightPanelOpen] = useState(true);
  const [leftPanelWidth, setLeftPanelWidth] = useState(leftPanelDefaultWidth);
  const [rightPanelWidth, setRightPanelWidth] = useState(rightPanelDefaultWidth);
  const [dragTarget, setDragTarget] = useState<DragTarget>(null);
  const [models, setModels] = useState<ModelDraft[]>(
    () => loadStoredModels().models,
  );
  const [selectedModelId, setSelectedModelId] = useState(
    () => loadInitialProject("zh").selectedModelId || loadStoredModels().selectedId,
  );
  const [projects, setProjects] = useState<ProjectSession[]>(() => loadStoredProjects("zh").projects);
  const [activeProjectId, setActiveProjectId] = useState(() => loadStoredProjects("zh").selectedId);
  const [renamingProjectId, setRenamingProjectId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState("");
  const [settingsSection, setSettingsSection] = useState<SettingsSection>("models");
  const [isModelEditorOpen, setIsModelEditorOpen] = useState(false);
  const [modelEditorMode, setModelEditorMode] = useState<ModelEditorMode>("create");
  const [modelEditorDraft, setModelEditorDraft] = useState<ModelDraft | null>(null);
  const [isInspectorOpen, setIsInspectorOpen] = useState(false);
  const [isPreviewFullscreen, setIsPreviewFullscreen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const isApplyingProjectRef = useRef(false);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    window.localStorage.setItem(
      storageKey,
      JSON.stringify({
        models,
        selectedId: selectedModelId,
      }),
    );
  }, [models, selectedModelId]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    window.localStorage.setItem(localeStorageKey, locale);
    document.documentElement.lang = locale === "zh" ? "zh-CN" : "en";
  }, [locale]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    window.localStorage.setItem(
      projectStorageKey,
      JSON.stringify({
        projects,
        selectedId: activeProjectId,
      }),
    );
  }, [activeProjectId, projects]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    function handleResize() {
      setViewportWidth(window.innerWidth);
    }

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    if (dragTarget === null || typeof window === "undefined") {
      return;
    }

    function handlePointerMove(event: PointerEvent) {
      const width = window.innerWidth;

      if (dragTarget === "left") {
        const maxLeft = Math.max(leftPanelMinWidth, width - centerPanelMinWidth - (rightPanelOpen ? rightPanelWidth : 0) - 80);
        const nextWidth = Math.min(Math.max(event.clientX, leftPanelMinWidth), maxLeft);
        setLeftPanelWidth(nextWidth);
      }

      if (dragTarget === "right") {
        const currentLeft = leftPanelOpen ? leftPanelWidth : 0;
        const maxRight = Math.max(rightPanelMinWidth, width - centerPanelMinWidth - currentLeft - 80);
        const nextWidth = Math.min(
          Math.max(width - event.clientX, rightPanelMinWidth),
          maxRight,
        );
        setRightPanelWidth(nextWidth);
      }
    }

    function handlePointerUp() {
      setDragTarget(null);
    }

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
    };
  }, [dragTarget, leftPanelOpen, leftPanelWidth, rightPanelOpen, rightPanelWidth]);

  useEffect(() => {
    if (!isConfigOpen) {
      return;
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsConfigOpen(false);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isConfigOpen]);

  useEffect(() => {
    if (isApplyingProjectRef.current) {
      return;
    }

    setProjects((current) =>
      current.map((item) =>
        item.id === activeProjectId
          ? {
              ...item,
              title:
                item.title === buildProjectTitle(item.prompt, locale) ||
                item.title === uiCopy.en.untitledProject ||
                item.title === uiCopy.zh.untitledProject
                  ? buildProjectTitle(prompt, locale)
                  : item.title,
              updatedAt: Date.now(),
              prompt,
              scene,
              imageDataUrl,
              imageName,
              selectedObjectId,
              selectedModelId,
            }
          : item,
      ),
    );
  }, [
    activeProjectId,
    imageDataUrl,
    imageName,
    locale,
    prompt,
    scene,
    selectedModelId,
    selectedObjectId,
  ]);

  const selectedModel = useMemo(
    () => models.find((item) => item.id === selectedModelId) ?? null,
    [models, selectedModelId],
  );

  const activeConfig =
    isConfiguredModel(selectedModel) && selectedModel.enabled !== false ? selectedModel : null;
  const configuredCount = useMemo(
    () => models.filter((item) => isConfiguredModel(item) && item.enabled !== false).length,
    [models],
  );
  const selectedSceneObject = useMemo(
    () => scene.objects.find((object) => object.id === selectedObjectId) ?? scene.objects[0] ?? null,
    [scene.objects, selectedObjectId],
  );
  const activeProject = useMemo(
    () => projects.find((item) => item.id === activeProjectId) ?? projects[0] ?? null,
    [activeProjectId, projects],
  );
  const sortedProjects = useMemo(
    () =>
      [...projects].sort((left, right) => {
        if (left.pinned !== right.pinned) {
          return left.pinned ? -1 : 1;
        }

        return right.updatedAt - left.updatedAt;
      }),
    [projects],
  );

  function applyProjectSession(project: ProjectSession) {
    isApplyingProjectRef.current = true;
    setActiveProjectId(project.id);
    setPrompt(project.prompt);
    setScene(project.scene);
    setImageDataUrl(project.imageDataUrl);
    setImageName(project.imageName);
    setSelectedObjectId(project.selectedObjectId);
    setSelectedModelId(project.selectedModelId);
    setError("");

    if (typeof window !== "undefined") {
      window.requestAnimationFrame(() => {
        isApplyingProjectRef.current = false;
      });
    } else {
      isApplyingProjectRef.current = false;
    }
  }

  function createProject() {
    const nextId = `project-${Date.now()}`;
    const nextProject = createProjectSession(nextId, locale, selectedModelId, "");
    setProjects((current) => [nextProject, ...current]);
    applyProjectSession(nextProject);
    setLeftPanelOpen(true);
  }

  function renameProject(id: string, nextTitle: string) {
    const trimmed = nextTitle.trim() || buildProjectTitle("", locale);
    setProjects((current) =>
      current.map((item) =>
        item.id === id
          ? {
              ...item,
              title: trimmed,
              updatedAt: Date.now(),
            }
          : item,
      ),
    );
  }

  function togglePinProject(id: string) {
    setProjects((current) =>
      current.map((item) =>
        item.id === id
          ? {
              ...item,
              pinned: !item.pinned,
              updatedAt: Date.now(),
            }
          : item,
      ),
    );
  }

  function deleteProject(id: string) {
    if (projects.length === 1) {
      const resetProject = createProjectSession("project-1", locale, selectedModelId, "");
      setProjects([resetProject]);
      applyProjectSession(resetProject);
      return;
    }

    const nextProjects = projects.filter((item) => item.id !== id);
    setProjects(nextProjects);

    if (activeProjectId === id) {
      const nextActive = [...nextProjects].sort((left, right) => {
        if (left.pinned !== right.pinned) {
          return left.pinned ? -1 : 1;
        }

        return right.updatedAt - left.updatedAt;
      })[0];

      if (nextActive) {
        applyProjectSession(nextActive);
      }
    }
  }

  function toggleModelEnabled(id: string) {
    setModels((current) =>
      current.map((item) =>
        item.id === id
          ? {
              ...item,
              enabled: item.enabled === false,
            }
          : item,
      ),
    );
  }

  function openAddModelModal() {
    if (models.length >= maxModelSlots) {
      return;
    }

    setModelEditorMode("create");
    setModelEditorDraft({
      ...createEmptyModelConfig(models.length),
      id: `slot-${models.length + 1}`,
      enabled: true,
    });
    setIsModelEditorOpen(true);
  }

  function openEditModelModal(id: string) {
    const target = models.find((item) => item.id === id);
    if (!target) {
      return;
    }

    setSelectedModelId(id);
    setModelEditorMode("edit");
    setModelEditorDraft({ ...target });
    setIsModelEditorOpen(true);
  }

  function updateModelEditorDraft(
    patch: Partial<ModelDraft>,
    options?: { syncProviderDefaults?: boolean },
  ) {
    setModelEditorDraft((current) => {
      if (!current) {
        return current;
      }

      const nextDraft = { ...current, ...patch };
      if (options?.syncProviderDefaults && patch.provider) {
        nextDraft.baseUrl = getProviderDefaults(patch.provider as Provider).baseUrl;
      }

      return nextDraft;
    });
  }

  function saveModelEditorDraft() {
    if (!modelEditorDraft || !isConfiguredModel(modelEditorDraft)) {
      return;
    }

    const normalizedDraft: ModelDraft = {
      ...modelEditorDraft,
      name: modelEditorDraft.name?.trim() || buildDefaultModelName(modelEditorDraft),
      enabled: modelEditorDraft.enabled !== false,
    };

    if (modelEditorMode === "create") {
      setModels((current) => [...current, normalizedDraft]);
    } else {
      setModels((current) =>
        current.map((item) => (item.id === normalizedDraft.id ? normalizedDraft : item)),
      );
    }

    setSelectedModelId(normalizedDraft.id ?? "");
    setIsModelEditorOpen(false);
    setModelEditorDraft(null);
  }

  async function generateScene(nextPrompt: string, config: CustomModelConfig) {
    setError("");

    const response = await fetch("/api/generate-scene", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        prompt: nextPrompt,
        imageDataUrl: imageDataUrl || undefined,
        config,
      }),
    });

    if (!response.ok) {
      const payload = (await response.json().catch(() => ({}))) as { error?: string };
      throw new Error(payload.error ?? "Failed to generate scene.");
    }

    const payload = (await response.json()) as GeneratedScene;
    setScene(payload);
  }

  function updateSceneObject(id: string, patch: Partial<SceneObject>) {
    setScene((current) => ({
      ...current,
      objects: current.objects.map((object) =>
        object.id === id ? { ...object, ...patch } : object,
      ),
    }));
  }

  function updateSceneObjectTuple(
    id: string,
    key: "position" | "rotation" | "scale",
    axis: 0 | 1 | 2,
    value: number,
  ) {
    setScene((current) => ({
      ...current,
      objects: current.objects.map((object) => {
        if (object.id !== id) {
          return object;
        }

        const nextTuple = [...object[key]] as [number, number, number];
        nextTuple[axis] = value;
        return { ...object, [key]: nextTuple };
      }),
    }));
  }

  function removeModelSlot(id: string) {
    const nextModels = models.filter((item) => item.id !== id);
    setModels(nextModels);

    if (selectedModelId === id) {
      setSelectedModelId(nextModels[0]?.id ?? "");
    }
  }

  function handleSubmit(formData: FormData) {
    const nextPrompt = String(formData.get("prompt") ?? "").trim();
    if (!nextPrompt && !imageDataUrl) {
      setError(copy.promptOrImageRequired);
      return;
    }

    if (!activeConfig) {
      setError(copy.configRequired);
      setSettingsSection("models");
      setIsConfigOpen(true);
      return;
    }

    setPrompt(nextPrompt);
    startTransition(() => {
      void generateScene(nextPrompt, activeConfig).catch((caughtError: unknown) => {
        setError(
          caughtError instanceof Error
            ? caughtError.message
            : "Failed to generate scene.",
        );
      });
    });
  }

  function handleImageUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    if (!file.type.startsWith("image/")) {
      setError(copy.uploadImageError);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      if (!result.startsWith("data:image/")) {
        setError(copy.readImageError);
        return;
      }

      setImageDataUrl(result);
      setImageName(file.name);
      setError("");
    };
    reader.onerror = () => {
      setError(copy.readImageError);
    };
    reader.readAsDataURL(file);

    event.target.value = "";
  }

  function clearImage() {
    setImageDataUrl("");
    setImageName("");
  }

  function handleExportStl() {
    setIsExporting(true);
    setError("");

    try {
      const exporter = new STLExporter();
      const group = createSceneExportGroup(scene);
      const data = exporter.parse(group, { binary: true });
      const blob = new Blob([data], { type: "model/stl" });
      const downloadUrl = window.URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      const safeName =
        scene.prompt
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-+|-+$/g, "")
          .slice(0, 48) || "three-copilot-model";

      anchor.href = downloadUrl;
      anchor.download = `${safeName}.stl`;
      anchor.style.display = "none";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();

      window.setTimeout(() => {
        window.URL.revokeObjectURL(downloadUrl);
      }, 1500);
      disposeExportGroup(group);
    } catch {
      setError(copy.exportFailed);
    } finally {
      setIsExporting(false);
    }
  }

  function clearLocalCache() {
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(storageKey);
      window.localStorage.removeItem(projectStorageKey);
    }

    const resetProject = createProjectSession("project-1", locale, "", "");
    setProjects([resetProject]);
    applyProjectSession(resetProject);
    setRenamingProjectId(null);
    setRenameDraft("");
    setModels([]);
    setSelectedModelId("");
    setPrompt(resetProject.prompt);
    setScene(resetProject.scene);
    setImageDataUrl(resetProject.imageDataUrl);
    setImageName(resetProject.imageName);
    setSelectedObjectId(resetProject.selectedObjectId);
    setError("");
  }

  function refreshPreview() {
    setPreviewLoading(true);
    setPreviewProgress(0);
    setPreviewKey((current) => current + 1);
  }

  const copy = uiCopy[locale];
  const localizedStarterPrompts = starterPromptsByLocale[locale];
  const activeModelFallback = copy.noModelSelected;
  const activeModelLabel =
    activeConfig?.name || selectedModel?.name?.trim() || activeModelFallback;
  const isDesktop = viewportWidth >= desktopBreakpoint;
  const shellGridTemplateColumns = isDesktop
    ? `${leftPanelOpen ? `${leftPanelWidth}px` : "0px"} 12px minmax(${centerPanelMinWidth}px, 1fr) 12px ${rightPanelOpen ? `${rightPanelWidth}px` : "0px"}`
    : "minmax(0,1fr)";
  const inspectorContent = (
    <div className="space-y-4">
      <div>
        <p className="text-xs uppercase tracking-[0.22em] text-muted">
          {copy.quickInspector}
        </p>
        <h3 className="mt-1 text-lg font-medium">
          {copy.tweakObject}
        </h3>
        <p className="mt-2 text-sm leading-6 text-muted">
          {copy.tweakObjectBody}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2">
        {scene.objects.map((object, index) => (
          <button
            key={object.id}
            type="button"
            onClick={() => setSelectedObjectId(object.id)}
            className={`rounded-[18px] border px-3 py-3 text-left transition ${
              selectedSceneObject?.id === object.id
                ? "border-accent bg-white"
                : "border-line bg-white/70 hover:bg-white"
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-medium">
                {object.type} {index + 1}
              </span>
              <span
                className="h-3 w-3 rounded-full border border-black/10"
                style={{ backgroundColor: object.color }}
              />
            </div>
            <p className="mt-2 text-xs uppercase tracking-[0.16em] text-muted">
              {object.id}
            </p>
          </button>
        ))}
      </div>

      {selectedSceneObject ? (
        <div className="space-y-4 rounded-[18px] border border-line bg-white/85 p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs uppercase tracking-[0.22em] text-muted">
                {copy.selectedObject}
              </p>
              <h4 className="mt-1 text-base font-medium">
                {selectedSceneObject.type} · {selectedSceneObject.id}
              </h4>
            </div>
            <input
              type="color"
              value={selectedSceneObject.color}
              onChange={(event) =>
                updateSceneObject(selectedSceneObject.id, {
                  color: event.target.value,
                })
              }
              className="h-10 w-10 cursor-pointer rounded-full border border-line bg-transparent p-1"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="space-y-2">
              <span className="text-sm font-medium">{copy.roughness}</span>
              <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={selectedSceneObject.roughness}
                onChange={(event) =>
                  updateSceneObject(selectedSceneObject.id, {
                    roughness: Number(event.target.value),
                  })
                }
                className="w-full"
              />
            </label>
            <label className="space-y-2">
              <span className="text-sm font-medium">{copy.metalness}</span>
              <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={selectedSceneObject.metalness}
                onChange={(event) =>
                  updateSceneObject(selectedSceneObject.id, {
                    metalness: Number(event.target.value),
                  })
                }
                className="w-full"
              />
            </label>
          </div>

          {(
            [
              ["position", copy.position, -4, 4, 0.05],
              ["rotation", copy.rotation, -3.14, 3.14, 0.05],
              ["scale", copy.scale, 0.1, 4, 0.05],
            ] as const
          ).map(([key, label, min, max, step]) => (
            <div key={key} className="space-y-3">
              <p className="text-xs uppercase tracking-[0.2em] text-muted">
                {label}
              </p>
              <div className="grid gap-3">
                {(["X", "Y", "Z"] as const).map((axisLabel, axisIndex) => (
                  <label
                    key={`${key}-${axisLabel}`}
                    className="grid grid-cols-[18px_minmax(0,1fr)_56px] items-center gap-3 text-sm"
                  >
                    <span>{axisLabel}</span>
                    <input
                      type="range"
                      min={String(min)}
                      max={String(max)}
                      step={String(step)}
                      value={selectedSceneObject[key][axisIndex]}
                      onChange={(event) =>
                        updateSceneObjectTuple(
                          selectedSceneObject.id,
                          key,
                          axisIndex as 0 | 1 | 2,
                          Number(event.target.value),
                        )
                      }
                      className="w-full"
                    />
                    <span className="text-right text-xs text-muted">
                      {selectedSceneObject[key][axisIndex].toFixed(2)}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );

  return (
    <>
      <main className="mesh-bg min-h-screen px-4 py-4 text-foreground sm:px-6 lg:px-8">
        <div
          className="glass-panel relative mx-auto grid min-h-[calc(100vh-2rem)] max-w-[1760px] overflow-hidden rounded-[28px]"
          style={isDesktop ? { gridTemplateColumns: shellGridTemplateColumns } : undefined}
        >
          {(!isDesktop || leftPanelOpen) ? (
            <aside
              className="border-b border-line bg-[rgba(255,249,242,0.82)] p-3 lg:border-r lg:border-b-0"
              style={isDesktop ? { gridColumn: "1" } : undefined}
            >
              <div className="flex h-full flex-col gap-3">
                <div className="flex items-center justify-between gap-3 rounded-[18px] border border-line bg-white/78 p-3">
                  <div className="min-w-0">
                    <p className="text-xs uppercase tracking-[0.22em] text-muted">
                      {copy.projects}
                    </p>
                    <p className="mt-1 text-sm text-muted">
                      {projects.length} {copy.projectCount}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={createProject}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-line bg-white text-lg transition hover:border-accent hover:bg-[#fffaf4]"
                    aria-label={copy.newProject}
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
                <div className="flex-1 space-y-2 overflow-y-auto pr-1">
                  {sortedProjects.map((item) => {
                    const isActive = item.id === activeProject?.id;

                    return (
                      <div
                        key={item.id}
                        className={`rounded-[18px] border p-3 transition ${
                          isActive
                            ? "border-accent bg-white shadow-[0_12px_24px_rgba(82,44,9,0.08)]"
                            : "border-line bg-white/72 hover:bg-white"
                        }`}
                      >
                        {renamingProjectId === item.id ? (
                          <div className="space-y-2">
                            <input
                              autoFocus
                              value={renameDraft}
                              onChange={(event) => setRenameDraft(event.target.value)}
                              onBlur={() => {
                                renameProject(item.id, renameDraft);
                                setRenamingProjectId(null);
                              }}
                              onKeyDown={(event) => {
                                if (event.key === "Enter") {
                                  renameProject(item.id, renameDraft);
                                  setRenamingProjectId(null);
                                }

                                if (event.key === "Escape") {
                                  setRenamingProjectId(null);
                                }
                              }}
                              placeholder={copy.renamePlaceholder}
                              className="w-full rounded-[12px] border border-line bg-white px-3 py-2 text-sm outline-none focus:border-accent"
                            />
                          </div>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => applyProjectSession(item)}
                              className="w-full text-left"
                            >
                              <div className="flex items-start gap-3">
                                <div className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-accent/80" />
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-2">
                                    <p className="truncate text-sm font-medium text-foreground">
                                      {item.title}
                                    </p>
                                  </div>
                                </div>
                              </div>
                            </button>

                            <div className="mt-3 flex items-center justify-between gap-2">
                              <p className="text-[11px] text-muted">
                                {isActive ? copy.activeProject : ""}
                              </p>
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => togglePinProject(item.id)}
                                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-line bg-white/84 text-xs transition hover:border-accent"
                                  aria-label={item.pinned ? copy.unpinProject : copy.pinProject}
                                >
                                  {item.pinned ? (
                                    <PinOff className="h-3.5 w-3.5" />
                                  ) : (
                                    <Pin className="h-3.5 w-3.5" />
                                  )}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setRenamingProjectId(item.id);
                                    setRenameDraft(item.title);
                                  }}
                                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-line bg-white/84 text-xs transition hover:border-accent"
                                  aria-label={copy.renameProject}
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => deleteProject(item.id)}
                                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-line bg-white/84 text-xs transition hover:border-[#d48b6d] hover:text-[#b4491f]"
                                  aria-label={copy.deleteProject}
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </aside>
          ) : null}

          {isDesktop ? (
            <div
              onPointerDown={() => {
                if (leftPanelOpen) {
                  setDragTarget("left");
                }
              }}
              className={`relative border-r border-line bg-white/30 transition hover:bg-white/60 ${
                leftPanelOpen ? "cursor-col-resize" : "cursor-default"
              }`}
              style={{ gridColumn: "2" }}
            >
              <button
                type="button"
                aria-label={leftPanelOpen ? copy.hideLeftPanel : copy.showLeftPanel}
                onClick={(event) => {
                  event.stopPropagation();
                  setLeftPanelOpen((current) => !current);
                }}
                className="absolute top-1/2 left-1/2 z-20 flex h-11 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-white/96 text-base shadow-[0_10px_24px_rgba(82,44,9,0.12)] transition hover:border-accent hover:bg-white"
              >
                {leftPanelOpen ? (
                  <ChevronLeft className="h-4 w-4" />
                ) : (
                  <ChevronRight className="h-4 w-4" />
                )}
              </button>
            </div>
          ) : null}

          <section
            className="relative border-b border-line bg-white/58 p-4 sm:p-6 lg:border-b-0 xl:border-r xl:p-8"
            style={isDesktop ? { gridColumn: "3" } : undefined}
          >
            <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-white/70 to-transparent" />
            <div className="relative flex h-full flex-col gap-5">
              <div className="min-w-0">
                <h2 className="max-w-3xl text-3xl leading-tight font-semibold tracking-tight sm:text-4xl lg:text-5xl">
                  {copy.heroTitle}
                </h2>
              </div>

              <form
                action={handleSubmit}
                className="space-y-5 rounded-[24px] border border-line bg-white/76 p-4 shadow-[0_18px_50px_rgba(82,44,9,0.08)] sm:p-5"
              >
                <label className="block space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-medium">{copy.scenePrompt}</span>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSettingsSection("models");
                          setIsConfigOpen(true);
                        }}
                        className="rounded-full border border-line bg-white/85 px-3 py-2 text-sm transition hover:border-accent hover:bg-white"
                      >
                        {activeConfig ? activeModelLabel : copy.noModelSelected}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSettingsSection("models");
                          setIsConfigOpen(true);
                        }}
                        className="rounded-full border border-line bg-white/85 px-3 py-2 text-sm transition hover:border-accent hover:bg-white"
                      >
                        {copy.modelSettings}
                      </button>
                    </div>
                  </div>
                  <textarea
                    name="prompt"
                    rows={6}
                    value={prompt}
                    onChange={(event) => setPrompt(event.target.value)}
                    className="w-full resize-none rounded-[20px] border border-line bg-[#fffdf9] px-4 py-3 text-sm outline-none transition focus:border-accent"
                    placeholder={copy.scenePromptPlaceholder}
                  />
                </label>

                <div className="rounded-[18px] border border-line bg-[#fffaf4] p-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <p className="text-sm font-medium">{copy.referenceImage}</p>
                        {copy.referenceHelp ? (
                          <p className="mt-1 text-sm text-muted">{copy.referenceHelp}</p>
                        ) : null}
                      </div>
                      <label className="whitespace-nowrap rounded-full border border-line bg-white/80 px-4 py-2 text-sm transition hover:border-accent hover:bg-white">
                        {copy.uploadImage}
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleImageUpload}
                          className="hidden"
                        />
                      </label>
                    </div>

                    {imageDataUrl ? (
                      <div className="mt-4 flex items-start gap-4 rounded-[16px] border border-line bg-white/80 p-3">
                        <Image
                          src={imageDataUrl}
                          alt={imageName || copy.referenceReady}
                          className="h-20 w-20 rounded-[14px] object-cover"
                          width={80}
                          height={80}
                          unoptimized
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">
                            {imageName || copy.referenceReady}
                          </p>
                          {copy.referenceSend ? (
                            <p className="mt-1 text-sm text-muted">{copy.referenceSend}</p>
                          ) : null}
                        </div>
                        <button
                          type="button"
                          onClick={clearImage}
                          className="whitespace-nowrap rounded-full border border-line px-3 py-1.5 text-sm transition hover:border-accent"
                        >
                          {copy.remove}
                        </button>
                      </div>
                    ) : null}
                </div>

                <div className="flex flex-wrap gap-2">
                  {localizedStarterPrompts.slice(0, 2).map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setPrompt(item)}
                      className="rounded-full border border-line bg-white/75 px-3 py-2 text-left text-sm transition hover:border-accent hover:bg-white sm:text-center"
                    >
                      {item}
                    </button>
                  ))}
                </div>

                <button
                  type="submit"
                  disabled={isPending}
                  className="inline-flex w-full items-center justify-center rounded-full bg-accent px-5 py-3 text-sm font-medium text-white transition hover:bg-accent-strong disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isPending
                    ? copy.generating
                    : activeConfig
                      ? imageDataUrl
                        ? copy.analyzeImage
                        : copy.generateActive
                      : copy.openSettings}
                </button>

                {error ? <p className="text-sm text-[#b4491f]">{error}</p> : null}
              </form>
            </div>
          </section>

          {isDesktop ? (
            <div
              onPointerDown={() => {
                if (rightPanelOpen) {
                  setDragTarget("right");
                }
              }}
              className={`relative border-r border-line bg-white/30 transition hover:bg-white/60 ${
                rightPanelOpen ? "cursor-col-resize" : "cursor-default"
              }`}
              style={{ gridColumn: "4" }}
            >
              <button
                type="button"
                aria-label={rightPanelOpen ? copy.hideRightPanel : copy.showRightPanel}
                onClick={(event) => {
                  event.stopPropagation();
                  setRightPanelOpen((current) => !current);
                }}
                className="absolute top-1/2 left-1/2 z-20 flex h-11 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-white/96 text-base shadow-[0_10px_24px_rgba(82,44,9,0.12)] transition hover:border-accent hover:bg-white"
              >
                {rightPanelOpen ? (
                  <ChevronRight className="h-4 w-4" />
                ) : (
                  <ChevronLeft className="h-4 w-4" />
                )}
              </button>
            </div>
          ) : null}

          {(!isDesktop || rightPanelOpen) ? (
          <section
            className="relative bg-[linear-gradient(180deg,rgba(255,252,247,0.84),rgba(241,231,220,0.96))] xl:min-h-[calc(100vh-2rem)]"
            style={isDesktop ? { gridColumn: "5" } : undefined}
          >
            <div className="grid h-full grid-rows-[auto_minmax(320px,1fr)] xl:grid-rows-[auto_minmax(420px,1fr)]">
              <div className="border-b border-line px-4 py-4 sm:px-5 sm:py-5">
                <div className="flex flex-col gap-4">
                  <div className="flex flex-wrap items-center gap-2">
                    {scene.palette.slice(0, 4).map((color) => (
                      <span
                        key={color}
                        className="h-4 w-4 rounded-full border border-black/10"
                        style={{ backgroundColor: color }}
                      />
                    ))}
                    <button
                      type="button"
                      onClick={() => setIsInspectorOpen(true)}
                      className="inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-line bg-white/80 px-4 py-2 text-sm transition hover:border-accent hover:bg-white"
                    >
                      <SlidersHorizontal className="h-4 w-4" />
                      {copy.openInspector}
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsPreviewFullscreen(true)}
                      className="inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-line bg-white/80 px-4 py-2 text-sm transition hover:border-accent hover:bg-white"
                    >
                      <Expand className="h-4 w-4" />
                      {copy.fullscreenPreview}
                    </button>
                    <button
                      type="button"
                      onClick={refreshPreview}
                      className="whitespace-nowrap rounded-full border border-line bg-white/80 px-4 py-2 text-sm transition hover:border-accent hover:bg-white"
                    >
                      {copy.refreshPreview}
                    </button>
                    <button
                      type="button"
                      onClick={handleExportStl}
                      disabled={isExporting}
                      className="whitespace-nowrap rounded-full border border-line bg-white/80 px-4 py-2 text-sm transition hover:border-accent hover:bg-white disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {isExporting ? copy.exporting : copy.exportStl}
                    </button>
                  </div>
                </div>
              </div>

              <div className="relative min-h-[320px]">
                {previewLoading ? (
                  <div className="pointer-events-none absolute inset-x-6 top-6 z-10 rounded-[18px] border border-line bg-white/88 p-3 shadow-[0_12px_30px_rgba(82,44,9,0.10)] backdrop-blur">
                    <div className="flex items-center justify-between gap-3 text-sm">
                      <span>{copy.loadingPreview}</span>
                      <span>{Math.round(previewProgress)}%</span>
                    </div>
                    <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#eadfce]">
                      <div
                        className="h-full rounded-full bg-accent transition-[width] duration-300"
                        style={{ width: `${Math.max(previewProgress, 8)}%` }}
                      />
                    </div>
                  </div>
                ) : null}
                <div className="absolute inset-0">
                  <ScenePreview
                    scene={scene}
                    previewKey={previewKey}
                    onLoadingChange={setPreviewLoading}
                    onProgressChange={setPreviewProgress}
                  />
                </div>
                {activeConfig ? (
                  <div className="pointer-events-none absolute top-6 right-6 rounded-full border border-line bg-white/80 px-3 py-1 text-xs text-muted backdrop-blur">
                    {activeConfig.model}
                  </div>
                ) : null}
              </div>
            </div>
          </section>
          ) : null}
        </div>
      </main>

      {isConfigOpen ? (
        <div className="fixed inset-0 z-50 bg-[rgba(32,24,16,0.26)] p-3 backdrop-blur-[6px] md:p-4">
          <div className="glass-panel mx-auto flex h-full w-full max-w-[1580px] overflow-hidden rounded-[28px] border border-line bg-[rgba(255,249,242,0.96)] text-foreground shadow-[0_28px_90px_rgba(56,34,12,0.18)]">
            <aside className="hidden w-[248px] shrink-0 border-r border-line bg-[rgba(255,252,247,0.88)] lg:flex lg:flex-col">
              <div className="border-b border-line px-5 py-4">
                <p className="text-base font-semibold">{copy.settingsTitle}</p>
              </div>

              <div className="border-b border-line px-5 py-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#f4e4d7] text-sm font-semibold text-foreground">
                    3D
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">3D Copilot</p>
                  </div>
                </div>
              </div>

              <nav className="flex-1 space-y-1 px-3 py-5">
                {([
                  ["general", copy.settingsGeneral],
                  ["models", copy.settingsModels],
                  ["storage", copy.settingsStorage],
                ] as const).map(([section, label]) => (
                  <button
                    key={section}
                    type="button"
                    onClick={() => setSettingsSection(section)}
                    className={`flex w-full items-center rounded-2xl px-4 py-3 text-left text-sm transition ${
                      settingsSection === section
                        ? "bg-white text-foreground shadow-sm"
                        : "text-muted hover:bg-white/70 hover:text-foreground"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </nav>
            </aside>

            <div className="flex min-w-0 flex-1 flex-col">
              <div className="flex items-center justify-between border-b border-line px-5 py-4 sm:px-6">
                <div>
                  <p className="text-xs uppercase tracking-[0.18em] text-muted">
                    {copy.settingsHeadline}
                  </p>
                  <h2 className="mt-1 text-xl font-semibold">
                    {settingsSection === "models"
                      ? copy.settingsModels
                      : settingsSection === "general"
                        ? copy.settingsGeneral
                        : copy.settingsStorage}
                  </h2>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSettingsSection("models")}
                    className="rounded-xl border border-line bg-white/80 px-3 py-2 text-sm text-muted transition hover:bg-white lg:hidden"
                  >
                    {copy.settingsModels}
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsConfigOpen(false)}
                    className="rounded-full border border-line bg-white/80 px-4 py-2 text-sm text-foreground transition hover:bg-white"
                  >
                    {copy.close}
                  </button>
                </div>
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6 sm:py-6">
                {settingsSection === "general" ? (
                  <div className="mx-auto max-w-5xl space-y-5">
                    <div className="rounded-[24px] border border-line bg-white/76 p-5">
                      <p className="text-xs uppercase tracking-[0.18em] text-muted">
                        {copy.interface}
                      </p>
                      <h3 className="mt-2 text-lg font-semibold">{copy.languageLabel}</h3>
                      <p className="mt-2 text-sm leading-6 text-muted">{copy.settingsDescription}</p>
                      <div className="mt-5 flex flex-wrap gap-3">
                        <button
                          type="button"
                          onClick={() => setLocale("zh")}
                          className={`rounded-2xl border px-5 py-3 text-sm transition ${
                            locale === "zh"
                              ? "border-accent bg-[#fff3ea] text-foreground"
                              : "border-line bg-white/80 text-muted hover:bg-white"
                          }`}
                        >
                          中文
                        </button>
                        <button
                          type="button"
                          onClick={() => setLocale("en")}
                          className={`rounded-2xl border px-5 py-3 text-sm transition ${
                            locale === "en"
                              ? "border-accent bg-[#fff3ea] text-foreground"
                              : "border-line bg-white/80 text-muted hover:bg-white"
                          }`}
                        >
                          English
                        </button>
                      </div>
                    </div>
                  </div>
                ) : null}

                {settingsSection === "storage" ? (
                  <div className="mx-auto max-w-5xl space-y-5">
                    <div className="rounded-[24px] border border-line bg-white/76 p-5">
                      <p className="text-xs uppercase tracking-[0.18em] text-muted">
                        {copy.settingsStorage}
                      </p>
                      <h3 className="mt-2 text-lg font-semibold">{copy.storageLabel}</h3>
                      <p className="mt-2 max-w-2xl text-sm leading-7 text-muted">
                        {copy.storedLocally}
                      </p>
                      <button
                        type="button"
                        onClick={clearLocalCache}
                        className="mt-5 rounded-2xl border border-line bg-white px-5 py-3 text-sm text-foreground transition hover:bg-[#fffaf4]"
                      >
                        {copy.clearCache}
                      </button>
                      <p className="mt-3 text-sm leading-6 text-muted">{copy.clearCacheHint}</p>
                    </div>
                  </div>
                ) : null}

                {settingsSection === "models" ? (
                  <div className="mx-auto max-w-6xl space-y-5">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <h3 className="text-2xl font-semibold">{copy.settingsModels}</h3>
                        <p className="mt-2 text-sm leading-6 text-muted">
                          {copy.modelProviderHint}
                        </p>
                        <p className="mt-2 text-sm text-muted">
                          {configuredCount}/{maxModelSlots} {copy.readyToUse}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={openAddModelModal}
                        disabled={models.length >= maxModelSlots}
                        className="inline-flex items-center gap-2 rounded-2xl border border-line bg-white px-4 py-2.5 text-sm text-foreground transition hover:bg-[#fffaf4] disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Plus className="h-4 w-4" />
                        {copy.settingsAdd}
                      </button>
                    </div>

                    <div className="space-y-3">
                      {models.length === 0 ? (
                        <div className="rounded-[22px] border border-dashed border-line bg-white/76 p-8 text-center">
                          <p className="text-base font-medium text-foreground">{copy.emptyModelsTitle}</p>
                          <p className="mt-2 text-sm leading-6 text-muted">{copy.emptyModelsBody}</p>
                        </div>
                      ) : null}

                      {models.map((item, index) => {
                        const isSelected = item.id === selectedModelId;
                        const isReady = isConfiguredModel(item);
                        const isEnabled = item.enabled !== false;
                        const providerLabel =
                          providerOptions.find((option) => option.value === item.provider)?.label || "OpenAI";

                        return (
                          <div
                            key={item.id}
                            className={`rounded-[22px] border px-4 py-3 transition ${
                              isSelected
                                ? "border-accent bg-white shadow-[0_10px_24px_rgba(82,44,9,0.08)]"
                                : "border-line bg-white/72"
                            }`}
                          >
                            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                              <button
                                type="button"
                                onClick={() => setSelectedModelId(item.id ?? `slot-${index + 1}`)}
                                className="min-w-0 flex-1 text-left"
                              >
                                <div className="flex min-w-0 items-center gap-3">
                                  <p className="truncate text-lg font-semibold">
                                    {item.name?.trim() || `${copy.untitledModel} ${index + 1}`}
                                  </p>
                                  <span className="rounded-full bg-[#f5e7dd] px-2 py-0.5 text-[11px] text-[#9b5539]">
                                    {isReady ? copy.ready : copy.draft}
                                  </span>
                                </div>
                                <p className="mt-1 text-sm text-muted">{providerLabel}</p>
                              </button>

                              <div className="flex items-center gap-2 self-end lg:self-auto">
                                <button
                                  type="button"
                                  onClick={() => openEditModelModal(item.id ?? `slot-${index + 1}`)}
                                  className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-line bg-white/84 text-sm text-muted transition hover:bg-white"
                                  aria-label={copy.editModel}
                                >
                                  <Pencil className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => removeModelSlot(item.id ?? "slot-1")}
                                  className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-line bg-white/84 text-sm text-muted transition hover:bg-white"
                                  aria-label={copy.remove}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => toggleModelEnabled(item.id ?? "slot-1")}
                                  className={`relative inline-flex h-9 w-16 items-center rounded-full border px-1 transition ${
                                    isEnabled
                                      ? "border-[#71c08a] bg-[#78c28f]"
                                      : "border-line bg-[#e9dfd2]"
                                  }`}
                                  aria-label={isEnabled ? copy.settingsEnabled : copy.settingsDisabled}
                                >
                                  <span
                                    className={`h-7 w-7 rounded-full bg-white shadow transition-transform ${
                                      isEnabled ? "translate-x-7" : "translate-x-0"
                                    }`}
                                  />
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          </div>

          {isModelEditorOpen && modelEditorDraft ? (
            <div className="fixed inset-0 z-[60] flex items-center justify-center bg-[rgba(20,16,12,0.32)] p-4 backdrop-blur-[3px]">
              <div className="w-full max-w-4xl rounded-[24px] border border-line bg-[rgba(255,249,242,0.98)] shadow-[0_28px_90px_rgba(56,34,12,0.18)]">
                <div className="flex items-center justify-between border-b border-line px-6 py-5">
                  <div>
                    <p className="text-xs uppercase tracking-[0.18em] text-muted">
                      {copy.settingsModels}
                    </p>
                    <h3 className="mt-1 text-xl font-semibold">
                      {modelEditorMode === "create" ? copy.addModelTitle : copy.editModelTitle}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setIsModelEditorOpen(false);
                      setModelEditorDraft(null);
                    }}
                    className="rounded-full border border-line bg-white/80 px-4 py-2 text-sm transition hover:bg-white"
                  >
                    {copy.close}
                  </button>
                </div>

                <div className="space-y-5 px-6 py-6">
                  <div className="rounded-[20px] border border-line bg-[#fffaf4] p-4">
                    <p className="text-xs uppercase tracking-[0.18em] text-muted">
                      {copy.quickStart}
                    </p>
                    <h4 className="mt-2 text-base font-medium">{copy.pickProvider}</h4>
                    <div className="mt-4 grid gap-2 md:grid-cols-2 xl:grid-cols-3">
                      {providerOptions.map((item) => (
                        <button
                          key={item.value}
                          type="button"
                          onClick={() =>
                            updateModelEditorDraft(
                              {
                                provider: item.value as Provider,
                                baseUrl: item.baseUrl,
                              },
                              { syncProviderDefaults: true },
                            )
                          }
                          className={`rounded-2xl border px-4 py-3 text-left text-sm transition ${
                            (modelEditorDraft.provider ?? "openai") === item.value
                              ? "border-accent bg-white text-foreground"
                              : "border-line bg-white/75 text-foreground hover:bg-white"
                          }`}
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid gap-4 md:grid-cols-2">
                    <label className="space-y-2">
                      <span className="text-sm font-medium text-foreground">{copy.displayName}</span>
                      <input
                        value={modelEditorDraft.name ?? ""}
                        onChange={(event) =>
                          updateModelEditorDraft({
                            name: event.target.value,
                          })
                        }
                        className="w-full rounded-2xl border border-line bg-white px-4 py-3 text-sm text-foreground outline-none transition placeholder:text-muted focus:border-accent"
                        placeholder={copy.displayNamePlaceholder}
                      />
                    </label>
                    <label className="space-y-2">
                      <span className="text-sm font-medium text-foreground">{copy.provider}</span>
                      <select
                        value={modelEditorDraft.provider ?? "openai"}
                        onChange={(event) =>
                          updateModelEditorDraft(
                            { provider: event.target.value as Provider },
                            { syncProviderDefaults: true },
                          )
                        }
                        className="w-full rounded-2xl border border-line bg-white px-4 py-3 text-sm text-foreground outline-none transition focus:border-accent"
                      >
                        {providerOptions.map((item) => (
                          <option key={item.value} value={item.value}>
                            {item.label}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <div className="grid gap-4 md:grid-cols-2">
                    <label className="space-y-2">
                      <span className="text-sm font-medium text-foreground">{copy.modelName}</span>
                      <input
                        value={modelEditorDraft.model ?? ""}
                        onChange={(event) =>
                          updateModelEditorDraft({
                            model: event.target.value,
                          })
                        }
                        className="w-full rounded-2xl border border-line bg-white px-4 py-3 text-sm text-foreground outline-none transition placeholder:text-muted focus:border-accent"
                        placeholder="gpt-4.1-mini"
                      />
                    </label>
                    <label className="space-y-2">
                      <span className="text-sm font-medium text-foreground">{copy.baseUrl}</span>
                      <input
                        value={modelEditorDraft.baseUrl ?? ""}
                        onChange={(event) =>
                          updateModelEditorDraft({
                            baseUrl: event.target.value,
                          })
                        }
                        className="w-full rounded-2xl border border-line bg-white px-4 py-3 text-sm text-foreground outline-none transition placeholder:text-muted focus:border-accent"
                        placeholder="https://api.openai.com/v1"
                      />
                    </label>
                  </div>

                  <label className="space-y-2">
                    <span className="text-sm font-medium text-foreground">{copy.apiKey}</span>
                    <input
                      type="password"
                      value={modelEditorDraft.apiKey ?? ""}
                      onChange={(event) =>
                        updateModelEditorDraft({
                          apiKey: event.target.value,
                        })
                      }
                      className="w-full rounded-2xl border border-line bg-white px-4 py-3 text-sm text-foreground outline-none transition placeholder:text-muted focus:border-accent"
                      placeholder="sk-..."
                    />
                  </label>

                  <div className="rounded-[20px] border border-dashed border-line bg-[#fffaf4] p-4 text-sm leading-6 text-muted">
                    {isConfiguredModel(modelEditorDraft)
                      ? `${copy.activeProfile} ${maskApiKey(modelEditorDraft.apiKey)}`
                      : copy.fillFields}
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 border-t border-line px-6 py-5">
                  <button
                    type="button"
                    onClick={() => {
                      setIsModelEditorOpen(false);
                      setModelEditorDraft(null);
                    }}
                    className="rounded-2xl border border-line bg-white px-4 py-2.5 text-sm text-foreground transition hover:bg-[#fffaf4]"
                  >
                    {copy.close}
                  </button>
                  <button
                    type="button"
                    disabled={!isConfiguredModel(modelEditorDraft)}
                    onClick={saveModelEditorDraft}
                    className="rounded-2xl bg-accent px-5 py-2.5 text-sm font-medium text-white transition hover:bg-accent-strong disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {modelEditorMode === "create" ? copy.createModel : copy.saveModel}
                  </button>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}

      {isInspectorOpen ? (
        <div className="fixed inset-0 z-40 flex justify-end bg-[rgba(32,24,16,0.22)] backdrop-blur-[2px]">
          <div className="flex h-full w-full max-w-[460px] flex-col border-l border-line bg-[rgba(255,249,242,0.98)] shadow-[-18px_0_50px_rgba(56,34,12,0.16)]">
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <div>
                <p className="text-xs uppercase tracking-[0.18em] text-muted">
                  {copy.quickInspector}
                </p>
                <h3 className="mt-1 text-lg font-medium">{copy.tweakObject}</h3>
              </div>
              <button
                type="button"
                aria-label={copy.closeInspector}
                onClick={() => setIsInspectorOpen(false)}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line bg-white/80 transition hover:bg-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-5">
              {inspectorContent}
            </div>
          </div>
        </div>
      ) : null}

      {isPreviewFullscreen ? (
        <div className="fixed inset-0 z-40 bg-[rgba(20,16,12,0.58)] p-3 backdrop-blur-[4px] md:p-5">
          <div className="glass-panel relative flex h-full w-full flex-col overflow-hidden rounded-[28px] border border-line bg-[rgba(255,249,242,0.96)]">
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <div />
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsInspectorOpen(true)}
                  className="inline-flex items-center gap-2 rounded-full border border-line bg-white/80 px-4 py-2 text-sm transition hover:bg-white"
                >
                  <SlidersHorizontal className="h-4 w-4" />
                  {copy.openInspector}
                </button>
                <button
                  type="button"
                  onClick={refreshPreview}
                  className="rounded-full border border-line bg-white/80 px-4 py-2 text-sm transition hover:bg-white"
                >
                  {copy.refreshPreview}
                </button>
                <button
                  type="button"
                  onClick={handleExportStl}
                  disabled={isExporting}
                  className="rounded-full border border-line bg-white/80 px-4 py-2 text-sm transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isExporting ? copy.exporting : copy.exportStl}
                </button>
                <button
                  type="button"
                  onClick={() => setIsPreviewFullscreen(false)}
                  className="inline-flex items-center gap-2 rounded-full border border-line bg-white/80 px-4 py-2 text-sm transition hover:bg-white"
                >
                  <X className="h-4 w-4" />
                  {copy.closeFullscreen}
                </button>
              </div>
            </div>

            <div className="relative min-h-0 flex-1">
              {previewLoading ? (
                <div className="pointer-events-none absolute inset-x-6 top-6 z-10 rounded-[18px] border border-line bg-white/88 p-3 shadow-[0_12px_30px_rgba(82,44,9,0.10)] backdrop-blur">
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span>{copy.loadingPreview}</span>
                    <span>{Math.round(previewProgress)}%</span>
                  </div>
                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#eadfce]">
                    <div
                      className="h-full rounded-full bg-accent transition-[width] duration-300"
                      style={{ width: `${Math.max(previewProgress, 8)}%` }}
                    />
                  </div>
                </div>
              ) : null}
              <div className="absolute inset-0">
                <ScenePreview
                  scene={scene}
                  previewKey={previewKey}
                  onLoadingChange={setPreviewLoading}
                  onProgressChange={setPreviewProgress}
                />
              </div>
              {activeConfig ? (
                <div className="pointer-events-none absolute top-6 right-6 rounded-full border border-line bg-white/80 px-3 py-1 text-xs text-muted backdrop-blur">
                  {activeConfig.model}
                </div>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
