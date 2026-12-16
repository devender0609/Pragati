/**
 * v0.84.0-c12.09 checkpoint 117 — back matter ingested, pages accounted.
 *
 * Four back-matter files arrived (Appendix 1, Appendix 2, Part I Answers,
 * Part II Answers). Each was accepted only after its visible content showed
 * the expected identity. Supplementary Material was found inside the Part I
 * Answers file. The CBSE syllabus bytes did not arrive, so the source set is
 * still incomplete — for that reason alone.
 */
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { validatePdf, NCERT_BACK_MATTER } from '../../../tools/class12/generateSourceManifest';

const root = path.join(__dirname, '../../..');
const rd = (p: string): Record<string, any> => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));
const BM = rd('class12-source/CLASS12_BACK_MATTER.json');
const PAGES = rd('class12-source/CLASS12_PAGE_ACCOUNTING.json');
const MODEL = rd('class12-source/CLASS12_SOURCE_MODEL.json');
const MANIFEST = rd('class12-source/CLASS12_SOURCE_MANIFEST.json');
const APX = rd('class12-source/CLASS12_APPENDIX_CLASSIFICATION.json');
const item = (f: string) => (BM.items as Array<Record<string, any>>).find((i) => i.file === f)!;

const EXPECTED: Record<string, { sha: string; bytes: number; pages: number; first: number; last: number }> = {
  'lemh1a1.pdf': { sha: '12f02928bac3e568be62a89702cff0a1ae846bd55ece758e3a4c757a076cb392', bytes: 707655, pages: 9, first: 187, last: 195 },
  'lemh1a2.pdf': { sha: 'af5ae35358b05ab9fd3ea8b255e3837d4aa698cdb6875dabdca2fc35e72d23c0', bytes: 1099978, pages: 12, first: 196, last: 207 },
  'lemh1an.pdf': { sha: '6953f1a7117fbd87aa493743e345531db1caeeec0fb16197ecbbae426543a191', bytes: 1263154, pages: 17, first: 208, last: 224 },
  'lemh2an.pdf': { sha: '013d71aa59a91b2fc61c93163fc6dc2fabb13c94b9b35d4b95c0f21467f8efc6', bytes: 2259848, pages: 20, first: 439, last: 458 },
};

describe('each back-matter file is what it claims to be', () => {
  for (const [file, e] of Object.entries(EXPECTED)) {
    it(`${file}: valid PDF, checksum, pages, folios, visible identity`, () => {
      expect(validatePdf(path.join(root, 'class12-source/pdfs', file)).valid).toBe(true);
      const i = item(file);
      expect(i.sha256).toBe(e.sha);
      expect(i.bytes).toBe(e.bytes);
      expect(i.pdfPages).toBe(e.pages);
      expect(i.pageTraversal).toBe(e.pages);
      expect(i.terminalEOF).toBe(true);
      expect(i.firstFolio).toBe(e.first);
      expect(i.lastFolio).toBe(e.last);
      expect(i.foliosContiguous).toBe(true);
      expect(i.startsAtContentsFolio).toBe(true);
      expect(i.visibleIdentityMatches).toBe(true);
    });
  }

  it('matches the owner-side checksum for Part I Answers', () => {
    expect(item('lemh1an.pdf').sha256.toUpperCase())
      .toBe('6953F1A7117FBD87AA493743E345531DB1CAEEEC0FB16197ECBBAE426543A191');
  });

  it('names only files that were supplied and identity-checked', () => {
    expect([...NCERT_BACK_MATTER].sort()).toEqual(Object.keys(EXPECTED).sort());
    for (const i of BM.items) expect(i.filenameEvidence).toBe('OWNER_SUPPLIED_FILE_WITH_MATCHING_VISIBLE_IDENTITY');
  });
});

describe('folio accounting', () => {
  it('chains Part I from folio 1 to 224 with no gap or overlap, ending where Part II begins', () => {
    expect(BM.partIAbutsWithoutGapOrOverlap).toBe(true);
    const chain = BM.folioChainPartI as Array<{ firstFolio: number; lastFolio: number }>;
    expect(chain[0].firstFolio).toBe(1);
    expect(chain[chain.length - 1].lastFolio + 1).toBe(225);
  });

  it('chains Part II from 225 to 458, with Answers as its only back matter', () => {
    expect(BM.partIIAbutsWithoutGapOrOverlap).toBe(true);
    expect(PAGES.printedFolioRuns.partII.total).toBe('225-458');
    expect(BM.partIIAdditionalBackMatter).toMatch(/none beyond Answers/);
  });

  it('marks unprinted folios as inferred, never as printed', () => {
    const inferred = (BM.items as Array<Record<string, any>>).flatMap((i) => i.unprintedFolios);
    expect(inferred).toEqual([{ pdfPage: 1, inferredFolio: 187 }, { pdfPage: 20, inferredFolio: 458 }]);
  });

  it('does not take the provisional adjacent-start intervals on trust: Answers end at 222, not 224', () => {
    expect(PAGES.printedFolioRuns.partI.answers).toBe('208-222');
    expect(PAGES.printedFolioRuns.partI.supplementaryMaterial).toBe('223-223');
    expect(PAGES.printedFolioRuns.partI.notes).toBe('224-224');
  });
});

describe('Supplementary Material', () => {
  const s = BM.supplementaryMaterial;
  it('is located inside the Part I Answers file, not a separate source', () => {
    expect(s.disposition).toBe('WITHIN_ANSWERS_BACK_MATTER');
    expect(s.file).toBe('lemh1an.pdf');
    expect(s.folios).toBe('223-223');
    expect(s.separateFile).toBe(false);
  });

  it('is tied to the section it supplements, and the source erratum is recorded not fixed', () => {
    expect(s.instructionalLink).toMatch(/section 5\.4/);
    expect(s.instructionalLink).toMatch(/whose proof we skip/);
    expect(s.sourceErratum).toMatch(/page 222/);
    expect(s.sourceErratum).toMatch(/folio 223/);
  });
});

describe('page denominator', () => {
  it('sums every file, keeping PDF pages apart from printed folios', () => {
    const p = PAGES.pdfPages;
    const sum = p.prelimTotal + p.chapterBody.total + p.appendix1 + p.appendix2 + p.partIAnswersFile + p.partIIAnswersFile;
    expect(sum).toBe(p.ncertTextbookTotal);
    expect(p.ncertTextbookTotal).toBe(484);
    expect(PAGES.pageDenominator.ncertTextbookPrintedFolios).toBe(458);
    expect(PAGES.pageDenominator.status).toBe('PRIMARY_SOURCE_VERIFIED');
    expect(MODEL.denominators.pages.value).toBe(484);
  });

  it('does not count the CBSE syllabus as textbook pages, and does not re-verify it without its bytes', () => {
    expect(PAGES.pageDenominator.scope).toMatch(/CBSE syllabus is a separate source/);
    expect(PAGES.pdfPages.cbseSyllabus.bytesPresent)
      .toBe(fs.existsSync(path.join(root, 'class12-source/pdfs/Maths_SecP2_2026-27.pdf')));
  });
});

describe('appendix classification', () => {
  it('classifies both appendices with one allowed class each, provisional while CBSE bytes are absent', () => {
    for (const a of APX.appendices) {
      expect(APX.allowedClasses).toContain(a.classification);
      expect(a.rationale.length).toBeGreaterThanOrEqual(3);
      expect(Object.keys(a.rejectedAlternatives).length).toBe(3);
    }
    if (!fs.existsSync(path.join(root, 'class12-source/pdfs/Maths_SecP2_2026-27.pdf'))) {
      expect(APX.status).toBe('PROVISIONAL_PENDING_CBSE_BYTES');
    }
  });

  it('records that the appendices depend on chapters, not the reverse', () => {
    expect(APX.dependencyDirection).toMatch(/No chapter depends on either appendix/);
  });

  it('keeps Answers reference-only and creates no units', () => {
    expect(APX.answersAndSupplementary.partIAnswers.classification).toBe('REFERENCE_ONLY');
    expect(APX.answersAndSupplementary.partIIAnswers.classification).toBe('REFERENCE_ONLY');
    expect(APX.noUnitsCreated).toBe(true);
    // c12.14 (checkpoint 122): decomposition artifacts exist exactly when the owner has authorized decomposition
    expect(fs.existsSync(path.join(root, 'class12-source/CLASS12_DECOMPOSITION.json'))).toBe((JSON.parse(fs.readFileSync(path.join(root, 'class12-source/CLASS12_SEQUENCING_EXCEPTION.json'), 'utf8')).decompositionAuthorization?.status === 'AUTHORIZED'));
  });
});

describe('source-set status is derived from physical presence', () => {
  it('reports back matter AVAILABLE and the set INCOMPLETE only because the CBSE bytes are absent', () => {
    expect(MANIFEST.backMatter.status).toBe('AVAILABLE');
    const cbseHere = fs.existsSync(path.join(root, 'class12-source/pdfs/Maths_SecP2_2026-27.pdf'));
    if (!cbseHere) {
      expect(MANIFEST.cbseSource.status).toBe('RECORDED_FILE_NOT_PRESENT');
      expect(MANIFEST.status).toBe('SOURCE_SET_INCOMPLETE');
      const missing = MODEL.sourceSetCompleteness.missing as Array<{ what: string }>;
      expect(missing).toHaveLength(1);
      expect(missing[0].what).toMatch(/CBSE/);
    }
  });

  it('still rejects the truncated Chapter 7, which arrived again inside this upload', () => {
    expect(Object.keys(MODEL.knownInvalidSha256)).toContain(
      '428ebd538d8b852c8e06ec648a34e66b00aff022250320caab6730ccd1871043');
  });
});
