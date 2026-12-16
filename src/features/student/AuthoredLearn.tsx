// ===========================================================================
// v0.84.0-rc.2 checkpoint 45 — THE STUDENT ROUTE TO AUTHORED LESSONS.
//
// Three screens over the catalogue: chapters, one chapter's lessons, one
// lesson. The lesson screen renders the SAME `LearnSectionView` through the
// SAME `learnContentFor()` the review preview uses — there is no second
// renderer, so what a reviewer approves is what a student sees.
//
// Copy is student copy. No status, no provenance, no "source segment", no
// section numbering where the book prints none.
// ===========================================================================

import { useMemo } from 'react';
import {
  authoredLearnCatalogueForGrade,
  authoredLessonById,
} from '../../curriculum/authoredLearnCatalogue';
import { learnContentFor } from '../learn/learnSectionContent';
import { LearnSectionView } from '../learn/LearnSectionView';
import { completedLessons, learnProgressFor, markLessonComplete } from './learnProgress';
import { authoredLearnPreviewEnabled } from '../../curriculum/authoredLearnAccess';

function ProgressPill({ done, total }: { done: number; total: number }) {
  const complete = total > 0 && done === total;
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
        complete ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-700'
      }`}
    >
      {complete ? 'Completed' : `${done} of ${total} done`}
    </span>
  );
}

/**
 * v0.84.0-rc.3 checkpoint 46 — a tester must be able to tell an internal
 * preview build from a public one. It says what the content is, once, at
 * the top of the catalogue — not inside every lesson, where reviewer
 * vocabulary would contaminate ordinary student copy.
 */
function InternalPreviewNotice() {
  if (!authoredLearnPreviewEnabled()) return null;
  return (
    <p className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900">
      Internal preview — unreviewed learning content
    </p>
  );
}

export function AuthoredChapterList({
  grade,
  studentId,
  onOpenChapter,
  onOpenLesson,
}: {
  grade: string;
  studentId: string;
  onOpenChapter: (officialChapterId: string) => void;
  /**
   * v0.84.0-c11.20 checkpoint 87C — a prerequisite has no chapter to open
   * into, so it opens its lesson directly. Same route identity as every
   * chapter lesson; no second routing mechanism.
   */
  onOpenLesson: (contentArtifactId: string) => void;
}) {
  const catalogue = useMemo(() => authoredLearnCatalogueForGrade(grade), [grade]);
  const done = completedLessons(studentId);
  const total = catalogue.lessonCount;
  // Lessons the textbook owns, counted apart from the prerequisite so the
  // "chapters from your textbook" line stays true.
  // v0.84.0-c11.40 checkpoint 96C — three categories now, not two. A
  // chapter-less REQUIRED_CORE lesson belongs to no textbook chapter and is
  // a prerequisite for nothing, so subtracting only prerequisites would
  // quietly count it as a textbook lesson.
  const chapterOwned = catalogue.chapterOwnedCount;
  const doneCount = catalogue.lessons.filter((l) => done.includes(l.contentArtifactId)).length;

  return (
    <section className="space-y-4">
      <InternalPreviewNotice />
      <header className="space-y-1">
        <h2 className="text-xl font-extrabold text-slate-900">Your chapters</h2>
        <p className="text-sm text-slate-600">
          {/* One text node: chapters and prerequisites counted separately,
              because a CBSE-only prerequisite has no textbook chapter and
              folding it into the chapter count would misstate its source. */}
          {`${catalogue.chapters.length} chapters from your textbook · ${chapterOwned} lessons${
            catalogue.prerequisiteLessons.length > 0
              ? ` · ${catalogue.prerequisiteLessons.length} prerequisite ${
                catalogue.prerequisiteLessons.length === 1 ? 'lesson' : 'lessons'} outside the textbook`
              : ''
          }${
            catalogue.requiredCoreLessons.length > 0
              ? ` · ${catalogue.requiredCoreLessons.length} more required ${
                catalogue.requiredCoreLessons.length === 1 ? 'lesson' : 'lessons'} outside the textbook`
              : ''
          }`}
        </p>
        <ProgressPill done={doneCount} total={total} />
      </header>

      {/*
        v0.84.0-c11.20 checkpoint 87C — lessons the textbook does not own.
        They are shown FIRST because a prerequisite read after the unit that
        needs it is no prerequisite, and as their own group rather than an
        extra chapter, which would misstate where they come from.
      */}
      {catalogue.prerequisiteLessons.length > 0 ? (
        <section className="space-y-2" aria-labelledby="learn-prerequisites">
          <h3
            id="learn-prerequisites"
            className="text-sm font-extrabold text-slate-900"
          >
            Before you continue
          </h3>
          <p className="text-xs text-slate-600">
            Required learning that sits outside your textbook chapters, and
            prepares you for later work.
          </p>
          <ol className="space-y-2">
            {catalogue.prerequisiteLessons.map((lesson) => {
              const isDone = done.includes(lesson.contentArtifactId);
              return (
                <li key={lesson.contentArtifactId}>
                  <button
                    type="button"
                    data-artifact-id={lesson.contentArtifactId}
                    onClick={() => onOpenLesson(lesson.contentArtifactId)}
                    className="tap flex w-full items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-left hover:border-slate-400"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-700">
                      !
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-bold text-slate-900">
                        {lesson.title}
                      </span>
                      <span className="block text-xs text-slate-600">
                        Prerequisite
                      </span>
                    </span>
                    <span className="shrink-0 text-sm font-semibold text-slate-600">
                      {isDone ? 'Completed' : 'Start'}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </section>
      ) : null}

      <ul className="grid gap-3 sm:grid-cols-2">
        {catalogue.chapters.map((ch) => {
          const p = learnProgressFor(
            studentId,
            ch.lessons.map((l) => l.contentArtifactId)
          );
          return (
            <li key={ch.officialChapterId}>
              <button
                type="button"
                onClick={() => onOpenChapter(ch.officialChapterId)}
                className="tap w-full rounded-2xl border border-slate-200 bg-white p-4 text-left hover:border-slate-400"
              >
                <span className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
                  {`Chapter ${ch.number}`}
                </span>
                <span className="mt-0.5 block text-base font-bold text-slate-900">{ch.title}</span>
                <span className="mt-2 flex items-center gap-2">
                  <span className="text-sm text-slate-600">
                    {ch.lessonCount === 1 ? '1 lesson' : `${ch.lessonCount} lessons`}
                  </span>
                  <ProgressPill done={p.done} total={p.total} />
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      {/*
        v0.84.0-c11.40 checkpoint 96C — required learning the textbook does
        not own, and which is a prerequisite for nothing. It follows the
        chapters rather than preceding them, because it is not needed
        before them, and it is its own group rather than a row inside a
        chapter, which would claim the textbook owns it.
      */}
      {catalogue.requiredCoreLessons.length > 0 ? (
        <section className="space-y-2" aria-labelledby="learn-required-extra">
          <h3 id="learn-required-extra" className="text-sm font-extrabold text-slate-900">
            Also required
          </h3>
          <p className="text-xs text-slate-600">
            Required learning from your syllabus that sits outside the
            textbook chapters.
          </p>
          <ol className="space-y-2">
            {catalogue.requiredCoreLessons.map((lesson) => {
              const isDone = done.includes(lesson.contentArtifactId);
              return (
                <li key={lesson.contentArtifactId}>
                  <button
                    type="button"
                    data-artifact-id={lesson.contentArtifactId}
                    onClick={() => onOpenLesson(lesson.contentArtifactId)}
                    className="tap flex w-full items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-left hover:border-slate-400"
                  >
                    <span className="flex-1">
                      <span className="block text-sm font-bold text-slate-900">{lesson.title}</span>
                      <span className="block text-xs text-slate-600">{lesson.goal}</span>
                    </span>
                    <span className="text-xs font-semibold text-slate-500">
                      {isDone ? 'Completed' : 'Start'}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </section>
      ) : null}

    </section>
  );
}

export function AuthoredLessonList({
  grade,
  studentId,
  officialChapterId,
  onOpenLesson,
  onBack,
}: {
  grade: string;
  studentId: string;
  officialChapterId: string;
  onOpenLesson: (contentArtifactId: string) => void;
  onBack: () => void;
}) {
  const chapter = useMemo(
    () =>
      authoredLearnCatalogueForGrade(grade).chapters.find(
        (c) => c.officialChapterId === officialChapterId
      ) ?? null,
    [grade, officialChapterId]
  );
  const done = completedLessons(studentId);
  if (!chapter) return null;

  return (
    <section className="space-y-4">
      <button type="button" onClick={onBack} className="tap text-sm font-semibold text-slate-600">
        ← All chapters
      </button>
      <header className="space-y-1">
        <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          {`Chapter ${chapter.number}`}
        </span>
        <h2 className="text-xl font-extrabold text-slate-900">{chapter.title}</h2>
        <ProgressPill
          done={chapter.lessons.filter((l) => done.includes(l.contentArtifactId)).length}
          total={chapter.lessonCount}
        />
      </header>

      <ol className="space-y-2">
        {chapter.lessons.map((lesson) => {
          const isDone = done.includes(lesson.contentArtifactId);
          return (
            <li key={lesson.contentArtifactId}>
              <button
                type="button"
                data-artifact-id={lesson.contentArtifactId}
                onClick={() => onOpenLesson(lesson.contentArtifactId)}
                className="tap flex w-full items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-left hover:border-slate-400"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-sm font-bold text-slate-700">
                  {lesson.position}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-bold text-slate-900">{lesson.title}</span>
                  {/* v0.84.0-c12.16 checkpoint 124 — a chapter-owned lesson
                      that is a REQUIRED prerequisite for later work says so.
                      Only lessons declaring the role show it. */}
                  {lesson.section.canonicalRole === 'REQUIRED_PREREQUISITE' ? (
                    <span className="block text-xs text-slate-600" data-lesson-role="required-prerequisite">
                      Required groundwork for later chapters
                    </span>
                  ) : null}
                </span>
                <span className="shrink-0 text-sm font-semibold text-slate-600">
                  {isDone ? 'Completed' : 'Start'}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

export function AuthoredLessonRoute({
  grade,
  studentId,
  contentArtifactId,
  onBack,
  onFinished,
}: {
  grade: string;
  studentId: string;
  contentArtifactId: string;
  onBack: () => void;
  onFinished: () => void;
}) {
  // v0.84.0-rc.3 checkpoint 46 — DIRECT-ROUTE DEFENCE.
  //
  // `authoredLessonById` reads the eligibility-filtered catalogue, so a
  // caller handing this component an artifact id cannot render an
  // ineligible draft. Hiding the button is not the protection; the lookup
  // returning nothing is.
  const lesson = useMemo(
    () => authoredLessonById(grade, contentArtifactId),
    [grade, contentArtifactId]
  );
  if (!lesson) return null;

  return (
    <section className="space-y-3" data-lesson-route={contentArtifactId}>
      <button type="button" onClick={onBack} className="tap text-sm font-semibold text-slate-600">
        ← Back to the chapter
      </button>
      <LearnSectionView
        content={learnContentFor(lesson.section)}
        visualsById={lesson.section.visualsById}
        onFinish={() => {
          markLessonComplete(studentId, contentArtifactId);
          onFinished();
        }}
      />
    </section>
  );
}
