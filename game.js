const canvas = document.querySelector("#game-canvas");
const context = canvas.getContext("2d");
const dayLabel = document.querySelector("#day-label");
const energyFill = document.querySelector("#energy-fill");
const energyLabel = document.querySelector("#energy-label");

const WORLD = { width: 960, height: 600 };
const keys = new Set();
const game = {
  lastFrame: 0,
  elapsed: 0,
  day: 1,
  energy: 82,
  player: { x: 470, y: 390, speed: 190, facing: 1 },
};

const trees = [
  { x: 84, y: 182, size: 1.15 }, { x: 200, y: 112, size: 0.9 },
  { x: 348, y: 154, size: 1.05 }, { x: 594, y: 112, size: 0.92 },
  { x: 788, y: 166, size: 1.12 }, { x: 900, y: 105, size: 0.88 },
  { x: 140, y: 454, size: 0.82 }, { x: 827, y: 453, size: 0.85 },
];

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
  const { player } = game;
  let dx = 0;
  let dy = 0;
  if (keys.has("ArrowLeft") || keys.has("a")) dx -= 1;
  if (keys.has("ArrowRight") || keys.has("d")) dx += 1;
  if (keys.has("ArrowUp") || keys.has("w")) dy -= 1;
  if (keys.has("ArrowDown") || keys.has("s")) dy += 1;

  if (dx || dy) {
    const length = Math.hypot(dx, dy);
    player.x += (dx / length) * player.speed * deltaTime;
    player.y += (dy / length) * player.speed * deltaTime;
    if (dx) player.facing = Math.sign(dx);
  }

  player.x = Math.max(34, Math.min(WORLD.width - 34, player.x));
  player.y = Math.max(250, Math.min(WORLD.height - 44, player.y));
  game.elapsed += deltaTime;
}

function drawBackground() {
  const sky = context.createLinearGradient(0, 0, 0, 300);
  sky.addColorStop(0, "#b8e4df");
  sky.addColorStop(1, "#e1edcf");
  context.fillStyle = sky;
  context.fillRect(0, 0, WORLD.width, WORLD.height);

  context.fillStyle = "#a9cdb0";
  context.beginPath();
  context.moveTo(0, 237);
  context.quadraticCurveTo(250, 182, 475, 230);
  context.quadraticCurveTo(745, 172, 960, 222);
  context.lineTo(960, 345);
  context.lineTo(0, 345);
  context.fill();

  context.fillStyle = "#cfdbad";
  context.beginPath();
  context.moveTo(0, 272);
  context.quadraticCurveTo(280, 228, 490, 276);
  context.quadraticCurveTo(725, 235, 960, 269);
  context.lineTo(960, 600);
  context.lineTo(0, 600);
  context.fill();

  context.fillStyle = "#83b9b0";
  context.beginPath();
  context.moveTo(0, 406);
  context.quadraticCurveTo(130, 382, 258, 411);
  context.lineTo(258, 600);
  context.lineTo(0, 600);
  context.fill();
  context.fillStyle = "rgba(255,255,255,.32)";
  for (let i = 0; i < 5; i += 1) {
    context.fillRect(28 + i * 44, 454 + (i % 2) * 32, 24, 2);
  }
}

function drawTree(x, y, size) {
  context.save();
  context.translate(x, y);
  context.scale(size, size);
  context.fillStyle = "#705c43";
  context.fillRect(-6, 8, 12, 42);
  context.fillStyle = "#527b59";
  context.beginPath();
  context.arc(0, -5, 28, 0, Math.PI * 2);
  context.arc(-17, 7, 20, 0, Math.PI * 2);
  context.arc(17, 9, 19, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = "#719267";
  context.beginPath();
  context.arc(-8, -14, 12, 0, Math.PI * 2);
  context.fill();
  context.restore();
}

function drawCabin() {
  context.fillStyle = "rgba(61, 76, 53, .16)";
  context.beginPath();
  context.ellipse(667, 366, 110, 20, 0, 0, Math.PI * 2);
  context.fill();

  context.fillStyle = "#b87950";
  context.fillRect(580, 266, 166, 100);
  context.fillStyle = "#f0d7a8";
  context.fillRect(594, 283, 138, 83);
  context.fillStyle = "#bf8056";
  context.beginPath();
  context.moveTo(565, 274);
  context.lineTo(663, 205);
  context.lineTo(760, 274);
  context.closePath();
  context.fill();
  context.fillStyle = "#6d6651";
  context.beginPath();
  context.moveTo(591, 269);
  context.lineTo(663, 219);
  context.lineTo(734, 269);
  context.closePath();
  context.fill();

  context.fillStyle = "#776048";
  context.fillRect(645, 310, 35, 56);
  context.fillStyle = "#efd08a";
  context.beginPath();
  context.arc(672, 340, 2, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = "#79aaa3";
  context.fillRect(600, 292, 27, 24);
  context.fillRect(698, 292, 27, 24);
  context.strokeStyle = "#f6e8c5";
  context.lineWidth = 3;
  context.beginPath();
  context.moveTo(613, 292); context.lineTo(613, 316);
  context.moveTo(600, 304); context.lineTo(627, 304);
  context.moveTo(711, 292); context.lineTo(711, 316);
  context.moveTo(698, 304); context.lineTo(725, 304);
  context.stroke();

  context.fillStyle = "#354e53";
  context.fillRect(665, 230, 18, 30);
  context.fillStyle = "#dbe6ca";
  context.fillRect(664, 226, 20, 5);
}

function drawSolarPanels() {
  context.save();
  context.translate(331, 337);
  context.fillStyle = "rgba(61, 76, 53, .15)";
  context.beginPath();
  context.ellipse(0, 42, 75, 12, 0, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = "#547a79";
  context.beginPath();
  context.moveTo(-62, -5); context.lineTo(50, -5);
  context.lineTo(64, 34); context.lineTo(-49, 34);
  context.closePath();
  context.fill();
  context.strokeStyle = "#a6cbc0";
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(-23, -5); context.lineTo(-12, 34);
  context.moveTo(15, -5); context.lineTo(24, 34);
  context.moveTo(-56, 14); context.lineTo(57, 14);
  context.stroke();
  context.strokeStyle = "#806c50";
  context.lineWidth = 4;
  context.beginPath();
  context.moveTo(-5, 34); context.lineTo(-11, 48);
  context.moveTo(33, 34); context.lineTo(39, 48);
  context.stroke();
  context.restore();
}

function drawPlayer() {
  const { player } = game;
  const bob = keys.size ? Math.sin(game.elapsed * 13) * 2 : 0;
  context.save();
  context.translate(player.x, player.y + bob);
  context.scale(player.facing, 1);
  context.fillStyle = "rgba(61, 76, 53, .18)";
  context.beginPath();
  context.ellipse(0, 19, 18, 6, 0, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = "#e9c28d";
  context.beginPath();
  context.arc(0, -13, 10, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = "#526c55";
  context.beginPath();
  context.arc(0, -17, 11, Math.PI, Math.PI * 2);
  context.fill();
  context.fillStyle = "#55796b";
  context.beginPath();
  context.roundRect(-12, -3, 24, 25, 7);
  context.fill();
  context.fillStyle = "#3e5e55";
  context.fillRect(-10, 17, 8, 12);
  context.fillRect(3, 17, 8, 12);
  context.restore();
}

function render() {
  context.clearRect(0, 0, WORLD.width, WORLD.height);
  drawBackground();
  trees.filter((tree) => tree.y < 300).forEach((tree) => drawTree(tree.x, tree.y, tree.size));
  drawCabin();
  drawSolarPanels();
  trees.filter((tree) => tree.y >= 300).forEach((tree) => drawTree(tree.x, tree.y, tree.size));
  drawPlayer();
}

function updateHud() {
  dayLabel.textContent = String(game.day).padStart(2, "0");
  energyFill.style.width = `${game.energy}%`;
  energyLabel.textContent = `${game.energy}%`;
}

function gameLoop(timestamp) {
  const deltaTime = Math.min((timestamp - game.lastFrame) / 1000 || 0, 0.05);
  game.lastFrame = timestamp;
  update(deltaTime);
  render();
  window.requestAnimationFrame(gameLoop);
}

function init() {
  window.addEventListener("resize", resizeCanvas);
  window.addEventListener("keydown", (event) => {
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", " "].includes(key)) {
      event.preventDefault();
    }
    keys.add(key);
  });
  window.addEventListener("keyup", (event) => {
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    keys.delete(key);
  });
  window.addEventListener("blur", () => keys.clear());
  resizeCanvas();
  updateHud();
  window.requestAnimationFrame(gameLoop);
}

init();
