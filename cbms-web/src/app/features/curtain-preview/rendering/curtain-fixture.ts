import {
  CylinderGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
  TorusGeometry,
} from 'three';

/** The normalized GLB has seven pleats per panel, with crests at both edges. */
export function mountCurtain(cloth: Group): Group {
  const assembly = new Group();
  cloth.scale.x *= 0.91;
  cloth.scale.y *= 0.946;
  cloth.scale.z *= 1.18;
  cloth.position.y = -0.05;
  assembly.add(cloth);

  const bronze = new MeshStandardMaterial({ color: 0x856342, metalness: 0.48, roughness: 0.32 });
  const brass = new MeshStandardMaterial({ color: 0xe1b879, metalness: 0.42, roughness: 0.26 });
  const rod = new Mesh(new CylinderGeometry(0.016, 0.016, 1.92, 32), bronze);
  rod.rotation.z = Math.PI / 2;
  rod.position.set(0, 0.95, 0.05);
  assembly.add(rod);

  const tip = new SphereGeometry(0.032, 24, 16);
  const collar = new CylinderGeometry(0.025, 0.025, 0.018, 24);
  const loop = new TorusGeometry(0.029, 0.0055, 10, 32);
  const clip = new CylinderGeometry(0.008, 0.008, 0.04, 12);
  for (const side of [-1, 1]) {
    const finial = new Mesh(tip, brass);
    finial.position.set(side * 0.962, 0.95, 0.05);
    const band = new Mesh(collar, bronze);
    band.rotation.z = Math.PI / 2;
    band.position.set(side * 0.93, 0.95, 0.05);
    assembly.add(finial, band);

    for (let i = 0; i <= 7; i++) {
      const x = side * (0.05 + (0.95 * i) / 7) * 0.91;
      const ring = new Mesh(loop, brass);
      ring.rotation.y = Math.PI * 0.43;
      ring.position.set(x, 0.95, 0.05);
      const hook = new Mesh(clip, brass);
      hook.position.set(x, 0.905, 0.055);
      assembly.add(ring, hook);
    }
  }
  return assembly;
}
