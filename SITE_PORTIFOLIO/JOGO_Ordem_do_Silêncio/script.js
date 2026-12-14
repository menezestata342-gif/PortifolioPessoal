/* ORDEM DO SILÊNCIO — fases, zumbis, pistas e 2 jogadores online
   1) mapa e fases  2) cena e luzes  3) construir a fase  4) zumbis  5) pistas e portas
   6) controles e som  7) online  8) loop */
const $ = s => document.querySelector(s);
const T = 4, ALT = 3.2, D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];

// ---------- 1) MAPA E FASES ----------  # parede · A armário · M mesa · B cama · D porta trancada · X barricada · E saída
const BASE = [
  "#####################",
  "#BB.#.AM....#.....BB#",
  "#...#.......#.....B.#",
  "#...........#...M...#",
  "#...#.......#.......#",
  "###.###.#####.#######",
  "#B....#.#...........#",
  "#A....#.#...........#",
  "#.M...........#.....#",
  "#.....#.#.....#.....#",
  "###.###.#######.#####",
  "#BB.....#...........#",
  "#...A...#.......E...#",
  "#BB.....#.........B.#",
  "#####################"
];
// patch = [x, z, tipo] trocados no mapa · esp = espelha o mapa · z = zumbis · vel = velocidade · dig = dígitos do código · neb = escuridão
const NIVEIS = [
  { nome: "Ala dos Pacientes", patch: [], esp: 0, z: 1, vel: 1.2, dig: 5, neb: .06, cor: 0xc8d8ff },
  { nome: "Corredor da Quarentena", patch: [[15, 10, "D"]], esp: 1, z: 2, vel: 1.4, dig: 5, neb: .07, cor: 0xc8e8d0 },
  { nome: "Ala Cirúrgica", patch: [[15, 10, "D"], [7, 5, "X"]], esp: 0, z: 3, vel: 1.6, dig: 5, neb: .08, cor: 0xe0e8b8 },
  { nome: "Necrotério", patch: [[15, 10, "D"], [3, 5, "X"], [7, 5, "X"]], esp: 1, z: 4, vel: 1.8, dig: 5, neb: .09, cor: 0xe8e0b0 },
  { nome: "Laboratório", patch: [[15, 10, "D"], [3, 5, "X"], [7, 5, "X"], [3, 10, "X"]], esp: 0, z: 5, vel: 2, dig: 5, neb: .1, cor: 0xe8c8a0 },
  { nome: "Isolamento", patch: [[15, 10, "D"], [3, 5, "X"], [7, 5, "X"], [3, 10, "X"], [7, 10, "X"]], esp: 1, z: 6, vel: 2.2, dig: 5, neb: .11, cor: 0xe8b0a0 },
  { nome: "Subsolo", patch: [[15, 10, "D"], [3, 5, "X"], [7, 5, "X"], [13, 5, "X"], [3, 10, "X"], [7, 10, "X"]], esp: 0, z: 7, vel: 2.4, dig: 5, neb: .12, cor: 0xf09090 },
  { nome: "Ordem do Silêncio", patch: [[15, 10, "D"], [3, 5, "X"], [7, 5, "X"], [13, 5, "X"], [3, 10, "X"], [7, 10, "X"]], esp: 1, z: 8, vel: 2.6, dig: 5, neb: .135, cor: 0xff6060 }
];
const SPAWNS = [[18, 12], [10, 12], [17, 7], [10, 2], [3, 7], [16, 9], [12, 7], [3, 12]];
const LUZES = [[3, 3], [16, 3], [10, 8], [3, 12], [16, 12]];
const TXT = ["Só seringas vazias e gaze suja.", "Um bilhete: “Ele escuta tudo. Não corram.”", "Prontuários rasgados. Todos com a mesma data.", "Nada aqui... só um cheiro doce e podre.",
  "Um crachá: “Dr. Almeida — Ordem do Silêncio”.", "Pílulas derramadas. Alguém saiu com pressa.", "Um diário: “Eles voltam quando ouvem barulho.”", "Vazio. Marcas de unhas na madeira."];
const NOME = { A: "armário", M: "mesa", B: "cama" };
let grade, nivel = 0, nv, esp = 0, mundo, mov = [], portas = new Map(), inter = [], saida, zumbis = [], luzes = [], est, codigo = [], seedBase = 1;
const mx = x => esp ? 20 - x : x;
const bloq = (x, z) => { const l = grade[z]; return !l || l[x] === undefined || "#AMBDXE".includes(l[x]); };
const solido = (x, z) => bloq(Math.floor(x / T), Math.floor(z / T));
function mover(o, dx, dz, r = .4) {
  const livre = (x, z) => !solido(x - r, z - r) && !solido(x + r, z - r) && !solido(x - r, z + r) && !solido(x + r, z + r);
  if (livre(o.x + dx, o.z)) o.x += dx; if (livre(o.x, o.z + dz)) o.z += dz;
}
// caminho mais curto (BFS): o zumbi contorna paredes e móveis
function rota(ax, az, bx, bz) {
  const sx = ax / T | 0, sz = az / T | 0, tx = bx / T | 0, tz = bz / T | 0, sk = sz * 50 + sx; if (sk === tz * 50 + tx) return { x: bx, z: bz };
  const prev = new Map([[sk, -1]]), q = [[sx, sz]];
  for (let i = 0; i < q.length; i++) { const [x, z] = q[i]; if (x === tx && z === tz) break;
    for (const [a, b] of D4) { const nx = x + a, nz = z + b, k = nz * 50 + nx; if (prev.has(k) || bloq(nx, nz)) continue; prev.set(k, z * 50 + x); q.push([nx, nz]); } }
  let c = tz * 50 + tx; if (!prev.has(c)) return null; while (prev.get(c) !== sk) c = prev.get(c);
  return { x: (c % 50) * T + 2, z: (c / 50 | 0) * T + 2 };
}
function alcance(sx, sz, abre) { const v = new Set([sz * 50 + sx]), q = [[sx, sz]];
  for (let i = 0; i < q.length; i++) { const [x, z] = q[i]; for (const [a, b] of D4) { const nx = x + a, nz = z + b, k = nz * 50 + nx, ch = grade[nz] && grade[nz][nx];
    if (v.has(k) || !(ch === "." || (ch && abre.includes(ch)))) continue; v.add(k); q.push([nx, nz]); } } return v; }
const mb = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const livreAleatoria = () => { for (;;) { const x = 1 + Math.random() * 19 | 0, z = 1 + Math.random() * 13 | 0; if (grade[z][x] === ".") return { x: x * T + 2, z: z * T + 2 }; } };

// ---------- 2) CENA E LUZES ----------
const R = new THREE.WebGLRenderer({ canvas: $("#jogo"), antialias: true });
R.setPixelRatio(Math.min(devicePixelRatio, 2)); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
R.toneMapping = THREE.ACESFilmicToneMapping; R.outputEncoding = THREE.sRGBEncoding;
const cena = new THREE.Scene(); cena.background = new THREE.Color(0x020203); cena.fog = new THREE.FogExp2(0x030405, .08);
cena.add(new THREE.AmbientLight(0x2a3038, .7));
const cam = new THREE.PerspectiveCamera(70, 1, .1, 60); cam.rotation.order = "YXZ"; cena.add(cam);
const lanterna = new THREE.SpotLight(0xfff1d6, 2.8, 28, .5, .55, 1.3); lanterna.castShadow = true; lanterna.shadow.mapSize.set(512, 512); lanterna.shadow.camera.near = .3;
lanterna.target.position.set(0, 0, -1); cam.add(lanterna, lanterna.target);
function resize() { R.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); }
addEventListener("resize", resize); resize();
function tex(desenha, rep, manchas) {
  const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d"); desenha(g);
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * .1})`; g.fillRect(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 4, 2 + Math.random() * 4); }
  for (let i = 0; i < manchas; i++) { const x = Math.random() * 256, y = Math.random() * 256, gr = g.createRadialGradient(x, y, 2, x, y, 25 + Math.random() * 35);
    gr.addColorStop(0, "rgba(70,8,8,.4)"); gr.addColorStop(1, "rgba(70,8,8,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.anisotropy = 4; t.encoding = THREE.sRGBEncoding; return t;
}
const std = (cor, r = .9, m = 0) => new THREE.MeshStandardMaterial({ color: cor, roughness: r, metalness: m });
const matParede = new THREE.MeshStandardMaterial({ roughness: .9, map: tex(g => { g.fillStyle = "#c9ccbe"; g.fillRect(0, 0, 256, 256); g.fillStyle = "#587a6e"; g.fillRect(0, 100, 256, 156);
  g.strokeStyle = "#2c3f38"; g.lineWidth = 2; for (let i = 100; i < 256; i += 39) { g.strokeRect(0, i, 256, 39); for (let j = 0; j < 256; j += 64) g.strokeRect(j, i, 64, 39); } g.fillStyle = "#3a4a44"; g.fillRect(0, 96, 256, 6); }, 1, 6) });
const matChao = new THREE.MeshStandardMaterial({ roughness: .4, map: tex(g => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.fillStyle = (i + j) % 2 ? "#8c8d82" : "#a3a498"; g.fillRect(i * 32, j * 32, 32, 32); } }, 42, 1) });
const matTeto = std(0x555555, 1), matMetal = std(0x7a7f82, .35, .7), matLencol = std(0xcfd0c4, 1), matArm = std(0x56606a, .5, .4), matMad = std(0x4a3426),
  matPorta = std(0x6a3a2a, .6, .3), matCaixa = std(0x7a5a3a), matPapel = new THREE.MeshBasicMaterial({ color: 0xe8dcae });
const caixa = (w, h, d, mat, x, y, z, pai) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; (pai || mundo).add(m); return m; };

// ---------- 3) CONSTRUIR A FASE ----------
// vira o móvel para o lado que tem chão livre (a frente dele fica sempre voltada para o jogador)
function grupo(o) { const g = new THREE.Group(); g.position.set(o.cx, 0, o.cz); mundo.add(g); g.rotation.y = 0;
  for (const [a, b] of D4) if (grade[o.z + b] && grade[o.z + b][o.x + a] === ".") { g.rotation.y = Math.atan2(-a, -b); break; } return g; }
function carregar(n, seed) {
  nivel = n; nv = NIVEIS[n]; seedBase = seed; esp = nv.esp; fim = false; rodando = true; alerta = 0;
  grade = BASE.map(r => [...r]); nv.patch.forEach(([x, z, c]) => grade[z][x] = c); if (esp) grade = grade.map(r => r.reverse());
  if (mundo) cena.remove(mundo); mundo = new THREE.Group(); cena.add(mundo); mov = []; portas = new Map(); luzes = []; zumbis = [];
  cena.fog.density = nv.neb;
  const LW = 21 * T, LD = 15 * T;
  const chao = new THREE.Mesh(new THREE.PlaneGeometry(LW, LD), matChao); chao.rotation.x = -Math.PI / 2; chao.position.set(LW / 2, 0, LD / 2); chao.receiveShadow = true; mundo.add(chao);
  const teto = new THREE.Mesh(new THREE.PlaneGeometry(LW, LD), matTeto); teto.rotation.x = Math.PI / 2; teto.position.set(LW / 2, ALT, LD / 2); mundo.add(teto);
  grade.forEach((lin, z) => lin.forEach((ch, x) => {
    const cx = x * T + 2, cz = z * T + 2, o = { ch, x, z, cx, cz };
    if (ch === "#") caixa(T, ALT, T, matParede, cx, ALT / 2, cz);
    if (ch === "A") { const g = grupo(o), c = (w, h, d, m, x, y, z, p) => caixa(w, h, d, m, x, y, z, p || g);   // armário aberto por dentro: fundo, lados, prateleiras e 2 portas
      c(3.2, .1, 2, matArm, 0, 2.25, 0); c(3.2, .1, 2, matArm, 0, .05, 0); c(.1, 2.3, 2, matArm, -1.55, 1.15, 0); c(.1, 2.3, 2, matArm, 1.55, 1.15, 0); c(3.2, 2.3, .1, matArm, 0, 1.15, .95);
      [.7, 1.4].forEach(y => c(3, .05, 1.8, matMetal, 0, y, 0));
      o.portas = [[-1.6, 1.9], [1.6, -1.9]].map(([hx, ang]) => { const p = new THREE.Group(), lado = -Math.sign(hx); p.position.set(hx, 0, -.95); g.add(p);
        caixa(1.58, 2.3, .08, matArm, lado * .8, 1.15, 0, p); caixa(.08, .35, .08, matMetal, lado * 1.4, 1.15, -.08, p); p.userData.ang = ang; return p; });
      o.p = 0; mov.push(o); }
    if (ch === "M") { const g = grupo(o), c = (w, h, d, m, x, y, z) => caixa(w, h, d, m, x, y, z, g);   // mesa com gaveta que desliza
      c(3, .1, 2.4, matMad, 0, .95, 0); [[-1.3, -1], [1.3, -1], [-1.3, 1], [1.3, 1]].forEach(([a, b]) => c(.12, .9, .12, matMad, a, .45, b));
      o.gaveta = c(1.6, .22, 2, matArm, 0, .78, 0); o.papel = c(.5, .02, .65, matPapel, Math.random() - .5, 1.02, Math.random() - .5); o.p = 0; mov.push(o); }
    if (ch === "B") { caixa(3, .15, 3.2, matMetal, cx, .55, cz); caixa(2.9, .3, 3.1, matLencol, cx, .78, cz); caixa(2.2, .2, .6, matLencol, cx, 1, cz - 1.1);
      [[-1.4, -1.5], [1.4, -1.5], [-1.4, 1.5], [1.4, 1.5]].forEach(([a, b]) => caixa(.08, .5, .08, matMetal, cx + a, .25, cz + b));
      o.papel = caixa(.5, .02, .65, matPapel, cx + (Math.random() - .5), .96, cz + (Math.random() - .5)); mov.push(o); }
    if (ch === "D") { o.mesh = caixa(T, ALT, .4, matPorta, cx, ALT / 2, cz); caixa(.3, .3, .1, new THREE.MeshBasicMaterial({ color: 0xaa1111 }), .6, 0, -.25, o.mesh); portas.set(z * 50 + x, o); }
    if (ch === "X") { o.mesh = new THREE.Group(); mundo.add(o.mesh); o.mesh.position.set(cx, 0, cz);
      for (let i = 0; i < 5; i++) { const c = caixa(1.3, 1.1, 1.3, matCaixa, (Math.random() - .5) * 2.4, .55 + (i > 2 ? 1.1 : 0), (Math.random() - .5) * 1.2, o.mesh); c.rotation.y = Math.random() * 3; }
      caixa(3.6, .2, .1, matMad, 0, 1.4, -.8, o.mesh).rotation.z = .2; portas.set(z * 50 + x, o); }
    if (ch === "E") { caixa(T * .95, ALT * .95, T * .95, matMetal, cx, ALT * .475, cz); caixa(.5, .7, .1, new THREE.MeshBasicMaterial({ color: 0x33ff77 }), cx + 1.2, 1.4, cz - 2.02); saida = o; }
  }));
  inter = [...mov, ...portas.values(), saida];
  LUZES.forEach(([x, z]) => { const px = mx(x) * T + 2, pz = z * T + 2;
    const painel = new THREE.Mesh(new THREE.BoxGeometry(1.6, .08, .5), new THREE.MeshBasicMaterial({ color: nv.cor })); painel.position.set(px, ALT - .05, pz); mundo.add(painel);
    const l = new THREE.PointLight(nv.cor, .9, 11); l.position.set(px, ALT - .4, pz); mundo.add(l); luzes.push({ l, painel }); });

  // sorteio das pistas (mesma semente = mesmo resultado nos dois computadores)
  const rng = mb(seed + n * 977), emb = a => { for (let i = a.length - 1; i > 0; i--) { const j = rng() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  codigo = Array.from({ length: nv.dig }, () => rng() * 10 | 0); est = { chave: false, pe: false, dig: Array(nv.dig).fill(null), notas: [] };
  const ini = [mx(5), 3], r1 = alcance(ini[0], ini[1], ""), r2 = alcance(ini[0], ini[1], "X"), idx = mov.map((_, i) => i);
  const adj = (f, r) => D4.some(([a, b]) => r.has((f.z + b) * 50 + f.x + a));
  const c1 = emb(idx.filter(i => adj(mov[i], r1))), c2 = emb(idx.filter(i => adj(mov[i], r2))), livres = new Set(idx), cont = Array(mov.length).fill(null);
  const pega = l => { const i = l.find(k => livres.has(k)); livres.delete(i); return i; };
  if (nv.patch.some(p => p[2] === "X")) cont[pega(c1)] = { k: "pe" };
  if (nv.patch.some(p => p[2] === "D")) cont[pega(c2)] = { k: "chave" };
  emb([...livres]).slice(0, nv.dig).forEach((i, d) => { cont[i] = { k: "dig", i: d, v: codigo[d] }; });
  mov.forEach((f, i) => f.cont = cont[i] || { k: "txt", s: TXT[rng() * TXT.length | 0] });

  for (let i = 0; i < nv.z; i++) zumbis.push(criarZumbi(i, SPAWNS[i]));
  eu.x = mx(host ? 5 : 6) * T + 2; eu.z = 3 * T + 2; eu.yaw = 0; eu.pitch = 0; eu.y = 0; eu.vy = 0;
  $("#modal").hidden = true; $("#fimtela").hidden = true; hud();
  const t = $("#titulo"); t.textContent = `Fase ${n + 1}: ${nv.nome}`; t.classList.remove("mostra"); void t.offsetWidth; t.classList.add("mostra");
}
function hud() { $("#fase").textContent = `Fase ${nivel + 1}/${NIVEIS.length} — ${nv.nome}`; $("#codigo").textContent = "Código: " + est.dig.map(d => d == null ? "_" : d).join(" ");
  $("#diario").hidden = false;
  $("#lista").innerHTML = est.notas.length ? est.notas.filter((n, i) => n.v || i >= est.notas.length - 3).map(n => `<li>${n.i} ${n.m}</li>`).join("") : '<li class="vazio">Nenhuma pista ainda. Revistem armários, mesas e camas com [E].</li>';
  $("#itens").textContent = (est.chave ? "🗝 Chave  " : "") + (est.pe ? "🔧 Pé de cabra" : ""); }

// ---------- 4) ZUMBIS ----------
function criarZumbi(i, s) {
  const g = new THREE.Group(), pele = std(0x61705a, 1), rou = std(0x8e9486, 1);
  caixa(.6, .9, .35, rou, 0, 1.1, 0, g); caixa(.5, .8, .3, std(0x2a2f35, 1), 0, .4, 0, g); caixa(.32, .34, .32, pele, 0, 1.75, 0, g);
  [-.1, .1].forEach(x => { const o = new THREE.Mesh(new THREE.BoxGeometry(.06, .04, .04), new THREE.MeshBasicMaterial({ color: 0xff2a1a })); o.position.set(x, 1.78, .17); g.add(o); });
  [-.4, .4].forEach(x => caixa(.13, .13, .8, pele, x, 1.35, .4, g));
  if (nivel === NIVEIS.length - 1 && i === 0) g.scale.setScalar(1.3);
  const zb = { g, x: mx(s[0]) * T + 2, z: s[1] * T + 2, t: Math.random(), w: null, p: null, boss: nivel === NIVEIS.length - 1 && i === 0 }; g.position.set(zb.x, 0, zb.z); mundo.add(g); return zb;
}
function zumbisHost(dt, t) {
  const alvos = [eu]; if (remoto) alvos.push(remoto.pos); let matou = false; alerta -= dt;
  zumbis.forEach(zb => {
    let pd = 999, pp; alvos.forEach(p => { const d = Math.hypot(p.x - zb.x, p.z - zb.z); if (d < pd) { pd = d; pp = p; } });
    const caca = alerta > 0 || pd < 8 + nivel * 1.5, sp = nv.vel * (zb.boss ? 1.15 : 1) * (caca ? 1 : .45) * dt;
    zb.t -= dt; if (zb.t <= 0) { zb.t = .3; let d = pp; if (!caca) { if (!zb.w || Math.hypot(zb.w.x - zb.x, zb.w.z - zb.z) < 2) zb.w = livreAleatoria(); d = zb.w; }
      zb.p = rota(zb.x, zb.z, d.x, d.z); if (!zb.p) zb.w = null; }
    if (zb.p) { const dx = zb.p.x - zb.x, dz = zb.p.z - zb.z, L = Math.hypot(dx, dz) || 1, o = { x: zb.x, z: zb.z }; mover(o, dx / L * sp, dz / L * sp, .45); zb.x = o.x; zb.z = o.z; zb.g.rotation.y = Math.atan2(dx, dz); }
    zb.g.position.set(zb.x, 0, zb.z); if (pd < 1) matou = true;
  });
  return matou;
}

// ---------- 5) PISTAS, PORTAS E SENHA ----------
const aviso = (m, ms = 5000) => { $("#aviso").textContent = m; clearTimeout(aviso.t); aviso.t = setTimeout(() => $("#aviso").textContent = "", ms); };
function achar(i, local) {
  const f = mov[i]; if (!f || f.feito) return; f.feito = true; f.abre = true; toque(170, .6, .12, "sawtooth"); if (f.papel) f.papel.visible = false; const c = f.cont; let m;
  if (c.k === "dig") { est.dig[c.i] = c.v; m = `Rabiscado: o ${c.i + 1}º dígito do código é ${c.v}.`; }
  else if (c.k === "chave") { est.chave = true; m = "Uma chave enferrujada! Serve nas portas trancadas."; }
  else if (c.k === "pe") { est.pe = true; m = "Um pé de cabra. Dá para quebrar barricadas."; } else m = c.s;
  est.notas.push({ i: { dig: "🔢", chave: "🗝", pe: "🔧" }[c.k] || "📝", m, v: c.k !== "txt" });
  aviso((local ? "" : "Parceiro: ") + m); toque(900, .2, .2, "triangle"); hud(); if (local) enviar({ t: "a", i });
}
function abrir(o, local) { if (o.removido) return; o.removido = true; mundo.remove(o.mesh); grade[o.z][o.x] = "."; toque(120, .4, .4, "square"); if (local) enviar({ t: "ab", x: o.x, z: o.z }); }
let alvo = null;
function usar() {
  const o = alvo; if (!o || fim || !rodando) return;
  if ("AMB".includes(o.ch)) { if (o.feito) return aviso("Já revistado."); achar(mov.indexOf(o), true); }
  else if (o.ch === "D") { if (!est.chave) return aviso("Trancada. Precisa de uma chave."); abrir(o, true); aviso("A chave gira. A porta se abre."); }
  else if (o.ch === "X") { if (!est.pe) return aviso("Barricada pesada. Precisa de algo para quebrar."); abrir(o, true); aviso("Você derruba a barricada. Fez barulho..."); alerta = Math.max(alerta, 3); }
  else teclado();
}
let ent = "";
function teclado() { ent = ""; $("#modal").hidden = false; document.exitPointerLock?.(); $("#tela").textContent = "_".repeat(nv.dig); }
function digitar(v) {
  if (v === "C") ent = ""; else if (v === "OK") {
    if (ent === codigo.join("")) { $("#modal").hidden = true; host ? passar() : enviar({ t: "ok" }); }
    else { ent = ""; toque(90, .6, .5, "square"); aviso("Senha errada! O barulho atraiu os zumbis."); host ? alerta = 10 : enviar({ t: "alerta" }); }
  } else if (ent.length < nv.dig) ent += v;
  $("#tela").textContent = (ent + "_".repeat(nv.dig)).slice(0, nv.dig);
}
[1, 2, 3, 4, 5, 6, 7, 8, 9, "C", 0, "OK"].forEach(v => { const b = document.createElement("button"); b.textContent = v; b.onclick = () => digitar(String(v)); $("#teclas").append(b); });
$("#fechaAjuda").onclick = () => $("#ajuda").hidden = true;
$("#mx").onclick = () => $("#modal").hidden = true;
function passar() {
  if (nivel + 1 >= NIVEIS.length) return terminar("Vocês escaparam do Hospital Santa Clara. Mas o silêncio ainda está lá dentro.", true, true);
  const s = Math.random() * 1e6 | 0; enviar({ t: "nv", n: nivel + 1, seed: s }); carregar(nivel + 1, s);
}
function terminar(msg, avisar, v) {
  if (fim) return; fim = true; rodando = false; document.exitPointerLock?.(); if (avisar) enviar({ t: "fim", msg, v });
  $("#fimtxt").textContent = msg; const b = $("#again"), espera = !v && conn && !host;
  b.textContent = v ? "Jogar de novo" : espera ? "Aguarde o anfitrião..." : `Tentar de novo (fase ${nivel + 1})`; b.disabled = espera;
  b.onclick = () => { if (v) return location.reload(); const s = Math.random() * 1e6 | 0; enviar({ t: "nv", n: nivel, seed: s }); carregar(nivel, s); };
  $("#fimtela").hidden = false; $("#susto").style.opacity = 0; $("#modal").hidden = true;
}

// ---------- 6) CONTROLES E SOM ----------
const eu = { x: 0, z: 0, y: 0, vy: 0, yaw: 0, pitch: 0 }, teclas = {}; let rodando = false, fim = false, lanternaOn = true, alerta = 0, remoto = null, host = true, conn = null, A;
addEventListener("keydown", e => { teclas[e.code] = true; if (e.code === "Space") e.preventDefault();
  if (e.code === "KeyH") $("#ajuda").hidden = !$("#ajuda").hidden; if (e.key === "Escape") $("#ajuda").hidden = true;
  if (e.code === "KeyF") { lanternaOn = !lanternaOn; lanterna.visible = lanternaOn; } if (e.code === "KeyE") usar();
  if (!$("#modal").hidden) { if (/^\d$/.test(e.key)) digitar(e.key); if (e.key === "Enter") digitar("OK"); if (e.key === "Backspace") digitar("C"); if (e.key === "Escape") $("#modal").hidden = true; } });
addEventListener("keyup", e => teclas[e.code] = false);
$("#jogo").addEventListener("click", () => rodando && $("#modal").hidden && $("#jogo").requestPointerLock?.());
addEventListener("mousemove", e => { if (!rodando || document.pointerLockElement !== $("#jogo")) return; eu.yaw -= e.movementX * .0023; eu.pitch = Math.max(-1.3, Math.min(1.3, eu.pitch - e.movementY * .0023)); });
function toque(f, dur, vol, tipo = "sine") { if (!A) return; const o = A.createOscillator(), g = A.createGain(); o.type = tipo; o.frequency.value = f;
  g.gain.setValueAtTime(vol, A.currentTime); g.gain.exponentialRampToValueAtTime(.0001, A.currentTime + dur); o.connect(g); g.connect(A.destination); o.start(); o.stop(A.currentTime + dur); }
function ambiente() { try { A = new AudioContext(); const f = A.createBiquadFilter(), g = A.createGain(); f.type = "lowpass"; f.frequency.value = 170; g.gain.value = .1;
  [55, 58.5].forEach(h => { const o = A.createOscillator(); o.type = "sawtooth"; o.frequency.value = h; o.connect(f); o.start(); }); f.connect(g); g.connect(A.destination); } catch (e) {} }

// ---------- 7) ONLINE (PeerJS) ----------
const enviar = o => conn && conn.open && conn.send(o);
function criarAvatar() { const g = new THREE.Group(), m = std(0x2c4a6a, .8);
  const c = new THREE.Mesh(new THREE.CylinderGeometry(.3, .3, 1.3, 12), m); c.position.y = .75; g.add(c);
  const h = new THREE.Mesh(new THREE.SphereGeometry(.22, 12, 12), std(0xb08a72)); h.position.y = 1.65; g.add(h);
  const l = new THREE.PointLight(0x88aaff, .9, 7); l.position.set(0, 1.5, -.4); g.add(l); cena.add(g); return g; }
function ligar(c) {
  conn = c;
  c.on("open", () => { remoto = { obj: criarAvatar(), pos: { x: 0, z: 0, yaw: 0 } }; $("#modo").textContent = "Co-op online";
    if (host) { const s = Math.random() * 1e6 | 0; iniciar(s); enviar({ t: "ini", seed: s }); } });
  c.on("data", d => {
    if (d.t === "ini") iniciar(d.seed);
    if (d.t === "p" && remoto) { remoto.pos = d; remoto.obj.position.set(d.x, d.y || 0, d.z); remoto.obj.rotation.y = d.yaw; }
    if (d.t === "z") zumbis.forEach((zb, i) => { if (d.a[i * 3] == null) return; zb.x = d.a[i * 3]; zb.z = d.a[i * 3 + 1]; zb.g.position.set(zb.x, 0, zb.z); zb.g.rotation.y = d.a[i * 3 + 2]; });
    if (d.t === "a") achar(d.i, false);
    if (d.t === "ab") { const o = portas.get(d.z * 50 + d.x); if (o) abrir(o, false); }
    if (d.t === "ok" && host) passar(); if (d.t === "alerta") alerta = 10;
    if (d.t === "nv") carregar(d.n, d.seed); if (d.t === "fim") terminar(d.msg, false, d.v);
  });
  c.on("close", () => aviso("Seu parceiro desconectou.", 9000));
}
function novaSala() {
  const cod = Array.from({ length: 4 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZ"[Math.random() * 24 | 0]).join(""), p = new Peer("ordemsilencio4-" + cod); host = true;
  p.on("open", () => $("#status").textContent = `Código da sala: ${cod}. Passe para seu amigo e aguarde...`); p.on("connection", ligar);
  p.on("error", e => e.type === "unavailable-id" ? novaSala() : $("#status").textContent = "Erro de conexão: " + e.type);
}
$("#criar").onclick = () => { $("#status").textContent = "Criando sala..."; novaSala(); };
$("#entrar").onclick = () => { const cod = $("#cod").value.trim().toUpperCase(); if (cod.length !== 4) return; $("#status").textContent = "Conectando..."; host = false;
  const p = new Peer(); p.on("open", () => ligar(p.connect("ordemsilencio4-" + cod))); p.on("error", () => $("#status").textContent = "Sala não encontrada. Confira o código."); };
$("#um").onclick = () => { host = true; iniciar(Math.random() * 1e6 | 0); };

// ---------- 8) LOOP ----------
let ult = 0, passo = 0, rede = 0, bate = 0, gem = 3, comecou = false;
function iniciar(seed) { if (comecou) return; comecou = true; $("#menu").hidden = true; $("#hud").hidden = false; ambiente(); carregar(0, seed);
  aviso("Clique na tela para olhar com o mouse. Revistem os móveis: [E]", 8000); ult = performance.now(); requestAnimationFrame(loop); }
function loop(t) {
  requestAnimationFrame(loop); if (!rodando) { R.render(cena, cam); return; }
  const dt = Math.min((t - ult) / 1000, .05); ult = t;
  const corre = teclas.ShiftLeft ? 1.6 : 1, v = 2.8 * corre * dt;
  const f = (teclas.KeyW || teclas.ArrowUp ? 1 : 0) - (teclas.KeyS || teclas.ArrowDown ? 1 : 0), l = (teclas.KeyD ? 1 : 0) - (teclas.KeyA ? 1 : 0);
  eu.yaw += ((teclas.ArrowLeft ? 1 : 0) - (teclas.ArrowRight ? 1 : 0)) * 1.8 * dt;
  const n = Math.hypot(f, l) || 1, s = Math.sin(eu.yaw), c = Math.cos(eu.yaw); mover(eu, (-s * f + c * l) / n * v, (-c * f - s * l) / n * v);
  if (teclas.Space && eu.y <= 0 && rodando) eu.vy = 4.3;   // pular
  const noAr = eu.y > 0 || eu.vy > 0; eu.vy -= 11 * dt; eu.y = Math.max(0, eu.y + eu.vy * dt); if (eu.y === 0 && eu.vy < 0) { eu.vy = 0; if (noAr) toque(60, .15, .3, "triangle"); }
  const anda = (f || l) && eu.y === 0; if (anda) { passo += dt; if (passo > (corre > 1 ? .32 : .5)) { passo = 0; toque(70 + Math.random() * 20, .12, .25, "triangle"); } }
  cam.position.set(eu.x, 1.65 + eu.y + (anda ? Math.sin(t / (corre > 1 ? 110 : 170)) * .04 : 0), eu.z); cam.rotation.set(eu.pitch, eu.yaw, 0);

  // o que está na frente do jogador para interagir (tecla E)
  alvo = null; let bd = 3.4; const fx = -s, fz = -c;
  inter.forEach(o => { if (o.removido) return; const dx = o.cx - eu.x, dz = o.cz - eu.z, d = Math.hypot(dx, dz); if (d < bd && (dx * fx + dz * fz) / d > .3) { bd = d; alvo = o; } });
  const dica = $("#dica"); dica.hidden = !alvo || !$("#modal").hidden;
  if (alvo) dica.textContent = "AMB".includes(alvo.ch) ? (alvo.feito ? `${NOME[alvo.ch]} (já revistado)` : `[E] Revistar ${NOME[alvo.ch]}`) : alvo.ch === "D" ? "[E] Porta trancada" : alvo.ch === "X" ? "[E] Barricada" : "[E] Painel da saída";
  mov.forEach(f => { if (f.papel && f.papel.visible) f.papel.rotation.y += dt;
    if (f.abre && f.p < 1) { f.p = Math.min(1, f.p + dt * 1.5); const e = 1 - Math.pow(1 - f.p, 3);   // animação de abrir portas e gaveta
      if (f.portas) f.portas.forEach(d => d.rotation.y = d.userData.ang * e); if (f.gaveta) f.gaveta.position.z = -e; } });

  if (host && zumbisHost(dt, t)) return terminar("Os zumbis pegaram vocês.", true, false);
  zumbis.forEach((zb, i) => { zb.g.children[0].rotation.z = Math.sin(t / 220 + i) * .08; });
  let dm = 99; zumbis.forEach(zb => dm = Math.min(dm, Math.hypot(eu.x - zb.x, eu.z - zb.z)));
  const prox = Math.max(0, 1 - dm / 10); $("#susto").style.opacity = prox;
  bate -= dt; if (prox > .05 && bate < 0) { bate = 1.1 - prox * .6; toque(55, .15, .6); setTimeout(() => toque(48, .15, .45), 170); }
  gem -= dt; if (gem < 0) { gem = 2 + Math.random() * 3; if (dm < 14) toque(75 + Math.random() * 30, .9, .1 + prox * .2, "sawtooth"); }

  luzes.forEach((o, i) => { const k = Math.random() < .035 + nivel * .01 ? .05 : .8 + Math.sin(t / 300 + i * 2) * .15; o.l.intensity = k; o.painel.material.color.setScalar(.2 + k * .8); });
  rede -= dt; if (rede < 0) { rede = .066; enviar({ t: "p", x: eu.x, y: eu.y, z: eu.z, yaw: eu.yaw }); if (host) enviar({ t: "z", a: zumbis.flatMap(z => [z.x, z.z, z.g.rotation.y]) }); }
  R.render(cena, cam);
}

// ===== ACRESCENTADO: BICHOS (ratos e morcegos) =====
let bichos = [];

function criarBicho(tipo) {
  const g = new THREE.Group();
  const pelo = std(tipo === "rato" ? 0x3b3330 : 0x15131a, 1);
  const olho = new THREE.MeshBasicMaterial({ color: 0xff2a1a });
  const b = { tipo, g, x: 0, z: 0, ang: Math.random() * 6.28, t: 0, parado: false, asas: [], fase: Math.random() * 10, voo: 2.1 + Math.random() * .6 };

  if (tipo === "rato") {
    caixa(.28, .2, .55, pelo, 0, .14, 0, g);                 // corpo
    caixa(.18, .15, .2, pelo, 0, .14, .34, g);               // cabeça
    caixa(.04, .04, .45, std(0x7a5a5a, 1), 0, .1, -.48, g); // rabo
    [-.05, .05].forEach(x => { const o = new THREE.Mesh(new THREE.BoxGeometry(.03, .03, .02), olho); o.position.set(x, .18, .45); g.add(o); });
  } else {
    caixa(.14, .12, .3, pelo, 0, 0, 0, g);                   // corpo
    [-1, 1].forEach(l => {                                   // asas
      const asa = new THREE.Group(); asa.position.set(l * .07, .02, 0); g.add(asa);
      caixa(.55, .02, .3, pelo, l * .28, 0, 0, asa); b.asas.push({ asa, l });
    });
    [-.03, .03].forEach(x => { const o = new THREE.Mesh(new THREE.BoxGeometry(.02, .02, .02), olho); o.position.set(x, .03, .16); g.add(o); });
  }

  const p = livreAleatoria(); b.x = p.x; b.z = p.z;
  g.position.set(b.x, tipo === "rato" ? 0 : b.voo, b.z);
  mundo.add(g);
  return b;
}

function atualizarBichos(dt, t) {
  bichos.forEach(b => {
    const dp = Math.hypot(eu.x - b.x, eu.z - b.z);
    let vel;
    b.t -= dt;

    if (b.tipo === "rato") {
      const foge = dp < 5;                                    // rato foge de você
      if (b.t <= 0) {
        b.t = foge ? .3 : 1 + Math.random() * 2;
        b.ang = foge ? Math.atan2(b.x - eu.x, b.z - eu.z) + (Math.random() - .5) * .8 : b.ang + (Math.random() - .5) * 2.5;
        b.parado = !foge && Math.random() < .3;
      }
      vel = b.parado ? 0 : foge ? 3.4 : 1.1;
      if (dp < 6 && Math.random() < dt * .4) toque(2200 + Math.random() * 800, .07, .06, "square");   // guincho
    } else {
      if (b.t <= 0) { b.t = 1 + Math.random() * 2; b.ang += (Math.random() - .5) * 2.2; }
      vel = 2.6;
      b.asas.forEach(a => a.asa.rotation.z = a.l * Math.sin(t / 45 + b.fase) * .7);                   // bater de asas
    }

    const dx = Math.sin(b.ang) * vel * dt, dz = Math.cos(b.ang) * vel * dt, o = { x: b.x, z: b.z };
    mover(o, dx, dz, .25);
    if (vel > 0 && Math.hypot(o.x - b.x, o.z - b.z) < vel * dt * .5) { b.ang += 1.5 + Math.random(); b.t = .2; }   // bateu na parede: vira
    b.x = o.x; b.z = o.z;

    b.g.position.set(b.x, b.tipo === "rato" ? 0 : b.voo + Math.sin(t / 400 + b.fase) * .25, b.z);
    b.g.rotation.y = b.ang;
  });
}

// liga os bichos ao jogo sem mexer no código original
const _carregarOriginal = carregar;
carregar = function (n, seed) {
  _carregarOriginal(n, seed);
  bichos = [];
  for (let i = 0; i < 4 + n; i++) bichos.push(criarBicho("rato"));              // 4 ratos na fase 1, +1 por fase
  for (let i = 0; i < 1 + Math.floor(n / 2); i++) bichos.push(criarBicho("morcego"));
};

const _loopOriginal = loop;
let _ultBichos = 0;
loop = function (t) {
  _loopOriginal(t);
  if (rodando) atualizarBichos(Math.min((t - _ultBichos) / 1000, .05), t);
  _ultBichos = t;
};

// ===== ACRESCENTADO: INTERAÇÃO NO CO-OP =====
const MSGS = { Digit1: "Venha aqui!", Digit2: "Cuidado, zumbi perto!", Digit3: "Achei uma pista!", Digit4: "Corre!" };
const estiloCoop = "position:fixed;z-index:3;pointer-events:none;text-shadow:0 0 6px #000;";

// caixa das mensagens (canto inferior direito)
const chatBox = document.createElement("div");
chatBox.style.cssText = estiloCoop + "right:1rem;bottom:1rem;display:grid;gap:.4rem;justify-items:end;max-width:20rem;";
document.body.append(chatBox);

function mostrarMsg(quem, texto, cor) {
  const m = document.createElement("div");
  m.textContent = quem + ": " + texto;
  m.style.cssText = `padding:.4rem .8rem;background:#000c;border-right:3px solid ${cor};color:#e8c9a0;`;
  chatBox.append(m);
  while (chatBox.children.length > 4) chatBox.firstChild.remove();
  setTimeout(() => m.remove(), 6000);
}

// seta que aponta para o parceiro
const seta = document.createElement("div");
seta.style.cssText = estiloCoop + "right:1rem;top:5rem;text-align:center;display:none;color:#4fd1e5;";
seta.innerHTML = '<div style="font-size:2rem;line-height:1">⬆</div><div style="font-size:.85rem"></div>';
document.body.append(seta);
const setaIcone = seta.children[0], setaTexto = seta.children[1];

// marcador de lugar (visível através das paredes)
const rc = new THREE.Raycaster();
function marcar(x, z, cor) {
  const mat = new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: .85, depthTest: false, fog: false });
  const m = new THREE.Group();
  const raio = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, 3, 8), mat); raio.position.y = 1.5;
  const bola = new THREE.Mesh(new THREE.SphereGeometry(.22, 12, 12), mat); bola.position.y = .25;
  [raio, bola].forEach(o => { o.renderOrder = 999; o.userData.marca = true; m.add(o); });
  m.position.set(x, 0, z);
  mundo.add(m);
  setTimeout(() => m.parent && m.parent.remove(m), 8000);
}

function pingar() {
  cam.updateMatrixWorld();
  rc.setFromCamera({ x: 0, y: 0 }, cam);
  const hit = rc.intersectObjects(mundo.children, true).find(h => h.object.isMesh && !h.object.userData.marca && h.distance > .5);
  let p;
  if (hit) p = hit.point;
  else { const v = new THREE.Vector3(); cam.getWorldDirection(v); p = cam.position.clone().addScaledVector(v, 10); }
  marcar(p.x, p.z, 0xffd24a);
  enviar({ t: "ping", x: p.x, z: p.z });
  mostrarMsg("Você", "marcou um lugar 📍", "#8a0f14");
  toque(1200, .2, .15, "triangle");
}

addEventListener("keydown", e => {
  if (e.repeat || !rodando || fim || !conn || !conn.open) return;
  if (!$("#modal").hidden || !$("#ajuda").hidden) return;
  if (MSGS[e.code]) {
    enviar({ t: "chat", m: MSGS[e.code] });
    mostrarMsg("Você", MSGS[e.code], "#8a0f14");
    toque(500, .1, .1, "triangle");
  }
  if (e.code === "KeyQ") pingar();
});

// recebe as mensagens e marcações do parceiro (sem mexer no código original)
const _ligarOriginal = ligar;
ligar = function (c) {
  _ligarOriginal(c);
  c.on("open", () => aviso("Co-op: teclas 1 a 4 mandam mensagens · Q marca um lugar para o parceiro", 10000));
  c.on("data", d => {
    if (d.t === "chat" && typeof d.m === "string") {
      mostrarMsg("Parceiro", d.m.slice(0, 60), "#4fd1e5");
      toque(700, .12, .12, "triangle");
    }
    if (d.t === "ping" && Number.isFinite(d.x) && Number.isFinite(d.z)) {
      marcar(d.x, d.z, 0x4fd1e5);
      mostrarMsg("Parceiro", "marcou um lugar 📍", "#4fd1e5");
      toque(1200, .2, .15, "triangle");
    }
  });
};

// seta do parceiro + alerta de zumbi perto dele
let avisoZ = 0;
function atualizarCoop(dt) {
  if (!remoto || remoto.pos.y === undefined) { seta.style.display = "none"; return; }
  const dx = remoto.pos.x - eu.x, dz = remoto.pos.z - eu.z, d = Math.hypot(dx, dz);
  const s = Math.sin(eu.yaw), c = Math.cos(eu.yaw);
  const ang = Math.atan2(dx * c - dz * s, -dx * s - dz * c);
  setaIcone.style.transform = `rotate(${ang}rad)`;
  setaTexto.textContent = `Parceiro · ${d.toFixed(0)} m`;
  seta.style.display = d > 5 ? "block" : "none";

  avisoZ -= dt;
  if (avisoZ <= 0 && zumbis.some(zb => Math.hypot(zb.x - remoto.pos.x, zb.z - remoto.pos.z) < 6)) {
    avisoZ = 6;
    aviso("⚠ Tem um zumbi perto do seu parceiro!", 3000);
    toque(300, .25, .15, "square");
  }
}

const _loopCoop = loop;
let _ultCoop = 0;
loop = function (t) {
  _loopCoop(t);
  const dt = Math.min((t - _ultCoop) / 1000, .05);
  _ultCoop = t;
  if (rodando) atualizarCoop(dt);
};

// ===== ACRESCENTADO: CONTROLES DE TOQUE (CELULAR) =====
const _celular = matchMedia("(pointer: coarse)").matches || /Android|iPhone|iPad|iPod|Mobi/i.test(navigator.userAgent);

if (_celular) {
  // modo leve: menos peso para o celular aguentar
  R.setPixelRatio(1);
  lanterna.castShadow = false;
  resize();

  const estilo = document.createElement("style");
  estilo.textContent = `
    #jogo { touch-action: none; }
    .tc { position: fixed; z-index: 3; display: none; touch-action: none; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; }
    #tc-base { left: 5vmin; bottom: 7vmin; width: 30vmin; height: 30vmin; border-radius: 50%; background: #0006; border: 2px solid #8a0f1499; }
    #tc-knob { position: absolute; left: 50%; top: 50%; width: 13vmin; height: 13vmin; margin: -6.5vmin 0 0 -6.5vmin; border-radius: 50%; background: #8a0f14aa; border: 2px solid #d9d4c7aa; pointer-events: none; }
    .tc-btn { width: 15vmin; height: 15vmin; border-radius: 50%; background: #0008; border: 2px solid #8a0f14; color: #d9d4c7; font: bold 4vmin Georgia, serif; align-items: center; justify-content: center; }
    .tc-btn.on { background: #8a0f14; }
    #tc-tela { width: 10vmin; height: 10vmin; font-size: 5vmin; }
  `;
  document.head.append(estilo);

  const mk = (id, cls, txt) => { const d = document.createElement("div"); d.id = id; d.className = cls; if (txt) d.textContent = txt; document.body.append(d); return d; };
  document.addEventListener("contextmenu", e => { if (e.target.closest(".tc") || e.target.id === "jogo") e.preventDefault(); });

  // ---- direcional (andar / correr) ----
  const base = mk("tc-base", "tc"), knob = document.createElement("div");
  knob.id = "tc-knob"; base.append(knob);
  let jid = null;
  const TECLAS_MOV = ["KeyW", "KeyA", "KeyS", "KeyD", "ShiftLeft"];
  const soltarJoy = () => { TECLAS_MOV.forEach(k => teclas[k] = false); knob.style.transform = ""; jid = null; };
  const moverJoy = t => {
    const r = base.getBoundingClientRect(), R0 = r.width / 2;
    let dx = t.clientX - (r.left + R0), dy = t.clientY - (r.top + R0);
    const d = Math.hypot(dx, dy), k = d > R0 ? R0 / d : 1; dx *= k; dy *= k;
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    const nx = dx / R0, ny = dy / R0;
    teclas.KeyW = ny < -.3; teclas.KeyS = ny > .3; teclas.KeyA = nx < -.3; teclas.KeyD = nx > .3;
    teclas.ShiftLeft = Math.hypot(nx, ny) > .95;   // empurrou até o fim = corre
  };
  base.addEventListener("touchstart", e => { e.preventDefault(); const t = e.changedTouches[0]; jid = t.identifier; moverJoy(t); }, { passive: false });
  base.addEventListener("touchmove", e => { e.preventDefault(); for (const t of e.changedTouches) if (t.identifier === jid) moverJoy(t); }, { passive: false });
  const fimJoy = e => { for (const t of e.changedTouches) if (t.identifier === jid) soltarJoy(); };
  base.addEventListener("touchend", fimJoy); base.addEventListener("touchcancel", fimJoy);

  // ---- arrastar o dedo na tela para olhar ----
  const tela = $("#jogo"); let lid = null, lx = 0, ly = 0;
  tela.addEventListener("touchstart", e => { if (!rodando || lid !== null) return; const t = e.changedTouches[0]; lid = t.identifier; lx = t.clientX; ly = t.clientY; }, { passive: true });
  tela.addEventListener("touchmove", e => {
    e.preventDefault();
    for (const t of e.changedTouches) if (t.identifier === lid) {
      eu.yaw -= (t.clientX - lx) * .005;
      eu.pitch = Math.max(-1.3, Math.min(1.3, eu.pitch - (t.clientY - ly) * .005));
      lx = t.clientX; ly = t.clientY;
    }
  }, { passive: false });
  const fimOlhar = e => { for (const t of e.changedTouches) if (t.identifier === lid) lid = null; };
  tela.addEventListener("touchend", fimOlhar); tela.addEventListener("touchcancel", fimOlhar);

  // ---- botões ----
  const botao = (id, txt, dir, baixo, press, solta) => {
    const b = mk(id, "tc tc-btn", txt); b.style.right = dir; b.style.bottom = baixo;
    b.addEventListener("touchstart", e => { e.preventDefault(); b.classList.add("on"); press(); }, { passive: false });
    const fim = e => { e.preventDefault(); b.classList.remove("on"); solta && solta(); };
    b.addEventListener("touchend", fim, { passive: false }); b.addEventListener("touchcancel", fim, { passive: false });
    return b;
  };
  botao("tc-e", "E", "6vmin", "10vmin", () => usar());
  botao("tc-pulo", "PULO", "23vmin", "5vmin", () => teclas.Space = true, () => teclas.Space = false);
  botao("tc-lan", "🔦", "6vmin", "28vmin", () => { lanternaOn = !lanternaOn; lanterna.visible = lanternaOn; });
  const bPing = botao("tc-ping", "📍", "23vmin", "24vmin", () => { if (typeof pingar === "function") pingar(); });

  // tela cheia + horizontal
  const bTela = mk("tc-tela", "tc tc-btn", "⛶");
  bTela.style.left = "50%"; bTela.style.bottom = "2vmin"; bTela.style.marginLeft = "-5vmin";
  bTela.addEventListener("touchstart", e => {
    e.preventDefault();
    const el = document.documentElement;
    (el.requestFullscreen ? el.requestFullscreen() : Promise.resolve())
      .then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock("landscape"))
      .catch(() => {});
  }, { passive: false });

  // mostra os controles só durante o jogo
  setInterval(() => {
    const jogando = rodando && !fim && $("#modal").hidden && $("#ajuda").hidden && $("#fimtela").hidden && $("#aviso-mobile")?.hidden !== false;
    document.querySelectorAll(".tc").forEach(el => el.style.display = jogando ? (el.classList.contains("tc-btn") ? "flex" : "block") : "none");
    if (!(conn && conn.open && typeof pingar === "function")) bPing.style.display = "none";
    if (!jogando) soltarJoy();
  }, 250);
}

// ===== ACRESCENTADO: ARMAS (faca, pistola, espingarda) + MAPA DO AMIGO =====
const ARMAS = [
  { n: "Faca", ic: "🔪", cd: .5, alc: 2.4, dano: 1, raio: .9, balas: 0 },
  { n: "Pistola", ic: "🔫", cd: .32, alc: 40, dano: 1.5, raio: .5, balas: 1 },
  { n: "Espingarda", ic: "💥", cd: .9, alc: 14, dano: .9, raio: .5, balas: 2, pel: 6, aber: .07 }
];
let armaAtual = 1, municao = 20, cdArma = 0, recuo = 0, atirando = false, caixasMun = [], fxList = [], acertoT = 0, mapaOn = true, semBalaT = 0;
const _ehCel = matchMedia("(pointer: coarse)").matches;
const _bs = () => typeof bichos !== "undefined" ? bichos : [];
const rcArma = new THREE.Raycaster();

// ---------- arma na mão (primeira pessoa) ----------
const vm = new THREE.Group(); vm.position.set(.26, -.24, -.5); cam.add(vm);
const parteVM = (w, h, d, mat, x, y, z, pai) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.frustumCulled = false; pai.add(m); return m; };
const matAco = std(0xb8bcc2, .25, .9), matFerro = std(0x1c1f23, .35, .8), matMadeira = std(0x5a3a26, .8);
const modelos = [new THREE.Group(), new THREE.Group(), new THREE.Group()];
parteVM(.035, .05, .16, matFerro, 0, 0, .02, modelos[0]); parteVM(.015, .055, .3, matAco, 0, .01, -.2, modelos[0]);
parteVM(.05, .07, .26, matFerro, 0, 0, -.1, modelos[1]); parteVM(.045, .13, .06, matFerro, 0, -.09, .02, modelos[1]);
parteVM(.045, .045, .75, matFerro, 0, .02, -.3, modelos[2]); parteVM(.06, .06, .22, matMadeira, 0, -.03, -.25, modelos[2]);
parteVM(.06, .09, .3, matFerro, 0, -.02, .05, modelos[2]); parteVM(.05, .08, .3, matMadeira, 0, -.04, .3, modelos[2]);
modelos.forEach(m => vm.add(m));
const lampTiro = new THREE.PointLight(0xffc870, 0, 12); lampTiro.position.set(0, 0, -1); cam.add(lampTiro);

function selecionarArma(i) {
  armaAtual = (i + 3) % 3; modelos.forEach((m, k) => m.visible = k === armaAtual);
  cdArma = Math.max(cdArma, .2); toque(400, .05, .1, "square");
}
selecionarArma(1);

// ---------- interface: mira, arma/munição, mapa ----------
const mira = document.createElement("div");
mira.style.cssText = "position:fixed;left:50%;top:50%;width:6px;height:6px;margin:-3px 0 0 -3px;border-radius:50%;background:#d9d4c7cc;z-index:3;pointer-events:none;display:none;";
document.body.append(mira);

const armaHud = document.createElement("div");
armaHud.style.cssText = "position:fixed;z-index:3;pointer-events:none;text-shadow:0 0 6px #000;padding:.4rem .8rem;background:#000a;border-left:3px solid #8a0f14;color:#e8c9a0;display:none;left:1rem;bottom:" + (_ehCel ? "40vmin" : "1rem") + ";";
document.body.append(armaHud);

const CEL = _ehCel ? 5 : 9;
const mapaCv = document.createElement("canvas"); mapaCv.width = 21 * CEL; mapaCv.height = 15 * CEL + 16;
mapaCv.style.cssText = "position:fixed;z-index:3;pointer-events:none;right:" + (_ehCel ? ".5rem" : "1rem") + ";top:5rem;background:#000b;border:1px solid #8a0f14;display:none;";
document.body.append(mapaCv);
const mapaCtx = mapaCv.getContext("2d");

function desenharMapa() {
  const c = mapaCtx, W = mapaCv.width;
  c.clearRect(0, 0, W, mapaCv.height);
  for (let z = 0; z < 15; z++) for (let x = 0; x < 21; x++) {
    const ch = grade[z][x];
    c.fillStyle = ch === "#" ? "#4a515a" : ch === "D" ? "#c22" : ch === "X" ? "#d80" : ch === "E" ? "#2d6" : "AMB".includes(ch) ? "#2a3038" : "#0b0d10";
    c.fillRect(x * CEL, z * CEL, CEL, CEL);
  }
  const P = (wx, wz) => [wx / T * CEL, wz / T * CEL];
  const seta2 = (wx, wz, yaw, cor, r) => {
    const [x, y] = P(wx, wz), fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    c.fillStyle = cor; c.beginPath();
    c.moveTo(x + fx * r * 1.6, y + fz * r * 1.6);
    c.lineTo(x - fz * r * .9 - fx * r * .7, y + fx * r * .9 - fz * r * .7);
    c.lineTo(x + fz * r * .9 - fx * r * .7, y - fx * r * .9 - fz * r * .7);
    c.closePath(); c.fill();
  };
  const parc = remoto && remoto.pos && remoto.pos.y !== undefined ? remoto.pos : null;
  // zumbis só aparecem quando estão perto de alguém
  zumbis.forEach(zb => {
    if (zb.morto) return;
    const perto = Math.hypot(zb.x - eu.x, zb.z - eu.z) < 12 || (parc && Math.hypot(zb.x - parc.x, zb.z - parc.z) < 12);
    if (!perto) return;
    const [x, y] = P(zb.x, zb.z); c.fillStyle = "#f33"; c.beginPath(); c.arc(x, y, CEL * .4, 0, 7); c.fill();
  });
  if (parc) {
    const [x, y] = P(parc.x, parc.z);
    c.strokeStyle = "#4fd1e5"; c.lineWidth = 1; c.beginPath(); c.arc(x, y, CEL * 1.1, 0, 7); c.stroke();
    seta2(parc.x, parc.z, parc.yaw || 0, "#4fd1e5", CEL * .6);
  }
  seta2(eu.x, eu.z, eu.yaw, "#ffffff", CEL * .6);
  c.font = (_ehCel ? 8 : 10) + "px sans-serif"; c.textBaseline = "middle";
  const ty = 15 * CEL + 8;
  c.fillStyle = "#fff"; c.fillText("● você", 4, ty);
  c.fillStyle = "#4fd1e5";
  c.fillText(parc ? "● amigo " + Math.hypot(parc.x - eu.x, parc.z - eu.z).toFixed(0) + " m" : "● amigo: --", W * .4, ty);
}

// ---------- tiro ----------
function danoZumbi(i, d, dx, dz, e) {
  const zb = zumbis[i]; if (!zb || zb.morto) return;
  d = Math.min(3, Math.max(0, d)); e = Math.min(1.5, Math.max(0, e));
  if (zb.hp === undefined) zb.hp = zb.boss ? 14 : 3 + Math.floor(nivel / 2);
  zb.hp -= d;
  const L = Math.hypot(dx, dz) || 1, o = { x: zb.x, z: zb.z };
  mover(o, dx / L * e, dz / L * e, .45); zb.x = o.x; zb.z = o.z;
  if (zb.hp <= 0) {
    zb.morto = true; zb.p = null; zb.x = zb.z = -1000; zb.g.visible = false; zb.g.position.set(-1000, 0, -1000);
    aviso("Zumbi eliminado!", 1800);
  }
}
const aplicarDano = (i, d, dx, dz, e) => host ? danoZumbi(i, d, dx, dz, e) : enviar({ t: "dano", i, d, dx, dz, e });

function faisca(x, y, z, cor) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(.15, 8, 8), new THREE.MeshBasicMaterial({ color: cor }));
  m.position.set(x, y, z); mundo.add(m); fxList.push({ m, t: .25 });
}

function disparo(o, d, a, alvosG) {
  rcArma.set(o, d); rcArma.far = a.alc;
  const ehAlvo = ob => { while (ob) { if (alvosG.has(ob)) return true; ob = ob.parent; } return false; };
  const h = rcArma.intersectObjects(mundo.children, true).find(h => h.object.isMesh && !h.object.userData.marca && !ehAlvo(h.object) && h.distance > .05);
  let bt = h ? h.distance : a.alc, melhor = null;
  const teste = (cx, cy, cz, r, tipo, i) => {
    const vx = cx - o.x, vy = cy - o.y, vz = cz - o.z, tca = vx * d.x + vy * d.y + vz * d.z;
    if (tca < 0 || tca > bt) return;
    if (vx * vx + vy * vy + vz * vz - tca * tca > r * r) return;
    bt = tca; melhor = { tipo, i, x: cx, y: cy, z: cz };
  };
  zumbis.forEach((zb, i) => { if (zb.morto) return; const s = zb.boss ? 1.3 : 1; [.5, 1, 1.5].forEach(y => teste(zb.x, y * s, zb.z, a.raio * s, "z", i)); });
  _bs().forEach((b, i) => teste(b.x, b.tipo === "rato" ? .15 : b.g.position.y, b.z, b.tipo === "rato" ? .45 : .55, "b", i));
  if (!melhor) return 0;
  if (melhor.tipo === "z") { aplicarDano(melhor.i, a.dano, d.x, d.z, a.pel ? 1 : a.balas ? .35 : .5); faisca(melhor.x, 1.1, melhor.z, 0xaa0000); }
  else { const b = _bs()[melhor.i]; if (b) { mundo.remove(b.g); _bs().splice(melhor.i, 1); faisca(melhor.x, melhor.y, melhor.z, 0x880000); } }
  return 1;
}

function atirar() {
  const a = ARMAS[armaAtual];
  if (a.balas > municao) {
    cdArma = .35; toque(120, .05, .2, "square");
    if (semBalaT <= 0) { aviso("Sem munição! Use a faca (Z) ou ache caixas verdes.", 2500); semBalaT = 2; }
    return;
  }
  municao -= a.balas; cdArma = a.cd; recuo = 1;
  if (armaAtual === 0) toque(1100, .07, .12, "sawtooth");
  else if (armaAtual === 1) { toque(160, .12, .5, "sawtooth"); toque(70, .18, .5, "square"); }
  else { toque(110, .25, .7, "sawtooth"); toque(45, .35, .7, "square"); }
  if (a.balas) { lampTiro.intensity = 3; if (host) alerta = Math.max(alerta, 2.5); enviar({ t: "tiro" }); }
  cam.updateMatrixWorld();
  const o = cam.getWorldPosition(new THREE.Vector3()), base = cam.getWorldDirection(new THREE.Vector3());
  const alvosG = new Set([...zumbis.map(z => z.g), ..._bs().map(b => b.g)]);
  let acertos = 0;
  for (let p = 0; p < (a.pel || 1); p++) {
    const d = base.clone();
    if (a.aber) { d.x += (Math.random() - .5) * a.aber * 2; d.y += (Math.random() - .5) * a.aber * 2; d.z += (Math.random() - .5) * a.aber * 2; d.normalize(); }
    acertos += disparo(o, d, a, alvosG);
  }
  if (acertos) { acertoT = .15; toque(180, .08, .3, "square"); }
}

// ---------- caixas de munição ----------
function criarMunicao() {
  const g = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(.45, .28, .3), new THREE.MeshBasicMaterial({ color: 0x4cff6a }));
  m.userData.marca = true; g.add(m);
  const p = livreAleatoria(); g.position.set(p.x, .4, p.z); mundo.add(g);
  caixasMun.push({ g, x: p.x, z: p.z, f: Math.random() * 6 });
}
const _carregarArmas = carregar;
carregar = function (n, seed) {
  _carregarArmas(n, seed);
  caixasMun = []; fxList = [];
  for (let i = 0; i < 7; i++) criarMunicao();
  municao = Math.max(municao, n === 0 ? 20 : 14);
  if (n === 0) setTimeout(() => aviso("Armas: clique atira · R troca · Z faca · X pistola · C espingarda · M mapa", 9000), 8500);
};

// ---------- atualização a cada quadro ----------
let _mapaT = 0, _hudTxt = "";
function atualizarArmas(dt, t) {
  const vivo = rodando && !fim && comecou;
  const ativo = vivo && $("#modal").hidden && $("#ajuda").hidden;
  vm.visible = ativo; mira.style.display = ativo ? "block" : "none";
  armaHud.style.display = vivo ? "block" : "none";
  mapaCv.style.display = vivo && mapaOn ? "block" : "none";
  if (typeof seta !== "undefined" && mapaOn) seta.style.display = "none";   // o mapa já mostra o amigo
  if (!vivo) { atirando = false; return; }

  const txt = ARMAS[armaAtual].ic + " " + ARMAS[armaAtual].n + "  ·  Munição: " + municao;
  if (txt !== _hudTxt) { armaHud.textContent = txt; _hudTxt = txt; }
  _mapaT -= dt; if (mapaOn && _mapaT <= 0) { _mapaT = .066; desenharMapa(); }
  if (!ativo) { atirando = false; return; }

  cdArma -= dt; semBalaT -= dt; recuo = Math.max(0, recuo - dt * 5);
  if (atirando && cdArma <= 0) atirar();
  lampTiro.intensity = Math.max(0, lampTiro.intensity - dt * 40);
  const k = recuo;
  if (armaAtual === 0) { vm.position.set(.26 - k * .18, -.24 + k * .04, -.5 - k * .25); vm.rotation.set(-k * .6, k * .5, 0); }
  else { vm.position.set(.26, -.24 + k * .03, -.5 + k * .12); vm.rotation.set(k * .2, 0, 0); }

  acertoT -= dt;
  mira.style.background = acertoT > 0 ? "#ff3030" : "#d9d4c7cc";
  mira.style.transform = acertoT > 0 ? "scale(2.2)" : "none";

  for (let i = fxList.length - 1; i >= 0; i--) {
    const f = fxList[i]; f.t -= dt; f.m.scale.setScalar(Math.max(.01, f.t / .25));
    if (f.t <= 0) { mundo.remove(f.m); fxList.splice(i, 1); }
  }
  for (let i = caixasMun.length - 1; i >= 0; i--) {
    const p = caixasMun[i]; p.g.rotation.y += dt * 2; p.g.position.y = .4 + Math.sin(t / 300 + p.f) * .08;
    if (Math.hypot(eu.x - p.x, eu.z - p.z) < 1.3) {
      municao += 6; mundo.remove(p.g); caixasMun.splice(i, 1);
      aviso("+6 munição", 2000); toque(800, .1, .15, "triangle");
    }
  }
}
const _loopArmas = loop;
let _ultArmas = 0;
loop = function (t) {
  _loopArmas(t);
  const dt = Math.min((t - _ultArmas) / 1000, .05); _ultArmas = t;
  atualizarArmas(dt, t);
};

// ---------- controles (computador) ----------
addEventListener("mousedown", e => { if (e.button === 0 && document.pointerLockElement === $("#jogo")) atirando = true; });
addEventListener("mouseup", e => { if (e.button === 0) atirando = false; });
addEventListener("wheel", e => { if (document.pointerLockElement === $("#jogo")) selecionarArma(armaAtual + (e.deltaY > 0 ? 1 : -1)); }, { passive: true });
addEventListener("keydown", e => {
  if (e.repeat || !rodando || fim) return;
  if (!$("#modal").hidden || !$("#ajuda").hidden) return;
  if (e.code === "KeyR") selecionarArma(armaAtual + 1);
  if (e.code === "KeyZ") selecionarArma(0);
  if (e.code === "KeyX") selecionarArma(1);
  if (e.code === "KeyC") selecionarArma(2);
  if (e.code === "KeyM") mapaOn = !mapaOn;
});

// ---------- controles (celular) ----------
if (_ehCel && $("#tc-base")) {
  const mkb = (id, txt, dir, baixo, press, solta) => {
    const b = document.createElement("div"); b.id = id; b.className = "tc tc-btn"; b.textContent = txt;
    b.style.right = dir; b.style.bottom = baixo; document.body.append(b);
    b.addEventListener("touchstart", e => { e.preventDefault(); b.classList.add("on"); press(); }, { passive: false });
    const fimT = e => { e.preventDefault(); b.classList.remove("on"); solta && solta(); };
    b.addEventListener("touchend", fimT, { passive: false }); b.addEventListener("touchcancel", fimT, { passive: false });
  };
  mkb("tc-fogo", "🔫", "40vmin", "12vmin", () => { atirando = true; }, () => { atirando = false; });
  mkb("tc-troca", "⇄", "40vmin", "30vmin", () => selecionarArma(armaAtual + 1));
}

// ---------- online: dano e barulho de tiro entre os jogadores ----------
const _ligarArmas = ligar;
ligar = function (c) {
  _ligarArmas(c);
  c.on("data", d => {
    if (d.t === "dano" && host && Number.isFinite(d.i)) danoZumbi(d.i, +d.d || 0, +d.dx || 0, +d.dz || 0, +d.e || 0);
    if (d.t === "tiro") { toque(110, .12, .15, "sawtooth"); if (host) alerta = Math.max(alerta, 2.5); }
  });
};