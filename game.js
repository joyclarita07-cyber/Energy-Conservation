const canvas = document.querySelector("#game-canvas");
const context = canvas.getContext("2d");
const batteryFill = document.querySelector("#battery-fill");
const batteryLabel = document.querySelector("#battery-label");
const batteryPercentLabel = document.querySelector("#battery-percent");
const batteryBank = document.querySelector(".battery-bank");
const availableEnergyLabel = document.querySelector("#available-energy");
const activeCountLabel = document.querySelector("#active-count");
const activeDrawLabel = document.querySelector("#active-draw");
const conservationCreditsLabel = document.querySelector("#conservation-credits");
const storageNote = document.querySelector("#storage-note");
const systemButtons = document.querySelectorAll(".system-card");
const interactionHint = document.querySelector("#interaction-hint");
const emergencyWarning = document.querySelector("#emergency-warning");
const emergencyMessage = document.querySelector("#emergency-message");
const survivalTimer = document.querySelector("#survival-timer");

const WORLD = { width: 960, height: 440 };
const MAX_ENERGY = 100;
const CONSERVATION_INTERVAL = 30;
const PLAYER = { halfWidth: 13, topOffset: -34, bottomOffset: 16, speed: 175 };
const keys = new Set();
const obstacles = [
  { x: 283, y: 96, width: 394, height: 52 },
  { x: 300, y: 158, width: 26, height: 157 },
  { x: 634, y: 158, width: 26, height: 157 },
  { x: 326, y: 315, width: 125, height: 28 },
  { x: 509, y: 315, width: 125, height: 28 },
  { x: 458, y: 159, width: 44, height: 150 },
  { x: 119, y: 154, width: 12, height: 176 },
  { x: 106, y: 291, width: 166, height: 37 },
  { x: 690, y: 183, width: 102, height: 117 },
  { x: 725, y: 264, width: 41, height: 41 },
  { x: 46, y: 270, width: 16, height: 64 },
  { x: 898, y: 270, width: 16, height: 64 },
];
const systemStations = [
  { id: "heating", name: "HEATING SYSTEM", x: 188, y: 352 },
  { id: "communications", name: "COMMUNICATION SYSTEM", x: 125, y: 139 },
  { id: "oxygen", name: "OXYGEN GENERATOR", x: 705, y: 282 },
  { id: "lighting", name: "LIGHTING SYSTEM", x: 680, y: 235 },
  { id: "security", name: "SECURITY SYSTEM", x: 906, y: 270 },
];
const game = {
  lastFrame: 0,
  elapsed: 0,
  lastTimerSecond: -1,
  lastHudSecond: -1,
  energy: MAX_ENERGY,
  efficientTime: 0,
  conservationCredits: 0,
  feedback: "SWITCH SYSTEMS OFF TO RESTORE ENERGY",
  player: { x: 480, y: 390, facing: 1, walkTime: 0, moving: false },
  nearbySystem: null,
  systems: {
    oxygen: { name: "OXYGEN GENERATOR", active: true, startupCost: 18, drainPerMinute: .8, essential: true, critical: true },
    lighting: { name: "LIGHTING SYSTEM", active: true, startupCost: 14, drainPerMinute: .6, essential: true, critical: false },
    heating: { name: "HEATING SYSTEM", active: false, startupCost: 26, drainPerMinute: 2, essential: false, critical: false },
    communications: { name: "COMMUNICATION SYSTEM", active: false, startupCost: 18, drainPerMinute: .4, essential: false, critical: false },
    security: { name: "SECURITY SYSTEM", active: false, startupCost: 30, drainPerMinute: 1.2, essential: false, critical: true },
  },
};
game.energy = MAX_ENERGY - Object.values(game.systems).reduce(
  (used, system) => used + (system.active ? system.startupCost : 0), 0
);

const stars = Array.from({ length: 46 }, (_, index) => ({
  x: (index * 197 + 61) % WORLD.width,
  y: (index * 83 + 19) % 205,
  radius: index % 7 === 0 ? 1.5 : 0.8,
  phase: (index % 9) * 0.7,
}));

function resizeCanvas() {
  const pixelRatio = window.devicePixelRatio || 1;
  const bounds = canvas.getBoundingClientRect();
  canvas.width = Math.round(bounds.width * pixelRatio);
  canvas.height = Math.round(bounds.height * pixelRatio);
  context.setTransform(
    canvas.width / WORLD.width, 0, 0, canvas.height / WORLD.height, 0, 0
  );
}

function update(deltaTime) {
  game.elapsed += deltaTime;
  const systems = Object.values(game.systems);
  const activeDrain = systems.reduce(
    (total, system) => total + (system.active ? system.drainPerMinute : 0), 0
  );
  game.energy = Math.max(0, game.energy - activeDrain * deltaTime / 60);

  const efficient = game.energy > 0 && systems.every(
    (system) => system.essential ? system.active : !system.active
  );
  if (efficient) {
    game.efficientTime += deltaTime;
    if (game.efficientTime >= CONSERVATION_INTERVAL) {
      const creditsEarned = Math.floor(game.efficientTime / CONSERVATION_INTERVAL);
      game.efficientTime %= CONSERVATION_INTERVAL;
      game.conservationCredits += creditsEarned;
      game.feedback = `CONSERVATION BONUS · +${creditsEarned} CREDIT${creditsEarned === 1 ? "" : "S"}`;
    }
  } else {
    game.efficientTime = 0;
  }

  const player = game.player;
  let dx = 0;
  let dy = 0;
  if (keys.has("ArrowLeft") || keys.has("a")) dx -= 1;
  if (keys.has("ArrowRight") || keys.has("d")) dx += 1;
  if (keys.has("ArrowUp") || keys.has("w")) dy -= 1;
  if (keys.has("ArrowDown") || keys.has("s")) dy += 1;

  if (dx || dy) {
    const length = Math.hypot(dx, dy);
    dx = (dx / length) * PLAYER.speed * deltaTime;
    dy = (dy / length) * PLAYER.speed * deltaTime;
    if (dx) player.facing = Math.sign(dx);
  }

  player.moving = false;
  if (dx && canMoveTo(player.x + dx, player.y)) {
    player.x += dx;
    player.moving = true;
  }
  if (dy && canMoveTo(player.x, player.y + dy)) {
    player.y += dy;
    player.moving = true;
  }
  if (player.moving) player.walkTime += deltaTime * 10;

  updateNearbySystem();
}

function canMoveTo(x, y) {
  if (
    x - PLAYER.halfWidth < 12 ||
    x + PLAYER.halfWidth > WORLD.width - 12 ||
    y + PLAYER.topOffset < 20 ||
    y + PLAYER.bottomOffset > WORLD.height - 8
  ) {
    return false;
  }

  return !obstacles.some((obstacle) =>
    x + PLAYER.halfWidth > obstacle.x &&
    x - PLAYER.halfWidth < obstacle.x + obstacle.width &&
    y + PLAYER.bottomOffset > obstacle.y &&
    y + PLAYER.topOffset < obstacle.y + obstacle.height
  );
}

function updateNearbySystem() {
  let nearest = null;
  let nearestDistance = Infinity;
  for (const station of systemStations) {
    const distance = Math.hypot(game.player.x - station.x, game.player.y - station.y);
    if (distance < nearestDistance) {
      nearest = station;
      nearestDistance = distance;
    }
  }

  game.nearbySystem = nearestDistance <= 58 ? nearest : null;
  if (game.nearbySystem) {
    const active = game.systems[game.nearbySystem.id].active;
    const prompt = `${active ? "DEACTIVATE" : "ACTIVATE"} ${game.nearbySystem.name}`;
    if (interactionHint.dataset.prompt !== prompt) {
      interactionHint.innerHTML = `<kbd>E</kbd> ${prompt}`;
      interactionHint.dataset.prompt = prompt;
    }
    interactionHint.hidden = false;
  } else {
    interactionHint.hidden = true;
  }

  const nearbyId = game.nearbySystem ? game.nearbySystem.id : null;
  systemButtons.forEach((button) => {
    button.classList.toggle("is-nearby", button.dataset.system === nearbyId);
  });
}

function interactWithNearbySystem() {
  if (!game.nearbySystem) return;
  toggleSystem(game.nearbySystem.id);
}

function toggleSystem(id) {
  const system = game.systems[id];
  if (!system) {
    game.feedback = "SYSTEM UNAVAILABLE · POWER STATE UNCHANGED";
    updateHud();
    return;
  }

  if (system.active) {
    system.active = false;
    game.energy = Math.min(MAX_ENERGY, game.energy + system.startupCost);
    game.feedback = `${system.name} OFFLINE · ${system.startupCost} kWh STARTUP COST RESTORED`;
  } else if (game.energy >= system.startupCost) {
    system.active = true;
    game.energy = Math.max(0, game.energy - system.startupCost);
    game.feedback = `${system.name} ONLINE · ${system.startupCost} kWh STARTUP COST`;
  } else {
    game.feedback = `INSUFFICIENT ENERGY · ${system.name} NEEDS ${system.startupCost} kWh`;
  }

  updateHud();
  updateNearbySystem();
}

function normalizeKey(key) {
  return key.length === 1 ? key.toLowerCase() : key;
}

function drawBackground() {
  const sky = context.createLinearGradient(0, 0, 0, WORLD.height);
  sky.addColorStop(0, "#10262f");
  sky.addColorStop(.58, "#0b1b23");
  sky.addColorStop(1, "#071218");
  context.fillStyle = sky;
  context.fillRect(0, 0, WORLD.width, WORLD.height);

  stars.forEach((star) => {
    const shimmer = .48 + Math.sin(game.elapsed * 1.4 + star.phase) * .22;
    context.globalAlpha = shimmer;
    context.fillStyle = "#b5e6db";
    context.beginPath();
    context.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
    context.fill();
  });
  context.globalAlpha = 1;

  context.fillStyle = "#10242b";
  context.beginPath();
  context.moveTo(0, 265);
  context.lineTo(115, 196);
  context.lineTo(218, 263);
  context.lineTo(350, 181);
  context.lineTo(478, 259);
  context.lineTo(608, 198);
  context.lineTo(766, 265);
  context.lineTo(870, 207);
  context.lineTo(960, 252);
  context.lineTo(960, 390);
  context.lineTo(0, 390);
  context.closePath();
  context.fill();

  context.fillStyle = "#0b1a20";
  context.fillRect(0, 348, WORLD.width, 92);
  context.strokeStyle = "rgba(70, 139, 137, .13)";
  context.lineWidth = 1;
  for (let x = 0; x <= WORLD.width; x += 48) {
    context.beginPath();
    context.moveTo(x, 350);
    context.lineTo(x, WORLD.height);
    context.stroke();
  }
  for (let y = 360; y <= WORLD.height; y += 24) {
    context.beginPath();
    context.moveTo(0, y);
    context.lineTo(WORLD.width, y);
    context.stroke();
  }

  context.fillStyle = "rgba(72, 196, 176, .08)";
  context.fillRect(0, 346, WORLD.width, 2);
}

function drawGlow(x, y, radius, color, strength) {
  const glow = context.createRadialGradient(x, y, 0, x, y, radius);
  glow.addColorStop(0, color);
  glow.addColorStop(1, "rgba(0, 0, 0, 0)");
  context.globalAlpha = strength;
  context.fillStyle = glow;
  context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  context.globalAlpha = 1;
}

function drawShelter() {
  context.save();
  context.shadowColor = "rgba(42, 153, 150, .13)";
  context.shadowBlur = 22;
  context.fillStyle = "#132b33";
  context.beginPath();
  context.moveTo(283, 142);
  context.lineTo(354, 96);
  context.lineTo(606, 96);
  context.lineTo(677, 142);
  context.lineTo(677, 349);
  context.lineTo(283, 349);
  context.closePath();
  context.fill();
  context.restore();

  context.strokeStyle = "#315158";
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(283, 142);
  context.lineTo(354, 96);
  context.lineTo(606, 96);
  context.lineTo(677, 142);
  context.lineTo(677, 349);
  context.lineTo(283, 349);
  context.closePath();
  context.stroke();

  context.fillStyle = "#0d2028";
  context.fillRect(300, 158, 360, 185);
  context.strokeStyle = "#25444a";
  context.lineWidth = 1;
  context.strokeRect(300, 158, 360, 185);

  context.fillStyle = "#1d3c42";
  context.fillRect(326, 177, 115, 112);
  context.fillRect(519, 177, 115, 112);
  context.fillStyle = "#0b1b22";
  context.fillRect(332, 183, 103, 100);
  context.fillRect(525, 183, 103, 100);
  context.strokeStyle = "rgba(111, 213, 201, .34)";
  context.strokeRect(332, 183, 103, 100);
  context.strokeRect(525, 183, 103, 100);

  context.fillStyle = "rgba(73, 185, 176, .12)";
  context.fillRect(337, 188, 94, 90);
  context.fillRect(530, 188, 93, 90);

  context.fillStyle = "#385961";
  context.fillRect(292, 143, 376, 6);
  context.fillStyle = "#64cfc4";
  context.fillRect(311, 145, 24, 2);
  context.fillRect(625, 145, 24, 2);

  context.strokeStyle = "#2b5960";
  context.lineWidth = 3;
  context.beginPath();
  context.moveTo(298, 322); context.lineTo(661, 322);
  context.moveTo(312, 339); context.lineTo(648, 339);
  context.stroke();

  context.fillStyle = "#172f35";
  context.fillRect(296, 349, 369, 9);
  context.fillStyle = "#59bdb2";
  context.fillRect(449, 354, 62, 3);
}

function drawCommunicationsSystem() {
  const active = game.systems.communications.active;
  const color = active ? "#7edbd5" : "#536a70";
  drawGlow(125, 137, 58, active ? "rgba(47, 183, 190, .32)" : "rgba(50, 75, 81, .1)", active ? .75 : .3);

  context.strokeStyle = "#49666b";
  context.lineWidth = 4;
  context.beginPath();
  context.moveTo(125, 151);
  context.lineTo(125, 329);
  context.stroke();

  context.save();
  context.translate(125, 139);
  context.strokeStyle = color;
  context.lineWidth = 3;
  context.beginPath();
  context.arc(0, 0, 17, Math.PI * 1.15, Math.PI * 1.85);
  context.stroke();
  context.beginPath();
  context.arc(0, 0, 10, Math.PI * 1.2, Math.PI * 1.8);
  context.stroke();
  context.fillStyle = "#203d45";
  context.beginPath();
  context.arc(0, 0, 6, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = color;
  context.lineWidth = 2;
  context.stroke();
  context.fillStyle = active ? "#a5fff0" : "#657b80";
  context.beginPath();
  context.arc(0, 0, 2.5, 0, Math.PI * 2);
  context.fill();
  context.restore();
}

function drawHeatingSystem() {
  const active = game.systems.heating.active;
  const heatColor = active ? "#f2a66c" : "#59676b";
  drawGlow(197, 317, 76, active ? "rgba(241, 134, 83, .25)" : "rgba(45, 70, 77, .08)", active ? .85 : .3);
  context.fillStyle = "#142a31";
  context.beginPath();
  context.roundRect(126, 289, 128, 38, 5);
  context.fill();
  context.strokeStyle = active ? "#d48b5e" : "#41575d";
  context.lineWidth = 2;
  context.stroke();
  context.fillStyle = active ? "#734d3e" : "#253c43";
  context.fillRect(135, 296, 108, 24);
  context.strokeStyle = heatColor;
  context.lineWidth = 2;
  for (let x = 143; x <= 235; x += 13) {
    context.beginPath();
    context.moveTo(x, 298);
    context.lineTo(x, 318);
    context.stroke();
  }
  context.fillStyle = active ? "#ffd19a" : "#53676b";
  context.beginPath();
  context.arc(249, 308, 3, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = "#65777a";
  context.lineWidth = 3;
  context.beginPath();
  context.moveTo(155, 327); context.lineTo(151, 342);
  context.moveTo(226, 327); context.lineTo(230, 342);
  context.stroke();
}

function drawOxygenGenerator() {
  const active = game.systems.oxygen.active;
  drawGlow(741, 292, 54, active ? "rgba(66, 201, 208, .26)" : "rgba(45, 70, 77, .08)", active ? .75 : .3);
  context.strokeStyle = active ? "#4eb4c2" : "#465b60";
  context.lineWidth = 4;
  context.beginPath();
  context.moveTo(681, 320);
  context.lineTo(705, 320);
  context.lineTo(705, 299);
  context.lineTo(718, 299);
  context.moveTo(761, 299);
  context.lineTo(787, 299);
  context.lineTo(787, 319);
  context.lineTo(812, 319);
  context.stroke();
  context.fillStyle = "#142e36";
  context.beginPath();
  context.roundRect(718, 266, 44, 50, 8);
  context.fill();
  context.strokeStyle = active ? "#5ac5c7" : "#465b60";
  context.lineWidth = 2;
  context.stroke();
  context.fillStyle = active ? "#72e0d1" : "#53676b";
  context.fillRect(725, 274, 30, 3);
  context.fillStyle = "#bfece3";
  context.font = "700 11px Segoe UI, sans-serif";
  context.textAlign = "center";
  context.fillText("O2", 740, 295);
  context.strokeStyle = active ? "#70d8cb" : "#53676b";
  context.lineWidth = 2;
  context.beginPath();
  context.arc(740, 305, 5, game.elapsed, game.elapsed + Math.PI * 1.6);
  context.stroke();
  if (active) {
    context.fillStyle = "rgba(155, 242, 226, .8)";
    context.beginPath();
    context.arc(728, 258 - (game.elapsed * 8 % 18), 2, 0, Math.PI * 2);
    context.arc(746, 255 - (game.elapsed * 6 % 20), 1.5, 0, Math.PI * 2);
    context.arc(758, 260 - (game.elapsed * 7 % 17), 2, 0, Math.PI * 2);
    context.fill();
  }
}

function drawLightingSystem() {
  const active = game.systems.lighting.active;
  drawGlow(741, 230, 64, active ? "rgba(208, 202, 129, .22)" : "rgba(45, 70, 77, .06)", active ? .7 : .25);
  context.fillStyle = "#172f35";
  context.fillRect(690, 183, 102, 117);
  context.strokeStyle = "#345158";
  context.lineWidth = 2;
  context.strokeRect(690, 183, 102, 117);

  [201, 240, 278].forEach((y) => {
    context.fillStyle = "#253c41";
    context.fillRect(699, y, 84, 8);
    context.fillStyle = active ? "#f1df9b" : "#5c6969";
    context.fillRect(705, y + 2, 72, 3);
    if (active) {
      const beam = context.createLinearGradient(0, y + 9, 0, y + 28);
      beam.addColorStop(0, "rgba(243, 224, 149, .19)");
      beam.addColorStop(1, "rgba(243, 224, 149, 0)");
      context.fillStyle = beam;
      context.fillRect(704, y + 9, 74, 19);
    }
  });
}

function drawSecuritySystem() {
  const active = game.systems.security.active;
  context.save();
  context.strokeStyle = active ? "rgba(86, 201, 220, .34)" : "rgba(77, 104, 111, .14)";
  context.lineWidth = 2;
  context.setLineDash([5, 7]);
  context.beginPath();
  context.ellipse(480, 263, 426, 182, 0, Math.PI, Math.PI * 2);
  context.stroke();
  context.setLineDash([]);
  context.restore();

  [54, 906].forEach((x) => {
    drawGlow(x, 288, 33, active ? "rgba(60, 184, 209, .28)" : "rgba(45, 70, 77, .08)", active ? .75 : .3);
    context.fillStyle = "#203b43";
    context.fillRect(x - 8, 278, 16, 56);
    context.fillStyle = active ? "#61d5df" : "#52686d";
    context.beginPath();
    context.arc(x, 278, 8, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = active ? "rgba(97, 213, 223, .65)" : "#53676b";
    context.fillRect(x - 2, 286, 4, 33);
  });
}

function drawPowerCore() {
  const activeCount = Object.values(game.systems).filter((system) => system.active).length;
  const strength = .35 + activeCount * .13;
  drawGlow(480, 240, 145, `rgba(51, 210, 192, ${Math.min(.3, strength * .28)})`, .9);

  context.fillStyle = "#10252c";
  context.beginPath();
  context.roundRect(453, 159, 54, 173, 13);
  context.fill();
  context.strokeStyle = "#43767a";
  context.lineWidth = 2;
  context.stroke();

  context.fillStyle = "#193941";
  context.beginPath();
  context.roundRect(463, 177, 34, 135, 14);
  context.fill();

  for (let ring = 0; ring < 4; ring += 1) {
    const y = 198 + ring * 31;
    context.strokeStyle = `rgba(104, 230, 207, ${.25 + strength * .27})`;
    context.lineWidth = 2;
    context.beginPath();
    context.ellipse(480, y, 23 + Math.sin(game.elapsed * 1.5 + ring) * 2, 7, 0, 0, Math.PI * 2);
    context.stroke();
  }
  context.fillStyle = "#b6ffe6";
  context.shadowColor = "#54e1c4";
  context.shadowBlur = 18;
  context.beginPath();
  context.arc(480, 241, 11 + Math.sin(game.elapsed * 2) * 1.5, 0, Math.PI * 2);
  context.fill();
  context.shadowBlur = 0;

  context.strokeStyle = "#387179";
  context.lineWidth = 3;
  context.beginPath();
  context.moveTo(480, 159); context.lineTo(480, 142);
  context.moveTo(453, 244); context.lineTo(431, 244);
  context.moveTo(507, 244); context.lineTo(529, 244);
  context.moveTo(480, 332); context.lineTo(480, 349);
  context.stroke();
  context.fillStyle = "#77d9ca";
  context.font = "700 8px Segoe UI, sans-serif";
  context.textAlign = "center";
  context.fillText("CORE", 480, 352);
}

function drawBatteryBank(x, percent) {
  context.fillStyle = "#10252b";
  context.strokeStyle = "#31545a";
  context.lineWidth = 1.5;
  context.beginPath();
  context.roundRect(x, 300, 64, 40, 4);
  context.fill();
  context.stroke();
  context.fillStyle = "#31545a";
  context.fillRect(x + 25, 295, 14, 5);

  const count = 5;
  const cellGap = 3;
  const cellWidth = 9;
  const filled = Math.round(percent / 100 * count);
  for (let index = 0; index < count; index += 1) {
    context.fillStyle = index < filled ? "#55cba8" : "#203940";
    context.fillRect(x + 7 + index * (cellWidth + cellGap), 311, cellWidth, 18);
  }
}

function drawDecorations() {
  const ledPositions = [25, 47, 76, 885, 913, 936];
  ledPositions.forEach((x, index) => {
    context.fillStyle = index % 2 ? "#24666b" : "#397d78";
    context.fillRect(x, 366 + (index % 2) * 4, 8, 2);
  });

  context.strokeStyle = "#28454a";
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(267, 341); context.lineTo(286, 341); context.lineTo(286, 317);
  context.moveTo(674, 337); context.lineTo(685, 337); context.lineTo(685, 324);
  context.stroke();

  context.fillStyle = "#182f32";
  [32, 67, 879, 927].forEach((x, index) => {
    context.fillRect(x, 326 - (index % 2) * 8, 17, 18 + (index % 2) * 8);
    context.strokeStyle = "#2f5c55";
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(x + 3, 326 - (index % 2) * 8);
    context.lineTo(x + 3, 320 - (index % 2) * 8);
    context.moveTo(x + 8, 326 - (index % 2) * 8);
    context.lineTo(x + 8, 316 - (index % 2) * 8);
    context.moveTo(x + 13, 326 - (index % 2) * 8);
    context.lineTo(x + 13, 320 - (index % 2) * 8);
    context.stroke();
  });
}

function drawPlayer() {
  const { player } = game;
  const step = player.moving ? Math.sin(player.walkTime) * 3 : 0;
  context.save();
  context.translate(player.x, player.y);
  context.scale(player.facing, 1);

  context.fillStyle = "rgba(0, 0, 0, .45)";
  context.beginPath();
  context.ellipse(0, 16, 13, 4, 0, 0, Math.PI * 2);
  context.fill();

  context.fillStyle = "#b77e55";
  context.beginPath();
  context.roundRect(-12, -9, 7, 16, 2);
  context.fill();
  context.fillStyle = "#e2a36e";
  context.beginPath();
  context.roundRect(-8, -11 + step, 6, 14, 2);
  context.roundRect(2, -11 - step, 6, 14, 2);
  context.fill();
  context.fillStyle = "#273a43";
  context.fillRect(-9, 1 + step, 7, 13);
  context.fillRect(2, 1 - step, 7, 13);
  context.fillStyle = "#9bd7c4";
  context.fillRect(-10, 12 + step, 9, 3);
  context.fillRect(1, 12 - step, 9, 3);

  context.fillStyle = "#318d88";
  context.beginPath();
  context.roundRect(-10, -20, 20, 18, 5);
  context.fill();
  context.strokeStyle = "#78d8c4";
  context.lineWidth = 1.5;
  context.stroke();
  context.fillStyle = "#18353b";
  context.fillRect(-2, -17, 7, 3);

  context.strokeStyle = "#e5b184";
  context.lineWidth = 3;
  context.lineCap = "round";
  context.beginPath();
  context.moveTo(-8, -15); context.lineTo(-12, -7 - step);
  context.moveTo(8, -15); context.lineTo(12, -7 + step);
  context.stroke();

  context.fillStyle = "#c4e7d8";
  context.beginPath();
  context.arc(0, -26, 8, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = "#294750";
  context.beginPath();
  context.arc(2, -26, 5.5, -Math.PI / 2, Math.PI / 2);
  context.fill();
  context.fillStyle = "#7debd2";
  context.fillRect(4, -28, 2, 4);
  context.restore();
}

function render() {
  context.clearRect(0, 0, WORLD.width, WORLD.height);
  drawBackground();
  drawSecuritySystem();
  drawShelter();
  drawCommunicationsSystem();
  drawHeatingSystem();
  drawLightingSystem();
  drawOxygenGenerator();
  drawPowerCore();
  drawBatteryBank(377, game.energy);
  drawBatteryBank(519, game.energy);
  drawDecorations();
  drawPlayer();
}

function updateHud() {
  const energy = game.energy.toFixed(1);
  const batteryPercent = Math.round(game.energy / MAX_ENERGY * 100);
  const activeSystems = Object.values(game.systems).filter((system) => system.active);
  const activeDrain = activeSystems.reduce((total, system) => total + system.drainPerMinute, 0);

  batteryFill.style.width = `${batteryPercent}%`;
  batteryFill.classList.toggle("is-low", game.energy < 20);
  batteryLabel.textContent = energy;
  batteryPercentLabel.textContent = `${batteryPercent}%`;
  availableEnergyLabel.textContent = energy;
  batteryBank.setAttribute("aria-valuenow", energy);
  if (storageNote.textContent !== game.feedback) storageNote.textContent = game.feedback;
  activeCountLabel.textContent = `${activeSystems.length} / ${systemButtons.length} ACTIVE`;
  activeDrawLabel.textContent = `${activeDrain.toFixed(1)} kWh/MIN`;
  conservationCreditsLabel.textContent = String(game.conservationCredits);

  const warnings = [];
  if (batteryPercent <= 20) warnings.push(`LOW ENERGY · ${batteryPercent}% REMAINING`);
  const offlineCritical = Object.values(game.systems)
    .filter((system) => system.critical && !system.active)
    .map((system) => `${system.name} OFFLINE`);
  warnings.push(...offlineCritical);
  const warningText = warnings.join(" · ");
  if (emergencyMessage.textContent !== warningText) emergencyMessage.textContent = warningText;
  emergencyWarning.hidden = warnings.length === 0;

  systemButtons.forEach((button) => {
    const system = game.systems[button.dataset.system];
    const active = system.active;
    button.classList.toggle("is-on", active);
    button.classList.toggle("is-critical", system.critical);
    button.setAttribute("aria-pressed", String(active));
    button.querySelector(".system-state-label").textContent = active ? "ONLINE" : "OFFLINE";
  });
}

function updateSurvivalTimer() {
  const totalSeconds = Math.floor(game.elapsed);
  if (totalSeconds === game.lastTimerSecond) return;
  game.lastTimerSecond = totalSeconds;
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  survivalTimer.textContent = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function gameLoop(timestamp) {
  const deltaTime = Math.min((timestamp - game.lastFrame) / 1000 || 0, 0.05);
  game.lastFrame = timestamp;
  update(deltaTime);
  updateSurvivalTimer();
  const currentSecond = Math.floor(game.elapsed);
  if (currentSecond !== game.lastHudSecond) {
    game.lastHudSecond = currentSecond;
    updateHud();
  }
  render();
  window.requestAnimationFrame(gameLoop);
}

function init() {
  window.addEventListener("resize", resizeCanvas);
  systemButtons.forEach((button) => {
    button.addEventListener("click", () => {
      toggleSystem(button.dataset.system);
    });
  });

  const movementKeys = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "a", "d", "s", "w"];
  window.addEventListener("keydown", (event) => {
    const key = normalizeKey(event.key);
    if (movementKeys.includes(key)) {
      event.preventDefault();
      keys.add(key);
    } else if (key === "e" && !event.repeat) {
      event.preventDefault();
      interactWithNearbySystem();
    }
  });
  window.addEventListener("keyup", (event) => keys.delete(normalizeKey(event.key)));
  window.addEventListener("blur", () => keys.clear());

  resizeCanvas();
  updateHud();
  updateSurvivalTimer();
  updateNearbySystem();
  window.requestAnimationFrame(gameLoop);
}

init();
