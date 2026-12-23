import { NodeIO } from '@gltf-transform/core';
import { EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions';
import { meshopt, weld, prune } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';
await MeshoptEncoder.ready;
const io = new NodeIO()
  .registerExtensions([EXTMeshoptCompression, KHRMeshQuantization])
  .registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const d = await io.read('/tmp/raw.glb');
for (const m of d.getRoot().listMeshes())
  for (const p of m.listPrimitives()) {
    const c = p.getAttribute('COLOR_0');
    console.log(
      m.getName(),
      (p.getIndices().getCount() / 3) | 0,
      p.getAttribute('POSITION').getCount(),
      !!c,
      !!p.getAttribute('TEXCOORD_0'),
    );
  }
await d.transform(
  weld(),
  meshopt({
    encoder: MeshoptEncoder,
    level: 'medium',
    quantizePosition: 14,
    quantizeTexcoord: 14,
    quantizeNormal: 10,
  }),
);
await io.write('src/assets/n1.glb', d);
