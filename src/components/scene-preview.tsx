"use client";

import { ContactShadows, Environment, OrbitControls, useProgress } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { Suspense, useEffect, useMemo } from "react";

import { createSceneObjectGeometry } from "@/lib/scene-mesh";
import type { GeneratedScene, SceneLight, SceneObject } from "@/lib/scene";

function LoadingReporter({
  onLoadingChange,
  onProgressChange,
}: {
  onLoadingChange?: (loading: boolean) => void;
  onProgressChange?: (progress: number) => void;
}) {
  const { active, progress } = useProgress();

  useEffect(() => {
    onLoadingChange?.(active);
  }, [active, onLoadingChange]);

  useEffect(() => {
    onProgressChange?.(progress);
  }, [progress, onProgressChange]);

  return null;
}

function SceneMesh({ object }: { object: SceneObject }) {
  const geometry = useMemo(() => createSceneObjectGeometry(object), [object]);

  return (
    <mesh
      position={object.position as [number, number, number]}
      rotation={object.rotation as [number, number, number]}
      scale={object.scale as [number, number, number]}
      geometry={geometry}
      castShadow
      receiveShadow
    >
      <meshStandardMaterial
        color={object.color}
        roughness={object.roughness}
        metalness={object.metalness}
      />
    </mesh>
  );
}

function SceneLamp({ light }: { light: SceneLight }) {
  if (light.type === "ambient") {
    return <ambientLight intensity={light.intensity} color={light.color} />;
  }

  if (light.type === "directional") {
    return (
      <directionalLight
        castShadow
        position={light.position}
        intensity={light.intensity}
        color={light.color}
      />
    );
  }

  return (
    <pointLight
      position={light.position}
      intensity={light.intensity}
      color={light.color}
    />
  );
}

export function ScenePreview({
  scene,
  previewKey,
  onLoadingChange,
  onProgressChange,
}: {
  scene: GeneratedScene;
  previewKey?: number;
  onLoadingChange?: (loading: boolean) => void;
  onProgressChange?: (progress: number) => void;
}) {
  const environmentPreset =
    scene.environment === "night"
      ? "night"
      : scene.environment === "sunset"
        ? "sunset"
        : "studio";

  return (
    <Canvas
      key={previewKey}
      camera={{
        position: scene.camera.position,
        fov: scene.camera.fov,
      }}
      shadows
      dpr={[1, 1.5]}
      gl={{ antialias: true, powerPreference: "high-performance" }}
    >
      <LoadingReporter
        onLoadingChange={onLoadingChange}
        onProgressChange={onProgressChange}
      />
      <Suspense fallback={null}>
        <color attach="background" args={["#f8f2e9"]} />
        <fog attach="fog" args={["#f8f2e9", 10, 22]} />
        <Environment preset={environmentPreset} />
        {scene.lights.map((light) => (
          <SceneLamp key={light.id} light={light} />
        ))}
        <group position={[0, 0.4, 0]}>
          {scene.objects.map((object) => (
            <SceneMesh key={object.id} object={object} />
          ))}
        </group>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.15, 0]} receiveShadow>
          <circleGeometry args={[8, 80]} />
          <meshStandardMaterial color="#efe3d3" roughness={0.95} />
        </mesh>
        <ContactShadows
          position={[0, -1.12, 0]}
          opacity={0.28}
          scale={10}
          blur={1.8}
          far={4}
        />
        <OrbitControls
          enablePan={false}
          minDistance={4}
          maxDistance={14}
          maxPolarAngle={Math.PI / 1.8}
        />
      </Suspense>
    </Canvas>
  );
}
