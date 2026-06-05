"use client";

import { OrbitControls, Environment, ContactShadows } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import type { JSX } from "react";

import type { GeneratedScene, SceneLight, SceneObject } from "@/lib/scene";

function SceneMesh({ object }: { object: SceneObject }) {
  const sharedProps = {
    position: object.position as [number, number, number],
    rotation: object.rotation as [number, number, number],
    scale: object.scale as [number, number, number],
  };

  let geometry: JSX.Element;

  switch (object.type) {
    case "sphere":
      geometry = <sphereGeometry args={[0.72, 48, 48]} />;
      break;
    case "cylinder":
      geometry = <cylinderGeometry args={[0.55, 0.55, 1.6, 32]} />;
      break;
    case "torus":
      geometry = <torusGeometry args={[0.95, 0.14, 24, 120]} />;
      break;
    case "cone":
      geometry = <coneGeometry args={[0.75, 1.6, 32]} />;
      break;
    default:
      geometry = <boxGeometry args={[1.2, 1.2, 1.2]} />;
      break;
  }

  return (
    <mesh {...sharedProps} castShadow receiveShadow>
      {geometry}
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

export function ScenePreview({ scene }: { scene: GeneratedScene }) {
  const environmentPreset =
    scene.environment === "night"
      ? "night"
      : scene.environment === "sunset"
        ? "sunset"
        : "studio";

  return (
    <Canvas
      camera={{
        position: scene.camera.position,
        fov: scene.camera.fov,
      }}
      shadows
      dpr={[1, 2]}
    >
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
        opacity={0.36}
        scale={10}
        blur={2.1}
        far={4.2}
      />
      <OrbitControls
        enablePan={false}
        minDistance={4}
        maxDistance={14}
        maxPolarAngle={Math.PI / 1.8}
      />
    </Canvas>
  );
}
