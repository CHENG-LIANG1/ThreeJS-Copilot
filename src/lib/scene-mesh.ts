import {
  BoxGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
  TorusGeometry,
  ConeGeometry,
  type BufferGeometry,
} from "three";

import type { GeneratedScene, SceneObject } from "@/lib/scene";

export function createSceneObjectGeometry(object: SceneObject): BufferGeometry {
  switch (object.type) {
    case "sphere":
      return new SphereGeometry(0.72, 48, 48);
    case "cylinder":
      return new CylinderGeometry(0.55, 0.55, 1.6, 32);
    case "torus":
      return new TorusGeometry(0.95, 0.14, 24, 120);
    case "cone":
      return new ConeGeometry(0.75, 1.6, 32);
    default:
      return new BoxGeometry(1.2, 1.2, 1.2);
  }
}

export function createSceneExportGroup(scene: GeneratedScene) {
  const root = new Group();
  const content = new Group();
  content.position.set(0, 0.4, 0);
  root.add(content);

  scene.objects.forEach((object) => {
    const geometry = createSceneObjectGeometry(object);
    const material = new MeshStandardMaterial({
      color: object.color,
      roughness: object.roughness,
      metalness: object.metalness,
    });

    const mesh = new Mesh(geometry, material);
    mesh.position.set(...object.position);
    mesh.rotation.set(...object.rotation);
    mesh.scale.set(...object.scale);
    content.add(mesh);
  });

  root.updateMatrixWorld(true);
  return root;
}

export function disposeExportGroup(root: Group) {
  root.traverse((node) => {
    if (node instanceof Mesh && node.geometry) {
      node.geometry.dispose();
    }

    if (node instanceof Mesh && node.material) {
      const materials = Array.isArray(node.material) ? node.material : [node.material];
      materials.forEach((material) => material.dispose());
    }
  });
}
