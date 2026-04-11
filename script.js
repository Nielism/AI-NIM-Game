const cursor = document.getElementById('custom-cursor');
document.addEventListener('mousemove', e => {
  cursor.style.left = e.clientX + 'px';
  cursor.style.top  = e.clientY + 'px';
});
document.addEventListener('mouseover', e => {
  if (e.target.closest('.btn, .dish')) cursor.classList.add('hover');
  else cursor.classList.remove('hover');
});

function toggleTheme() {    //user theme
  document.body.classList.toggle('light-mode');
}

(function initParticles() {
  const canvas = document.getElementById('bg-canvas');
  const ctx    = canvas.getContext('2d');
  let W, H, particles = [];

  function resize() {
    W = canvas.width  = window.innerWidth;
    H = canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener('resize', resize);

  const GOLD  = 'rgba(245,200,66,';
  const TEAL  = 'rgba(0,229,200,';
  const CORAL = 'rgba(255,107,74,';
  const COLORS = [GOLD, TEAL, CORAL];

  function makeParticle() {
    const c = COLORS[Math.floor(Math.random() * COLORS.length)];
    return {
      x:    Math.random() * W,
      y:    Math.random() * H,
      r:    Math.random() * 1.4 + 0.3,
      dx:   (Math.random() - 0.5) * 0.35,
      dy:   (Math.random() - 0.5) * 0.35,
      a:    Math.random() * 0.55 + 0.08,
      da:   (Math.random() - 0.5) * 0.004,
      color: c,
    };
  }

  for (let i = 0; i < 160; i++) particles.push(makeParticle());

  function drawParticles() {
    ctx.clearRect(0, 0, W, H);
    for (const p of particles) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = p.color + p.a + ')';
      ctx.fill();

      p.x += p.dx; p.y += p.dy; p.a += p.da;
      if (p.x < 0 || p.x > W) p.dx *= -1;
      if (p.y < 0 || p.y > H) p.dy *= -1;
      if (p.a <= 0.04 || p.a >= 0.65) p.da *= -1;
    }

    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const dx = particles[i].x - particles[j].x;
        const dy = particles[i].y - particles[j].y;
        const d  = Math.sqrt(dx * dx + dy * dy);
        if (d < 90) {
          ctx.beginPath();
          ctx.moveTo(particles[i].x, particles[i].y);
          ctx.lineTo(particles[j].x, particles[j].y);
          ctx.strokeStyle = GOLD + (0.04 * (1 - d / 90)) + ')';
          ctx.lineWidth = 0.6;
          ctx.stroke();
        }
      }
    }

    requestAnimationFrame(drawParticles);
  }
  drawParticles();
})();

//state awal mulai nim game
const heapSizes    = [1, 3, 5, 7];
let currentMode    = 'minimax';
let starter        = 'player';
let isPlayerTurn   = true;
let currentHeapIdx = null;
let selectedThisTurn   = [];
let currentHeapIcons   = [];

let sessionStats = {
  totalNodes:   0,
  totalPruned:  0,
  totalAlpha:   0,
  totalBeta:    0,
  totalTime:    0,
  totalMoves:   0,
  lastStats:    null,
};

const modeAssets = {
  minimax:   {
    icons:  ['🍪', '🥨', '🧁', '🍦'],
    labels: ['Cookie', 'Pretzel', 'Cupcake', 'Ice Cream']
  },
  alphabeta: {
    icons:  ['🍣', '🥩', '🦞', '🍱'],
    labels: ['Sushi', 'Steak', 'Lobster', 'Bento']
  }
};

const popup      = document.getElementById('popup-container');
const orderHistory = document.getElementById('order-history');

function showPopup(msg, icon = '⚠️') {
  document.getElementById('popup-message').innerText = msg;
  document.getElementById('popup-icon').innerText = icon;
  popup.classList.add('popup-show');
  setTimeout(() => popup.classList.remove('popup-show'), 2200);
}

function setMode(mode) {
  currentMode = mode;
  document.querySelectorAll('#btn-minimax, #btn-alphabeta').forEach(b => b.classList.remove('active'));
  document.getElementById('btn-' + mode).classList.add('active');
}

function setStarter(who) {
  starter = who;
  document.querySelectorAll('#btn-player, #btn-ai').forEach(b => b.classList.remove('active'));
  document.getElementById('btn-' + who).classList.add('active');
}

function startGame() {
  document.getElementById('start-screen').style.display = 'none';
  document.getElementById('game-layout').style.display  = 'grid';

  const assets = modeAssets[currentMode] || modeAssets.minimax;
  currentHeapIcons = assets.icons;
  for (let i = 0; i < 4; i++) {
    document.getElementById('label-' + i).innerText = assets.labels[i];
  }

  document.getElementById('live-mode').innerText = currentMode === 'alphabeta' ? 'Alpha-Beta' : 'Minimax';

  initBoard();

  if (starter === 'ai') {
    isPlayerTurn = false;
    aiTurn();
  } else {
    document.getElementById('turn-indicator').innerText = '🍽️  Giliranmu — Ambil maks 3 porsi';
  }
}

function initBoard() {
  for (let i = 0; i < 4; i++) {
    const grid = document.getElementById('heap-' + i);
    grid.innerHTML = '';
    for (let j = 0; j < heapSizes[i]; j++) {
      const dish = document.createElement('div');
      dish.className = 'dish';
      dish.innerText = currentHeapIcons[i];
      dish.onclick   = () => handleSelect(dish, i);
      grid.appendChild(dish);
    }
  }
}

function handleSelect(el, hIndex) {
  if (!isPlayerTurn) return;

  if (currentHeapIdx !== null && currentHeapIdx !== hIndex) {
    showPopup('Pilih dari menu yang sama ya!', '🚫');
    return;
  }

  if (el.classList.contains('selected')) {
    el.classList.remove('selected');
    selectedThisTurn = selectedThisTurn.filter(x => x !== el);
    if (selectedThisTurn.length === 0) currentHeapIdx = null;
  } else {
    if (selectedThisTurn.length >= 3) {
      showPopup('Maksimal ambil 3 porsi!', '🍽️');
      return;
    }
    el.classList.add('selected');
    selectedThisTurn.push(el);
    currentHeapIdx = hIndex;
  }
}

async function endTurn() {
  if (!isPlayerTurn) return;
  if (selectedThisTurn.length === 0) {
    showPopup('Pesan minimal 1 menu dulu!', '🧑‍🍳');
    return;
  }

  selectedThisTurn.forEach(el => el.classList.add('hidden'));
  addLog('Kamu', selectedThisTurn.length, false);
  sessionStats.totalMoves++;

  if (checkGameOver()) { showEnd(true); return; }

  selectedThisTurn = []; currentHeapIdx = null;
  isPlayerTurn = false;
  aiTurn();
}

async function aiTurn() {
  document.getElementById('turn-indicator').innerText = '⚡ Chef sedang menganalisis…';
  document.getElementById('ai-desc').innerText       = 'Status: Memproses game tree…';
  document.getElementById('think-overlay').classList.add('active');

  const heaps = [0,1,2,3].map(i =>
    document.querySelectorAll('#heap-' + i + ' .dish:not(.hidden)').length
  );

  try {
    const res  = await fetch('http://localhost:5000/get-move', {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ heaps, mode: currentMode })
    });
    const data = await res.json();
    const move = data.move;
    const s    = data.stats;

    sessionStats.totalNodes  += s.nodes;
    sessionStats.totalPruned += s.total_pruned;
    sessionStats.totalAlpha  += s.pruned_alpha;
    sessionStats.totalBeta   += s.pruned_beta;
    sessionStats.totalTime   += parseFloat(s.time);
    sessionStats.totalMoves++;
    sessionStats.lastStats    = s;

    document.getElementById('live-nodes').innerText  = s.nodes.toLocaleString();
    document.getElementById('live-pruned').innerText = s.total_pruned.toLocaleString();
    document.getElementById('live-time').innerText   = s.time + 's';

    document.getElementById('think-overlay').classList.remove('active');

    const aiDishes = document.querySelectorAll('#heap-' + move.index + ' .dish:not(.hidden)');
    for (let i = 0; i < move.count; i++) aiDishes[i].classList.add('hidden');

    addLog('Chef AI', move.count, true);

    if (checkGameOver()) { showEnd(false); return; }

    isPlayerTurn = true;
    document.getElementById('turn-indicator').innerText = '🍽️  Giliranmu — Ambil maks 3 porsi';
    document.getElementById('ai-desc').innerText        = 'Status: Menunggu giliran…';

  } catch (err) {
    document.getElementById('think-overlay').classList.remove('active');
    showPopup('Gagal terhubung ke Server Python! (localhost:5000)', '❌');
    console.error(err);
    isPlayerTurn = true;
    document.getElementById('turn-indicator').innerText = '🍽️  Giliranmu — Ambil maks 3 porsi';
  }
}

function checkGameOver() {
  return document.querySelectorAll('.dish:not(.hidden)').length === 0;
}

function showEnd(playerWon) {
  const endScreen = document.getElementById('end-screen');
  endScreen.style.display = 'flex';

  const resultEl = document.getElementById('result-text');
  const subEl    = document.getElementById('result-sub');

  if (playerWon) {
    resultEl.innerHTML   = '🏆 KAMU MENANG!';
    resultEl.className   = 'end-title win';
    subEl.innerText      = '— Chef kalah hari ini. Selamat! —';
    spawnFood();
  } else {
    resultEl.innerHTML   = '😢 CHEF MENANG!';
    resultEl.className   = 'end-title lose';
    subEl.innerText      = '— Coba lagi, kuasai strateginya —';
  }

  const s = sessionStats;
  animateCount('stat-nodes',  s.totalNodes);
  animateCount('stat-pruned', s.totalPruned);
  animateCount('stat-alpha',  s.totalAlpha);
  animateCount('stat-beta',   s.totalBeta);
  animateCount('stat-moves',  s.totalMoves);

  document.getElementById('stat-time').innerText = s.totalTime.toFixed(4) + 's';

  const total = s.totalNodes + s.totalPruned;
  const pct   = total > 0 ? Math.round((s.totalPruned / total) * 100) : 0;
  document.getElementById('stat-efficiency').innerText = pct + '%';
  setTimeout(() => {
    document.getElementById('efficiency-bar').style.width = pct + '%';
  }, 400);
}

function animateCount(id, target) {
  const el  = document.getElementById(id);
  const dur = 1000;
  const fps = 60;
  const steps = dur / (1000 / fps);
  let current = 0;
  const inc = target / steps;
  const interval = setInterval(() => {
    current += inc;
    if (current >= target) { current = target; clearInterval(interval); }
    el.innerText = Math.round(current).toLocaleString();
  }, 1000 / fps);
}

function spawnFood() {
  for (let i = 0; i < 50; i++) {
    setTimeout(() => {
      const f = document.createElement('div');
      f.className  = 'falling-food';
      f.innerText  = currentHeapIcons[Math.floor(Math.random() * 4)];
      f.style.left = Math.random() * 100 + 'vw';
      f.style.animationDuration = (2 + Math.random() * 2) + 's';
      document.body.appendChild(f);
      setTimeout(() => f.remove(), 5000);
    }, i * 80);
  }
}

function addLog(who, count, isAI) {
  const item = document.createElement('div');
  item.className = 'history-item' + (isAI ? ' ai-move' : '');
  item.innerHTML = `<strong>${who}</strong> — ambil <strong>${count}</strong> porsi`;
  orderHistory.prepend(item);
}

function restartGame() { location.reload(); }