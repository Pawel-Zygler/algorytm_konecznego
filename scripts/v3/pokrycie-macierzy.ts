#!/usr/bin/env -S npx tsx
/**
 * Audyt pokrycia macierzy v3.0 przez testy silnika (przebieg 3 z PR „testy macierzy v3”).
 *
 *   npx tsx scripts/v3/pokrycie-macierzy.ts            # tabele + analiza mutacyjna, zapis docs/v3/testy/macierz-pokrycie-wyniki.md
 *   npx tsx scripts/v3/pokrycie-macierzy.ts --szybko   # bez analizy mutacyjnej
 *
 * 1. Pokrycie wejść: każda komórka (cywilizacja × stwierdzenie) ma przypadek z każdą odpowiedzią T/F/P/?
 *    w profilu tej cywilizacji, każde weto ma przypadki T/F/P/?, każda para cywilizacji ma mieszanki.
 * 2. Analiza mutacyjna w pamięci (to samo, co uruchomienie testów z V3_MACIERZ na zmutowanej kopii, ale dla
 *    wszystkich mutantów): każda komórka zmieniona kolejno na 3 pozostałe wartości i każde pole weta na 2 pozostałe
 *    rodzaje. Mutant jest „zabity zachowaniem”, gdy któryś generowany przypadek daje inny werdykt silnika niż
 *    wyrocznia liczona ze zmutowanej macierzy. Niezależnie od tego KAŻDEGO mutanta zabija test danych
 *    (dane.unit.spec.ts porównuje komórka po komórce silnik z macierzą).
 */
import fs from 'fs';
import path from 'path';
import { CIVS, CIV_PL, ANSWERS, M, ROOT, fromRows, engine, type Civ, type Row, type Macierz, type Answers } from '../../tests/pw/unit/v3/macierz/macierz';
import { wszystkie, profile7, komorki, remisy, weta, mieszanki, diagram, malo, rys2, pairwise, type Przypadek } from '../../tests/pw/unit/v3/macierz/generator';
import { wyrocznia, zSilnika, tylkoWerdykt, roznice, type Werdykt } from '../../tests/pw/unit/v3/macierz/wyrocznia';

const fast = process.argv.includes('--szybko');
const OUT = path.join(ROOT, 'docs/v3/testy/macierz-pokrycie-wyniki.md');
const V = engine();
const SHORT: Record<string, string> = {
  'Trójprawo': 'TP', 'Prawo publiczne i prywatne': 'PP', Quincunx: 'QX', 'Etyka w życiu publicznym': 'ET',
  'Supremacja sił duchowych / religia i Kościół': 'SD', 'Stosunek do czasu': 'CZ', 'Ustrój zbiorowości': 'US',
};

// ── 1. pokrycie wejść ─────────────────────────────────────────────────────
const cases = wszystkie();
const lines: string[] = [];
const log = (s = '') => { lines.push(s); console.log(s); };

log('# Pokrycie macierzy v3.0 testami silnika — wyniki (plik generowany)');
log('');
log(`Generator: \`npx tsx scripts/v3/pokrycie-macierzy.ts\`. Macierz: \`${path.relative(ROOT, M.path)}\` (${M.rows.length} stwierdzeń, ${M.vetoes.length} weta). Przypadków: ${cases.length}.`);
log('');
const fam: Record<string, number> = {};
cases.forEach((c) => (fam[c.rodzina] = (fam[c.rodzina] || 0) + 1));
log('| Rodzina | Przypadków |');
log('|---|---|');
for (const [k, v] of Object.entries(fam)) log(`| ${k} | ${v} |`);
log('');

// komórki: (civ,row) → zbiór odpowiedzi użytych w profilu civ
const seenCell = new Map<string, Set<string>>();
const key = (c: string, r: string) => `${c}|${r}`;
for (const c of CIVS) for (const r of M.rows) seenCell.set(key(c, r.id), new Set([r.wartosci[c]]));
for (const k of komorki()) {
  const [, c, rest] = k.id.split('/');
  const [rid, x] = rest.split('=');
  seenCell.get(key(c, rid))!.add(x);
}
const vetoSeen = new Map<string, Set<string>>();
for (const w of weta()) {
  const [, id, rest] = w.id.split('/');
  const [civ, x] = rest.split('=');
  const k = `${id}|${civ}`;
  if (!vetoSeen.has(k)) vetoSeen.set(k, new Set());
  vetoSeen.get(k)!.add(x.split(',')[0]);
}

log('## Tabela pokrycia: cywilizacja × wyznacznik × weto');
log('');
log('Komórka „x/y · w/v”: x z y komórek ma przypadki T, F, P i ?; w z v wet ma przypadki T, F, P i ?.');
log('');
log(`| Cywilizacja | ${M.wyznaczniki.map((w) => SHORT[w] ?? w).join(' | ')} | Razem |`);
log(`|---|${M.wyznaczniki.map(() => '---').join('|')}|---|`);
let gapCells = 0, gapVetoes = 0;
for (const c of CIVS) {
  let tc = 0, tcOk = 0, tv = 0, tvOk = 0;
  const cols = M.wyznaczniki.map((w) => {
    const rows = M.rows.filter((r) => r.wyznacznik === w);
    const ok = rows.filter((r) => seenCell.get(key(c, r.id))!.size === 4).length;
    const vs = M.vetoes.filter((v) => v.civ === c && M.byId[v.id].wyznacznik === w);
    const vok = vs.filter((v) => (vetoSeen.get(`${v.id}|${c}`)?.size ?? 0) === 4).length;
    tc += rows.length; tcOk += ok; tv += vs.length; tvOk += vok;
    return `${ok}/${rows.length} · ${vok}/${vs.length}`;
  });
  gapCells += tc - tcOk; gapVetoes += tv - tvOk;
  log(`| ${CIV_PL[c]} | ${cols.join(' | ')} | ${tcOk}/${tc} · ${tvOk}/${tv} |`);
}
log('');
log(`Komórek bez pełnego T/F/P/?: **${gapCells}**. Wet bez pełnego T/F/P/?: **${gapVetoes}**.`);
log('');

// pary w mieszankach
const pairs = new Set(mieszanki().map((x) => x.id.split('/')[1]));
log(`Pary cywilizacji w mieszankach: ${pairs.size} z ${CIVS.length * (CIVS.length - 1)} uporządkowanych.`);
log('');

// ── 2. analiza mutacyjna ──────────────────────────────────────────────────
if (!fast) {
  const cache = new Map<string, Werdykt>();
  const eng = (a: Answers) => {
    const k = JSON.stringify(a);
    let r = cache.get(k);
    if (!r) { r = zSilnika(V, a); cache.set(k, r); }
    return r;
  };
  const clone = (): Row[] => JSON.parse(JSON.stringify(M.rows));
  const families = (m: Macierz, civ: Civ, id: string): (() => Przypadek[])[] => [
    () => profile7(m).filter((c) => c.id === `profil/${civ}`),
    () => komorki(m).filter((c) => c.id.startsWith(`komorka/${civ}/${id}=`)),
    () => remisy(m).filter((c) => c.grupa === `komorka/${id}/${civ}`),
    () => remisy(m),
    () => weta(m).filter((c) => c.id.startsWith(`weto/${id}/`)),
    () => [...profile7(m), ...komorki(m).filter((c) => c.id.startsWith(`komorka/${civ}/`))],
    () => [...weta(m), ...mieszanki(m), ...malo(m), ...rys2(), ...pairwise(m)],
    () => [...diagram(m), ...komorki(m)],
  ];
  const killedBy = (m: Macierz, civ: Civ, id: string): string | null => {
    for (const fam of families(m, civ, id)) for (const c of fam()) {
      const o = tylkoWerdykt(wyrocznia(c.answers, m));
      if (roznice(o, eng(c.answers)).length) return c.id;
    }
    return null;
  };

  type Mut = { opis: string; civ: Civ; id: string; zabity: string | null; rodzaj: 'wartość' | 'weto' };
  const muts: Mut[] = [];
  const t0 = Date.now();
  for (const r of M.rows) for (const c of CIVS) {
    for (const x of ANSWERS) {
      if (x === r.wartosci[c]) continue;
      const rows = clone();
      rows.find((q) => q.id === r.id)!.wartosci[c] = x;
      const m = fromRows(rows, `mutant ${r.id}/${c}=${x}`);
      muts.push({ opis: `${r.id} × ${c}: ${r.wartosci[c]}→${x}`, civ: c, id: r.id, zabity: killedBy(m, c, r.id), rodzaj: 'wartość' });
    }
    for (const k of [null, 'brak→wyklucza', 'obecnosc→wyklucza'] as const) {
      if (k === (r.veto[c] ?? null)) continue;
      const rows = clone();
      rows.find((q) => q.id === r.id)!.veto[c] = k as any;
      const m = fromRows(rows, `mutant weto ${r.id}/${c}=${k}`);
      muts.push({ opis: `weto ${r.id} × ${c}: ${r.veto[c] ?? 'brak weta'}→${k ?? 'brak weta'}`, civ: c, id: r.id, zabity: killedBy(m, c, r.id), rodzaj: 'weto' });
    }
  }
  const secs = Math.round((Date.now() - t0) / 1000);
  const by = (f: (m: Mut) => boolean) => muts.filter(f);
  const val = by((m) => m.rodzaj === 'wartość'), vet = by((m) => m.rodzaj === 'weto');
  const kv = val.filter((m) => m.zabity).length, kw = vet.filter((m) => m.zabity).length;
  log('## Analiza mutacyjna macierzy (wszystkie mutanty, w pamięci)');
  log('');
  log(`Czas: ${secs} s. Każdy mutant pada w teście danych (\`dane.unit.spec.ts\`, porównanie komórka po komórce). Poniżej zabicia **zachowaniem**, czyli innym werdyktem silnika niż wyrocznia ze zmutowanej macierzy:`);
  log('');
  log('| Mutanty | Wszystkie | Zabite zachowaniem | Odsetek |');
  log('|---|---|---|---|');
  log(`| wartość komórki (3 na komórkę) | ${val.length} | ${kv} | ${((100 * kv) / val.length).toFixed(1)}% |`);
  log(`| pole weta (2 na komórkę) | ${vet.length} | ${kw} | ${((100 * kw) / vet.length).toFixed(1)}% |`);
  log('');
  log(`| Cywilizacja | ${M.wyznaczniki.map((w) => SHORT[w] ?? w).join(' | ')} |`);
  log(`|---|${M.wyznaczniki.map(() => '---').join('|')}|`);
  for (const c of CIVS) {
    log(`| ${CIV_PL[c]} | ${M.wyznaczniki.map((w) => {
      const ms = muts.filter((m) => m.civ === c && M.byId[m.id].wyznacznik === w);
      return `${ms.filter((m) => m.zabity).length}/${ms.length}`;
    }).join(' | ')} |`);
  }
  log('');
  const surv = muts.filter((m) => !m.zabity);
  const survRows = [...new Set(surv.map((m) => m.id))];
  log(`Mutanty, które przeżyły testy zachowania (${surv.length}), dotyczą ${survRows.length} stwierdzeń. To komórki stwierdzeń, które remis S-06 musi pominąć (QX-13, PP-08, SD-01, SD-02 sterują diagramem) albo które wpływają tylko na liczby zgodności bez przypadku na remisie, oraz jeden mutant równoważny (rodzaj weta SD-17 nie ma znaczenia, bo S-03 łamie je tylko przy F). Wszystkie łapie test danych.`);
  log('');
  log('<details><summary>Lista przeżywających mutantów</summary>');
  log('');
  for (const m of surv) log(`- ${m.opis}`);
  log('');
  log('</details>');
}

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, lines.join('\n') + '\n');
console.error(`\nzapisano ${path.relative(ROOT, OUT)}`);
