const $ = id => document.getElementById(id);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Videos play only while on screen. With reduced motion they get controls instead.
const seen = new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? e.target.play().catch(() => {}) : e.target.pause()), {threshold: .2});
document.querySelectorAll('video').forEach(v => { if (still) { v.autoplay = false; v.pause(); v.controls = true; } else seen.observe(v); });
function show(v, name) { v.poster = `media/${name}.jpg`; v.src = `media/${name}.mp4`; if (!still) v.play().catch(() => {}); }

function tabs(el, names, pick) {
  names.forEach((n, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.onclick = () => go(i); el.append(b); });
  function go(i) { [...el.children].forEach((b, k) => b.setAttribute('aria-pressed', k === i)); pick(i); }
  go(0);
}

const DEMOS = [['Run', 'demo_run', 'iLQR + sampling'], ['Jump', 'demo_jump', 'iLQR + sampling'], ['Walk', 'demo_walk', 'iLQR + sampling'], ['Dance', 'demo_dance', 'iLQR + sampling'], ['RoSHI walk', 'demo_video', 'iLQR + sampling. The motion was captured with RoSHI, a wearable suit of motion sensors plus smart glasses']];
tabs($('demoTabs'), DEMOS.map(d => d[0]), i => { show($('demo'), DEMOS[i][1]); $('demo').setAttribute('aria-label', `${DEMOS[i][0]}: human reference beside the simulated robot`); $('demoCap').textContent = `Planner: ${DEMOS[i][2]}.`; });

const PAIRS = [
  ['Noisy reference', 'nz_mpc', 'nz_bm', 'We shake every joint target by 0.1 rad, like a poor pose estimate. The green skeleton is what each controller sees.', '6/6 succeed', '0/6 succeed'],
  ['New motion', 'run_mpc', 'run_bm', 'No RL expert exists for this clip, so BeyondMimic uses one trained on a different run. SightRead just takes the new clip as input.', '2/2 succeed', '0/2 succeed'],
  ['New retargeting', 'rt_mpc_uni', 'rt_bm_uni', 'The same dance, mapped from human to robot by a different tool. The pose changes by about 3 cm.', 'tracks', 'falls'],
  ['New simulator', 'drake_mpc', 'drake_bm', 'We swap MuJoCo for Drake. Our planner still plans in MuJoCo, so its model no longer matches the world.', 'tracks', 'drifts 0.85 m']];
tabs($('pairTabs'), PAIRS.map(p => p[0]), i => { const p = PAIRS[i]; show($('va'), p[1]); show($('vb'), p[2]); $('va').setAttribute('aria-label', `SightRead, ${p[0]}: ${p[4]}`); $('vb').setAttribute('aria-label', `BeyondMimic, ${p[0]}: ${p[5]}`); $('pairText').textContent = p[3]; $('ra').textContent = p[4]; $('rb').textContent = p[5]; });

// Benchmark: [successes out of 2, posture error mm] per clip. Source: deck_data.json
const CLIPS = ['Walk<br>GMR', 'Dance<br>GMR', 'Jump<br>GMR', 'Walk<br>Unitree', 'Dance<br>Unitree', 'Jump<br>Unitree', 'Run<br>Unitree', 'RoSHI<br>walk A', 'RoSHI<br>walk B'];
const NAMES = ['SightRead', 'BeyondMimic (RL)', 'Phase-free iLQR', 'Fixed schedule', 'IDTO'];
const GRID = [[[[2,17],[2,9],[2,16],[2,12],[2,10],[2,21],[2,20],[2,27],[2,24]],[[2,20],[2,31],[2,27],[2,31],[0,57],[0,60],[0,81],[2,38],[2,34]],[[2,28],[2,28],[2,34],[0,40],[2,24],[2,34],[0,62],[0,88],[0,60]],[[0,53],[2,18],[0,64],[2,20],[2,18],[1,43],[0,84],[0,140],[0,100]],[[0,54],[0,69],[0,81],[0,45],[0,86],[0,62],[0,109],[0,78],[0,66]]],[[[2,36],[2,52],[2,41],[2,31],[2,52],[1,39],[2,33],[1,63],[2,55]],[[2,32],[2,41],[2,42],[2,45],[0,67],[1,57],[0,81],[2,56],[2,43]],[[0,65],[1,39],[0,79],[0,62],[0,62],[0,79],[0,59],[0,88],[0,65]],[[0,78],[2,42],[0,92],[0,56],[2,60],[0,55],[0,80],[0,144],[0,96]],[[0,57],[0,53],[0,83],[0,60],[0,51],[0,59],[0,71],[0,78],[0,86]]],[[[2,20],[2,31],[2,24],null,null,null,null,null,null],[[0,89],[0,84],[0,123],null,null,null,null,null,null],[[1,61],[2,56],[1,73],null,null,null,null,null,null],[[1,78],[2,39],[0,76],null,null,null,null,null,null],[[0,89],[0,87],[0,48],[0,80],[0,69],[0,109],[0,73],null,null]]];
// Mixed versions until the full rerun: SightRead's clean and pushed errors are from the soft-servo version (seed 0 only); its noisy row is fully soft-servo (2 seeds).
const NEW = " Preliminary: SightRead's pose errors come from our newest version, one run each. Its success counts and the other planners' results come from an earlier version. A full rerun is planned.";
const MIXED = [NEW, NEW, " Preliminary: SightRead's results come from our newest version, two runs per clip. The other planners' results come from an earlier version. A full rerun is planned."];
const NOTE = ['Original reference clips.', 'Random 30 N·s pushes to the pelvis.', '0.1 rad of noise on every joint of the reference.'];
tabs($('gridTabs'), ['Clean', 'Pushed', 'Noisy reference'], t => {
  const cols = CLIPS.map((_, c) => c).filter(c => GRID[t][0][c]);
  $('gh').innerHTML = '<tr><th></th>' + cols.map(c => `<th scope="col">${CLIPS[c]}</th>`).join('') + '<th scope="col">Total</th></tr>';
  $('gb').innerHTML = NAMES.map((n, r) => { const row = cols.map(c => GRID[t][r][c]);
    return `<tr><th scope="row">${n}</th>` + row.map(v => `<td style="background:${['#e9edf3', '#a9cbf5', '#1769d2'][v[0]]};color:${v[0] === 2 ? '#fff' : '#1d2433'}">${v[0]}/2<small>${v[1]} mm</small></td>`).join('') + `<td class="tot">${row.reduce((a, v) => a + v[0], 0)}/${row.length * 2}</td></tr>`; }).join('');
  $('gridCap').textContent = NOTE[t] + ' Each cell shows successful runs and average pose error, measured until any fall.' + MIXED[t];
});

[['d1', 40], ['d2', 0]].forEach(([id, n]) => $(id).innerHTML = Array.from({length: 42}, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join(''));

{ // Gait chart under the quadruped clip: bars = foot on the ground, playhead follows the video
  const G = ["111111111111111111111111111111100011111111111111111111100000000000000111111111111111000000111111110111111111100000000000011111111111111111110000000000111111111111111111100000000000011111111111111111111000000000001111111111", "111111111111111000011111111111111111100000000000000111111111111111111110000000000011111111110001111110000001111111111111110000000000000011111111111111111100000000000001111111111111111111110000000001111111111111111110000000", "111111111111111100001111111111111111000000000000001111111111111111111111111100011111111110000111111100011111111111111111111111110000011111111111111111111110111111111100000111111111111111100000000000111111111111111111100000", "111111111111111111111000000000000011111111111111111100000011111100011111111111111110000111111100001111111000011111000000111111111111110000000000000011111111110000001111111110000000000111111111111111110000000000001111111111"], n = G[0].length, L = 96, X = k => L + k / n * (640 - L), v = $('cheetah'); let s = '';
  ['Front left', 'Front right', 'Rear left', 'Rear right'].forEach((name, r) => {
    const y = 6 + r * 23; s += `<text x="0" y="${y + 13}">${name}</text><rect x="${L}" y="${y}" width="${640 - L}" height="16" rx="3" fill="#ffffff14"/>`;
    for (const m of G[r].matchAll(/1+/g)) s += `<rect x="${X(m.index)}" y="${y}" width="${m[0].length / n * (640 - L)}" height="16" rx="3" fill="#5aa2ff"/>`; });
  $('gait').innerHTML = s + `<text x="${L}" y="114">Blue: foot on the ground</text><line id="playhead" y1="2" y2="95" stroke="#fff" stroke-width="2"/>`;
  const head = $('playhead'), move = () => { const x = X(v.currentTime * 30 % n); head.setAttribute('x1', x); head.setAttribute('x2', x); if (!v.paused) requestAnimationFrame(move); };
  v.addEventListener('play', move); v.addEventListener('seeked', move); move();
}
{ // Push curves (uncapped runs)
  const x = i => 58 + i * 100, y = v => 300 - v * 2.7; let s = '';
  [0, 50, 100].forEach(v => s += `<line x1="58" x2="458" y1="${y(v)}" y2="${y(v)}" stroke="#d5dae3"/><text x="48" y="${y(v) + 5}" text-anchor="end">${v}%</text>`);
  ['none', 10, 20, 30, 40].forEach((t, i) => s += `<text x="${x(i)}" y="326" text-anchor="middle">${t}</text>`);
  s += '<text x="258" y="352" text-anchor="middle">Push size (N·s)</text>';
  [['BeyondMimic', [67, 67, 78, 78, 44], '#d9541e'], ['SightRead', [100, 100, 100, 83, 75], '#1769d2']].forEach(([n, v, c]) => {
    s += `<polyline fill="none" stroke="${c}" stroke-width="5" stroke-linejoin="round" points="${v.map((a, i) => x(i) + ',' + y(a)).join(' ')}"/>` + v.map((a, i) => `<circle cx="${x(i)}" cy="${y(a)}" r="6" fill="${c}"/>`).join('') + `<text x="472" y="${y(v[4]) + 6}" style="fill:${c};font-weight:700;font-size:19px">${n}</text>`; });
  $('push').innerHTML = s;
}
{ // Sampling vs iLQR vs both
  const x = m => 90 + (100 - m) * 6, y = v => 300 - v * 44; let s = '';
  [0, 2, 4, 6].forEach(v => s += `<line x1="70" x2="600" y1="${y(v)}" y2="${y(v)}" stroke="#d5dae3"/><text x="60" y="${y(v) + 5}" text-anchor="end">${v}/6</text>`);
  s += '<text x="70" y="22">Pushed runs that succeed</text><text x="600" y="366" text-anchor="end">Pose error on clean clips, more accurate →</text>';
  [80, 60, 40, 20].forEach(m => s += `<text x="${x(m)}" y="336" text-anchor="middle">${m} mm</text>`);
  [[86, 6, 'Sampling only', '#8a95a8', 0, 34, 'middle'], [39, 0, 'iLQR only', '#8a95a8', -18, -14, 'end'], [33, 5, 'Both', '#1769d2', 0, 40, 'middle']].forEach(([m, n, t, c, dx, dy, a]) => s += `<circle cx="${x(m)}" cy="${y(n)}" r="${t === 'Both' ? 14 : 10}" fill="${c}"/><text x="${x(m) + dx}" y="${y(n) + dy}" text-anchor="${a}" style="fill:${t === 'Both' ? c : '#1d2433'};font-weight:700;font-size:19px">${t}</text>`);
  $('trade').innerHTML = s;
}
{ // Sampling animation (illustration)
  const cv = $('samp'), g = cv.getContext('2d'), W = cv.width, H = cv.height, K = 40; let seed = 7, rolls = [], best = 0, phase = -1, on = false;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647 - .5, ref = k => H * .56 - Math.sin(k / K * Math.PI * 1.4) * 120 + 18 * Math.sin(k / 7), X = k => 60 + k / K * (W - 120);
  function regen() { rolls = []; let low = 1e9; for (let i = 0; i < 30; i++) { let v = 0, c = 0; const a = rnd() * 7, b = rnd() * 5, p = []; for (let k = 0; k <= K; k++) { const o = v * 3; p.push(ref(k) + o); c += Math.abs(o); v += a * .35 + b * Math.sin(k / 6) * .4 + rnd() * 2.2; } rolls.push(p); if (c < low) { low = c; best = i; } } }
  const line = (f, n) => { g.beginPath(); for (let k = 0; k <= n; k++) g.lineTo(X(k), f(k)); g.stroke(); };
  function paint(now) {
    const t = now / 1000, ph = Math.floor(t / 3.4), p = still ? 1 : Math.min(1, (t % 3.4) / 1.5); if (ph !== phase) { phase = ph; regen(); }
    g.clearRect(0, 0, W, H); g.lineJoin = 'round'; g.lineWidth = 2; g.strokeStyle = '#8a95a866'; rolls.forEach(r => line(k => r[k], Math.floor(p * K)));
    g.setLineDash([12, 10]); g.lineWidth = 4; g.strokeStyle = '#25913f'; line(ref, K); g.setLineDash([]);
    if (p >= 1) { g.lineWidth = 8; g.strokeStyle = '#1769d2'; line(k => rolls[best][k], K); }
    g.font = '600 27px "Instrument Sans",Arial'; g.fillStyle = '#25913f'; g.fillText('human reference', 60, 50); g.fillStyle = '#1769d2'; if (p >= 1) g.fillText('best plan', 310, 50); g.fillStyle = '#566074'; g.fillText('now', 60, H - 24); g.textAlign = 'right'; g.fillText('+0.6 s', W - 60, H - 24); g.textAlign = 'left';
    if (on && !still) requestAnimationFrame(paint);
  }
  const canvasSeen = new IntersectionObserver(e => { const was = on; on = e.at(-1).isIntersecting; if (on && !was) requestAnimationFrame(paint); }); canvasSeen.observe(cv);
}
$('copy').onclick = async () => { try { await navigator.clipboard.writeText($('bib').textContent); $('copy').textContent = 'Copied'; } catch { getSelection().selectAllChildren($('bib')); $('copy').textContent = 'Press Cmd or Ctrl + C'; } setTimeout(() => $('copy').textContent = 'Copy BibTeX', 2000); };
