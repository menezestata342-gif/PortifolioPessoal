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