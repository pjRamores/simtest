import type { ComponentType } from 'react';
import BaseExamHeader from './BaseExamHeader';
import BaseExamFooter from './BaseExamFooter';
import { UpcatHeader, UpcatFooter } from './exams/upcat';
import { PshsNceHeader, PshsNceFooter } from './exams/pshs-nce';
import { NmatHeader, NmatFooter } from './exams/nmat';
import { LetHeader, LetFooter } from './exams/let';
import { CscHeader, CscFooter } from './exams/csc';
import { NapolcomHeader, NapolcomFooter } from './exams/napolcom';
import { AwsCcpHeader, AwsCcpFooter } from './exams/aws-ccp';
import { TesdaBookkeepingHeader, TesdaBookkeepingFooter } from './exams/tesda-bookkeeping';
import { JlptHeader, JlptFooter } from './exams/jlpt';

/** A single exam's independent header + footer components. */
export interface ExamChromeComponents {
  Header: ComponentType;
  Footer: ComponentType;
}

/**
 * Per-exam header/footer registry, keyed by exam slug. Each exam owns a
 * dedicated module under `./exams/*` so its chrome can diverge freely in
 * structure, content, and theme. Slugs without an entry fall back to the
 * config-driven {@link DEFAULT_EXAM_CHROME}.
 */
const EXAM_CHROME: Record<string, ExamChromeComponents> = {
  upcat: { Header: UpcatHeader, Footer: UpcatFooter },
  'pshs-nce': { Header: PshsNceHeader, Footer: PshsNceFooter },
  nmat: { Header: NmatHeader, Footer: NmatFooter },
  let: { Header: LetHeader, Footer: LetFooter },
  csc: { Header: CscHeader, Footer: CscFooter },
  napolcom: { Header: NapolcomHeader, Footer: NapolcomFooter },
  'aws-ccp': { Header: AwsCcpHeader, Footer: AwsCcpFooter },
  'tesda-bookkeeping': { Header: TesdaBookkeepingHeader, Footer: TesdaBookkeepingFooter },
  jlpt: { Header: JlptHeader, Footer: JlptFooter },
};

/** Fallback chrome for any exam without a dedicated module. */
export const DEFAULT_EXAM_CHROME: ExamChromeComponents = {
  Header: BaseExamHeader,
  Footer: BaseExamFooter,
};

/** Resolve the header/footer components for an exam slug. */
export function resolveExamChrome(slug: string): ExamChromeComponents {
  return EXAM_CHROME[slug] ?? DEFAULT_EXAM_CHROME;
}
