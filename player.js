// player.js — flying mosquito controller (WASD + Space up + Shift down) with pointer-lock mouse look.
export function createPlayer({ THREE, scene, camera, dom }) {
  const mosquito = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x89c7ff, roughness: 0.35, metalness: 0.05 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.14, 0.35, 12, 1), bodyMat);
  body.castShadow = true;
  mosquito.add(body);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 14), bodyMat);
  head.position.set(0, 0.18, 0.14);
  head.castShadow = true;
  mosquito.add(head);

  const wingMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2, metalness: 0.0, transparent: true, opacity: 0.35 });
  const wingGeo = new THREE.PlaneGeometry(0.35, 0.18);

  const wingL = new THREE.Mesh(wingGeo, wingMat);
  wingL.position.set(-0.18, 0.10, 0.02);
  wingL.rotation.y = Math.PI / 2.6;
  mosquito.add(wingL);

  const wingR = new THREE.Mesh(wingGeo, wingMat);
  wingR.position.set(0.18, 0.10, 0.02);
  wingR.rotation.y = -Math.PI / 2.6;
  mosquito.add(wingR);

  const nose = new THREE.Mesh(
    new THREE.ConeGeometry(0.03, 0.20, 10),
    new THREE.MeshStandardMaterial({ color: 0xfff1a6, roughness: 0.5 })
  );
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 0.15, 0.28);
  mosquito.add(nose);

  scene.add(mosquito);

  const state = {
    pos: new THREE.Vector3(0, 1.7, 4.0),
    vel: new THREE.Vector3(0, 0, 0),
    yaw: 0,
    pitch: 0,
    locked: false,
    timeMs: 0,
  };

  const keys = new Set();
  addEventListener("keydown", (e) => keys.add(e.code));
  addEventListener("keyup", (e) => keys.delete(e.code));

  document.addEventListener("mousemove", (e) => {
    if (!state.locked) return;
    const sens = 0.0022;
    state.yaw   -= e.movementX * sens;
    state.pitch -= e.movementY * sens;
  });

  const tmp = new THREE.Vector3();
  const forward = new THREE.Vector3();
  const right = new THREE.Vector3();

  function clampPitch(){
    const lim = Math.PI/2 - 0.05;
    state.pitch = Math.max(-lim, Math.min(lim, state.pitch));
  }

  function getMoveVector(){
    let mx = 0, mz = 0, my = 0;
    if (keys.has("KeyW")) mz -= 1;
    if (keys.has("KeyS")) mz += 1;
    if (keys.has("KeyA")) mx -= 1;
    if (keys.has("KeyD")) mx += 1;
    if (keys.has("Space")) my += 1;
    if (keys.has("ShiftLeft") || keys.has("ShiftRight")) my -= 1;

    const len = Math.hypot(mx, my, mz);
    if (len > 1e-6){
      mx /= Math.max(1, len);
      my /= Math.max(1, len);
      mz /= Math.max(1, len);
    }
    return { mx, my, mz };
  }

  function update(dt){
    state.timeMs += dt * 1000;
    clampPitch();

    const { mx, my, mz } = getMoveVector();

    forward.set(Math.sin(state.yaw), 0, Math.cos(state.yaw));
    right.set(Math.sin(state.yaw + Math.PI/2), 0, Math.cos(state.yaw + Math.PI/2));

    tmp.set(0,0,0)
      .addScaledVector(right, mx)
      .addScaledVector(forward, mz);

    tmp.y += my;

    const speed = 5.2;
    const accel = 16.0;
    const desired = tmp.multiplyScalar(speed);

    state.vel.x += (desired.x - state.vel.x) * Math.min(1, accel * dt);
    state.vel.y += (desired.y - state.vel.y) * Math.min(1, accel * dt);
    state.vel.z += (desired.z - state.vel.z) * Math.min(1, accel * dt);

    const wobbleX = Math.sin(state.timeMs * 0.006) * 0.006;
    const wobbleZ = Math.cos(state.timeMs * 0.0047) * 0.006;

    state.pos.addScaledVector(state.vel, dt);
    state.pos.x += wobbleX;
    state.pos.z += wobbleZ;

    const half = 8.7;
    state.pos.x = Math.max(-half, Math.min(half, state.pos.x));
    state.pos.z = Math.max(-half, Math.min(half, state.pos.z));
    state.pos.y = Math.max(0.6, Math.min(4.6, state.pos.y));

    const flap = Math.sin(state.timeMs * 0.035) * 0.8;
    wingL.rotation.z = flap;
    wingR.rotation.z = -flap;

    mosquito.position.copy(state.pos);
    mosquito.rotation.set(0, state.yaw, 0);
    camera.position.set(state.pos.x, state.pos.y + 0.05, state.pos.z);
    camera.rotation.set(state.pitch, state.yaw, 0, "YXZ");
  }

  function setPointerLocked(v){ state.locked = v; }

  mosquito.position.copy(state.pos);
  camera.position.copy(state.pos);

  return { update, setPointerLocked };
}
