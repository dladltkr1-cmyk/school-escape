/* =========================================================
   학교 만들기: 지도 글자 → 벽·바닥·문·가구·전등
   ========================================================= */
(function () {
  const CS = 2;      // 한 칸 크기(m)
  const WH = 3.2;    // 벽 높이(m)
  const FLOOR_KIND = { '.': 'corridor', c: 'wood', s: 'lab', m: 'carpetRed', t: 'office', l: 'carpet', g: 'gym', h: 'nurse', e: 'stone' };

  /* 상자 여러 개를 한 덩어리로 합쳐서 그리기(가벼움) */
  function Merger() { this.pos = []; this.nor = []; this.col = []; this.uv = []; }
  Merger.prototype.add = function (geo, x, y, z, color, rotY) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    const m = new THREE.Matrix4().makeRotationY(rotY || 0); m.setPosition(x, y, z);
    g.applyMatrix4(m);
    const p = g.attributes.position.array, n = g.attributes.normal.array, u = g.attributes.uv.array;
    const c = new THREE.Color(color || '#ffffff');
    for (let i = 0; i < p.length; i++) { this.pos.push(p[i]); this.nor.push(n[i]); }
    for (let i = 0; i < u.length; i++) this.uv.push(u[i]);
    for (let i = 0; i < p.length / 3; i++) this.col.push(c.r, c.g, c.b);
  };
  Merger.prototype.box = function (w, h, d, x, y, z, color, rotY) { this.add(new THREE.BoxGeometry(w, h, d), x, y, z, color, rotY); };
  Merger.prototype.cyl = function (r, h, x, y, z, color, seg) { this.add(new THREE.CylinderGeometry(r, r, h, seg || 8), x, y, z, color); };
  Merger.prototype.build = function (material) {
    if (!this.pos.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.computeBoundingSphere();
    return new THREE.Mesh(g, material);
  };

  // 파란 보관함. 몸통·경첩 뚜껑·자물쇠별로 면을 합쳐 그린다.
  function makeChest(scene, point, angle) {
    const root = new THREE.Group();
    root.position.set(point.x, 0, point.z);
    root.rotation.y = angle;
    scene.add(root);
    const body = new Merger(), cover = new Merger(), clasp = new Merger();
    const steel = '#7c95a0', blue = '#316989', ink = '#152735', brass = '#ffa92f';
    const metal = new THREE.MeshLambertMaterial({vertexColors:true});
    body.box(1.345, .13, .905, 0, .1, 0, ink);
    for (const s of [-1, 1]) {
      body.box(1.32, .59, .08, 0, .44, s*.4, blue);
      body.box(.08, .59, .74, s*.62, .44, 0, blue);
      body.box(1.324, .032, .025, 0, .43, s*.44, ink);
      body.box(1.38, .07, .10, 0, .705, s*.42, ink);
      body.box(.10, .07, .74, s*.64, .705, 0, ink);
      body.box(.028, .18, .38, s*.67, .45, 0, ink);
      body.box(.075, .06, .32, s*.695, .49, 0, steel);
      body.box(.105, .59, .93, s*.53, .43, 0, steel);
      for (const t of [-1, 1]) {
        body.box(.13, .12, .13, s*.61, .065, t*.39, ink);
        for (const y of [.22,.63]) body.box(.044,.044,.026,s*.53,y,t*.47,ink);
      }
      cover.box(.11,.245,.96,s*.53,.114,.45,steel);
    }
    body.box(1.19, .015, .75, 0, .29, 0, '#071624');
    cover.box(1.36,.19,.92,0,.102,.45,blue);
    cover.box(1.31,.045,.86,0,.206,.45,'#4787a0');
    cover.box(.34,.04,.23,0,.24,.45,ink);
    cover.box(.1,.05,.08,0,.17,.955,steel);
    root.add(body.build(metal));
    const lid = cover.build(metal);
    lid.position.set(0,.745,-.45);
    root.add(lid);
    // 금색 자물쇠와 열쇠 구멍
    clasp.add(new THREE.TorusGeometry(.109,.029,6,14,Math.PI),0,.115,0,'#dce7eb');
    for(const s of [-1,1]) clasp.cyl(.029,.12,s*.109,.06,0,'#dce7eb');
    clasp.box(.36,.29,.13,0,-.09,0,'#a65c14');
    clasp.box(.342,.25,.128,0,-.075,.024,brass);
    clasp.box(.34,.024,.135,0,.05,.025,'#ffdd72');
    clasp.add(new THREE.CylinderGeometry(.042,.042,.02,10).rotateX(Math.PI/2),0,-.046,.09,ink);
    clasp.box(.044,.09,.02,0,-.106,.09,ink);
    const lock = clasp.build(new THREE.MeshBasicMaterial({vertexColors:true}));
    root.add(lock);
    const lights = [-1,1].map(s => {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(.16,.044,.97),new THREE.MeshBasicMaterial());
      bar.position.set(s*.335,.77,0); root.add(bar); return bar;
    });
    const setProgress = count => lights.forEach((bar,i) => bar.material.color.set(i<count?'#73ff9a':'#75daff'));
    function open(t) {
      const v = Math.min(1,t*3.5);
      lock.visible = v < 1;
      lock.position.set(0,.68-.54*v*v,.55+.22*v);
      lock.rotation.z = -.48*v;
      const u = Math.min(1,Math.max(0,(t-.18)*1.65));
      lid.rotation.x = -1.79*u*u*(3-2*u);
      lights.forEach(bar => bar.visible = t<.28);
    }
    setProgress(0); open(0);
    return {open, setProgress};
  }

  // 낮 전용 창가. 같은 창틀과 바닥 빛을 여러 곳에서 재사용하며 충돌 지도는 바꾸지 않는다.
  function daylight(world, scene) {
    const group = new THREE.Group();
    group.name = 'afternoon';
    scene.add(group);
    const glass = TEX.makeCanvas(1024,384), ctx = glass.getContext('2d');
    const sky = ctx.createLinearGradient(0,0,0,350);
    sky.addColorStop(0,'#69bef7'); sky.addColorStop(.64,'#dcf6fe'); sky.addColorStop(1,'#ffffd4');
    ctx.fillStyle=sky; ctx.fillRect(0,0,1024,384);
    function oval(color,x,y,w,h) {
      ctx.fillStyle=color; ctx.beginPath(); ctx.ellipse(x,y,w,h,0,0,Math.PI*2); ctx.fill();
    }
    for(const [x,y,r] of [[88,119,69],[295,60,32],[578,135,63],[865,86,55]]){
      for(let i=-2;i<=2;i++)oval('#fffef4',x+i*r*.76,y,r*(1.1-Math.abs(i)*.27),r*(1-.36*Math.abs(i)));
      ctx.fillStyle='#fffef4';ctx.fillRect(x-r*1.85,y,r*3.7,16);
    }
    for(let i=0;i<9;i++)oval('#93ccd4',i*154,326,180,68+38*Math.cos(i*2));
    for(let i=0;i<18;i++){
      const x=60*i, y=223+Math.sin(i*4)*28;
      ctx.fillStyle=i%3?'#f9efda':'#dce7e9'; ctx.fillRect(x,y,56,135);
      ctx.fillStyle='#9dc5d9';
      for(let j=0;j<3;j++)for(let k=0;k<5;k++)ctx.fillRect(x+6+j*17,y+10+20*k,10,12);
    }
    for(let i=0;i<42;i++) {
      const x=i*26, y=342+Math.sin(i*1.42)*18+Math.cos(i*.37)*36;
      oval('#55ad89',x,y+28,54,58);
      oval(i%3?'#93d471':'#6ec68a',x-4,y,43,43);
      oval('#bce77f',x-12,y-22,27,21);
    }
    // 창살 모양의 투영과 주위의 옅은 산란광
    const sun=TEX.makeCanvas(384,256), x=sun.getContext('2d');
    const halo=x.createRadialGradient(192,128,30,192,128,189);
    halo.addColorStop(0,'#fffac147');halo.addColorStop(1,'#fffada00');
    x.fillStyle=halo; x.fillRect(0,0,384,256);
    x.fillStyle='#fff4b8'; x.shadowColor='#fffbc9'; x.shadowBlur=6;
    for(let i=0;i<4;i++){
      x.fillRect(24+85*i,27,80,53); x.fillRect(24+85*i,86,80,146);
    }
    const pane = new THREE.PlaneGeometry(4.25,1.68);
    const patch = new THREE.PlaneGeometry(4.8,3.28).rotateX(-Math.PI/2);
    const p=patch.attributes.position;
    for(let i=0;i<p.count;i++)p.setX(i,p.getX(i)+p.getZ(i)*.29);
    const frames=new Merger(), windows=[], spots=[];
    const add=(cx,cz,angle)=>{
      const s=Math.sin(angle),c=Math.cos(angle);
      const box=(w,h,d,u,v,z,col)=>frames.box(w,h,d,cx+c*u+s*z,v,cz-s*u+c*z,col,angle);
      const mat=(u,v,z)=>new THREE.Matrix4().makeRotationY(angle).setPosition(cx+c*u+s*z,v,cz-s*u+c*z);
      windows.push(mat(0,1.88,.023)); spots.push(mat(.25,.009,1.89));
      box(4.42,1.84,.045,0,1.88,-.002,'#699497');
      for(const i of [-2,-1,0,1,2])box(.058,1.74,.095,i*1.06,1.88,.075,'#fff9e4');
      for(const h of [1.04,2.29,2.73])box(4.32,.066,.11,0,h,.08,'#ffffed');
      box(4.55,.09,.25,0,.974,.11,'#c28c55');
      box(4.55,.026,.27,0,1.023,.11,'#ffdf9b');
      // 창턱에 작은 화분
      const u=windows.length%2 ? 1.66 : -1.64;
      box(.19,.18,.17,u,1.13,.15,'#d5744a');box(.224,.04,.21,u,1.21,.15,'#ffac71');
      for(let j=-1;j<2;j++)box(.068,j?.17:.31,.065,u+j*.068,1.3,.155,j?'#329373':'#80ba43');
    };
    // 북쪽 교실·남쪽 특별실, 긴 복도의 창가. 출입문과 포스터 자리 제외.
    for(const room of world.rooms){
      const left=room.x0*CS, right=(room.x1+1)*CS;
      if(room.kind==='entrance')continue;
      for(let z=room.y0*CS+3;z<(room.y1+1)*CS-2.3;z+=5.3){
        add(left,z,Math.PI/2);
        if(right-left>=16 && room.kind!=='nurse')add(right,z,-Math.PI/2);
      }
    }
    for(const u of [14,28,40,52,57,69,81]) add(u,24,Math.PI);
    for(const u of [5,15,29,41])add(u,44,0);
    add(2,53,Math.PI/2);
    function batch(geo,options,list){
      const mesh=new THREE.InstancedMesh(geo,new THREE.MeshBasicMaterial(options),list.length);
      list.forEach((m,i)=>mesh.setMatrixAt(i,m));group.add(mesh);
    }
    batch(pane,{map:TEX.toTex(glass)},windows);
    batch(patch,{map:TEX.toTex(sun),transparent:true,opacity:.42,depthWrite:false},spots);
    group.add(frames.build(world.mats.decor));
    const shadow=TEX.makeCanvas(64,64), pen=shadow.getContext('2d');
    const shade=pen.createRadialGradient(32,32,8,32,32,32);
    shade.addColorStop(0,'#18294288');shade.addColorStop(1,'#18294200');
    pen.fillStyle=shade; pen.fillRect(0,0,64,64);
    const anchors=[];
    world.blocked.forEach((b,i)=>{
      if(b)anchors.push(new THREE.Matrix4().makeTranslation((i%world.W+.5)*CS,.016,(Math.floor(i/world.W)+.5)*CS));
    });
    batch(new THREE.PlaneGeometry(2.9,2.7).rotateX(-Math.PI/2),
      {map:TEX.toTex(shadow),transparent:true,depthWrite:false},anchors);
    return group;
  }

  function build(scene, level, cfg) {
    const map = level.map, H = map.length, W = map[0].length;
    const ch = (x, y) => (x < 0 || y < 0 || x >= W || y >= H) ? '#' : map[y][x];
    const idx = (x, y) => y * W + x;
    const isWallCh = c => c === '#' || c === 'E';
    const world = { CS, WH, W, H, ch, idx, doors: [], items: [], hints: [], lamps: [], rooms: [], exit: null, spawns: {} };

    const solid = new Uint8Array(W * H);   // 못 지나가는 칸
    const opaque = new Uint8Array(W * H);  // 시야를 가리는 칸
    const kind = new Array(W * H).fill(null);
    world.solid = solid; world.opaque = opaque; world.kind = kind;

    /* ---- 1. 칸 분류 ---- */
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const c = ch(x, y), i = idx(x, y);
      if (isWallCh(c)) { solid[i] = 1; opaque[i] = 1; continue; }
      if (c === 'n') solid[i] = 1;
      if (FLOOR_KIND[c]) kind[i] = FLOOR_KIND[c];
    }
    // 특수 칸의 바닥 종류는 주변에서 가져오기
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = idx(x, y), c = ch(x, y);
      if (kind[i] || isWallCh(c)) continue;
      if (c === 'D' || c === 'd') { kind[i] = 'corridor'; continue; }
      const cnt = {};
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const k = FLOOR_KIND[ch(x + dx, y + dy)];
        if (k) cnt[k] = (cnt[k] || 0) + (k === 'corridor' ? 0.5 : 1);
      }
      kind[i] = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0] || 'corridor';
    }

    /* ---- 2. 방 영역 찾기 ---- */
    const cellRoom = new Int16Array(W * H).fill(-1);
    world.cellRoom = cellRoom;
    level.rooms.forEach((r, ri) => {
      const room = { name: r.name, kind: r.kind, board: r.board, cells: [], x0: 1e9, x1: -1, y0: 1e9, y1: -1 };
      const st = [[r.at[0], r.at[1]]];
      while (st.length) {
        const [x, y] = st.pop(); const c = ch(x, y), i = idx(x, y);
        if (cellRoom[i] !== -1 || isWallCh(c) || c === 'D' || c === 'd' || c === '.') continue;
        cellRoom[i] = ri; room.cells.push([x, y]);
        room.x0 = Math.min(room.x0, x); room.x1 = Math.max(room.x1, x); room.y0 = Math.min(room.y0, y); room.y1 = Math.max(room.y1, y);
        st.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
      }
      world.rooms.push(room);
    });

    /* ---- 3. 특수 칸(문·준비물·힌트·시작점) ---- */
    const entityCell = new Uint8Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const c = ch(x, y), i = idx(x, y);
      if (c === 'S') world.spawns.player = [x, y];
      if (c === 'T') world.spawns.teacher = [x, y];
      if (c === 'V') world.spawns.volleyball = [x, y];
      if (/[1-9]/.test(c)) world.items.push({ n: +c - 1, x, y });
      if (/[w-z]/.test(c)) world.hints.push({ n: c.charCodeAt(0) - 119, x, y });
      if (/[STV1-9w-z]/.test(c)) entityCell[i] = 1;
    }
    world.cellCenter = (x, y) => ({ x: x * CS + CS / 2, z: y * CS + CS / 2 });
    world.toCell = (wx, wz) => [Math.floor(wx / CS), Math.floor(wz / CS)];

    /* ---- 4. 재질 ---- */
    const mats = {
      wall: new THREE.MeshLambertMaterial({ map: TEX.wall() }),
      ceil: new THREE.MeshLambertMaterial({ map: TEX.ceiling() }),
      decor: new THREE.MeshLambertMaterial({ vertexColors: true }),
      books: new THREE.MeshLambertMaterial({ map: TEX.books(), vertexColors: true }),
      doorLocked: new THREE.MeshLambertMaterial({ map: TEX.door(true) }),
      doorOpen: new THREE.MeshLambertMaterial({ map: TEX.door(false) }),
      glass: new THREE.MeshLambertMaterial({ map: TEX.glassDoor() })
    };
    world.mats = mats;
    const floorMats = {};
    ['corridor', 'wood', 'lab', 'carpetRed', 'office', 'carpet', 'gym', 'nurse', 'stone'].forEach(k => {
      floorMats[k] = new THREE.MeshLambertMaterial({ map: TEX.floor(k) });
    });
    world.floorMats = floorMats;

    /* ---- 5. 벽 (인스턴싱) ---- */
    const wallCells = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (!isWallCh(ch(x, y))) continue;
      let near = false;
      for (let dy = -1; dy <= 1 && !near; dy++) for (let dx = -1; dx <= 1; dx++) {
        const c2 = ch(x + dx, y + dy);
        if (!isWallCh(c2) && x + dx >= 0 && y + dy >= 0 && x + dx < W && y + dy < H) { near = true; break; }
      }
      if (near) wallCells.push([x, y]);
    }
    const wallMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(CS, WH, CS), mats.wall, wallCells.length);
    const m4 = new THREE.Matrix4();
    wallCells.forEach(([x, y], i) => { m4.makeTranslation(x * CS + CS / 2, WH / 2, y * CS + CS / 2); wallMesh.setMatrixAt(i, m4); });
    scene.add(wallMesh);

    /* ---- 6. 바닥 / 천장 ---- */
    const byKind = {};
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const k = kind[idx(x, y)]; if (!k) continue;
      (byKind[k] = byKind[k] || []).push([x, y]);
    }
    const floorGeo = new THREE.PlaneGeometry(CS, CS); floorGeo.rotateX(-Math.PI / 2);
    Object.keys(byKind).forEach(k => {
      const list = byKind[k];
      const im = new THREE.InstancedMesh(floorGeo, floorMats[k], list.length);
      list.forEach(([x, y], i) => { m4.makeTranslation(x * CS + CS / 2, 0, y * CS + CS / 2); im.setMatrixAt(i, m4); });
      scene.add(im);
    });
    const ceilGeo = new THREE.PlaneGeometry(W * CS, H * CS); ceilGeo.rotateX(Math.PI / 2);
    mats.ceil.map.repeat.set(W, H);
    const ceil = new THREE.Mesh(ceilGeo, mats.ceil); ceil.position.set(W * CS / 2, WH, H * CS / 2); scene.add(ceil);

    /* ---- 7. 문 ---- */
    const decor = new Merger();
    const roomDoors = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const c = ch(x, y); if (c !== 'D' && c !== 'd') continue;
      const horiz = isWallCh(ch(x - 1, y)) && isWallCh(ch(x + 1, y)); // 벽이 가로로 이어짐 → 문짝도 가로
      const cx = x * CS + CS / 2, cz = y * CS + CS / 2;
      // 문 위 상인방
      decor.box(CS, WH - 2.5, CS, cx, 2.5 + (WH - 2.5) / 2, cz, '#cfc8ae');
      const locked = c === 'D';
      const panel = new THREE.Mesh(new THREE.BoxGeometry(horiz ? CS : 0.1, 2.5, horiz ? 0.1 : CS), locked ? mats.doorLocked : mats.doorOpen);
      panel.position.set(cx, 1.25, cz);
      const door = { x, y, locked, open: !locked, horiz, mesh: panel, slide: 0, cx, cz };
      if (!locked) { door.slide = 1; panel.position[horiz ? 'x' : 'z'] += CS + 0.03; }
      else { solid[idx(x, y)] = 1; opaque[idx(x, y)] = 1; }
      scene.add(panel);
      // 어느 쪽이 복도인지 → 반대쪽 방 이름을 표지판으로
      const sides = horiz ? [[x, y - 1], [x, y + 1]] : [[x - 1, y], [x + 1, y]];
      let roomName = null, corridorSide = null;
      sides.forEach(([sx, sy]) => {
        const ri = cellRoom[idx(sx, sy)];
        if (ri >= 0) {
          roomName = world.rooms[ri].name;
          door.roomIndex = ri;
          door.inX = sx - x; door.inZ = sy - y;
          roomDoors[ri] = door;
        } else corridorSide = [sx, sy];
      });
      door.room = roomName;
      if (roomName && corridorSide) {
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.38), new THREE.MeshLambertMaterial({ map: TEX.textPlate(roomName, { size: 28 }) }));
        const dirX = corridorSide[0] - x, dirZ = corridorSide[1] - y;
        sign.position.set(cx + dirX * (CS / 2 + 0.02), 2.85, cz + dirZ * (CS / 2 + 0.02));
        sign.rotation.y = Math.atan2(dirX, dirZ);
        scene.add(sign);
      }
      world.doors.push(door);
    }

    /* ---- 8. 출구(중앙 현관 유리문) ---- */
    const exitCells = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (ch(x, y) === 'E') exitCells.push([x, y]);
    if (exitCells.length) {
      let sx = 0, sz = 0;
      exitCells.forEach(([x, y]) => {
        // 문이 바라보는 방향(바닥 쪽)
        const dirs = [[0, -1], [0, 1], [-1, 0], [1, 0]].filter(([dx, dy]) => !solid[idx(x + dx, y + dy)] && kind[idx(x + dx, y + dy)]);
        const [dx, dy] = dirs[0] || [0, -1];
        const g = new THREE.Mesh(new THREE.PlaneGeometry(CS * 0.96, 2.6), mats.glass);
        g.position.set(x * CS + CS / 2 + dx * (CS / 2 + 0.015), 1.3, y * CS + CS / 2 + dy * (CS / 2 + 0.015));
        g.rotation.y = Math.atan2(dx, dy);
        scene.add(g);
        sx += g.position.x; sz += g.position.z;
        world._exitDir = [dx, dy];
      });
      const ex = sx / exitCells.length, ez = sz / exitCells.length;
      const [dx, dy] = world._exitDir;
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.52), new THREE.MeshBasicMaterial({ map: TEX.exitSign() }));
      sign.position.set(ex + dx * 0.02, 2.88, ez + dy * 0.02); sign.rotation.y = Math.atan2(dx, dy);
      scene.add(sign);
      const glow = new THREE.PointLight(0x50ff90, 0.45, 5, 2); glow.position.set(ex + dx * 0.6, 2.6, ez + dy * 0.6); scene.add(glow);
      world.exit = { x: ex, z: ez, cells: exitCells };
    }

    /* ---- 9. 가구 ---- */
    const blocked = new Uint8Array(W * H); world.blocked = blocked;
    const nearDoor = (x, y) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const c = ch(x + dx, y + dy); if (c === 'D' || c === 'd' || c === 'E') return true; } return false; };
    const signs = [];
    const bookM = new Merger();
    world.rooms.forEach(room => {
      const ok = (x, y) => cellRoom[idx(x, y)] >= 0 && world.rooms[cellRoom[idx(x, y)]] === room && !entityCell[idx(x, y)] && !nearDoor(x, y) && ch(x, y) !== 'n';
      const grid = (x, y) => (x - room.x0) % 2 === 1 && (y - room.y0) % 2 === 1 && x !== room.x1 && y !== room.y1;
      const block = (x, y, see) => { blocked[idx(x, y)] = 1; if (!see) opaque[idx(x, y)] = 1; };
      const C = (x, y) => world.cellCenter(x, y);
      // 칠판 (북쪽 벽)
      if (room.board) {
        const bx = (room.x0 + room.x1 + 1) / 2 * CS, bz = room.y0 * CS + 0.03;
        const b = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(6, (room.x1 - room.x0) * CS * 0.6), 1.6), new THREE.MeshLambertMaterial({ map: TEX.blackboard(room.board) }));
        if(room===world.rooms[0])signs.push([b.material,b.material.map,TEX.blackboard('오늘의 미션  ★  술래를 피해 탈출!')]);
        b.position.set(bx, 1.75, bz); scene.add(b);
      }
      room.cells.forEach(([x, y]) => {
        if (!ok(x, y)) return;
        const p = C(x, y);
        if (room.kind === 'classroom' && grid(x, y)) {           // 모둠 책상 4개 + 의자
          [[-0.36, -0.3], [0.36, -0.3], [-0.36, 0.3], [0.36, 0.3]].forEach(([ox, oz]) => {
            const px = p.x + ox, pz = p.z + oz, s = oz < 0 ? -1 : 1;
            decor.box(0.62, 0.04, 0.46, px, 0.72, pz, '#c9a36b');
            decor.box(0.56, 0.68, 0.04, px, 0.36, pz + s * 0.2, '#70757c');
            decor.box(0.4, 0.04, 0.36, px, 0.42, pz + s * 0.55, '#3f72c9');
            decor.box(0.4, 0.34, 0.04, px, 0.62, pz + s * 0.72, '#3f72c9');
            decor.box(0.04, 0.42, 0.04, px, 0.21, pz + s * 0.55, '#555');
          });
          block(x, y, true);
        } else if (room.kind === 'science' && grid(x, y)) {      // 실험대
          decor.box(1.7, 0.86, 1.1, p.x, 0.43, p.z, '#e3e1d6');
          decor.box(1.78, 0.06, 1.18, p.x, 0.89, p.z, '#272b2f');
          decor.cyl(0.03, 0.4, p.x, 1.1, p.z, '#bbb');
          decor.cyl(0.07, 0.2, p.x - 0.5, 1.02, p.z + 0.2, '#7fd1c7');
          decor.cyl(0.05, 0.28, p.x + 0.5, 1.06, p.z - 0.2, '#e3a0d9');
          block(x, y, true);
        } else if (room.kind === 'office' && grid(x, y)) {       // 교무실 책상 + 모니터
          decor.box(1.6, 0.05, 0.8, p.x, 0.75, p.z, '#8d8f93');
          decor.box(1.5, 0.72, 0.05, p.x, 0.37, p.z + 0.35, '#6b6e73');
          decor.box(0.55, 0.36, 0.05, p.x - 0.3, 1.0, p.z + 0.2, '#15171a');
          decor.box(0.1, 0.18, 0.1, p.x - 0.3, 0.86, p.z + 0.22, '#222');
          decor.box(0.3, 0.08, 0.22, p.x + 0.35, 0.82, p.z - 0.05, '#e8e2c8');
          decor.box(0.46, 0.06, 0.46, p.x, 0.48, p.z - 0.6, '#222');
          decor.box(0.46, 0.5, 0.06, p.x, 0.75, p.z - 0.85, '#222');
          block(x, y, true);
        } else if (room.kind === 'music' && grid(x, y)) {        // 의자 + 보면대
          decor.box(0.42, 0.04, 0.4, p.x - 0.3, 0.44, p.z, '#7a2a2a');
          decor.box(0.42, 0.4, 0.04, p.x - 0.3, 0.66, p.z + 0.2, '#7a2a2a');
          decor.cyl(0.02, 1.1, p.x + 0.35, 0.55, p.z - 0.3, '#222');
          decor.box(0.45, 0.32, 0.03, p.x + 0.35, 1.15, p.z - 0.3, '#222');
          block(x, y, true);
        } else if (room.kind === 'library' && (y - room.y0) % 2 === 1 && y !== room.y1 && x !== room.x0 && x !== room.x1) { // 책장
          bookM.box(1.96, 1.9, 0.7, p.x, 0.95, p.z, '#ffffff');
          block(x, y, false);
        } else if (room.kind === 'nurse' && y === room.y0 + 1 && (x - room.x0) % 2 === 1 && x !== room.x1) { // 침대 + 커튼
          decor.box(0.95, 0.45, 1.85, p.x - 0.25, 0.32, p.z, '#f1f3f2');
          decor.box(0.7, 0.12, 0.35, p.x - 0.25, 0.6, p.z - 0.7, '#ffffff');
          decor.box(0.92, 0.06, 1.2, p.x - 0.25, 0.57, p.z + 0.3, '#9cc3e6');
          decor.box(0.04, 1.8, 1.9, p.x + 0.55, 0.95, p.z, '#b8dcc8');
          block(x, y, false);
        } else if (room.kind === 'entrance' && y === room.y0 && (x <= room.x0 + 1 || x >= room.x1 - 1)) { // 신발장
          decor.box(1.96, 1.8, 0.9, p.x, 0.9, p.z - 0.5, '#9a7a52');
          for (let r = 0; r < 4; r++) decor.box(1.9, 0.03, 0.02, p.x, 0.3 + r * 0.42, p.z - 0.04, '#5a4430');
          block(x, y, false);
        }
      });
      // 음악실 피아노
      if (room.kind === 'music') {
        const p = C(room.x0, room.y0);
        decor.box(1.5, 1.1, 0.6, p.x + 0.2, 0.55, p.z - 0.5, '#111');
        decor.box(1.4, 0.06, 0.25, p.x + 0.2, 0.8, p.z - 0.1, '#f4f4f0');
        block(room.x0, room.y0, false);
      }
      // 체육관: 네트, 코트 선, 매트
      if (room.kind === 'gym') {
        const nets = room.cells.filter(([x, y]) => ch(x, y) === 'n');
        if (nets.length) {
          const nx0 = Math.min(...nets.map(c => c[0])) * CS, nx1 = (Math.max(...nets.map(c => c[0])) + 1) * CS, nz = nets[0][1] * CS + CS / 2;
          decor.cyl(0.05, 2.5, nx0, 1.25, nz, '#ddd'); decor.cyl(0.05, 2.5, nx1, 1.25, nz, '#ddd');
          const nc = TEX.makeCanvas(256, 64), nxc = nc.getContext('2d');
          nxc.strokeStyle = '#eee'; nxc.lineWidth = 2;
          for (let i = 0; i <= 256; i += 10) { nxc.beginPath(); nxc.moveTo(i, 0); nxc.lineTo(i, 64); nxc.stroke(); }
          for (let i = 0; i <= 64; i += 10) { nxc.beginPath(); nxc.moveTo(0, i); nxc.lineTo(256, i); nxc.stroke(); }
          nxc.fillStyle = '#fff'; nxc.fillRect(0, 0, 256, 7);
          const nt = TEX.toTex(nc); nt.wrapS = THREE.RepeatWrapping; nt.repeat.set((nx1 - nx0) / 4, 1);
          const net = new THREE.Mesh(new THREE.PlaneGeometry(nx1 - nx0, 1), new THREE.MeshBasicMaterial({ map: nt, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
          net.position.set((nx0 + nx1) / 2, 1.93, nz); scene.add(net);
        }
        const lc = TEX.makeCanvas(512, 512), lx = lc.getContext('2d');
        lx.strokeStyle = 'rgba(255,255,255,.8)'; lx.lineWidth = 6; lx.strokeRect(70, 40, 372, 432); lx.beginPath(); lx.moveTo(70, 256); lx.lineTo(442, 256); lx.stroke();
        lx.strokeStyle = 'rgba(240,200,40,.7)'; lx.beginPath(); lx.moveTo(70, 190); lx.lineTo(442, 190); lx.moveTo(70, 322); lx.lineTo(442, 322); lx.stroke();
        lx.beginPath(); lx.arc(256, 256, 60, 0, 7); lx.stroke();
        const gw = (room.x1 - room.x0 + 1) * CS, gd = (room.y1 - room.y0 + 1) * CS;
        const lines = new THREE.Mesh(new THREE.PlaneGeometry(gw, gd), new THREE.MeshLambertMaterial({ map: TEX.toTex(lc), transparent: true, depthWrite: false }));
        lines.rotation.x = -Math.PI / 2; lines.position.set(room.x0 * CS + gw / 2, 0.012, room.y0 * CS + gd / 2); scene.add(lines);
        [[room.x0, room.y1], [room.x1, room.y0]].forEach(([x, y]) => {
          if (entityCell[idx(x, y)] || nearDoor(x, y)) return;
          const p = C(x, y);
          for (let k = 0; k < 4; k++) decor.box(1.8, 0.18, 1.2, p.x, 0.09 + k * 0.19, p.z, k % 2 ? '#2f6fd0' : '#3b82e8');
          block(x, y, true);
        });
        // 바닥에 굴러다니는 배구공
        const ballMat = new THREE.MeshLambertMaterial({ map: TEX.volleyball() });
        for (let i = 0; i < 6; i++) {
          const cell = room.cells[(Math.random() * room.cells.length) | 0];
          if (entityCell[idx(cell[0], cell[1])] || blocked[idx(cell[0], cell[1])] || ch(cell[0], cell[1]) === 'n') continue;
          const p = C(cell[0], cell[1]);
          const ball = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 8), ballMat);
          ball.position.set(p.x + (Math.random() - 0.5) * 1.4, 0.11, p.z + (Math.random() - 0.5) * 1.4); ball.rotation.set(Math.random() * 3, Math.random() * 3, 0);
          scene.add(ball);
        }
      }
    });
    world.hints.forEach(h => { blocked[idx(h.x, h.y)] = 1; });
    const dm = decor.build(mats.decor); if (dm) scene.add(dm);
    const bm = bookM.build(mats.books); if (bm) scene.add(bm);

    /* ---- 10. 복도 포스터 ---- */
    let pi = 0;
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      if (ch(x, y) !== '.' || (x + y * 3) % 7 !== 0) continue;
      [[0, -1], [0, 1]].forEach(([dx, dy]) => {
        if (ch(x + dx, y + dy) !== '#' || ch(x - 1 + dx, y + dy) !== '#' || ch(x + 1 + dx, y + dy) !== '#') return;
        const txt = level.posters[pi++ % level.posters.length];
        const p = world.cellCenter(x, y);
        const pm = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.86), new THREE.MeshLambertMaterial({ map: TEX.poster(txt) }));
        if(txt.includes('뒤를'))signs.push([pm.material,pm.material.map,TEX.poster('오늘도 힘차게!')]);
        pm.position.set(p.x, 1.55, p.z + dy * (CS / 2 - 0.02)); pm.rotation.y = dy < 0 ? 0 : Math.PI; pm.rotation.z = (Math.random() - 0.5) * 0.08;
        scene.add(pm);
      });
    }

    /* ---- 11. 전등 ---- */
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = idx(x, y), c = ch(x, y);
      if (!kind[i] || c === 'D' || c === 'd' || x % 3 !== 1 || y % 3 !== 1) continue;
      const p = world.cellCenter(x, y);
      world.lamps.push({ x: p.x, z: p.z, level: 1, flick: 0, next: 0, broken: Math.random() < 0.12, corridor: kind[i] === 'corridor' });
    }
    const lampMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1.3, 0.06, 0.32), new THREE.MeshBasicMaterial({ color: 0xffffff }), world.lamps.length);
    world.lamps.forEach((l, i) => { m4.makeTranslation(l.x, WH - 0.04, l.z); lampMesh.setMatrixAt(i, m4); lampMesh.setColorAt(i, new THREE.Color(1, 1, 1)); });
    scene.add(lampMesh);
    world.lampMesh = lampMesh;
    world.lightPool = [];
    for (let i = 0; i < cfg.lights.poolSize; i++) {
      const L = new THREE.PointLight(0xfff0d6, 1, 11, 1.4); L.position.y = WH - 0.3; scene.add(L); world.lightPool.push(L);
    }

    let afternoon, warmWall;
    world.setDay = function(day){
      if(day && !afternoon){
        afternoon=daylight(world,scene);
        warmWall=TEX.wall('#fff4dc','#68bcb0',true);
      }
      if(afternoon)afternoon.visible=day;
      signs.forEach(([mat,night,sun])=>{mat.map=day?sun:night;});
      if(day && !world.day)world.nightWall=mats.wall.map;
      if(world.nightWall)mats.wall.map=day?warmWall:world.nightWall;
      world.day=day;
      if(day){
        world.lamps.forEach((l,i)=>{
          l.flick=l.next=0; l.level=l.out=1;
          lampMesh.setColorAt(i,new THREE.Color(1,1,.98));
        });
        lampMesh.instanceColor.needsUpdate=true;
        world.lightPool.forEach(L=>{L.intensity=0;});
      }
    };

    /* ---- 이동 / 시야 / 길찾기 도우미 ---- */
    world.isBlocked = (x, y) => x < 0 || y < 0 || x >= W || y >= H || solid[idx(x, y)] || blocked[idx(x, y)];
    world.isOpaque = (x, y) => x < 0 || y < 0 || x >= W || y >= H || opaque[idx(x, y)];

    // 원(플레이어/괴물)이 벽에 겹치지 않도록 밀어내기
    world.collide = function (p, r) {
      for (let iter = 0; iter < 2; iter++) {
        const x0 = Math.floor((p.x - r) / CS), x1 = Math.floor((p.x + r) / CS), z0 = Math.floor((p.z - r) / CS), z1 = Math.floor((p.z + r) / CS);
        for (let cy = z0; cy <= z1; cy++) for (let cx = x0; cx <= x1; cx++) {
          if (!world.isBlocked(cx, cy)) continue;
          const nx = Math.max(cx * CS, Math.min(p.x, cx * CS + CS)), nz = Math.max(cy * CS, Math.min(p.z, cy * CS + CS));
          let dx = p.x - nx, dz = p.z - nz; const d = Math.hypot(dx, dz);
          if (d < r) {
            if (d > 1e-5) { p.x += dx / d * (r - d); p.z += dz / d * (r - d); }
            else { // 칸 안쪽에 들어가 버린 경우: 가장 가까운 면으로
              const l = p.x - cx * CS, rr = cx * CS + CS - p.x, t = p.z - cy * CS, b = cy * CS + CS - p.z, m = Math.min(l, rr, t, b);
              if (m === l) p.x = cx * CS - r; else if (m === rr) p.x = cx * CS + CS + r; else if (m === t) p.z = cy * CS - r; else p.z = cy * CS + CS + r;
            }
          }
        }
      }
      return p;
    };

    world.lineOfSight = function (ax, az, bx, bz) {
      const d = Math.hypot(bx - ax, bz - az), steps = Math.ceil(d / 0.3);
      for (let i = 1; i < steps; i++) {
        const t = i / steps, [cx, cy] = world.toCell(ax + (bx - ax) * t, az + (bz - az) * t);
        if (world.isOpaque(cx, cy)) return false;
      }
      return true;
    };

    // 칸 단위 길찾기(BFS, 대각선 허용). 목표 칸이 막혀 있으면 가장 가까운 빈 칸으로.
    const prev = new Int32Array(W * H);
    world.path = function (sx, sy, tx, ty) {
      if (world.isBlocked(tx, ty)) {
        let best = null, bd = 1e9;
        for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
          if (!world.isBlocked(tx + dx, ty + dy) && dx * dx + dy * dy < bd) { bd = dx * dx + dy * dy; best = [tx + dx, ty + dy]; }
        }
        if (!best) return null; [tx, ty] = best;
      }
      prev.fill(-1);
      const s = idx(sx, sy), t = idx(tx, ty), q = [s]; prev[s] = s;
      const nb = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
      while (q.length) {
        const cur = q.shift(); if (cur === t) break;
        const cx = cur % W, cy = (cur / W) | 0;
        for (const [dx, dy] of nb) {
          const nx = cx + dx, ny = cy + dy;
          if (world.isBlocked(nx, ny)) continue;
          if (dx && dy && (world.isBlocked(cx + dx, cy) || world.isBlocked(cx, cy + dy))) continue;
          const ni = idx(nx, ny); if (prev[ni] !== -1) continue;
          prev[ni] = cur; q.push(ni);
        }
      }
      if (prev[t] === -1) return null;
      const out = []; let c = t;
      while (c !== s) { out.push([c % W, (c / W) | 0]); c = prev[c]; }
      return out.reverse();
    };

    world.roomNameAt = function (wx, wz) {
      const [x, y] = world.toCell(wx, wz); if (x < 0 || y < 0 || x >= W || y >= H) return '';
      const ri = cellRoom[idx(x, y)]; return ri >= 0 ? world.rooms[ri].name : '복도';
    };

    // 모든 방은 출입문이 하나다. 잠금 해제 여부와 문이 열린 상태를 따로 관리한다.
    world.closedRoom = function (p) {
      const ri = cellRoom[idx(...world.toCell(p.x,p.z))];
      return roomDoors[ri] && !roomDoors[ri].open ? ri : -1;
    };
    function setDoor(d, open, locked, instant) {
      d.open = open; d.locked = locked;
      solid[idx(d.x,d.y)] = opaque[idx(d.x,d.y)] = open ? 0 : 1;
      d.mesh.material = locked ? mats.doorLocked : mats.doorOpen;
      if (instant) d.slide = +open;
      d.opening = !instant;
      placePanel(d);
    }
    function placePanel(d) {
      d.mesh.position[d.horiz ? 'x' : 'z'] = (d.horiz ? d.cx : d.cz) + (CS + .03) * d.slide;
    }
    world.openDoor = d => setDoor(d, true, false, false);
    world.closeDoor = function (d, player, monsters) {
      // 문턱까지 들어선 학생은 안쪽으로, 아직 들어오지 못한 괴물은 복도 쪽으로 밀어낸다.
      const clear = (p, radius, side) => {
        const dx = p.x - d.cx, dz = p.z - d.cz, pad = CS / 2 + radius + .01;
        if (Math.abs(dx) >= pad || Math.abs(dz) >= pad) return;
        p.x = d.cx + d.inX * side * pad; p.z = d.cz + d.inZ * side * pad;
      };
      clear(player, cfg.player.radius, 1);
      monsters.forEach(m => {
        const depth = (m.pos.x - d.cx)*d.inX + (m.pos.z - d.cz)*d.inZ;
        clear(m.pos, .32, depth >= CS/2 ? 1 : -1);
      });
      setDoor(d, false, false, false);
      monsters.forEach(m => m.onDoorClosed(player, d));
    };
    world.doors.forEach(d => { d.wasLocked = d.locked; });
    world.resetDoors = () => world.doors.forEach(d => setDoor(d,!d.wasLocked,d.wasLocked,true));
    world.updateDoors = function (dt) {
      world.doors.forEach(d => {
        if (!d.opening) return;
        d.slide = d.open ? Math.min(1,d.slide + dt*1.6) : Math.max(0,d.slide - dt*3.5);
        placePanel(d);
        if (d.slide === +d.open) d.opening = false;
      });
    };

    /* ---- 전등 깜빡임 ---- */
    const tmpC = new THREE.Color();
    world.updateLights = function (dt, s) {
      if(world.day)return;
      const now = s.time;
      world.lamps.forEach(l => {
        let chance = s.cfg.lights.flickerChance * (l.broken ? 4 : 1);
        if (s.monsterPos.some(m => Math.hypot(m.x - l.x, m.z - l.z) < 7)) chance *= 10; // 괴물 근처 전등은 더 깜빡
        if (l.flick <= 0 && Math.random() < chance * dt) l.flick = 0.25 + Math.random() * (l.broken ? 2 : 1.1);
        if (l.flick > 0) {
          l.flick -= dt;
          if (now > l.next) { l.level = Math.random() < 0.5 ? 0.05 + Math.random() * 0.2 : 0.6 + Math.random() * 0.4; l.next = now + 0.03 + Math.random() * 0.1; }
          if (l.flick <= 0) l.level = l.broken ? 0.55 : 1;
        }
        let lv = l.level;
        if (s.globalFlicker > 0) lv *= (Math.sin(now * 37 + l.x) > 0.2 ? 1 : 0.08);
        if (s.blackout > 0) lv = 0.02;
        l.out = lv;
      });
      world.lamps.forEach((l, i) => {
        const v = 0.12 + 0.88 * l.out;
        tmpC.setRGB(v, v * (l.corridor ? 0.95 : 0.98), v * (l.corridor ? 0.82 : 1));
        world.lampMesh.setColorAt(i, tmpC);
      });
      world.lampMesh.instanceColor.needsUpdate = true;
      // 플레이어 가까운 전등에만 실제 빛 배정
      const px = s.player.x, pz = s.player.z;
      const near = world.lamps.map(l => [l, (l.x - px) ** 2 + (l.z - pz) ** 2]).sort((a, b) => a[1] - b[1]).slice(0, world.lightPool.length);
      world.lightPool.forEach((L, i) => {
        const e = near[i]; if (!e) { L.intensity = 0; return; }
        L.position.x = e[0].x; L.position.z = e[0].z;
        L.intensity = s.cfg.lights.ceiling * e[0].out;
        L.color.setHex(e[0].corridor ? 0xffe9c4 : 0xf2f6ff);
      });
    };

    return world;
  }

  window.WORLD = { build, makeChest, CS, WH };
})();
