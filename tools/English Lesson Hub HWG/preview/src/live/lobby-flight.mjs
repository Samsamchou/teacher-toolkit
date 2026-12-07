// Pure physics for the waiting-room flying game (testable without a canvas).
// Sizes scale with the play area's height so iPad portrait/landscape play the same.
export function createFlight(width, height, best = 0, random = Math.random) {
  const unit = height / 600;
  return {
    width, height, unit, random, best,
    state: 'ready', crashedAt: 0, score: 0, distance: 0,
    x: width * 0.28, y: height * 0.45, vy: 0,
    radius: Math.max(18, 34 * unit),
    gravity: 1500 * unit, lift: -470 * unit, speed: 170 * unit,
    gap: Math.max(150, 230 * unit), gateWidth: 70 * unit, spacing: Math.max(230, 300 * unit),
    gates: [],
  };
}
export function flap(g) {
  if (g.state === 'ready') g.state = 'playing';
  if (g.state === 'playing') g.vy = g.lift;
}
function addGate(g, x) {
  const margin = g.gap / 2 + 30 * g.unit;
  g.gates.push({ x, gapY: margin + g.random() * Math.max(1, g.height - margin * 2), passed: false });
}
export function stepFlight(g, dt, now = (typeof performance !== 'undefined' ? performance.now() : Date.now())) {
  if (g.state === 'ready') { g.y = g.height * 0.45 + Math.sin(now / 300) * 8 * g.unit; return g; }
  if (g.state === 'crashed') { if (g.y < g.height - g.radius) { g.vy += g.gravity * dt; g.y = Math.min(g.height - g.radius, g.y + g.vy * dt); } return g; }
  g.vy += g.gravity * dt; g.y += g.vy * dt;
  const move = g.speed * dt; g.distance += move;
  for (const gate of g.gates) gate.x -= move;
  g.gates = g.gates.filter(gate => gate.x + g.gateWidth > -10);
  const lastX = g.gates.length ? g.gates[g.gates.length - 1].x : -Infinity;
  if (!g.gates.length) addGate(g, g.width + 40 * g.unit);
  else if (g.width - lastX >= g.spacing) addGate(g, lastX + g.spacing);
  // A slightly smaller hit circle feels fair to young players.
  const r = g.radius * 0.78;
  // The ceiling only stops the flight (kinder for young players); the floor ends it.
  if (g.y - r < 0) { g.y = r; g.vy = Math.max(g.vy, 0); }
  let hit = g.y + r > g.height;
  for (const gate of g.gates) {
    if (!gate.passed && gate.x + g.gateWidth < g.x - r) { gate.passed = true; g.score++; g.best = Math.max(g.best, g.score); }
    const overlapsX = g.x + r > gate.x && g.x - r < gate.x + g.gateWidth;
    if (overlapsX && (g.y - r < gate.gapY - g.gap / 2 || g.y + r > gate.gapY + g.gap / 2)) hit = true;
  }
  if (hit) { g.state = 'crashed'; g.crashedAt = now; g.vy = Math.max(g.vy, 0); }
  return g;
}
