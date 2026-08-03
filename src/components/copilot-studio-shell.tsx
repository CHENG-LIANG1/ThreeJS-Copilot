"use client";

import dynamic from "next/dynamic";

const CopilotStudio = dynamic(
  () => import("@/components/copilot-studio").then((mod) => mod.CopilotStudio),
  { ssr: false },
);

export function CopilotStudioShell() {
  return <CopilotStudio />;
}
