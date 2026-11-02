import BaseExamHeader from '../BaseExamHeader';
import BaseExamFooter from '../BaseExamFooter';

/** NMAT header — independent from other exams. */
export function NmatHeader() {
  return <BaseExamHeader />;
}

/** NMAT footer — independent from other exams. */
export function NmatFooter() {
  return <BaseExamFooter />;
}
