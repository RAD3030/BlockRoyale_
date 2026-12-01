// --- 1. Live 3D Voxel Panorama Background ---
const canvas = document.getElementById('bg-panorama');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false });
renderer.setSize(window.innerWidth, window.innerHeight);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x6ba6ff);
scene.fog = new THREE.Fog(0x6ba6ff, 15, 65);

const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(0, 12, 0);

// Lighting
const sun = new THREE.DirectionalLight(0xffffff, 1.1);
sun.position.set(20, 40, 20);
scene.add(sun);
scene.add(new THREE.AmbientLight(0x8899aa, 0.8));

// Build Voxel Floating Islands around the Camera
const grassMat = new THREE.MeshLambertMaterial({ color: 0x4caf50 });
const dirtMat = new THREE.MeshLambertMaterial({ color: 0x6d4c41 });
const stoneMat = new THREE.MeshLambertMaterial({ color: 0x808080 });
const blockGeo = new THREE.BoxGeometry(2, 2, 2);

for (let i = 0; i < 140; i++) {
  const angle = Math.random() * Math.PI * 2;
  const dist = 12 + Math.random() * 36;
  const x = Math.cos(angle) * dist;
  const z = Math.sin(angle) * dist;
  const y = Math.floor(Math.random() * 6) * 2 - 4;
  const mat = y > 2 ? grassMat : (y > -2 ? dirtMat : stoneMat);
  const block = new THREE.Mesh(blockGeo, mat);
  block.position.set(x, y, z);
  scene.add(block);
}

// Slowly spin the panorama camera like classic 1.8
function animatePanorama() {
  requestAnimationFrame(animatePanorama);
  camera.rotation.y += 0.0018;
  renderer.render(scene, camera);
}
animatePanorama();

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  if (arenaCamera && arenaRenderer) {
    arenaCamera.aspect = window.innerWidth / window.innerHeight;
    arenaCamera.updateProjectionMatrix();
    arenaRenderer.setSize(window.innerWidth, window.innerHeight);
  }
});

// --- 2. Menu & Settings Logic ---
const gameState = {
  selectedWorld: 'Royale Island #1',
  buildDensity: 'High',
  lootRate: 100,
  stormSpeed: 1.0,
  maxPlayers: 20,
  cpuSpeed: 50,
  cpuAccuracy: 45,
  cpuCount: 15,
  playerName: 'BlockPlayer18',
  queuePlayers: 1
};

function openScreen(screenId) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById(screenId).classList.add('active');
}

function selectWorld(element, worldName) {
  document.querySelectorAll('.world-item').forEach(item => item.classList.remove('selected'));
  element.classList.add('selected');
  gameState.selectedWorld = worldName;
}

function updateCustomize() {
  gameState.buildDensity = document.getElementById('cust-build').value;
  gameState.lootRate = document.getElementById('cust-loot').value;
  gameState.stormSpeed = document.getElementById('cust-storm').value;
  gameState.maxPlayers = document.getElementById('cust-players').value;

  document.getElementById('cust-build-val').textContent = gameState.buildDensity;
  document.getElementById('cust-loot-val').textContent = gameState.lootRate;
  document.getElementById('cust-storm-val').textContent = gameState.stormSpeed;
  document.getElementById('cust-players-val').textContent = gameState.maxPlayers;
}

function updateCPU() {
  gameState.cpuSpeed = document.getElementById('cpu-speed').value;
  gameState.cpuAccuracy = document.getElementById('cpu-acc').value;
  gameState.cpuCount = document.getElementById('cpu-count').value;

  document.getElementById('cpu-speed-val').textContent = gameState.cpuSpeed;
  document.getElementById('cpu-acc-val').textContent = gameState.cpuAccuracy;
  document.getElementById('cpu-count-val').textContent = gameState.cpuCount;
}

function joinLocalQueue() {
  if (gameState.queuePlayers < 4) {
    gameState.queuePlayers++;
    document.getElementById('queue-status').textContent =
      `Queue: ${gameState.queuePlayers} / 4 Players • Open`;
  }
  if (gameState.queuePlayers === 4) {
    startMatch();
  }
}

function saveProfile() {
  const nameInput = document.getElementById('player-name').value.trim();
  if (nameInput) gameState.playerName = nameInput;
  openScreen('screen-main');
}

// --- 3. Procedural 16x16 Pixel Texture Generator (1.8 Voxel Look) ---
function makePixelTexture(baseColors, repeatX = 1, repeatY = 1) {
  const texCanvas = document.createElement('canvas');
  texCanvas.width = 16;
  texCanvas.height = 16;
  const ctx = texCanvas.getContext('2d');

  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      ctx.fillStyle = baseColors[Math.floor(Math.random() * baseColors.length)];
      ctx.fillRect(x, y, 1, 1);
    }
  }

  const tex = new THREE.CanvasTexture(texCanvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  return tex;
}

// --- 4. Milestone 3 & 4: 3D Arena, Loot Chests, Guns, Consumables & AI Bots ---
let matchActive = false;
let arenaScene, arenaCamera, arenaRenderer;
let stormMesh, gunViewModel, stormRadius = 115;
const ISLAND_RADIUS = 100;
const buildings = [];
const chests = [];
const bots = [];
const bullets = [];
const keysPressed = {};

const WEAPON_STATS = {
  'Pistol':        { type: 'gun', damage: 18, cooldown: 0.35, spread: 0.02, pellets: 1, color: 0xbdbdbd },
  'SMG':           { type: 'gun', damage: 13, cooldown: 0.12, spread: 0.05, pellets: 1, color: 0xffca28 },
  'Assault Rifle': { type: 'gun', damage: 24, cooldown: 0.22, spread: 0.025, pellets: 1, color: 0x66bb6a },
  'Shotgun':       { type: 'gun', damage: 16, cooldown: 0.85, spread: 0.11, pellets: 6, color: 0xef5350 },
  'Sniper':        { type: 'gun', damage: 85, cooldown: 1.30, spread: 0.002, pellets: 1, color: 0xab47bc },
  'Shield Potion': { type: 'heal', shield: 50, health: 0, color: 0x00e5ff },
  'Chug Jug':      { type: 'heal', shield: 100, health: 100, color: 0x2979ff }
};

const player = {
  x: 0, y: 65, z: 0,
  vx: 0, vy: 0, vz: 0,
  yaw: 0, pitch: -0.25,
  height: 2.2,
  speed: 14,
  onGround: false,
  skyDropping: true,
  health: 100,
  shield: 50,
  inventory: ['Pistol', null, null, null, null],
  activeSlot: 0,
  fireCooldown: 0
};

window.addEventListener('keydown', (e) => {
  keysPressed[e.code] = true;
  if (!matchActive) return;

  if (e.code >= 'Digit1' && e.code <= 'Digit5') {
    selectSlot(parseInt(e.code.replace('Digit', ''), 10) - 1);
  }
  if (e.code === 'KeyE') {
    tryOpenNearbyChest();
  }
});

window.addEventListener('keyup', (e) => { keysPressed[e.code] = false; });

window.addEventListener('wheel', (e) => {
  if (!matchActive) return;
  const dir = e.deltaY > 0 ? 1 : -1;
  selectSlot((player.activeSlot + dir + 5) % 5);
});

window.addEventListener('mousedown', (e) => {
  if (matchActive && e.button === 0 && document.pointerLockElement === document.getElementById('game-canvas')) {
    useActiveItem();
  }
});

function startMatch() {
  openScreen('screen-game');
  matchActive = true;

  player.x = (Math.random() - 0.5) * 30;
  player.y = 68;
  player.z = (Math.random() - 0.5) * 30;
  player.vx = 0; player.vy = 0; player.vz = 0;
  player.yaw = 0; player.pitch = -0.35;
  player.skyDropping = true;
  player.onGround = false;
  player.health = 100;
  player.shield = 50;
  player.inventory = ['Pistol', null, null, null, null];
  player.activeSlot = 0;
  player.fireCooldown = 0;
  stormRadius = 115;

  document.getElementById('hud-mode-label').textContent = 'Sky-Dropping! Click Screen & Steer (WASD)';
  updateHUDBars();
  updateHotbarUI();
  initArena();
}

function exitMatch() {
  matchActive = false;
  if (document.pointerLockElement) document.exitPointerLock();
  openScreen('screen-main');
}

function initArena() {
  const canvas = document.getElementById('game-canvas');
  arenaScene = new THREE.Scene();
  arenaScene.background = new THREE.Color(0x6ba6ff);
  arenaScene.fog = new THREE.Fog(0x6ba6ff, 40, 175);

  arenaCamera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 250);
  arenaRenderer = new THREE.WebGLRenderer({ canvas, antialias: false });
  arenaRenderer.setSize(window.innerWidth, window.innerHeight);

  // First-Person Viewmodel Weapon
  arenaScene.add(arenaCamera);
  gunViewModel = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.22, 0.65),
    new THREE.MeshLambertMaterial({ color: 0xbdbdbd })
  );
  gunViewModel.position.set(0.35, -0.32, -0.55);
  arenaCamera.add(gunViewModel);

  // Lighting
  const sun = new THREE.DirectionalLight(0xffffff, 1.15);
  sun.position.set(50, 90, 40);
  arenaScene.add(sun);
  arenaScene.add(new THREE.AmbientLight(0x8899aa, 0.75));

  // Textured Water & 16x16 Pixel Grass Island
  const waterTex = makePixelTexture(['#1565c0', '#1976d2', '#0d47a1', '#1e88e5'], 120, 120);
  const water = new THREE.Mesh(
    new THREE.PlaneGeometry(500, 500),
    new THREE.MeshLambertMaterial({ map: waterTex })
  );
  water.rotation.x = -Math.PI / 2;
  water.position.y = -1;
  arenaScene.add(water);

  const grassTex = makePixelTexture(['#4caf50', '#43a047', '#388e3c', '#55b959'], 100, 100);
  const island = new THREE.Mesh(
    new THREE.BoxGeometry(ISLAND_RADIUS * 2, 2, ISLAND_RADIUS * 2),
    new THREE.MeshLambertMaterial({ map: grassTex })
  );
  island.position.y = -1;
  arenaScene.add(island);

  // Build Enterable Voxel Structures with Pixel Textures & Loot Chests
  buildings.length = 0;
  chests.length = 0;
  const densityMap = { Low: 8, Medium: 16, High: 26 };
  const buildingCount = densityMap[gameState.buildDensity] || 16;
  const lootChance = parseInt(gameState.lootRate, 10) / 100;

  const woodTex = makePixelTexture(['#8d6e63', '#795548', '#6d4c41', '#9c786c'], 4, 3);
  const stoneTex = makePixelTexture(['#9e9e9e', '#757575', '#bdbdbd', '#616161'], 4, 3);
  const brickTex = makePixelTexture(['#b71c1c', '#9a1717', '#c62828', '#8e1515'], 4, 3);

  const wallMats = [
new THREE.MeshLambertMaterial({ map: woodTex }),
new THREE.MeshLambertMaterial({ map: stoneTex }),
new THREE.MeshLambertMaterial({ map: brickTex })
];
const chestMat = new THREE.MeshLambertMaterial({ color: 0xffb300, emissive: 0x553300 });
for (let i = 0; i < buildingCount; i++) {
const bw = 9;
const bd = 9;
const bh = 6;
const bx = (Math.random() - 0.5) * (ISLAND_RADIUS * 1.55);
const bz = (Math.random() - 0.5) * (ISLAND_RADIUS * 1.55);
const mat = wallMats[i % wallMats.length];
const group = new THREE.Group();
group.position.set(bx, 0, bz);
const backWall = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 0.6), mat);
backWall.position.set(0, bh / 2, -bd / 2);
const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.6, bh, bd), mat);
leftWall.position.set(-bw / 2, bh / 2, 0);
const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.6, bh, bd), mat);
rightWall.position.set(bw / 2, bh / 2, 0);
const frontLeft = new THREE.Mesh(new THREE.BoxGeometry(3, bh, 0.6), mat);
frontLeft.position.set(-3, bh / 2, bd / 2);
const frontRight = new THREE.Mesh(new THREE.BoxGeometry(3, bh, 0.6), mat);
frontRight.position.set(3, bh / 2, bd / 2);
const roof = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.4, 0.6, bd + 0.4), mat);
roof.position.set(0, bh, 0);
group.add(backWall, leftWall, rightWall, frontLeft, frontRight, roof);
arenaScene.add(group);
buildings.push({ x: bx, z: bz, w: bw, d: bd, h: bh });
if (Math.random() <= Math.min(1, lootChance)) {
const chestMesh = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.0, 1.0), chestMat);
chestMesh.position.set(bx, 0.5, bz - 2.2);
arenaScene.add(chestMesh);
chests.push({ x: bx, y: 0.5, z: bz - 2.2, opened: false, mesh: chestMesh });
}
}
// Spawn Blocky 1.8 Oak Trees around the Island
const trunkMat = new THREE.MeshLambertMaterial({ map: makePixelTexture(['#5d4037', '#4e342e', '#6d4c41'], 1, 3) });
const leafMat = new THREE.MeshLambertMaterial({ map: makePixelTexture(['#2e7d32', '#1b5e20', '#388e3c'], 2, 2) });
for (let t = 0; t < 35; t++) {
const tx = (Math.random() - 0.5) * (ISLAND_RADIUS * 1.8);
const tz = (Math.random() - 0.5) * (ISLAND_RADIUS * 1.8);
const tree = new THREE.Group();
const trunk = new THREE.Mesh(new THREE.BoxGeometry(1.2, 5, 1.2), trunkMat);
trunk.position.y = 2.5;
const leaves = new THREE.Mesh(new THREE.BoxGeometry(4.5, 3.5, 4.5), leafMat);
leaves.position.y = 6;
tree.add(trunk, leaves);
tree.position.set(tx, 0, tz);
arenaScene.add(tree);
}
spawnCPUBots();
const stormGeo = new THREE.CylinderGeometry(stormRadius, stormRadius, 90, 48, 1, true);
const stormMat = new THREE.MeshBasicMaterial({
color: 0xaa00ff,
transparent: true,
opacity: 0.35,
side: THREE.DoubleSide
});
stormMesh = new THREE.Mesh(stormGeo, stormMat);
stormMesh.position.y = 40;
arenaScene.add(stormMesh);
canvas.onclick = () => {
if (matchActive && document.pointerLockElement !== canvas) {
canvas.requestPointerLock();
}
};
document.onmousemove = (e) => {
if (matchActive && document.pointerLockElement === canvas) {
player.yaw -= e.movementX * 0.0025;
player.pitch = Math.max(-1.4, Math.min(1.4, player.pitch - e.movementY * 0.0025));
}
};
lastFrameTime = performance.now();
requestAnimationFrame(loopArena);
}
function spawnCPUBots() {
bots.length = 0;
bullets.length = 0;
const count = parseInt(gameState.cpuCount, 10) || 10;
const shirtMat = new THREE.MeshLambertMaterial({ color: 0x00acc1 });
const pantsMat = new THREE.MeshLambertMaterial({ color: 0x3949ab });
const skinMat = new THREE.MeshLambertMaterial({ color: 0xffcc80 });
for (let i = 0; i < count; i++) {
const botGroup = new THREE.Group();
// Full 1.8 Blocky Player Model (Legs, Torso, Arms, Head)
const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.9, 0.45), pantsMat);
leftLeg.position.set(-0.24, 0.45, 0);
const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.9, 0.45), pantsMat);
rightLeg.position.set(0.24, 0.45, 0);
const torso = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.0, 0.48), shirtMat);
torso.position.y = 1.4;
const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.95, 0.4), skinMat);
leftArm.position.set(-0.68, 1.4, 0);
const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.95, 0.4), skinMat);
rightArm.position.set(0.68, 1.4, 0);
const head = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.85, 0.85), skinMat);
head.position.y = 2.35;
botGroup.add(leftLeg, rightLeg, torso, leftArm, rightArm, head);
const bx = (Math.random() - 0.5) * (ISLAND_RADIUS * 1.5);
const bz = (Math.random() - 0.5) * (ISLAND_RADIUS * 1.5);
botGroup.position.set(bx, 0, bz);
arenaScene.add(botGroup);
bots.push({
x: bx, y: 0, z: bz,
health: 100,
alive: true,
dirAngle: Math.random() * Math.PI * 2,
aiTimer: Math.random() * 2,
shootTimer: 1 + Math.random() * 2,
mesh: botGroup
});
}
updateAliveCounter();
}
function selectSlot(idx) {
player.activeSlot = idx;
updateHotbarUI();
updateGunViewModel();
}
function updateGunViewModel() {
if (!gunViewModel) return;
const item = player.inventory[player.activeSlot];
if (!item) {
gunViewModel.visible = false;
return;
}
gunViewModel.visible = true;
const spec = WEAPON_STATS[item];
if (spec) {
gunViewModel.material.color.setHex(spec.color);
if (spec.type === 'heal') {
gunViewModel.scale.set(1.2, 1.2, 0.45);
} else if (item === 'Sniper') {
gunViewModel.scale.set(0.9, 0.9, 1.6);
} else {
gunViewModel.scale.set(1, 1, 1);
}
}
}
function updateHotbarUI() {
const slots = document.querySelectorAll('.hotbar-slot');
slots.forEach((el, idx) => {
const item = player.inventory[idx];
el.textContent = ${idx + 1}: ${item || 'Empty'};
el.classList.toggle('active', idx === player.activeSlot);
el.classList.toggle('consumable', item === 'Chug Jug' || item === 'Shield Potion');
});
}
function tryOpenNearbyChest() {
for (const chest of chests) {
if (!chest.opened && Math.hypot(player.x - chest.x, player.z - chest.z) < 4.0) {
chest.opened = true;
chest.mesh.material = new THREE.MeshLambertMaterial({ color: 0x5d4037 });
chest.mesh.scale.y = 0.6;
const lootPool = ['Assault Rifle', 'Shotgun', 'Sniper', 'SMG', 'Chug Jug', 'Shield Potion'];
const drop = lootPool[Math.floor(Math.random() * lootPool.length)];
givePlayerItem(drop);
document.getElementById('hud-mode-label').textContent = Looted: ${drop}!;
break;
}
}
}
function givePlayerItem(itemName) {
const emptyIdx = player.inventory.indexOf(null);
if (emptyIdx !== -1) {
player.inventory[emptyIdx] = itemName;
selectSlot(emptyIdx);
} else {
player.inventory[player.activeSlot] = itemName;
updateHotbarUI();
updateGunViewModel();
}
}
function useActiveItem() {
if (player.fireCooldown > 0) return;
const itemName = player.inventory[player.activeSlot];
if (!itemName) return;
const spec = WEAPON_STATS[itemName];
if (!spec) return;
if (spec.type === 'heal') {
player.shield = Math.min(100, player.shield + spec.shield);
player.health = Math.min(100, player.health + spec.health);
player.inventory[player.activeSlot] = null;
updateHUDBars();
updateHotbarUI();
updateGunViewModel();
document.getElementById('hud-mode-label').textContent = Used ${itemName}!;
return;
}
player.fireCooldown = spec.cooldown;
if (gunViewModel) gunViewModel.position.z = -0.42; // Recoil kick
const dir = new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(player.pitch, player.yaw, 0, 'YXZ'));
for (let p = 0; p < spec.pellets; p++) {
const spreadDir = dir.clone();
spreadDir.x += (Math.random() - 0.5) * spec.spread;
spreadDir.y += (Math.random() - 0.5) * spec.spread;
spreadDir.z += (Math.random() - 0.5) * spec.spread;
spreadDir.normalize();
spawnBullet(
player.x + spreadDir.x * 1.2,
player.y + player.height - 0.2 + spreadDir.y * 1.2,
player.z + spreadDir.z * 1.2,
spreadDir,
spec.damage,
'player',
spec.color
);
}
}
function spawnBullet(x, y, z, dir, damage, owner, colorHex) {
const bMesh = new THREE.Mesh(
new THREE.BoxGeometry(0.22, 0.22, 0.22),
new THREE.MeshBasicMaterial({ color: colorHex })
);
bMesh.position.set(x, y, z);
arenaScene.add(bMesh);
bullets.push({ x, y, z, vx: dir.x * 95, vy: dir.y * 95, vz: dir.z * 95, damage, owner, life: 1.4, mesh: bMesh });
}
let lastFrameTime = 0;
let stormDamageTick = 0;
function loopArena(now) {
if (!matchActive) return;
requestAnimationFrame(loopArena);
const dt = Math.min(0.05, (now - lastFrameTime) / 1000);
lastFrameTime = now;
if (player.fireCooldown > 0) player.fireCooldown -= dt;
if (gunViewModel && gunViewModel.position.z < -0.55) {
gunViewModel.position.z = Math.min(-0.55, gunViewModel.position.z + dt * 1.5);
} else if (gunViewModel && gunViewModel.position.z > -0.55) {
gunViewModel.position.z = Math.max(-0.55, gunViewModel.position.z - dt * 1.5);
}
updatePlayerPhysics(dt);
updateChestPrompt();
updateCPUBots(dt);
updateBullets(dt);
updateStorm(dt);
renderMinimap();
arenaCamera.position.set(player.x, player.y + player.height, player.z);
arenaCamera.rotation.order = 'YXZ';
arenaCamera.rotation.y = player.yaw;
arenaCamera.rotation.x = player.pitch;
arenaRenderer.render(arenaScene, arenaCamera);
}
function updateChestPrompt() {
const promptEl = document.getElementById('interact-prompt');
const nearChest = chests.some(c => !c.opened && Math.hypot(player.x - c.x, player.z - c.z) < 4.0);
promptEl.style.display = nearChest ? 'block' : 'none';
}
function updatePlayerPhysics(dt) {
const forwardX = -Math.sin(player.yaw);
const forwardZ = -Math.cos(player.yaw);
const rightX = Math.cos(player.yaw);
const rightZ = -Math.sin(player.yaw);
let moveX = 0, moveZ = 0;
if (keysPressed['KeyW']) { moveX += forwardX; moveZ += forwardZ; }
if (keysPressed['KeyS']) { moveX -= forwardX; moveZ -= forwardZ; }
if (keysPressed['KeyA']) { moveX -= rightX; moveZ -= rightZ; }
if (keysPressed['KeyD']) { moveX += rightX; moveZ += rightZ; }
const len = Math.hypot(moveX, moveZ);
if (len > 0) { moveX /= len; moveZ /= len; }
const speedMult = player.skyDropping ? 1.8 : (keysPressed['ShiftLeft'] ? 1.55 : 1.0);
player.x += moveX * player.speed * speedMult * dt;
player.z += moveZ * player.speed * speedMult * dt;
player.x = Math.max(-ISLAND_RADIUS + 2, Math.min(ISLAND_RADIUS - 2, player.x));
player.z = Math.max(-ISLAND_RADIUS + 2, Math.min(ISLAND_RADIUS - 2, player.z));
if (player.skyDropping) {
const glideRate = keysPressed['Space'] ? -5.5 : -14.0;
player.y += glideRate * dt;
if (player.y <= 0) {
player.y = 0;
player.skyDropping = false;
player.onGround = true;
document.getElementById('hud-mode-label').textContent = World: ${gameState.selectedWorld};
}
} else {
if (keysPressed['Space'] && player.onGround) {
player.vy = 11.5;
player.onGround = false;
}
player.vy -= 28 * dt;
player.y += player.vy * dt;
if (player.y <= 0) {
player.y = 0;
player.vy = 0;
player.onGround = true;
}
}
}
function updateCPUBots(dt) {
const botSpeed = 4 + (parseInt(gameState.cpuSpeed, 10) / 100) * 10;
const botAccuracy = parseInt(gameState.cpuAccuracy, 10) / 100;
for (const bot of bots) {
if (!bot.alive) continue;
const distCenter = Math.hypot(bot.x, bot.z);
if (distCenter > stormRadius - 8) {
bot.dirAngle = Math.atan2(-bot.z, -bot.x);
} else {
bot.aiTimer -= dt;
if (bot.aiTimer <= 0) {
bot.aiTimer = 1.5 + Math.random() * 2;
bot.dirAngle = Math.random() * Math.PI * 2;
}
}
bot.x += Math.cos(bot.dirAngle) * botSpeed * dt;
bot.z += Math.sin(bot.dirAngle) * botSpeed * dt;
bot.mesh.position.set(bot.x, 0, bot.z);
bot.mesh.rotation.y = -bot.dirAngle + Math.PI / 2;
if (distCenter > stormRadius) {
bot.health -= 8 * dt;
if (bot.health <= 0) eliminateBot(bot);
}
const dx = player.x - bot.x;
const dz = player.z - bot.z;
const distToPlayer = Math.hypot(dx, dz);
if (distToPlayer < 45 && !player.skyDropping) {
bot.shootTimer -= dt;
if (bot.shootTimer <= 0) {
bot.shootTimer = Math.max(0.5, 2.2 - botAccuracy * 1.4);
const aimDir = new THREE.Vector3(dx, (player.y + 1.2) - 1.5, dz).normalize();
const inaccuracy = (1 - botAccuracy) * 0.28;
aimDir.x += (Math.random() - 0.5) * inaccuracy;
aimDir.y += (Math.random() - 0.5) * inaccuracy;
aimDir.z += (Math.random() - 0.5) * inaccuracy;
aimDir.normalize();
spawnBullet(bot.x, 1.6, bot.z, aimDir, 10, 'bot', 0xff5252);
}
}
}
}
function updateBullets(dt) {
for (let i = bullets.length - 1; i >= 0; i--) {
const b = bullets[i];
b.x += b.vx * dt;
b.y += b.vy * dt;
b.z += b.vz * dt;
b.life -= dt;
b.mesh.position.set(b.x, b.y, b.z);
let hit = false;
if (b.owner === 'player') {
for (const bot of bots) {
if (bot.alive && Math.hypot(b.x - bot.x, b.z - bot.z) < 1.1 && b.y >= 0 && b.y <= 3.0) {
bot.health -= b.damage;
hit = true;
if (bot.health <= 0) eliminateBot(bot);
break;
}
}
} else if (b.owner === 'bot') {
if (Math.hypot(b.x - player.x, b.z - player.z) < 1.0 && Math.abs(b.y - (player.y + 1.2)) < 1.4) {
applyDamage(b.damage);
hit = true;
}
}
if (hit || b.life <= 0 || b.y < 0) {
arenaScene.remove(b.mesh);
bullets.splice(i, 1);
}
}
}
function eliminateBot(bot) {
bot.alive = false;
arenaScene.remove(bot.mesh);
const remaining = updateAliveCounter();
if (remaining === 1) {
alert(VICTORY ROYALE! ${gameState.playerName} is the last one standing!);
exitMatch();
}
}
function updateAliveCounter() {
const aliveBots = bots.filter(b => b.alive).length;
const totalAlive = aliveBots + 1;
document.getElementById('hud-alive').textContent = Alive: ${totalAlive};
return totalAlive;
}
function updateStorm(dt) {
const shrinkRate = 1.4 * parseFloat(gameState.stormSpeed);
if (stormRadius > 10) {
stormRadius -= shrinkRate * dt;
const scale = stormRadius / 115;
stormMesh.scale.set(scale, 1, scale);
}
const distFromCenter = Math.hypot(player.x, player.z);
const inStorm = distFromCenter > stormRadius;
const timerEl = document.getElementById('storm-timer');
if (inStorm) {
timerEl.textContent = 'IN STORM! Taking Damage!';
timerEl.style.color = '#ff1744';
stormDamageTick += dt;
if (stormDamageTick >= 0.6) {
stormDamageTick = 0;
applyDamage(4);
}
} else {
timerEl.textContent = Storm Radius: ${Math.round(stormRadius)}m;
timerEl.style.color = '#e040fb';
}
}
function applyDamage(amount) {
if (player.shield > 0) {
const absorbed = Math.min(player.shield, amount);
player.shield -= absorbed;
amount -= absorbed;
}
player.health = Math.max(0, player.health - amount);
updateHUDBars();
if (player.health <= 0) {
alert('Eliminated! Returning to Lobby.');
exitMatch();
}
}
function updateHUDBars() {
document.getElementById('shield-fill').style.width = player.shield + '%';
document.getElementById('shield-text').textContent = Math.round(player.shield);
document.getElementById('health-fill').style.width = player.health + '%';
document.getElementById('health-text').textContent = Math.round(player.health);
}
function renderMinimap() {
const mapCanvas = document.getElementById('minimap');
const ctx = mapCanvas.getContext('2d');
const size = mapCanvas.width;
const half = size / 2;
const scale = half / ISLAND_RADIUS;
ctx.fillStyle = '#388e3c';
ctx.fillRect(0, 0, size, size);
ctx.fillStyle = '#bdbdbd';
for (const b of buildings) {
const bx = half + (b.x - b.w / 2) * scale;
const bz = half + (b.z - b.d / 2) * scale;
ctx.fillRect(bx, bz, Math.max(2, b.w * scale), Math.max(2, b.d * scale));
}
ctx.fillStyle = '#ffb300';
for (const c of chests) {
if (!c.opened) ctx.fillRect(half + c.x * scale - 1.5, half + c.z * scale - 1.5, 3, 3);
}
ctx.strokeStyle = '#e040fb';
ctx.lineWidth = 2;
ctx.beginPath();
ctx.arc(half, half, stormRadius * scale, 0, Math.PI * 2);
ctx.stroke();
const px = half + player.x * scale;
const pz = half + player.z * scale;
ctx.save();
ctx.translate(px, pz);
ctx.rotate(-player.yaw);
ctx.fillStyle = '#ffff00';
ctx.beginPath();
ctx.moveTo(0, -6);
ctx.lineTo(4, 5);
ctx.lineTo(-4, 5);
ctx.closePath();
ctx.fill();
ctx.restore();
}
