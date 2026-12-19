#!/usr/bin/env node
// Generator widoków specyfikacji v3 (docs/v3/widoki/*.md) z jedynego źródła prawdy:
// docs/v3/dane/stwierdzenia.json + reguły (docs/v3/reguly/*.md) + diagram (docs/v3/diagram/przeplyw.md).
// Użycie:  node scripts/v3/gen_widoki.mjs          → zapisuje widoki
//          node scripts/v3/gen_widoki.mjs --check  → kod 1, jeśli widoki są nieaktualne (test unit tego pilnuje)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const V3 = path.join(ROOT, 'docs/v3');
const CIVS = ['latin', 'byzantine', 'turanian', 'jewish', 'brahmin', 'arab', 'chinese'];
const SHORT = { latin: 'łac', byzantine: 'biz', turanian: 'tur', jewish: 'żyd', brahmin: 'bra', arab: 'ara', chinese: 'chi' };

// Węzły rysunku 1 (diagram/przeplyw.md). Spójność z diagramem sprawdza test unit.
export const NODE_IDS = ['QX-13', 'SD-11', 'PP-08', 'PP-18', 'US-18', 'SD-12', 'SD-01', 'PP-03', 'US-01', 'US-04', 'PP-02', 'PP-17', 'PP-04', 'SD-13', 'TP-04', 'PP-19', 'TP-03'];

// Kolejne małe PR-y z PLAN-MIGRACJI.md (część 3). Tu tylko to, czego potrzebuje przypisanie stwierdzeń.
export const PR = {
  PR04: 'dane v3 w runtime',
  PR05: 'rys. 1: kandydat',
  PR06: 'weta',
  PR07: 'przewaga w mieszance i sygnały',
  PR08: 'etap LLM: pytania do tekstu',
  PR09: 'quincunx i współmierność',
  PR10: 'stosunek do czasu',
};

export function primaryPr(s) {
  if (NODE_IDS.includes(s.id)) return 'PR05';
  if (CIVS.some(c => s.veto[c])) return 'PR06';
  if (s.id.startsWith('QX-')) return 'PR09';
  if (s.id.startsWith('CZ-')) return 'PR10';
  return 'PR07';
}

export function load() {
  return JSON.parse(fs.readFileSync(path.join(V3, 'dane/stwierdzenia.json'), 'utf8'));
}

/** Etykiety reguł (R0.4, R-05, QX-R4, MIX-1, U-01, S-02…), w których pada dane id. */
export function ruleRefs() {
  const refs = {};
  const files = ['prawo.md', 'etyka.md', 'ustroj.md', 'uzupelnienia.md'];
  for (const f of files) {
    let label = null;
    let section = null;
    for (const line of fs.readFileSync(path.join(V3, 'reguly', f), 'utf8').split('\n')) {
      if (/^#{1,3} /.test(line)) { section = line.replace(/^#+ /, '').split('.')[0]; label = null; }
      const m = line.match(/^\s*-?\s*\*\*([^*]+?)\*\*/);
      if (m) label = m[1].replace(/\s*\(.*$/, '').replace(/\s.*$/, '').replace(/\.$/, '').trim();
      if (line.startsWith('|') && !m) label = `${f.replace('.md', '')} tab. ${section}`;
      for (const id of line.match(/\b(?:TP|PP|QX|ET|SD|US|CZ)-\d{2}\b/g) || []) {
        if (!label) continue;
        const tag = label.includes('tab.') ? label : `${f.replace('.md', '')} ${label}`;
        (refs[id] ||= new Set()).add(tag);
      }
    }
  }
  return Object.fromEntries(Object.entries(refs).map(([k, v]) => [k, [...v]]));
}

const cut = (s, n) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s);
const esc = s => String(s).replace(/\|/g, '\\|');
const HEAD = '<!-- Plik generowany: node scripts/v3/gen_widoki.mjs. Nie edytuj ręcznie, zmieniaj docs/v3/dane/stwierdzenia.json albo reguły. -->\n';

export function macierz(D) {
  let out = HEAD + '# Macierz: cywilizacja × stwierdzenie\n\n';
  out += `Źródło: \`docs/v3/dane/stwierdzenia.json\` (wersja ${D.wersja}, stan ${D.stan}), ${D.stwierdzenia.length} stwierdzeń w ${D.wyznaczniki.length} wyznacznikach.\n\n`;
  out += 'Legenda: T = cecha występuje (według autora), F = nie występuje, P = częściowo, ? = autor nie rozstrzyga. Gwiazdka oznacza weto: `T*` = brak cechy wyklucza czystą postać, `F*` = obecność cechy wyklucza czystą postać (tablica: `weta.md`). (w) = stwierdzenie jest wnioskiem z tekstu, nie sformułowaniem autora.\n';
  for (const wz of D.wyznaczniki) {
    const rows = D.stwierdzenia.filter(s => s.wyznacznik === wz.nazwa);
    out += `\n## ${wz.nazwa} (${wz.prefiks}, ${rows.length})\n\n`;
    out += `| id | stwierdzenie | ${CIVS.map(c => SHORT[c]).join(' | ')} |\n|---|---|${CIVS.map(() => ':-:').join('|')}|\n`;
    for (const s of rows) {
      const cells = CIVS.map(c => s.wartosci[c] + (s.veto[c] ? '*' : ''));
      out += `| ${s.id}${s.wniosek ? ' (w)' : ''} | ${esc(cut(s.stwierdzenie, 110))} | ${cells.join(' | ')} |\n`;
    }
  }
  return out;
}

export function breakingAnswers(s, civ) {
  const kind = s.veto[civ];
  if (!kind) return [];
  if (s.id === 'SD-17') return ['F'];
  if (s.id === 'SD-01' && civ === 'latin') return ['F', 'P (mixed_physical)'];
  return kind === 'brak→wyklucza' ? ['F', 'P'] : ['T', 'P'];
}

export function weta(D, refs) {
  const list = [];
  for (const s of D.stwierdzenia) for (const c of CIVS) if (s.veto[c]) list.push([s, c]);
  let out = HEAD + '# Tablica wet\n\n';
  out += `${list.length} wet w ${new Set(list.map(([s]) => s.id)).size} stwierdzeniach. Weto nie wyklucza tekstu z obserwacji: oznacza, że tekst nie może dostać czystej postaci tej cywilizacji (albo należy do innej, albo jest mieszanką). Semantyka „łamie”: \`../reguly/uzupelnienia.md\` S-02, S-03 (SD-17 tylko F), S-08 (SD-01: \`mixed_spiritual\` nie łamie). Każde weto ma w testach akceptacyjnych jeden przypadek pozytywny (profil cywilizacji z odwróconą cechą) i jeden negatywny (profil bez zmian): \`tests/pw/unit/v3/konecznyModelV3.unit.spec.ts\`.\n\n`;
  const byCiv = Object.fromEntries(CIVS.map(c => [c, list.filter(([, x]) => x === c).length]));
  out += 'Liczba wet: ' + CIVS.map(c => `${D.cywilizacje[c]} ${byCiv[c]}`).join(', ') + '.\n\n';
  out += '| id | cywilizacja | weto | łamie odpowiedź tekstu | reguły | źródło (macierz) |\n|---|---|---|---|---|---|\n';
  for (const [s, c] of list) {
    out += `| ${s.id} | ${D.cywilizacje[c]} | ${s.veto[c]} | ${breakingAnswers(s, c).join(', ')} | ${esc((refs[s.id] || []).join('; ') || '—')} | ${esc(s.zrodlo)} |\n`;
  }
  return out;
}

export function przypisanie(D, refs, diagramText) {
  let out = HEAD + '# Przypisanie 131 stwierdzeń do planu migracji\n\n';
  out += 'Każde stwierdzenie trafia do PR04 (dane v3 w runtime) i PR08 (pytanie do tekstu w etapie LLM). Kolumna „PR” to PR, który wprowadza jego logikę: węzły rysunku 1 → PR05, stwierdzenia z wetem → PR06, quincunx → PR09, czas → PR10, pozostałe sygnały (zgodność kolumn, przewaga w mieszance, dowody w karcie wyniku) → PR07. Opis PR-ów: `../PLAN-MIGRACJI.md`, część 3.\n\n';
  out += '| id | wyznacznik | stwierdzenie | weta | diagram | reguły | PR |\n|---|---|---|---|---|---|---|\n';
  for (const s of D.stwierdzenia) {
    const v = CIVS.filter(c => s.veto[c]).map(c => SHORT[c]).join(', ') || '—';
    const inDiagram = diagramText.includes(s.id) ? (NODE_IDS.includes(s.id) ? 'rys. 1' : 'rys. 2') : '—';
    const pr = primaryPr(s);
    out += `| ${s.id} | ${s.wyznacznik} | ${esc(cut(s.stwierdzenie, 80))} | ${v} | ${inDiagram} | ${esc((refs[s.id] || []).join('; ') || 'tylko macierz (S-06)')} | ${pr} ${PR[pr]} |\n`;
  }
  return out;
}

export function build() {
  const D = load();
  const refs = ruleRefs();
  const diagramText = fs.readFileSync(path.join(V3, 'diagram/przeplyw.md'), 'utf8');
  return {
    'widoki/macierz.md': macierz(D),
    'widoki/weta.md': weta(D, refs),
    'widoki/przypisanie-stwierdzen.md': przypisanie(D, refs, diagramText),
  };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const check = process.argv.includes('--check');
  let stale = [];
  for (const [rel, content] of Object.entries(build())) {
    const file = path.join(V3, rel);
    const cur = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null;
    if (cur !== content) {
      if (check) stale.push(rel);
      else { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, content); console.log('zapisano', rel); }
    }
  }
  if (check && stale.length) { console.error('Nieaktualne widoki v3: ' + stale.join(', ') + '. Uruchom: node scripts/v3/gen_widoki.mjs'); process.exit(1); }
  if (check) console.log('Widoki v3 aktualne.');
}
