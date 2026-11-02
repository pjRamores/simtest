import BaseExamHeader from '../BaseExamHeader';
import BaseExamFooter from '../BaseExamFooter';

/**
 * UPCAT header — reuses the shared {@link BaseExamHeader}, which now renders
 * the practice call-to-action strip for every available exam. UPCAT stays
 * visibly distinct through its bespoke footer banner below.
 */
export function UpcatHeader() {
  return <BaseExamHeader />;
}

/**
 * UPCAT footer — reuses the shared {@link BaseExamFooter}, which now renders
 * the "Ready to raise your score?" call-to-action banner for every available
 * exam.
 */
export function UpcatFooter() {
  return <BaseExamFooter />;
}
