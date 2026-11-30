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
    alert('4/4 Players Ready! Match starting... (3D Arena unlocks in Milestone 3)');
  }
}

function saveProfile() {
  const nameInput = document.getElementById('player-name').value.trim();
  if (nameInput) gameState.playerName = nameInput;
  openScreen('screen-main');
}
