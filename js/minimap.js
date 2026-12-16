/* =========================================================
   미니맵 (오른쪽 위). 가 본 곳만 밝혀지는 지도
   - 내 위치·방향(흰 화살표), 발견한 준비물(노랑)·쪽지(하늘색), 잠긴 문(빨강)·열린 문(초록), 출구
   - 순한맛에서는 가까운 괴물도 빨간 점으로 보여 줌(config.js의 difficulties.mapMonsters)
   - M 키 또는 지도를 누르면 크게 보기
   ========================================================= */
(function () {
  const M = { big: false };
  const FLOOR = {
    corridor: '#6f776c', wood: '#a8916a', science: '#7fa3a8', music: '#9c86ad', office: '#9a9a84',
    library: '#89a57d', gym: '#b89a5e', nurse: '#c19595', entrance: '#7f93ad'
  };
  let world, level, cfg, canvas, ctx, seen, doorAt, dpr = 1, drawT = 0;

  M.init = function (w, lv, c) {
    world = w; level = lv; cfg = c;
    canvas = document.getElementById('minimap'); ctx = canvas.getContext('2d');
    seen = new Uint8Array(w.W * w.H);
    doorAt = new Map(); w.doors.forEach(d => doorAt.set(w.idx(d.x, d.y), d));
    resize();
    const box = document.getElementById('minimap-box');
    box.addEventListener('click', () => M.toggle());
    box.addEventListener('touchstart', e => { e.preventDefault(); M.toggle(); }, { passive: false });
  };
  function resize() {
    const cs = M.big ? cfg.minimap.bigCell : cfg.minimap.cell;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.style.width = world.W * cs + 'px'; canvas.style.height = world.H * cs + 'px';
    canvas.width = Math.round(world.W * cs * dpr); canvas.height = Math.round(world.H * cs * dpr);
    drawT = 0;
  }
  M.toggle = function (force) {
    M.big = force === undefined ? !M.big : force;
    document.getElementById('minimap-box').classList.toggle('big', M.big);
    resize();
  };
  M.reset = function () { if (seen) seen.fill(0); lastCell = -1; drawT = 0; };

  const isWall = c => c === '#' || c === 'E';
  function revealCell(x, y) { if (x >= 0 && y >= 0 && x < world.W && y < world.H) seen[world.idx(x, y)] = 1; }
  function revealAround(x, y) { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) revealCell(x + dx, y + dy); }

  // 플레이어 주변을 벽을 넘지 않게(BFS) 밝힘 + 방에 들어가면 방 전체
  let lastCell = -1;
  M.reveal = function (px, pz) {
    const [cx, cy] = world.toCell(px, pz), start = world.idx(cx, cy);
    if (start === lastCell) return; lastCell = start;
    const R = cfg.minimap.revealRadius, q = [[cx, cy]], vis = new Set([start]);
    while (q.length) {
      const [x, y] = q.shift();
      revealAround(x, y);
      const d = doorAt.get(world.idx(x, y));
      if (d && !d.open && !(x === cx && y === cy)) continue; // 잠긴 문 너머는 안 보임
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => {
        const nx = x + dx, ny = y + dy;
        if (Math.hypot(nx - cx, ny - cy) > R || nx < 0 || ny < 0 || nx >= world.W || ny >= world.H) return;
        const i = world.idx(nx, ny);
        if (vis.has(i) || isWall(world.ch(nx, ny))) return;
        vis.add(i); q.push([nx, ny]);
      });
    }
    const ri = world.cellRoom[start];
    if (cfg.minimap.revealRooms && ri >= 0) world.rooms[ri].cells.forEach(([x, y]) => revealAround(x, y));
    drawT = 0;
  };

  M.draw = function (G, dt, itemObjs, hintObjs, monsters) {
    drawT -= dt; if (drawT > 0) return; drawT = M.big ? 0.05 : 0.1;
    const cs = (M.big ? cfg.minimap.bigCell : cfg.minimap.cell) * dpr, W = world.W, H = world.H;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = 'rgba(8,10,9,0.72)'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    // 칸
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = world.idx(x, y); if (!seen[i]) continue;
      const c = world.ch(x, y);
      if (c === 'E') ctx.fillStyle = '#45e6c7';
      else if (isWall(c)) ctx.fillStyle = '#20241f';
      else if (doorAt.has(i)) ctx.fillStyle = doorAt.get(i).locked ? '#ff554c' : doorAt.get(i).open ? '#6fcf7f' : '#c8a2ff';
      else if (c === 'n') ctx.fillStyle = '#e8e8e8';
      else ctx.fillStyle = FLOOR[world.kind[i]] || FLOOR.corridor;
      ctx.fillRect(x * cs, y * cs, cs + 0.5, cs + 0.5);
    }
    const toPx = (wx, wz) => [wx / world.CS * cs, wz / world.CS * cs];
    const seenAt = (wx, wz) => { const [x, y] = world.toCell(wx, wz); return seen[world.idx(x, y)]; };
    const dot = (wx, wz, r, fill, stroke) => {
      const [px, py] = toPx(wx, wz);
      ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill();
      if (stroke) { ctx.lineWidth = Math.max(1, cs * 0.18); ctx.strokeStyle = stroke; ctx.stroke(); }
    };
    // 방 이름(크게 볼 때)
    if (M.big) {
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `700 ${Math.round(cs * 0.95)}px sans-serif`;
      world.rooms.forEach(r => {
        const [x, y] = r.cells[0]; if (!seen[world.idx(x, y)]) return;
        const mx = (r.x0 + r.x1 + 1) / 2 * cs, my = (r.y0 + r.y1 + 1) / 2 * cs;
        ctx.lineWidth = cs * 0.3; ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.strokeText(r.name, mx, my);
        ctx.fillStyle = '#fff8dc'; ctx.fillText(r.name, mx, my);
      });
    }
    if (world.exit && M.big && seenAt(world.exit.x,world.exit.z)) {
      const [x,y] = toPx(world.exit.x,world.exit.z);
      ctx.fillStyle = '#45e6c7'; ctx.strokeText('출구',x,y-cs); ctx.fillText('출구',x,y-cs);
    }
    const pulse = 0.75 + Math.sin(G.clock * 6) * 0.25;
    itemObjs.forEach(o => { if (!o.taken && seenAt(o.x, o.z)) dot(o.x, o.z, cs * 0.55 * pulse, '#ffd54a', '#5a4500'); });
    hintObjs.forEach(o => { if (!o.taken && seenAt(o.x, o.z)) dot(o.x, o.z, cs * 0.45 * pulse, '#8fe3ff', '#0b4a5c'); });
    // 괴물(순한맛 등)
    const D = cfg.difficulties[G.difficulty] || {};
    if (D.mapMonsters) monsters.forEach(m => {
      if (Math.hypot(m.pos.x - G.player.x, m.pos.z - G.player.z) > cfg.minimap.monsterRange) return;
      dot(m.pos.x, m.pos.z, cs * (m.state === 'chase' ? 0.75 : 0.55) * pulse, m.state === 'chase' ? '#ff3b30' : '#ff8a80', '#300');
    });
    // 나
    const P = G.player, [px, py] = toPx(P.x, P.z), ang = Math.atan2(-Math.cos(P.yaw), -Math.sin(P.yaw)), s = cs * 1.15;
    ctx.save(); ctx.translate(px, py); ctx.rotate(ang);
    ctx.beginPath(); ctx.moveTo(s, 0); ctx.lineTo(-s * 0.7, s * 0.65); ctx.lineTo(-s * 0.35, 0); ctx.lineTo(-s * 0.7, -s * 0.65); ctx.closePath();
    ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.lineWidth = Math.max(1, cs * 0.2); ctx.strokeStyle = '#000'; ctx.stroke();
    ctx.restore();
  };

  window.MINIMAP = M;
})();
