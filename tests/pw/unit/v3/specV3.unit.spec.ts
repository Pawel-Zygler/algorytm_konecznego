/**
 * SPECYFIKACJA v3 (docs/v3) — testy spójności, które PRZECHODZĄ już teraz.
 * Pilnują, że dane, reguły, diagram, widoki, plan i fikstury testów akceptacyjnych zgadzają się ze sobą.
 * Testy akceptacyjne samego v3 (oczekiwane porażki, test.fail): konecznyModelV3.unit.spec.ts.
 */
import { test, expect } from '@playwright/test';
import path from 'path';
import fs from 'fs';
import { execFileSync } from 'child_process';
import {
  ROOT, V3_DIR, CIVS, SPEC, STATEMENTS, BY_ID, VETOES, PARTIES, profile, breakingAnswer, breaks, similarity, partyAnswers,
} from './v3helpers';

const read = (rel: string) => fs.readFileSync(path.join(V3_DIR, rel), 'utf8');
const IDS_RE = /\b(?:TP|PP|QX|ET|SD|US|CZ)-\d{2}\b/g;

function nodeNoTsx(args: string[]) {
  const env = { ...process.env };
  delete env.NODE_OPTIONS;
  return execFileSync(process.execPath, args, { cwd: ROOT, encoding: 'utf8', env });
}

test.describe('Spec v3: dane (jedyne źródło prawdy)', () => {
  test('131 stwierdzeń o unikalnych id w 7 wyznacznikach', () => {
    expect(STATEMENTS).toHaveLength(131);
    expect(new Set(STATEMENTS.map(s => s.id)).size).toBe(131);
    expect(SPEC.wyznaczniki).toHaveLength(7);
    for (const s of STATEMENTS) {
      const wz = SPEC.wyznaczniki.find((w: any) => w.nazwa === s.wyznacznik);
      expect(wz, s.id).toBeTruthy();
      expect(s.id.startsWith(wz.prefiks + '-'), s.id).toBe(true);
    }
  });

  test('każde stwierdzenie ma pytanie do tekstu, źródło i wartości T/F/P/? dla 7 cywilizacji', () => {
    for (const s of STATEMENTS) {
      expect(s.pytanie_do_tekstu.length, s.id).toBeGreaterThan(10);
      // dzieło + strona albo jawna reguła spoza Konecznego (Paweł, etyka katolicka)
      expect(s.zrodlo, s.id).toMatch(/s\. \d+|Paw|KKK/);
      for (const c of CIVS) expect(['T', 'F', 'P', '?'], `${s.id}/${c}`).toContain(s.wartosci[c]);
    }
  });

  test('82 weta; brak→wyklucza tylko przy T, obecnosc→wyklucza tylko przy F', () => {
    expect(VETOES).toHaveLength(82);
    for (const v of VETOES) {
      expect(['brak→wyklucza', 'obecnosc→wyklucza']).toContain(v.kind);
      expect(BY_ID[v.id].wartosci[v.civ], `${v.id}/${v.civ}`).toBe(v.kind === 'brak→wyklucza' ? 'T' : 'F');
    }
  });

  test('reguły spoza Konecznego są oznaczone w danych (ET-19, QX-07, SD-08)', () => {
    expect(BY_ID['ET-19'].uwaga).toContain('POPRAWKA PAWŁA');
    expect(BY_ID['QX-07'].zrodlo).toContain('KKK 2270');
    expect(BY_ID['SD-08'].zrodlo).toContain('Reguła Pawła');
    expect(BY_ID['ET-19'].veto.latin).toBe('brak→wyklucza');
    expect(BY_ID['QX-07'].veto.latin).toBe('brak→wyklucza');
    expect(BY_ID['PP-20'].wartosci.turanian).toBe('T');
  });
});

test.describe('Spec v3: reguły, diagram, widoki', () => {
  test('reguły odwołują się tylko do istniejących stwierdzeń', () => {
    for (const f of ['prawo.md', 'etyka.md', 'ustroj.md', 'uzupelnienia.md']) {
      for (const id of read('reguly/' + f).match(IDS_RE) || []) expect(BY_ID[id], `${f}: ${id}`).toBeTruthy();
    }
  });

  test('diagram (Mermaid) ma oba rysunki i odwołuje się tylko do istniejących stwierdzeń', () => {
    const d = read('diagram/przeplyw.md');
    const blocks = d.match(/```mermaid[\s\S]*?```/g) || [];
    expect(blocks).toHaveLength(2);
    for (const id of blocks.join('\n').match(IDS_RE) || []) expect(BY_ID[id], id).toBeTruthy();
  });

  test('węzły rysunku 1 w generatorze = stwierdzenia w pierwszym bloku Mermaid', async () => {
    const { NODE_IDS } = await import(path.join(ROOT, 'scripts/v3/gen_widoki.mjs'));
    const fig1 = (read('diagram/przeplyw.md').match(/```mermaid[\s\S]*?```/g) || [])[0];
    expect(new Set(fig1.match(IDS_RE))).toEqual(new Set(NODE_IDS));
  });

  test('widoki (macierz, weta, przypisanie) są aktualne względem danych', () => {
    expect(nodeNoTsx(['scripts/v3/gen_widoki.mjs', '--check'])).toContain('aktualne');
  });

  test('każde z 131 stwierdzeń ma wiersz w przypisaniu do planu', () => {
    const t = read('widoki/przypisanie-stwierdzen.md');
    for (const s of STATEMENTS) expect(t, s.id).toMatch(new RegExp(`^\\| ${s.id} \\|.*\\| PR\\d{2} `, 'm'));
  });
});

test.describe('Spec v3: plan migracji', () => {
  const plan = () => read('PLAN-MIGRACJI.md');

  test('każda z 27 poprawek audytu ma wiersz z przypisanym PR', () => {
    const p = plan();
    for (let n = 1; n <= 27; n++) expect(p, `poprawka ${n}`).toMatch(new RegExp(`^\\| ${n} \\|.*\\bPR\\d{2}\\b`, 'm'));
  });

  test('plan opisuje mapę v2 → v3, przełącznik, porównanie i ryzyka', () => {
    const p = plan();
    for (const h of ['Mapa v2 → v3', 'Poprawki audytu', 'Przełącznik v2/v3', 'Porównanie wyników', 'Ryzyka']) expect(p).toContain(h);
  });

  test('wszystkie 13 faktów v2 ma odpowiednik w mapie v2 → v3', () => {
    const facts = JSON.parse(fs.readFileSync(path.join(ROOT, 'shared/koneczny_model.json'), 'utf8')).facts.map((f: any) => f.id);
    expect(facts).toHaveLength(13);
    for (const f of facts) expect(plan(), f).toContain('`' + f + '`');
  });
});

test.describe('Spec v3: fikstury testów akceptacyjnych', () => {
  test('profil każdej cywilizacji nie łamie jej własnych wet, a odwrócenie cechy weta je łamie', () => {
    for (const v of VETOES) {
      expect(breaks(v, profile(v.civ)[v.id]), `${v.id}/${v.civ} w profilu`).toBe(false);
      expect(breaks(v, breakingAnswer(v)), `${v.id}/${v.civ} odwrócone`).toBe(true);
    }
  });

  test('programy partii: odpowiedzi tylko na istniejące stwierdzenia, z cytatem obecnym w lekturze', () => {
    expect(PARTIES.map(p => p.id).sort()).toEqual(['ko', 'kkp', 'konfederacja', 'lewica', 'pis', 'psl', 'razem', 'rn', 'trzecia-droga'].sort());
    const scen = read('zrodla/scenariusz-testu-partii.md');
    for (const p of PARTIES) {
      const lek = fs.readFileSync(path.join(ROOT, p.lektura), 'utf8') + scen;
      for (const [id, a] of Object.entries(p.odpowiedzi)) {
        expect(BY_ID[id], `${p.id}: ${id}`).toBeTruthy();
        expect(['T', 'F', 'P'], `${p.id}: ${id}`).toContain(a.odp);
        expect(a.cytat && a.strona, `${p.id}: ${id} bez cytatu`).toBeTruthy();
        expect(lek, `${p.id}: ${id} cytat`).toContain(a.cytat!);
        if (a.odp === 'P') expect(lek, `${p.id}: ${id} cytat przeciw`).toContain(a.cytat_przeciw!);
      }
    }
  });

  test('oczekiwane złamane weta wynikają z odpowiedzi (S-02), a KKP nie łamie żadnego weta łacińskiego', () => {
    for (const p of PARTIES) {
      const ans = partyAnswers(p);
      for (const e of p.oczekiwane.zlamane_weta) {
        const v = VETOES.find(x => x.id === e.id && x.civ === e.civ);
        expect(v, `${p.id}: ${e.id}/${e.civ} nie jest wetem`).toBeTruthy();
        expect(breaks(v!, ans[e.id] ?? '?'), `${p.id}: ${e.id}`).toBe(true);
      }
    }
    const kkp = partyAnswers(PARTIES.find(p => p.id === 'kkp')!);
    for (const v of VETOES.filter(x => x.civ === 'latin')) expect(breaks(v, kkp[v.id] ?? '?'), v.id).toBe(false);
  });

  test('PiS, KKP i RN: łacińska ma największą zgodność kolumny (S-06) przy co najmniej 6 porównaniach', () => {
    for (const id of ['pis', 'kkp', 'rn']) {
      const ans = partyAnswers(PARTIES.find(p => p.id === id)!);
      const lat = similarity(ans, 'latin');
      expect(lat.n, id).toBeGreaterThanOrEqual(6);
      for (const c of CIVS.filter(x => x !== 'latin')) {
        const o = similarity(ans, c);
        if (o.n >= 6) expect(lat.score, `${id}: latin vs ${c}`).toBeGreaterThan(o.score);
      }
    }
  });
});
