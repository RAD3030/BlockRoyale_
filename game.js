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
// --- 3. Milestone 2: 3D Skin Creator Studio ---
let studioInitialized = false;
let skinScene, skinCamera, skinRenderer, characterGroup;
let activeTool = 'pencil';
let activeColor = '#e53935';
let showGridOverlay = true;
const paintableParts = [];
const gearMeshes = {};
const fireParticles = [];

const PALETTE_COLORS = [
  '#111111', '#ffffff', '#9e9e9e', '#5d4037', '#f5cba7', '#e53935', '#fb8c00', '#fdd835',
  '#43a047', '#00acc1', '#1e88e5', '#3949ab', '#8e24aa', '#d81b60', '#76ff03', '#ff1744'
];

function openSkinStudio() {
  openScreen('screen-skin-studio');
  if (!studioInitialized) {
    initSkinStudio();
    studioInitialized = true;
  }
}

function initSkinStudio() {
  const container = document.getElementById('skin-canvas-container');
  skinScene = new THREE.Scene();
  skinScene.background = new THREE.Color(0x050505);

  skinCamera = new THREE.PerspectiveCamera(45, container.clientWidth / container.clientHeight, 0.1, 100);
  skinCamera.position.set(0, 1.2, 6.5);

  skinRenderer = new THREE.WebGLRenderer({ antialias: false });
  skinRenderer.setSize(container.clientWidth, container.clientHeight);
  container.appendChild(skinRenderer.domElement);

  const dirLight = new THREE.DirectionalLight(0xffffff, 1.1);
  dirLight.position.set(5, 10, 7);
  skinScene.add(dirLight);
  skinScene.add(new THREE.AmbientLight(0xffffff, 0.65));

  characterGroup = new THREE.Group();
  skinScene.add(characterGroup);

  // Build 8x8 Pixel-Grid Blocky Character
  createVoxelPart('head', 1.2, 1.2, 1.2, 0, 1.9, 0, '#f5cba7');
  createVoxelPart('torso', 1.2, 1.8, 0.6, 0, 0.4, 0, '#1e88e5');
  createVoxelPart('armL', 0.55, 1.8, 0.55, -0.92, 0.4, 0, '#f5cba7');
  createVoxelPart('armR', 0.55, 1.8, 0.55, 0.92, 0.4, 0, '#f5cba7');
  createVoxelPart('legL', 0.58, 1.7, 0.58, -0.31, -1.35, 0, '#3949ab');
  createVoxelPart('legR', 0.58, 1.7, 0.58, 0.31, -1.35, 0, '#3949ab');

  // Build 7 Toggleable & Paintable 3D Gear / Effects
  gearMeshes.hood = createVoxelPart('hood', 1.36, 1.36, 1.36, 0, 1.92, -0.04, '#212121', false);
  gearMeshes.robe = createVoxelPart('robe', 1.34, 2.3, 0.74, 0, 0.15, 0, '#4a148c', false);
  gearMeshes.hat = createVoxelPart('hat', 1.6, 0.35, 1.6, 0, 2.6, 0, '#6d4c41', false);
  gearMeshes.cape = createVoxelPart('cape', 1.15, 2.1, 0.12, 0, 0.25, -0.4, '#b71c1c', false);
  gearMeshes.sunglasses = createVoxelPart('sunglasses', 1.28, 0.32, 0.2, 0, 1.98, 0.58, '#000000', false);
  gearMeshes.visor = createVoxelPart('visor', 1.32, 0.42, 0.3, 0, 1.98, 0.56, '#00e5ff', false);

  // Fire Effect Group
  const fireGroup = new THREE.Group();
  fireGroup.visible = false;
  const fireGeo = new THREE.BoxGeometry(0.24, 0.24, 0.24);
  for (let i = 0; i < 18; i++) {
    const fMat = new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xff6d00 : 0xffd600 });
    const ember = new THREE.Mesh(fireGeo, fMat);
    ember.userData = {
      angle: (i / 18) * Math.PI * 2,
      speed: 0.03 + Math.random() * 0.03,
      yOffset: Math.random() * 3
    };
    fireGroup.add(ember);
    fireParticles.push(ember);
  }
  characterGroup.add(fireGroup);
  gearMeshes.fire = fireGroup;

  buildPaletteUI();
  setupViewportControls(skinRenderer.domElement);
  animateSkinStudio();
}

function createVoxelPart(name, w, h, d, x, y, z, defaultHex, visible = true) {
  const res = 8; // 8x8 interactive pixel grid per face
  const materials = [];
  const canvases = [];

  for (let i = 0; i < 6; i++) {
    const c = document.createElement('canvas');
    c.width = res;
    c.height = res;
    const ctx = c.getContext('2d');
    ctx.fillStyle = defaultHex;
    ctx.fillRect(0, 0, res, res);

    const tex = new THREE.CanvasTexture(c);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;

    materials.push(new THREE.MeshLambertMaterial({ map: tex }));
    canvases.push({ canvas: c, ctx, tex, defaultHex });
  }

  const geo = new THREE.BoxGeometry(w, h, d);
  const mesh = new THREE.Mesh(geo, materials);
  mesh.position.set(x, y, z);
  mesh.visible = visible;
  mesh.userData = { name, canvases, res };

  // Interactive Pixel Grid Wireframe Overlay
  const gridHelper = createFaceGridOverlay(w, h, d, res);
  mesh.add(gridHelper);
  mesh.userData.gridHelper = gridHelper;

  characterGroup.add(mesh);
  paintableParts.push(mesh);
  return mesh;
}

function createFaceGridOverlay(w, h, d, res) {
  const points = [];
  const hw = w / 2 + 0.004, hh = h / 2 + 0.004, hd = d / 2 + 0.004;

  for (let i = 1; i < res; i++) {
    const t = i / res;
    const px = -hw + w * t;
    const py = -hh + h * t;
    const pz = -hd + d * t;

    // Front & Back lines
    points.push(new THREE.Vector3(px, -hh, hd), new THREE.Vector3(px, hh, hd));
    points.push(new THREE.Vector3(-hw, py, hd), new THREE.Vector3(hw, py, hd));
    points.push(new THREE.Vector3(px, -hh, -hd), new THREE.Vector3(px, hh, -hd));
    points.push(new THREE.Vector3(-hw, py, -hd), new THREE.Vector3(hw, py, -hd));

    // Left & Right lines
    points.push(new THREE.Vector3(hw, -hh, pz), new THREE.Vector3(hw, hh, pz));
    points.push(new THREE.Vector3(hw, py, -hd), new THREE.Vector3(hw, py, hd));
    points.push(new THREE.Vector3(-hw, -hh, pz), new THREE.Vector3(-hw, hh, pz));
    points.push(new THREE.Vector3(-hw, py, -hd), new THREE.Vector3(-hw, py, hd));
  }

  const lineGeo = new THREE.BufferGeometry().setFromPoints(points);
  const lineMat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.25 });
  return new THREE.LineSegments(lineGeo, lineMat);
}

function buildPaletteUI() {
  const paletteEl = document.getElementById('color-palette');
  PALETTE_COLORS.forEach((hex, idx) => {
    const swatch = document.createElement('div');
    swatch.className = 'swatch' + (idx === 5 ? ' selected' : '');
    swatch.style.backgroundColor = hex;
    swatch.onclick = () => {
      document.querySelectorAll('.swatch').forEach(s => s.classList.remove('selected'));
      swatch.classList.add('selected');
      activeColor = hex;
    };
    paletteEl.appendChild(swatch);
  });
}

function setTool(tool) {
  activeTool = tool;
  document.querySelectorAll('.tool-btn').forEach(b => b.classList.remove('active'));
  document.getElementById('tool-' + tool).classList.add('active');
}

function toggleGear(gearKey, btn) {
  const target = gearMeshes[gearKey];
  if (!target) return;
  target.visible = !target.visible;
  btn.classList.toggle('active', target.visible);
}

function togglePixelGrid() {
  showGridOverlay = document.getElementById('toggle-grid').checked;
  paintableParts.forEach(part => {
    if (part.userData.gridHelper) {
      part.userData.gridHelper.visible = showGridOverlay;
    }
  });
}

function setupViewportControls(domElement) {
  let isDragging = false;
  let moved = false;
  let prevX = 0, prevY = 0;
  const raycaster = new THREE.Raycaster();
  const mouse = new THREE.Vector2();

  domElement.addEventListener('pointerdown', (e) => {
    isDragging = true;
    moved = false;
    prevX = e.clientX;
    prevY = e.clientY;
  });

  window.addEventListener('pointermove', (e) => {
    if (!isDragging) return;
    const dx = e.clientX - prevX;
    const dy = e.clientY - prevY;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) moved = true;
    characterGroup.rotation.y += dx * 0.012;
    characterGroup.rotation.x = Math.max(-0.8, Math.min(0.8, characterGroup.rotation.x + dy * 0.01));
    prevX = e.clientX;
    prevY = e.clientY;
  });

  window.addEventListener('pointerup', (e) => {
    if (isDragging && !moved && e.target === domElement) {
      paintAtPointer(e, domElement, raycaster, mouse);
    }
    isDragging = false;
  });
}

function paintAtPointer(e, domElement, raycaster, mouse) {
  const rect = domElement.getBoundingClientRect();
  mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

  raycaster.setFromCamera(mouse, skinCamera);
  const visibleParts = paintableParts.filter(p => p.visible);
  const hits = raycaster.intersectObjects(visibleParts);

  if (hits.length > 0) {
    const hit = hits[0];
    const faceIndex = hit.face.materialIndex;
    const partData = hit.object.userData;
    const faceObj = partData.canvases[faceIndex];
    const res = partData.res;

    const px = Math.min(res - 1, Math.floor(hit.uv.x * res));
    const py = Math.min(res - 1, Math.floor((1 - hit.uv.y) * res));

    if (activeTool === 'pencil') {
      faceObj.ctx.fillStyle = activeColor;
      faceObj.ctx.fillRect(px, py, 1, 1);
    } else if (activeTool === 'eraser') {
      faceObj.ctx.fillStyle = faceObj.defaultHex;
      faceObj.ctx.fillRect(px, py, 1, 1);
    } else if (activeTool === 'fill') {
      faceObj.ctx.fillStyle = activeColor;
      faceObj.ctx.fillRect(0, 0, res, res);
    }
    faceObj.tex.needsUpdate = true;
  }
}

function animateSkinStudio() {
  requestAnimationFrame(animateSkinStudio);
  if (!document.getElementById('screen-skin-studio').classList.contains('active')) return;

  // Animate Fire Effect embers if enabled
  if (gearMeshes.fire && gearMeshes.fire.visible) {
    fireParticles.forEach(ember => {
      ember.userData.angle += 0.04;
      ember.userData.yOffset += ember.userData.speed;
      if (ember.userData.yOffset > 4.2) ember.userData.yOffset = 0;
      ember.position.set(
        Math.cos(ember.userData.angle) * 1.15,
        -1.8 + ember.userData.yOffset,
        Math.sin(ember.userData.angle) * 1.15
      );
    });
  }

  skinRenderer.render(skinScene, skinCamera);
}
// --- 4. Milestone 3: 3D Voxel Island, Sky-Drop, HUD & Storm ---
let matchActive = false;
let arenaScene, arenaCamera, arenaRenderer;
let stormMesh, stormRadius = 110;
const ISLAND_RADIUS = 100;
const buildings = [];
const keysPressed = {};

const player = {
  x: 0, y: 65, z: 0,
  vx: 0, vy: 0, vz: 0,
  yaw: 0, pitch: -0.25,
  height: 2.2,
  speed: 14,
  onGround: false,
  skyDropping: true,
  health: 100,
  shield: 50
};

window.addEventListener('keydown', (e) => { keysPressed[e.code] = true; });
window.addEventListener('keyup', (e) => { keysPressed[e.code] = false; });

function startMatch() {
  openScreen('screen-game');
  matchActive = true;

  // Reset Player & Storm State
  player.x = (Math.random() - 0.5) * 30;
  player.y = 68;
  player.z = (Math.random() - 0.5) * 30;
  player.vx = 0; player.vy = 0; player.vz = 0;
  player.yaw = 0; player.pitch = -0.35;
  player.skyDropping = true;
  player.onGround = false;
  player.health = 100;
  player.shield = 50;
  stormRadius = 115;

  document.getElementById('hud-mode-label').textContent = 'Sky-Dropping! Steer with WASD';
  updateHUDBars();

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

  // Lighting
  const sun = new THREE.DirectionalLight(0xffffff, 1.15);
  sun.position.set(50, 90, 40);
  arenaScene.add(sun);
  arenaScene.add(new THREE.AmbientLight(0x8899aa, 0.75));

  // Ocean & Voxel Island Base
  const water = new THREE.Mesh(
    new THREE.PlaneGeometry(500, 500),
    new THREE.MeshLambertMaterial({ color: 0x1565c0 })
  );
  water.rotation.x = -Math.PI / 2;
  water.position.y = -1;
  arenaScene.add(water);

  const island = new THREE.Mesh(
    new THREE.BoxGeometry(ISLAND_RADIUS * 2, 2, ISLAND_RADIUS * 2),
    new THREE.MeshLambertMaterial({ color: 0x4caf50 })
  );
  island.position.y = -1;
  arenaScene.add(island);

  // Procedural Voxel Buildings based on Customize World setting
  buildings.length = 0;
  const densityMap = { Low: 10, Medium: 22, High: 38 };
  const buildingCount = densityMap[gameState.buildDensity] || 22;

  const wallMats = [
    new THREE.MeshLambertMaterial({ color: 0x8d6e63 }), // Wood
    new THREE.MeshLambertMaterial({ color: 0x9e9e9e }), // Stone
    new THREE.MeshLambertMaterial({ color: 0xb71c1c })  // Brick
  ];

  for (let i = 0; i < buildingCount; i++) {
    const bw = 6 + Math.floor(Math.random() * 6);
    const bd = 6 + Math.floor(Math.random() * 6);
    const bh = 6 + Math.floor(Math.random() * 14);
    const bx = (Math.random() - 0.5) * (ISLAND_RADIUS * 1.6);
    const bz = (Math.random() - 0.5) * (ISLAND_RADIUS * 1.6);

    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(bw, bh, bd),
      wallMats[i % wallMats.length]
    );
    mesh.position.set(bx, bh / 2, bz);
    arenaScene.add(mesh);
    buildings.push({ x: bx, z: bz, w: bw, d: bd, h: bh, mesh });
  }

  // Shrinking Purple Storm Wall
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

  // Pointer Lock Mouse Look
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

let lastFrameTime = 0;
let stormDamageTick = 0;

function loopArena(now) {
  if (!matchActive) return;
  requestAnimationFrame(loopArena);

  const dt = Math.min(0.05, (now - lastFrameTime) / 1000);
  lastFrameTime = now;

  updatePlayerPhysics(dt);
  updateStorm(dt);
  renderMinimap();

  arenaCamera.position.set(player.x, player.y + player.height, player.z);
  arenaCamera.rotation.order = 'YXZ';
  arenaCamera.rotation.y = player.yaw;
  arenaCamera.rotation.x = player.pitch;

  arenaRenderer.render(arenaScene, arenaCamera);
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
  if (len > 0) {
    moveX /= len;
    moveZ /= len;
  }

  const speedMult = player.skyDropping ? 1.8 : (keysPressed['ShiftLeft'] ? 1.55 : 1.0);
  player.x += moveX * player.speed * speedMult * dt;
  player.z += moveZ * player.speed * speedMult * dt;

  // Keep player on island bounds
  player.x = Math.max(-ISLAND_RADIUS + 2, Math.min(ISLAND_RADIUS - 2, player.x));
  player.z = Math.max(-ISLAND_RADIUS + 2, Math.min(ISLAND_RADIUS - 2, player.z));

  // Sky-drop vs Ground Gravity
  if (player.skyDropping) {
    const glideRate = keysPressed['Space'] ? -5.5 : -14.0;
    player.y += glideRate * dt;
    if (player.y <= 0) {
      player.y = 0;
      player.skyDropping = false;
      player.onGround = true;
      document.getElementById('hud-mode-label').textContent = `World: ${gameState.selectedWorld}`;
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

  // Simple Building Collision & Rooftop Landing
  for (const b of buildings) {
    const halfW = b.w / 2 + 0.6;
    const halfD = b.d / 2 + 0.6;
    if (Math.abs(player.x - b.x) < halfW && Math.abs(player.z - b.z) < halfD) {
      if (player.y >= b.h - 0.8 && player.vy <= 0) {
        player.y = b.h;
        player.vy = 0;
        player.onGround = true;
        if (player.skyDropping) {
          player.skyDropping = false;
          document.getElementById('hud-mode-label').textContent = `World: ${gameState.selectedWorld}`;
        }
      } else if (player.y < b.h - 0.8) {
        // Push out horizontally
        const overlapX = halfW - Math.abs(player.x - b.x);
        const overlapZ = halfD - Math.abs(player.z - b.z);
        if (overlapX < overlapZ) {
          player.x += player.x > b.x ? overlapX : -overlapX;
        } else {
          player.z += player.z > b.z ? overlapZ : -overlapZ;
        }
      }
    }
  }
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
    timerEl.textContent = `Storm Radius: ${Math.round(stormRadius)}m`;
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
    alert('Eliminated by the Storm! Returning to Lobby.');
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

  // Island background
  ctx.fillStyle = '#388e3c';
  ctx.fillRect(0, 0, size, size);

  // Buildings
  ctx.fillStyle = '#bdbdbd';
  for (const b of buildings) {
    const bx = half + (b.x - b.w / 2) * scale;
    const bz = half + (b.z - b.d / 2) * scale;
    ctx.fillRect(bx, bz, Math.max(2, b.w * scale), Math.max(2, b.d * scale));
  }

  // Storm Safe Circle
  ctx.strokeStyle = '#e040fb';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(half, half, stormRadius * scale, 0, Math.PI * 2);
  ctx.stroke();

  // Player Arrow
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
