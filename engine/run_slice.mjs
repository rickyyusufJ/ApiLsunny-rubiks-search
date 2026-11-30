// run_slice.mjs — SATU tugas irisan pencarian EO@17 untuk kubus i009,
// mandiri untuk runner GitHub Actions (Node 22). Diadaptasi seminimal
// mungkin dari harness kampanye lokal moonshot/tp_eo18s.mjs (mesin WASM
// yang sama persis, md5 4d16b96e295ec006bb9c598d8b01792f).
//
// Pakai:
//   node run_slice.mjs --frame BF-inv --da 13 --cap 50000000000 --out result.json
// (semua argumen juga bisa lewat env: FRAME, DA, CAP, OUT)
//
// Hasil: berkas JSON { frame, da, target, cap, status, status_code,
// nodes, seconds, solution, verified }.
// status: "exhaust" (irisan habis, tidak ada solusi di irisan ini),
//         "cap"     (batas node tercapai, irisan belum habis),
//         "found"   (SOLUSI 17 KETEMU — solution terisi & terverifikasi replay).
// Kode keluar selalu 0; sinyal "found" dibaca workflow dari berkas JSON.
import { readFileSync, writeFileSync } from 'node:fs';
import { Cube, moveName } from './cube.mjs';
import { allRotations, rotateString, mapMovesBack, inverseString, invertSolution } from './rotations.mjs';

function arg(name, envName) {
  const i = process.argv.indexOf('--' + name);
  if (i >= 0 && i + 1 < process.argv.length) return process.argv[i + 1];
  return process.env[envName];
}
const FRAME = arg('frame', 'FRAME');
const DA = parseInt(arg('da', 'DA'), 10);
const CAP = BigInt(arg('cap', 'CAP'));
const OUT = arg('out', 'OUT') || 'result.json';
const TARGET = 17;

if (!FRAME || Number.isNaN(DA) || CAP === undefined) {
  console.error('argumen wajib: --frame <DU|LR|BF>-<orig|inv> --da <0..17> --cap <node>');
  process.exit(2);
}

const bytes = readFileSync(new URL('./moonshot.wasm', import.meta.url));
const { instance } = await WebAssembly.instantiate(bytes, {});
const ex = instance.exports;
const mem = ex.memory;
ex.tp_init();

function setCube(cube) {
  const buf = new Uint8Array(mem.buffer, ex.tp_cube_ptr(), 40);
  buf.set(cube.cp, 0); buf.set(cube.co, 8); buf.set(cube.ep, 16); buf.set(cube.eo, 28);
}
const rots = allRotations();
function axisOf(rot) {
  const up = Object.keys(rot.phi).find((f) => rot.phi[f] === 'U');
  const dn = Object.keys(rot.phi).find((f) => rot.phi[f] === 'D');
  return [up, dn].sort().join('');
}
const repRot = {};
for (const r of rots) {
  const ax = axisOf(r);
  if (!(ax in repRot)) repRot[ax] = r;
}
const s = readFileSync(new URL('./cube.txt', import.meta.url), 'utf8').trim();
const byName = {};
for (const ax of ['DU', 'LR', 'BF']) {
  const rot = repRot[ax];
  const rs = rotateString(s, rot);
  const rc = Cube.fromFacelets(rs);
  byName[`${ax}-orig`] = { cube: rc, back: (mv) => mapMovesBack(mv, rot) };
  byName[`${ax}-inv`] = {
    cube: Cube.fromFacelets(inverseString(rc)),
    back: (mv) => mapMovesBack(invertSolution(mv), rot),
  };
}
const f = byName[FRAME];
if (!f) {
  console.error(`frame tidak dikenal: ${FRAME} (pilihan: ${Object.keys(byName).join(', ')})`);
  process.exit(2);
}

console.log(`run_slice ${FRAME} da=${DA} target=${TARGET} cap=${CAP} mulai ${new Date().toISOString()}`);
setCube(f.cube);
const t0 = performance.now();
const st = ex.tp_search_eo_da(TARGET, DA, CAP);
const nodes = ex.tp_nodes();
const seconds = (performance.now() - t0) / 1000;

const result = {
  frame: FRAME,
  da: DA,
  target: TARGET,
  cap: CAP.toString(),
  status: st === 1 ? 'found' : st === 0 ? 'exhaust' : 'cap',
  status_code: st,
  nodes: nodes.toString(),
  seconds: Math.round(seconds * 10) / 10,
  solution: null,
  verified: null,
};

if (st === 1) {
  const raw = [...new Uint8Array(mem.buffer, ex.tp_sol_ptr(), ex.tp_sol_len())];
  const mapped = f.back(raw);
  const test = Cube.fromFacelets(s);
  for (const m of mapped) test.turn(m);
  const ok = test.isSolved() && mapped.length <= TARGET;
  result.solution = mapped.map(moveName).join(' ');
  result.verified = ok;
  console.log(`FOUND_17 frame=${FRAME} da=${DA} panjang=${mapped.length} replay=${ok ? 'SOLVED' : 'GAGAL!'}`);
  console.log(`solusi i009: ${result.solution}`);
}
console.log(`run_slice ${FRAME} da=${DA}: status=${result.status} node=${nodes} waktu=${result.seconds}s`);
writeFileSync(OUT, JSON.stringify(result, null, 1) + '\n');
process.exit(0);
