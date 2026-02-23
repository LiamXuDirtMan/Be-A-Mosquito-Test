// main.js — boots the game (flat layout: main.js, world.js, player.js all in the same folder)
import * as THREE from "https://unpkg.com/three@0.160.1/build/three.module.js";
import { createWorld } from "./world.js";
import { createPlayer } from "./player.js";

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b0f14);

const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.05, 250);

// Lights + environment
createWorld({ THREE, scene, renderer });

// Player
const player = createPlayer({ THREE, scene, camera, dom: renderer.domElement });

// Pointer lock UX
const overlay = document.getElementById("overlay");
function setOverlayVisible(v){ overlay.style.display = v ? "flex" : "none"; }

overlay.addEventListener("click", async () => {
  try { await renderer.domElement.requestPointerLock(); } catch {}
});

document.addEventListener("pointerlockchange", () => {
  const locked = document.pointerLockElement === renderer.domElement;
  setOverlayVisible(!locked);
  player.setPointerLocked(locked);
});

// Resize
addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
}, { passive: true });

// Animation loop
const clock = new THREE.Clock();
function tick(){
  requestAnimationFrame(tick);
  const dt = Math.min(0.033, clock.getDelta());
  player.update(dt);
  renderer.render(scene, camera);
}
tick();
