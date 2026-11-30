// State for BlockRoyale settings
const gameState = {
  selectedWorld: 'Royale Island #1',
  cpuSpeed: 50,
  cpuAccuracy: 45,
  cpuCount: 15,
  playerName: 'BlockPlayer18',
  queuePlayers: 1
};

// Switch between menu screens
function openScreen(screenId) {
  document.querySelectorAll('.screen').forEach(screen => {
    screen.classList.remove('active');
  });
  document.getElementById(screenId).classList.add('active');
}

// Highlight selected singleplayer world
function selectWorld(element, worldName) {
  document.querySelectorAll('.world-item').forEach(item => item.classList.remove('selected'));
  element.classList.add('selected');
  gameState.selectedWorld = worldName;
}

// Update CPU difficulty sliders
function updateCPU() {
  gameState.cpuSpeed = document.getElementById('cpu-speed').value;
  gameState.cpuAccuracy = document.getElementById('cpu-acc').value;
  gameState.cpuCount = document.getElementById('cpu-count').value;

  document.getElementById('cpu-speed-val').textContent = gameState.cpuSpeed;
  document.getElementById('cpu-acc-val').textContent = gameState.cpuAccuracy;
  document.getElementById('cpu-count-val').textContent = gameState.cpuCount;
}

// Simulate Local World 4-Player Queue
function joinLocalQueue() {
  if (gameState.queuePlayers < 4) {
    gameState.queuePlayers++;
    document.getElementById('queue-status').textContent =
      `Players in Queue: ${gameState.queuePlayers} / 4`;
  }
  if (gameState.queuePlayers === 4) {
    alert('4/4 Players Ready! Match starting... (3D Arena unlocks in Milestone 3)');
  }
}

// Save Player Profile
function saveProfile() {
  const nameInput = document.getElementById('player-name').value.trim();
  if (nameInput) {
    gameState.playerName = nameInput;
  }
  openScreen('screen-main');
}
