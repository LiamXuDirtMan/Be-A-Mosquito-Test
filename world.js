// world.js — builds the "house" (simple room + obstacles) and lights.
export function createWorld({ THREE, scene, renderer }) {
  const hemi = new THREE.HemisphereLight(0xbfd7ff, 0x121722, 0.85);
  scene.add(hemi);

  const dir = new THREE.DirectionalLight(0xffffff, 1.05);
  dir.position.set(6, 10, 4);
  dir.castShadow = true;
  dir.shadow.mapSize.set(1024, 1024);
  dir.shadow.camera.near = 1;
  dir.shadow.camera.far = 40;
  dir.shadow.camera.left = -14;
  dir.shadow.camera.right = 14;
  dir.shadow.camera.top = 14;
  dir.shadow.camera.bottom = -14;
  scene.add(dir);

  const room = {
    half: 9.0,
    floorY: 0,
    wallH: 5.0,
    wallT: 0.25
  };

  const floorMat = new THREE.MeshStandardMaterial({ color: 0x1c2430, roughness: 0.92, metalness: 0.0 });
  const wallMat  = new THREE.MeshStandardMaterial({ color: 0x0f1620, roughness: 0.98, metalness: 0.0 });

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(room.half * 2, room.half * 2), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const t = room.wallT;
  const h = room.wallH;

  const wallGeoX = new THREE.BoxGeometry(room.half * 2, h, t);
  const wallGeoZ = new THREE.BoxGeometry(t, h, room.half * 2);

  const back = new THREE.Mesh(wallGeoX, wallMat);
  back.position.set(0, h / 2, -room.half);
  back.receiveShadow = true;
  scene.add(back);

  const front = new THREE.Mesh(wallGeoX, wallMat);
  front.position.set(0, h / 2, room.half);
  front.receiveShadow = true;
  scene.add(front);

  const left = new THREE.Mesh(wallGeoZ, wallMat);
  left.position.set(-room.half, h / 2, 0);
  left.receiveShadow = true;
  scene.add(left);

  const right = new THREE.Mesh(wallGeoZ, wallMat);
  right.position.set(room.half, h / 2, 0);
  right.receiveShadow = true;
  scene.add(right);

  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(room.half * 2, room.half * 2), wallMat);
  ceil.position.y = h;
  ceil.rotation.x = Math.PI / 2;
  scene.add(ceil);

  function box(x, y, z, w, hh, d, color=0x2b3a4d){
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(w, hh, d),
      new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0.0 })
    );
    m.position.set(x, y + hh/2, z);
    m.castShadow = true;
    m.receiveShadow = true;
    scene.add(m);
  }

  box(-2.8, 0, -2.2, 3.2, 0.7, 1.4, 0x2e3f57);
  box(-2.8, 0.7, -2.2, 3.2, 0.6, 0.4, 0x2a3750);
  box( 2.6, 0, -1.5, 2.0, 0.5, 1.2, 0x33455f);
  box( 2.6, 0.5, -1.5, 1.2, 0.3, 0.8, 0x2b3a4d);
  box( 0.0, 0,  3.0, 5.5, 0.3, 1.0, 0x28354a);
  box( 0.0, 0.3,  3.0, 5.5, 1.0, 0.4, 0x253145);

  // Human placeholder
  const human = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ color: 0xe8c6a6, roughness: 0.6, metalness: 0.0 });

  const torso = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.8, 0.7), skin);
  torso.position.set(0, 1.2, 0);
  torso.castShadow = true;
  human.add(torso);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.45, 18, 18), skin);
  head.position.set(0, 2.35, 0);
  head.castShadow = true;
  human.add(head);

  const armGeo = new THREE.BoxGeometry(0.35, 1.4, 0.35);
  const armL = new THREE.Mesh(armGeo, skin);
  armL.position.set(-0.9, 1.35, 0);
  armL.castShadow = true;
  human.add(armL);

  const armR = new THREE.Mesh(armGeo, skin);
  armR.position.set(0.9, 1.35, 0);
  armR.castShadow = true;
  human.add(armR);

  const legGeo = new THREE.BoxGeometry(0.45, 1.6, 0.45);
  const legL = new THREE.Mesh(legGeo, skin);
  legL.position.set(-0.35, 0.2, 0);
  legL.castShadow = true;
  human.add(legL);

  const legR = new THREE.Mesh(legGeo, skin);
  legR.position.set(0.35, 0.2, 0);
  legR.castShadow = true;
  human.add(legR);

  human.position.set(0, 0, -4.0);
  scene.add(human);

  return { room };
}
