// player.js — flying mosquito controller (WASD + Space up + Shift down) with THIRD-PERSON camera.
// Drop-in replacement for your existing file.

export function createPlayer({ THREE, scene, camera, dom }) {
  // --- Mosquito placeholder (swap later with GLB) ---
  const mosquito = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x89c7ff, roughness: 0.35, metalness: 0.05 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.14, 0.35, 12, 1), bodyMat);
  body.castShadow = true;
  mosquito.add(body);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 14), bodyMat);
  head.position.set(0, 0.18, 0.14);
  head.castShadow = true;
  mosquito.add(head);

  const wingMat = new THREE.MeshStandardMaterial({
    color: 0xffffff, roughness: 0.2, metalness: 0.0, transparent: true, opacity: 0.35
  });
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

  // --- State ---
  const state = {
    pos: new THREE.Vector3(0, 1.7, 4.0),
    vel: new THREE.Vector3(0, 0, 0),

    // yaw/pitch now describe the CAMERA orbit direction (and mosquito facing)
    yaw: 0,
    pitch: -0.15,

    locked: false,
    timeMs: 0,

    // third-person camera settings
    camDistance: 2.2,   // how far behind
    camHeight: 0.65,    // how high above mosquito
    camSide: 0.0,       // shoulder offset (0 = centered)

    // smoothing
    camLerp: 12.0,      // higher = snappier camera
    rotLerp: 18.0,      // higher = snappier mosquito turn
  };

  // --- Input ---
  const keys = new Set();
  addEventListener("keydown", (e) => keys.add(e.code));
  addEventListener("keyup", (e) => keys.delete(e.code));

  document.addEventListener("mousemove", (e) => {
    if (!state.locked) return;
    const sens = 0.0022;
    state.yaw   -= e.movementX * sens;
    state.pitch -= e.movementY * sens;
  });

  // --- Helpers ---
  const tmp = new THREE.Vector3();
  const forward = new THREE.Vector3();
  const right = new THREE.Vector3();

  const desiredCamPos = new THREE.Vector3();
  const desiredLookAt = new THREE.Vector3();
  const raycaster = new THREE.Raycaster();

  function clampPitch() {
    const lim = Math.PI / 2 - 0.20;
    state.pitch = Math.max(-lim, Math.min(lim, state.pitch));
  }

  function getMoveVector() {
    let mx = 0, mz = 0, my = 0;

    if (keys.has("KeyW")) mz -= 1;
    if (keys.has("KeyS")) mz += 1;
    if (keys.has("KeyA")) mx -= 1;
    if (keys.has("KeyD")) mx += 1;

    if (keys.has("Space")) my += 1;
    if (keys.has("ShiftLeft") || keys.has("ShiftRight")) my -= 1;

    const len = Math.hypot(mx, my, mz);
    if (len > 1e-6) {
      mx /= Math.max(1, len);
      my /= Math.max(1, len);
      mz /= Math.max(1, len);
    }
    return { mx, my, mz };
  }

  // Basic camera collision: raycast from mosquito toward desired camera point.
  // If something is in the way, bring camera closer so it doesn't clip as much.
  function applyCameraCollision(mosquitoEye, desiredCameraPoint) {
    tmp.copy(desiredCameraPoint).sub(mosquitoEye);
    const dist = tmp.length();
    if (dist < 1e-5) return desiredCameraPoint;

    tmp.normalize();
    raycaster.set(mosquitoEye, tmp);
    raycaster.far = dist;

    // Intersect scene meshes (excluding the mosquito itself)
    const hits = raycaster.intersectObjects(scene.children, true).filter(h => h.object !== body && h.object !== head && h.object !== wingL && h.object !== wingR && h.object !== nose);

    if (hits.length === 0) return desiredCameraPoint;

    // Pull camera forward just in front of the first hit
    const pad = 0.18;
    const hitDist = Math.max(0.35, hits[0].distance - pad);
    return mosquitoEye.clone().addScaledVector(tmp, hitDist);
  }

  // Smoothly move camera toward target
  function dampVec3(current, target, lambda, dt) {
    const t = 1 - Math.exp(-lambda * dt);
    current.lerp(target, t);
  }

  function dampAngle(current, target, lambda, dt) {
    const t = 1 - Math.exp(-lambda * dt);
    // shortest-path angle lerp
    let delta = target - current;
    delta = ((delta + Math.PI) % (2 * Math.PI)) - Math.PI;
    return current + delta * t;
  }

  function update(dt) {
    state.timeMs += dt * 1000;
    clampPitch();

    // --- Movement relative to yaw ---
    const { mx, my, mz } = getMoveVector();

    forward.set(Math.sin(state.yaw), 0, Math.cos(state.yaw));
    right.set(Math.sin(state.yaw + Math.PI / 2), 0, Math.cos(state.yaw + Math.PI / 2));

    tmp.set(0, 0, 0)
      .addScaledVector(right, mx)
      .addScaledVector(forward, mz);

    tmp.y += my;

    // Smooth flight
    const speed = 5.2;
    const accel = 16.0;
    const desiredVel = tmp.multiplyScalar(speed);

    state.vel.x += (desiredVel.x - state.vel.x) * Math.min(1, accel * dt);
    state.vel.y += (desiredVel.y - state.vel.y) * Math.min(1, accel * dt);
    state.vel.z += (desiredVel.z - state.vel.z) * Math.min(1, accel * dt);

    // Mosquito wobble
    const wobbleX = Math.sin(state.timeMs * 0.006) * 0.006;
    const wobbleZ = Math.cos(state.timeMs * 0.0047) * 0.006;

    state.pos.addScaledVector(state.vel, dt);
    state.pos.x += wobbleX;
    state.pos.z += wobbleZ;

    // Bounds (same as before)
    const half = 8.7;
    state.pos.x = Math.max(-half, Math.min(half, state.pos.x));
    state.pos.z = Math.max(-half, Math.min(half, state.pos.z));
    state.pos.y = Math.max(0.6, Math.min(4.6, state.pos.y));

    // Wing flap
    const flap = Math.sin(state.timeMs * 0.035) * 0.8;
    wingL.rotation.z = flap;
    wingR.rotation.z = -flap;

    // --- Apply mosquito transform ---
    mosquito.position.copy(state.pos);

    // Mosquito faces where the camera is aiming (yaw)
    const targetYaw = state.yaw;
    mosquito.rotation.y = dampAngle(mosquito.rotation.y, targetYaw, state.rotLerp, dt);

    // Optional: slight "tilt" for vibe (based on movement)
    const tilt = THREE.MathUtils.clamp((-mx) * 0.25, -0.35, 0.35);
    mosquito.rotation.z = dampAngle(mosquito.rotation.z, tilt, state.rotLerp, dt);

    // --- Third-person camera ---
    // Desired camera position is behind mosquito along yaw, plus height and a bit of pitch influence.
    const backDir = new THREE.Vector3(-Math.sin(state.yaw), 0, -Math.cos(state.yaw)); // behind
    const sideDir = new THREE.Vector3(Math.sin(state.yaw + Math.PI/2), 0, Math.cos(state.yaw + Math.PI/2));

    // "Eye" point on mosquito we look at
    desiredLookAt.copy(state.pos).add(new THREE.Vector3(0, 0.18, 0));

    desiredCamPos.copy(desiredLookAt)
      .addScaledVector(backDir, state.camDistance)
      .addScaledVector(sideDir, state.camSide)
      .add(new THREE.Vector3(0, state.camHeight, 0));

    // Apply pitch by sliding camera up/down a bit (so looking up/down feels right)
    desiredCamPos.y += Math.sin(state.pitch) * 0.55;

    // Camera collision (avoid clipping)
    const safeCamPos = applyCameraCollision(desiredLookAt, desiredCamPos);

    // Smooth camera move
    dampVec3(camera.position, safeCamPos, state.camLerp, dt);

    // Point camera at mosquito (and apply pitch subtly)
    camera.lookAt(desiredLookAt);

    // Small extra pitch effect (so mouse look feels like looking up/down)
    camera.rotation.x += state.pitch * 0.35;
  }

  function setPointerLocked(v) { state.locked = v; }

  // init
  mosquito.position.copy(state.pos);
  camera.position.copy(state.pos.clone().add(new THREE.Vector3(0, 1.2, 2.2)));
  camera.lookAt(state.pos);

  return { update, setPointerLocked };
}
