import BaseExamHeader from '../BaseExamHeader';
import BaseExamFooter from '../BaseExamFooter';

/** JLPT header — independent from other exams. */
export function JlptHeader() {
  return <BaseExamHeader />;
}

/** JLPT footer — independent from other exams. */
export function JlptFooter() {
  return <BaseExamFooter />;
}
