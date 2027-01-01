// Builds public/models/lamp.glb, the sample product, from the geometry in lamp.ts. Everything is modelled in code,
// so the sample has no third-party model licence. Run: npm run build:model
import { writeFile } from 'node:fs/promises';
import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { buildLamp } from './lamp.ts';

// GLTFExporter reads its buffers through the browser's FileReader, which Node does not have.
globalThis.FileReader ??= class {
  readAsArrayBuffer(blob) {
    blob.arrayBuffer().then((buffer) => { this.result = buffer; this.onloadend(); });
  }
};

const lamp = buildLamp();

// Pieces with the same parent and material become one mesh, so the lamp needs far fewer draw calls.
const groups = [];
lamp.traverse((o) => { if (o instanceof THREE.Group) groups.push(o); });
for (const group of groups) {
  const byMaterial = Map.groupBy(group.children.filter((o) => o instanceof THREE.Mesh), (mesh) => mesh.material);
  for (const [material, meshes] of byMaterial) {
    const pieces = meshes.map((mesh) => {
      mesh.updateMatrix();
      return mesh.geometry.clone().deleteAttribute('uv').applyMatrix4(mesh.matrix);
    });
    const merged = new THREE.Mesh(mergeVertices(mergeGeometries(pieces)), material);
    merged.name = `${group.name}${material.name}`;
    group.remove(...meshes);
    group.add(merged);
  }
}

const glb = await new GLTFExporter().parseAsync(lamp, { binary: true });
await writeFile(new URL('../public/models/lamp.glb', import.meta.url), Buffer.from(glb));
console.log(`lamp.glb: ${(glb.byteLength / 1024).toFixed(0)} KB`);
