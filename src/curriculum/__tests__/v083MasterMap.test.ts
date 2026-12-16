// v0.83 — THE CLASSES 1–12 MASTER MAP IS THE PRODUCTION CONTRACT.
//
// These tests check values BY FIELD and BY COLUMN NAME. "10 and 65 are
// present somewhere in the row" does not prove Chapters = 10 and
// Sections = 65, and v0.82.5 showed a test like that passing over a
// wrong column. Every assertion below names the level it is about.

import { describe, it, expect } from 'vitest';
import { CLASS12_AUTHORED_SECTIONS } from '../class12RelationsSections';
import { readFileSync } from 'node:fs';
import {
  CLASS_NUMBERS,
  MASTER_EVIDENCE,
  MASTER_RECORDS,
  MASTER_SOURCES,
  PRODUCTION_WAVES,
  authoringUnits,
  gapReport,
  productStatus,
  productionBacklog,
  registryLagClasses,
  syllabusCounts,
  textbookCounts,
  textbookDenominatorKnown,
  type MasterLevel,
} from '../curriculumMasterMap';
import { CLASS6_OFFICIAL_SECTIONS } from '../officialSections';
import { officialCurriculumForGrade } from '../officialCurriculum';

const read = (f: string) => readFileSync(new URL(`../../../${f}`, import.meta.url), 'utf8');

const ND = 'not_defined_by_source';

// ---------------------------------------------------------------------------
describe('textbook hierarchy, by level', () => {
  const expected: Record<number, Partial<Record<MasterLevel, number | string>>> = {
    1: { unit: ND, chapter: 13, section: ND, subsection: ND, topic: ND },
    2: { unit: ND, chapter: 11, section: ND, subsection: ND, topic: ND },
    3: { unit: ND, chapter: 14, section: ND, subsection: ND, topic: ND },
    4: { unit: ND, chapter: 14, section: ND, subsection: ND, topic: ND },
    5: { unit: ND, chapter: 15, section: ND, subsection: ND, topic: ND },
    6: { unit: ND, chapter: 10, section: 65, subsection: ND, topic: ND },
    7: { unit: ND, chapter: 15, section: 65, subsection: ND, topic: ND },
    // v0.84.0 checkpoint 23 — 59, not 58: Ganita Prakash Grade 8 Part I
    // chapter 2 prints two different sections both numbered 2.5 ("Did You
    // Ever Wonder?" and "A Pinch of History"), and both are official records.
    8: { unit: ND, chapter: 14, section: 59, subsection: ND, topic: ND },
    // v0.84.0 checkpoint 25 — Ganita Manjari Part II (Chapters 9-14) was
    // retrieved from ncert.nic.in and verified, so the textbook chapter
    // denominator is 14. The section denominator stays at Part I's verified
    // 53: Part II's numbered sections have not been counted from the body yet.
    // v0.84.0 checkpoint 26 — all three levels verified against the pages.
    9: { unit: ND, chapter: 14, section: 74, subsection: 51, topic: ND },
    10: { unit: ND, chapter: 14, section: 55, subsection: 2, topic: ND },
    11: { unit: ND, chapter: 14, section: 63, subsection: ND, topic: ND },
    12: { unit: ND, chapter: 13, section: 65, subsection: ND, topic: ND },
  };
  for (const n of CLASS_NUMBERS) {
    it(`Class ${n}`, () => {
      expect(textbookCounts(n)).toEqual(expected[n]);
    });
  }

  it('counts each part of a two-part book separately', () => {
    const per = (id: string, level: MasterLevel) =>
      MASTER_RECORDS.filter((r) => r.sourceId === id && r.level === level).length;
    expect([per('ncert_gegp1', 'chapter'), per('ncert_gegp1', 'section')]).toEqual([8, 43]);
    expect([per('ncert_gegp2', 'chapter'), per('ncert_gegp2', 'section')]).toEqual([7, 22]);
    // 32: Part I chapter 2 prints two sections both numbered 2.5.
    expect([per('ncert_hegp1', 'chapter'), per('ncert_hegp1', 'section')]).toEqual([7, 32]);
    expect([per('ncert_hegp2', 'chapter'), per('ncert_hegp2', 'section')]).toEqual([7, 27]);
    expect([per('ncert_lemh1', 'chapter'), per('ncert_lemh1', 'section')]).toEqual([6, 31]);
    expect([per('ncert_lemh2', 'chapter'), per('ncert_lemh2', 'section')]).toEqual([7, 34]);
  });

  it('keeps Part II chapter numbers as printed (they restart at 1) and tells parts apart', () => {
    const ch1 = MASTER_RECORDS.filter(
      (r) => r.classNumber === 7 && r.level === 'chapter' && r.number === '1'
    );
    expect(ch1.map((r) => r.bookPart).sort()).toEqual(['Part I', 'Part II']);
    expect(new Set(MASTER_RECORDS.map((r) => r.recordId)).size).toBe(MASTER_RECORDS.length);
  });

  it('does not count unnumbered sub-headings as sections', () => {
    // Class 7 Part II Ch 2 prints "Division of Integers" without a number.
    const s = MASTER_RECORDS.filter((r) => r.parentId === 'ncert_gegp2_ch02');
    expect(s.map((r) => r.number)).toEqual(['2.1', '2.2']);
  });
});

describe('CBSE syllabus hierarchy, by level, kept separate', () => {
  it('Classes 9–12', () => {
    expect(syllabusCounts(9)).toEqual({ unit: 6, chapter: 15, section: ND, subsection: ND, topic: 15 });
    expect(syllabusCounts(10)).toEqual({ unit: 7, chapter: ND, section: ND, subsection: ND, topic: 15 });
    expect(syllabusCounts(11)).toEqual({ unit: 5, chapter: ND, section: ND, subsection: ND, topic: 14 });
    expect(syllabusCounts(12)).toEqual({ unit: 6, chapter: ND, section: ND, subsection: ND, topic: 13 });
    for (const n of [1, 2, 3, 4, 5, 6, 7, 8]) expect(syllabusCounts(n)).toBeNull();
  });

  it('never links a CBSE unit to an NCERT chapter', () => {
    const kind = new Map(MASTER_RECORDS.map((r) => [r.recordId, r.sourceKind]));
    for (const r of MASTER_RECORDS) {
      if (r.parentId) expect(kind.get(r.parentId), r.recordId).toBe(r.sourceKind);
    }
  });

  it('records the prescribed book exactly as the syllabus prints it', () => {
    const s9 = MASTER_SOURCES.find((s) => s.sourceId === 'cbse_math_class9_2026_27')!;
    expect(s9.prescribedBookAsPrinted).toBe('Mathematics - Textbook for class IX - NCERT Publication');
  });

  it('carries the corrected Class XII title (finding F3)', () => {
    const titles = MASTER_RECORDS.filter((r) => r.classNumber === 12 && r.level === 'topic').map((r) => r.title);
    expect(titles).toContain('Application of the Integrals');
    expect(titles).not.toContain('Applications of the Integrals');
  });
});

// ---------------------------------------------------------------------------
describe('official records never disappear', () => {
  it('every primary-evidence record is in the master map', () => {
    const ids = new Set(MASTER_RECORDS.map((r) => r.recordId));
    for (const r of MASTER_EVIDENCE.records) {
      if (r.sourceId === 'ncert_fegp1') continue; // Class 6 comes from the accepted registry
      expect(ids.has(r.recordId), r.recordId).toBe(true);
    }
  });

  it('Class 6 is the accepted registry, all 65 sections, same ids and titles', () => {
    const c6 = MASTER_RECORDS.filter((r) => r.classNumber === 6 && r.level === 'section');
    expect(c6.map((r) => r.recordId)).toEqual(CLASS6_OFFICIAL_SECTIONS.map((s) => s.officialSectionId));
    expect(c6.map((r) => r.title)).toEqual(CLASS6_OFFICIAL_SECTIONS.map((s) => s.exactTitle));
    // and the 2026-09-22 re-reading agrees with every title
    const norm = (t: string) => t.toLowerCase().replace(/[^a-z0-9]/g, '');
    const reread = new Map(
      MASTER_EVIDENCE.records
        .filter((r) => r.sourceId === 'ncert_fegp1' && r.level === 'section')
        .map((r) => [r.number, norm(r.title)])
    );
    for (const s of CLASS6_OFFICIAL_SECTIONS) expect(reread.get(s.sectionNumber), s.sectionNumber).toBe(norm(s.exactTitle));
  });

  it('a record with no Pragati content is still a record', () => {
    const empty = MASTER_RECORDS.filter((r) => productStatus(r).learn === 'missing');
    expect(empty.length).toBeGreaterThan(0);
    for (const r of empty) expect(r.structureStatus).toBe('primary_source_verified');
  });

  it('every authoring record of every class is in the production backlog', () => {
    const inBacklog = new Set(productionBacklog().map((e) => e.record.recordId));
    for (const n of CLASS_NUMBERS) {
      for (const r of authoringUnits(n)) {
        if (productStatus(r).publication === 'published') continue;
        expect(inBacklog.has(r.recordId), r.recordId).toBe(true);
      }
    }
  });

  it('every class is in exactly one production wave', () => {
    const all = PRODUCTION_WAVES.flatMap((w) => w.classes).sort((a, b) => a - b);
    expect(all).toEqual([...CLASS_NUMBERS]);
  });

  it('the generated map lists every record, in both forms', () => {
    const md = read('CURRICULUM_MASTER_MAP.md');
    const json = JSON.parse(read('CURRICULUM_MASTER_MAP.json'));
    expect(json.records).toHaveLength(MASTER_RECORDS.length);
    for (const r of MASTER_RECORDS) expect(md.includes(`| ${r.recordId} |`), r.recordId).toBe(true);
  });
});

// ---------------------------------------------------------------------------
describe('UNKNOWN is never zero', () => {
  it('knows every textbook chapter denominator now that Class 9 Part II exists', () => {
    // Finding F1 is resolved: NCERT published Ganita Manjari Part II
    // (Chapters 9-14), retrieved and verified at checkpoint 25.
    for (const n of CLASS_NUMBERS) expect(textbookDenominatorKnown(n), `class${n}`).toBe(true);
    // Section-level uncertainty for Part II survives separately.
    const two = MASTER_SOURCES.find((s) => s.sourceId === 'ncert_iemh2')!;
    expect(two.levels.section).toBe('primary_source_verified');
  });

  it('no level status is empty and no unknown level is counted', () => {
    for (const s of MASTER_SOURCES) {
      for (const v of Object.values(s.levels)) {
        expect(['primary_source_verified', ND, 'partially_enumerated', 'unknown']).toContain(v);
      }
    }
    expect(textbookCounts(9).subsection).toBe(51);
  });
});

// ---------------------------------------------------------------------------
describe('review and product state are an overlay, and unchanged', () => {
  it('keeps authored, review-ready, reviewed and published as four separate counts', () => {
    // v0.84.0 checkpoint 32 — the Class 9 Quadrilaterals pilot adds the
    // first Secondary Stage authored lessons. Authoring them must move
    // exactly one of these counts: nothing is reviewed or published by
    // being written.
    const g6 = gapReport(6);
    expect(g6.instructionallyComplete).toBe(12);
    expect(g6.reviewReady).toBe(12);
    expect(g6.reviewSent).toBe(0);
    expect(g6.reviewed).toBe(0);
    expect(g6.published).toBe(0);
    const g9 = gapReport(9);
    // The gap report counts official SECTIONS with authored content, not
    // lessons: Quadrilaterals' six lessons come from four sections, and
    // Circles' eight from seven primary sections plus §5.2 as the merged
    // partner, so 11 sections carry content from 14 lessons.
    // Wave 1 adds Chapters 2, 4 and 13: 6 + 9 + 9 lessons over 6 + 8 + 6
    // official sections, on top of the two pilots' 11 sections.
    // Checkpoint 35 adds Chapter 1: 5 lessons over 4 official sections
    // (§1.1 and §1.2 merged), taking the section count from 30 to 33.
    // Checkpoint 36 adds Chapter 14: 7 lessons over 6 official sections,
    // taking the section count from 33 to 39.
    // Checkpoint 37 adds Chapter 10: 4 lessons over 2 official sections,
    // taking the section count from 39 to 41.
    // Checkpoint 38 adds Chapters 6 and 8: 18 lessons over 16 official
    // sections (§6.6 merged into §6.7), taking the count from 41 to 56.
    // Checkpoint 39 adds Chapter 7: 6 lessons over 4 official sections,
    // taking the section count from 56 to 60.
    // Checkpoint 40 adds Chapter 11: 4 lessons over 3 official sections,
    // taking the section count from 60 to 63.
    // Checkpoint 42 adds Chapter 3's eight lessons over five official
    // sections, taking the section count from 63 to 68.
    expect(g9.learnAuthored).toBe(68);
    expect([g9.reviewed, g9.published], 'pilot is authored, not reviewed').toEqual([0, 0]);
    // v0.84.0-c10.1 checkpoint 55 — the Class 10 trigonometry pilot authors
    // four lessons across two official sections, §8.2 and §8.3. Authoring
    // them moves exactly one count: reviewed and published stay at zero, and
    // review-ready stays at zero because no review candidate has been frozen.
    const g10 = gapReport(10);
    // Thirteen as of ck59, plus §3.2 and §3.3 — fifteen official sections.
    expect(g10.learnAuthored).toBe(30);
    expect([g10.reviewReady, g10.reviewed, g10.published], 'Class 10 pilot is authored, not reviewed').toEqual([0, 0, 0]);
    for (const n of CLASS_NUMBERS.filter((x) => x !== 6 && x !== 9 && x !== 10)) {
      const g = gapReport(n);
      // v0.84.0-c11.8 checkpoint 79 — Class 11 Chapter 1 is authored, so its
      // learnAuthored count is no longer zero. The other three stay zero:
      // authoring is not review readiness, review or publication.
      // v0.84.0-c12.16 checkpoint 124 — Class 12 is authored only within the
      // owner-authorized pilot; its count is the pilot's distinct sections,
      // and it moves no review or publication count.
      const expectedAuthored = n === 11 ? g.learnAuthored
        // c12.18: every authored Class 12 artifact (pilot and batch), counted by distinct official section
        : n === 12 ? new Set(CLASS12_AUTHORED_SECTIONS.map((a) => a.source.officialSectionId)).size : 0;
      expect([g.learnAuthored, g.reviewReady, g.reviewed, g.published], `Class ${n}`)
        .toEqual([expectedAuthored, 0, 0, 0]);
      // The master map is keyed by official SECTION, and Chapter 1's twelve
      // lessons sit across nine sections: §1.6 carries two (subsets and
      // intervals) and §1.9 carries three (union/intersection, difference and
      // the formative-only counting fragment). Nine is therefore correct here
      // and twelve is correct in the lesson catalogue; the two count
      // different things.
      // Keyed by official SECTION. Chapter 1's twelve lessons sit across nine
      // sections and Chapter 3's eight across six, with FO-3 contributing none
      // because it has no section. Twelve here and twenty in the lesson
      // catalogue are both right; they count different things.
      // Keyed by official SECTION, not by artifact: 9.2 and 9.3 each carry
      // more than one lesson. Checkpoint 79 established the two counts
      // legitimately differ; neither is bent to match the other.
      // v0.84.0-c11.15 checkpoint 85 — Chapter 10 adds five official
      // sections (10.2 to 10.6), so this rises from 22 to 27. It counts
      // official SECTIONS carrying authored content, not lessons: 27
      // sections carry 47 lessons, because subsections and scope fragments
      // give several lessons one section.
      // v0.84.0-c11.17 checkpoint 86A — Chapter 12 adds three official
      // sections (12.2, 12.3, 12.4), so this rises from 27 to 30.
      // v0.84.0-c11.22 checkpoint 88 — Chapter 6 adds three official sections
      // (6.2, 6.3, 6.4), so this rises from 30 to 33.
      // v0.84.0-c11.24 checkpoint 89 — Chapter 7 adds one official section.
      // v0.84.0-c11.26 checkpoint 90 — this counts official SECTIONS with
      // authored content, not lessons. LIM-05 is §12.5, a section not
      // previously carrying content; LIM-06 is §12.5.1, a subsection of
      // that same section. Two lessons, one new section: 34 to 35.
      // v0.84.0-c11.28 checkpoint 91 — official SECTIONS with authored
      // content. Chapter 8 adds four: 8.2, 8.3, 8.4 and 8.5. The two
      // subsections 8.4.1 and 8.4.2 sit inside 8.4 and add none.
      // v0.84.0-c11.31 checkpoint 92 — Chapter 14 adds two official
      // SECTIONS, 14.1 and 14.2. Its four subsections add none.
      // v0.84.0-c11.33 checkpoint 93 — Chapter 13 adds four official
      // SECTIONS: 13.2, 13.3, 13.4 and 13.5. 13.1 Introduction has no
      // decomposed lesson and is not counted; the subsections add none.
      // v0.84.0-c11.40 checkpoint 96B — Chapter 5 adds two official
      // SECTIONS, 5.2 and 5.3. 5.1 Introduction has no decomposed lesson.
      // v0.84.0-c11.42 checkpoint 97 — Chapter 11 adds three official
      // SECTIONS, 11.2, 11.3 and 11.4. 11.1 Introduction has no lesson.
      if (n === 11) expect(g.learnAuthored).toBe(50);
    }
  });

  it('intent is inspected only where Pragati authored (structure verified is not intent inspected)', () => {
    const inspected = MASTER_RECORDS.filter((r) => r.intentStatus === 'page_level_inspected');
    expect(inspected.every((r) => r.classNumber === 6 || r.classNumber === 9)).toBe(true);
    expect(inspected.filter((r) => r.classNumber === 6).length).toBe(12);
  });
});

// ---------------------------------------------------------------------------
describe('source evidence is reproducible', () => {
  it('every textbook carries URL, checksum, ISBN, edition history and inspection date', () => {
    const books = MASTER_SOURCES.filter((s) => s.kind === 'textbook');
    // 16 since v0.84.0 checkpoint 25: Ganita Manjari Part II joined the set.
    expect(books).toHaveLength(16);
    for (const b of books) {
      expect(b.url, b.sourceId).toMatch(/^https:\/\/ncert\.nic\.in\/textbook\/pdf\//);
      expect(b.sha256, b.sourceId).toMatch(/^[0-9a-f]{64}$/);
      expect(b.isbn, b.sourceId).toBeTruthy();
      expect(b.editionHistory.length, b.sourceId).toBeGreaterThan(0);
      // Most books were re-read on 2026-09-22. Ganita Manjari Part II was
      // retrieved later and its identity re-verified at checkpoint 29, so it
      // carries its own date rather than inheriting Part I's.
      expect(b.inspectedOn, b.sourceId).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      if (b.sourceId !== 'ncert_iemh2') expect(b.inspectedOn, b.sourceId).toBe('2026-09-22');
      expect(b.levelEvidence.length).toBeGreaterThan(40);
    }
  });

  it('records the page where each section starts', () => {
    for (const r of MASTER_RECORDS.filter((x) => x.sourceKind === 'textbook')) {
      expect(r.startPage, r.recordId).not.toBeNull();
    }
  });
});

// ---------------------------------------------------------------------------
describe('the in-app registry lag is stated, not hidden', () => {
  // v0.83.1 §A — the lag is gone: the runtime registry is derived from
  // the same evidence. The test is kept and inverted, so a regression
  // that reintroduces a second, stale registry fails here.
  it('has no lag left: every verified class is verified in the runtime registry too', () => {
    expect(registryLagClasses()).toEqual([]);
    for (const n of CLASS_NUMBERS) {
      expect(
        officialCurriculumForGrade(`class${n}` as never)!.status,
        `class${n}`
      ).toBe('primary_source_verified');
    }
  });

  it('every generated curriculum document says the two agree', () => {
    for (const d of [
      'CURRENT_MATH_BOOKS_CLASSES_1_12.md',
      'CURRICULUM_COVERAGE_MATRIX.md',
      'STRUCTURE_VERIFICATION_BACKLOG.md',
      'CURRICULUM_MASTER_MAP.md',
    ]) {
      expect(read(d), d).toContain(
        'The in-app curriculum registry agrees with the master map'
      );
      expect(read(d), d).not.toContain('The in-app registry is behind this map.');
    }
  });
});

// ---------------------------------------------------------------------------
// Documents, read by column name.
function rowByClassAndSource(doc: string, cls: string, sourcePrefix: string): Record<string, string> {
  const lines = doc.split('\n');
  const idx = lines.findIndex(
    (l) => l.startsWith(`| ${cls} |`) && l.split('|')[2]?.trim().startsWith(sourcePrefix)
  );
  if (idx < 0) throw new Error(`no ${cls} / ${sourcePrefix} row`);
  const header = lines.slice(0, idx).reverse().find((l) => l.startsWith('| Class |'))!;
  const names = header.split('|').map((c) => c.trim());
  const cells = lines[idx].split('|').map((c) => c.trim());
  return Object.fromEntries(names.map((n, i) => [n, cells[i]]));
}

describe('generated documents agree with the map, column by column', () => {
  const DOCS = [
    'CURRENT_MATH_BOOKS_CLASSES_1_12.md',
    'CURRICULUM_COVERAGE_MATRIX.md',
    'STRUCTURE_VERIFICATION_BACKLOG.md',
    'CURRICULUM_MASTER_MAP.md',
  ];
  const cases: Array<[string, string, Record<string, string>]> = [
    ['Class 1', 'NCERT textbook', { Units: '—', Chapters: '13', Sections: '—', Topics: '—' }],
    ['Class 5', 'NCERT textbook', { Units: '—', Chapters: '15', Sections: '—', Topics: '—' }],
    ['Class 6', 'NCERT textbook', { Units: '—', Chapters: '10', Sections: '65', Topics: '—' }],
    ['Class 7', 'NCERT textbook', { Units: '—', Chapters: '15', Sections: '65', Topics: '—' }],
    ['Class 8', 'NCERT textbook', { Units: '—', Chapters: '14', Sections: '59', Topics: '—' }],
    ['Class 9', 'CBSE syllabus', { Units: '6', Chapters: '15', Sections: '—', Topics: '15' }],
    ['Class 10', 'CBSE syllabus', { Units: '7', Chapters: '—', Sections: '—', Topics: '15' }],
    ['Class 10', 'NCERT textbook', { Units: '—', Chapters: '14', Sections: '55', 'Sub-sections': '2', Topics: '—' }],
    ['Class 11', 'NCERT textbook', { Units: '—', Chapters: '14', Sections: '63', Topics: '—' }],
    ['Class 12', 'NCERT textbook', { Units: '—', Chapters: '13', Sections: '65', Topics: '—' }],
  ];
  for (const [cls, src, want] of cases) {
    it(`${cls} — ${src}`, () => {
      for (const d of DOCS) {
        const row = rowByClassAndSource(read(d), cls, src);
        for (const [col, v] of Object.entries(want)) expect(row[col], `${d} ${col}`).toBe(v);
      }
    });
  }

  it('Class 9 shows every level as a verified total', () => {
    // v0.84.0 checkpoint 26 — chapters, sections and subsections were all
    // verified against the printed pages, so no level reports UNKNOWN.
    for (const d of DOCS) {
      const row = rowByClassAndSource(read(d), 'Class 9', 'NCERT textbook');
      expect(row.Chapters, d).toBe('14');
      expect(row.Sections, d).toBe('74');
      expect(row['Sub-sections'], d).toBe('51');
    }
  });

  it('the content gap report reads by column', () => {
    const doc = read('CONTENT_BACKLOG.md');
    const lines = doc.split('\n');
    const header = lines.find((l) => l.startsWith('| Class | Structure | Authoring unit'))!;
    const names = header.split('|').map((c) => c.trim());
    const row = (c: string) => {
      const cells = lines.find((l) => l.startsWith(`| ${c} | `) && l.includes('STRUCTURE') || (l.startsWith(`| ${c} | PARTIAL`)))!.split('|').map((x) => x.trim());
      return (n: string) => cells[names.indexOf(n)];
    };
    expect(row('Class 6')('Verified records')).toBe('65');
    expect(row('Class 6')('Review-ready')).toBe('12');
    expect(row('Class 6')('Reviewed')).toBe('0');
    // Chapters are verified for both parts; Part II's sections are not
    // counted yet, so the unverified-record count stays unknown.
    // Every Class 9 level is enumerated now, so nothing is left unverified
    // at the structure layer; the instructional layer is a separate state.
    expect(row('Class 9')('Unverified records')).toBe('0');
    expect(row('Class 1')('Authoring unit')).toBe('chapter');
    expect(row('Class 10')('Verified records')).toBe('41'); // 55 sections less 14 "Summary"
  });
});
