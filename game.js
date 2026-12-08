const canvas = document.querySelector("#game-canvas");
const context = canvas.getContext("2d");
const batteryFill = document.querySelector("#battery-fill");
const batteryLabel = document.querySelector("#battery-label");
const batteryBank = document.querySelector(".battery-bank");
const powerBalance = document.querySelector("#power-balance");
const storageNote = document.querySelector("#storage-note");
const systemButtons = document.querySelectorAll(".system-card");

const WORLD = { width: 960, height: 440 };
const game = {
  lastFrame: 0,
  elapsed: 0,
  battery: 68,
  systems: {
    solar: { active: true, power: 18 },
    wind: { active: true, power: 12 },
    water: { active: true, power: -5 },
    grow: { active: true, power: -8 },
    shield: { active: true, power: -7 },
  },
};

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

function netPower() {
  return Object.values(game.systems).reduce(
    (total, system) => total + (system.active ? system.power : 0), 0
  );
}

function update(deltaTime) {
  game.elapsed += deltaTime;
  game.battery = Math.max(0, Math.min(100, game.battery + netPower() * deltaTime / 3600));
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

function drawWindTurbine() {
  const active = game.systems.wind.active;
  const color = active ? "#75d9cf" : "#536a70";
  drawGlow(125, 137, 55, active ? "rgba(47, 183, 190, .34)" : "rgba(50, 75, 81, .12)", active ? .7 : .35);

  context.strokeStyle = "#49666b";
  context.lineWidth = 4;
  context.beginPath();
  context.moveTo(125, 151);
  context.lineTo(125, 329);
  context.stroke();

  context.save();
  context.translate(125, 139);
  context.rotate(game.elapsed * (active ? .45 : .08));
  context.fillStyle = color;
  for (let blade = 0; blade < 3; blade += 1) {
    context.rotate(Math.PI * 2 / 3);
    context.beginPath();
    context.moveTo(0, -5);
    context.quadraticCurveTo(8, -31, 4, -56);
    context.quadraticCurveTo(-3, -34, -3, -5);
    context.closePath();
    context.fill();
  }
  context.beginPath();
  context.arc(0, 0, 6, 0, Math.PI * 2);
  context.fill();
  context.restore();
}

function drawSolarArray() {
  const active = game.systems.solar.active;
  drawGlow(197, 321, 78, active ? "rgba(41, 175, 193, .25)" : "rgba(45, 70, 77, .08)", active ? .8 : .3);
  context.fillStyle = "#142a31";
  context.beginPath();
  context.moveTo(106, 291);
  context.lineTo(253, 291);
  context.lineTo(272, 326);
  context.lineTo(123, 326);
  context.closePath();
  context.fill();
  context.fillStyle = active ? "#246a79" : "#253c43";
  context.beginPath();
  context.moveTo(114, 295);
  context.lineTo(249, 295);
  context.lineTo(264, 321);
  context.lineTo(128, 321);
  context.closePath();
  context.fill();
  context.strokeStyle = active ? "rgba(122, 224, 220, .75)" : "#41575d";
  context.lineWidth = 1;
  context.beginPath();
  context.moveTo(157, 295); context.lineTo(168, 321);
  context.moveTo(202, 295); context.lineTo(211, 321);
  context.moveTo(119, 308); context.lineTo(257, 308);
  context.stroke();
  context.strokeStyle = "#65777a";
  context.lineWidth = 3;
  context.beginPath();
  context.moveTo(172, 326); context.lineTo(168, 342);
  context.moveTo(223, 326); context.lineTo(229, 342);
  context.stroke();
}

function drawWaterRecycler() {
  const active = game.systems.water.active;
  drawGlow(741, 292, 54, active ? "rgba(66, 177, 194, .24)" : "rgba(45, 70, 77, .08)", active ? .7 : .3);
  context.strokeStyle = active ? "#4eb4c2" : "#465b60";
  context.lineWidth = 4;
  context.beginPath();
  context.moveTo(681, 320);
  context.lineTo(705, 320);
  context.lineTo(705, 281);
  context.lineTo(727, 281);
  context.moveTo(764, 281);
  context.lineTo(787, 281);
  context.lineTo(787, 319);
  context.lineTo(812, 319);
  context.stroke();
  context.fillStyle = "#142e36";
  context.beginPath();
  context.roundRect(725, 264, 41, 41, 5);
  context.fill();
  context.strokeStyle = active ? "#5ac5c7" : "#465b60";
  context.lineWidth = 2;
  context.stroke();
  context.fillStyle = active ? "#54c9ce" : "#53676b";
  context.beginPath();
  context.arc(745, 284, 9, game.elapsed, game.elapsed + Math.PI * 1.6);
  context.stroke();
  context.fillStyle = "#74bfc0";
  context.fillRect(738, 317, 14, 17);
}

function drawGrowRack() {
  const active = game.systems.grow.active;
  drawGlow(785, 229, 58, active ? "rgba(122, 208, 126, .18)" : "rgba(45, 70, 77, .06)", active ? .65 : .25);
  context.fillStyle = "#172f35";
  context.fillRect(690, 183, 102, 117);
  context.strokeStyle = "#345158";
  context.lineWidth = 2;
  context.strokeRect(690, 183, 102, 117);
  context.strokeStyle = "#52676a";
  context.lineWidth = 3;
  context.beginPath();
  context.moveTo(695, 220); context.lineTo(787, 220);
  context.moveTo(695, 261); context.lineTo(787, 261);
  context.stroke();

  const plantColor = active ? "#82d58e" : "#536d62";
  [[711, 213], [737, 213], [764, 213], [711, 254], [737, 254], [764, 254]].forEach(([x, y], index) => {
    context.strokeStyle = plantColor;
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(x, y);
    context.lineTo(x, y - 11);
    context.moveTo(x, y - 7);
    context.quadraticCurveTo(x - 9, y - 15, x - 8, y - 7);
    context.moveTo(x, y - 9);
    context.quadraticCurveTo(x + 9, y - 17, x + 8, y - 8);
    context.stroke();
    context.fillStyle = index % 2 ? "#37705b" : "#315c50";
    context.fillRect(x - 9, y, 18, 4);
  });
  if (active) {
    context.fillStyle = "rgba(172, 237, 135, .65)";
    context.fillRect(700, 222, 82, 2);
    context.fillRect(700, 263, 82, 2);
  }
}

function drawShield() {
  const active = game.systems.shield.active;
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

function render() {
  context.clearRect(0, 0, WORLD.width, WORLD.height);
  drawBackground();
  drawShield();
  drawShelter();
  drawWindTurbine();
  drawSolarArray();
  drawGrowRack();
  drawWaterRecycler();
  drawPowerCore();
  drawBatteryBank(377, game.battery);
  drawBatteryBank(519, game.battery);
  drawDecorations();
}

function updateHud() {
  const battery = Math.round(game.battery * 10) / 10;
  const balance = netPower();
  const sign = balance > 0 ? "+" : balance < 0 ? "−" : "";

  batteryFill.style.width = `${game.battery}%`;
  batteryFill.classList.toggle("is-low", game.battery < 20);
  batteryLabel.textContent = battery.toFixed(1);
  batteryBank.setAttribute("aria-valuenow", battery.toFixed(1));
  powerBalance.innerHTML = `${sign}${Math.abs(balance)} <small>kW</small>`;
  powerBalance.classList.toggle("is-negative", balance < 0);

  if (balance > 0) {
    storageNote.textContent = "SURPLUS POWER CHARGING RESERVE";
  } else if (balance < 0) {
    storageNote.textContent = "BATTERY SUPPORTING SHELTER LOAD";
  } else {
    storageNote.textContent = "GRID BALANCED · RESERVE HOLDING";
  }

  systemButtons.forEach((button) => {
    const active = game.systems[button.dataset.system].active;
    button.classList.toggle("is-on", active);
    button.setAttribute("aria-pressed", String(active));
    button.querySelector(".system-state").textContent = active ? "ON" : "OFF";
  });
}

function gameLoop(timestamp) {
  const deltaTime = Math.min((timestamp - game.lastFrame) / 1000 || 0, 0.05);
  game.lastFrame = timestamp;
  update(deltaTime);
  render();
  updateHud();
  window.requestAnimationFrame(gameLoop);
}

function init() {
  window.addEventListener("resize", resizeCanvas);
  systemButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const system = game.systems[button.dataset.system];
      system.active = !system.active;
      updateHud();
    });
  });

  resizeCanvas();
  updateHud();
  window.requestAnimationFrame(gameLoop);
}

init();
