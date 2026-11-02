import type { ComponentType } from 'react';
import ExamLayout, { type ExamLayoutProps } from './ExamLayout';
import CertificationLinearExamLayout from './CertificationLinearExamLayout';

/** Layout props excluding the per-template `isCertification` flag (set by each wrapper). */
type TemplateExamLayoutProps = Omit<ExamLayoutProps, 'isCertification'>;

/** Continuous exam layout: standard single-question flow. */
function ContinuousExamLayout(props: TemplateExamLayoutProps) {
  return <ExamLayout {...props} isCertification={false} />;
}

/** Certification exam layout: hides the subject and adds a review-summary submit step. */
function CertificationExamLayout(props: TemplateExamLayoutProps) {
  return <ExamLayout {...props} isCertification />;
}

/** Focus: continuous flow, centered, no side navigator. */
function FocusExamLayout(props: TemplateExamLayoutProps) {
  return <ExamLayout {...props} isCertification={false} hideNavigator />;
}

/** Compact: continuous flow, high-density spacing. */
function CompactExamLayout(props: TemplateExamLayoutProps) {
  return <ExamLayout {...props} isCertification={false} compact />;
}

/** Certification, centered with no side navigator. */
function CertificationFocusExamLayout(props: TemplateExamLayoutProps) {
  return <ExamLayout {...props} isCertification hideNavigator />;
}

/** Certification, high-density spacing. */
function CertificationCompactExamLayout(props: TemplateExamLayoutProps) {
  return <ExamLayout {...props} isCertification compact />;
}

/** Zen: continuous flow, centered, compact, no side navigator. */
function ZenExamLayout(props: TemplateExamLayoutProps) {
  return <ExamLayout {...props} isCertification={false} hideNavigator compact />;
}

const EXAM_LAYOUTS: Record<string, ComponentType<TemplateExamLayoutProps>> = {
  continuous: ContinuousExamLayout,
  certification: CertificationExamLayout,
  certification_linear: CertificationLinearExamLayout,
  continuous_focus: FocusExamLayout,
  continuous_compact: CompactExamLayout,
  certification_focus: CertificationFocusExamLayout,
  certification_compact: CertificationCompactExamLayout,
  focus_minimal: ZenExamLayout,
};

/** Resolve the exam layout for a template id, falling back to the continuous layout. */
export function getExamLayout(templateId: string | null | undefined): ComponentType<TemplateExamLayoutProps> {
  return (templateId ? EXAM_LAYOUTS[templateId] : undefined) ?? ContinuousExamLayout;
}
