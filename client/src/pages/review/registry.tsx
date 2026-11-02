import type { ComponentType } from 'react';
import ReviewLayout, { type ReviewLayoutProps } from './ReviewLayout';

/** Layout props excluding the per-template `showSubjectFilter` flag (set by each wrapper). */
type TemplateReviewLayoutProps = Omit<ReviewLayoutProps, 'showSubjectFilter'>;

/** Default review layout: shows the per-subject filter. */
function DefaultReviewLayout(props: TemplateReviewLayoutProps) {
  return <ReviewLayout {...props} showSubjectFilter />;
}

/** Certification review layout: hides the per-subject filter. */
function CertificationReviewLayout(props: TemplateReviewLayoutProps) {
  return <ReviewLayout {...props} showSubjectFilter={false} />;
}

const REVIEW_LAYOUTS: Record<string, ComponentType<TemplateReviewLayoutProps>> = {
  sectioned: DefaultReviewLayout,
  continuous: DefaultReviewLayout,
  certification: CertificationReviewLayout,
  certification_linear: CertificationReviewLayout,
  continuous_focus: DefaultReviewLayout,
  continuous_compact: DefaultReviewLayout,
  certification_focus: CertificationReviewLayout,
  certification_compact: CertificationReviewLayout,
  focus_minimal: DefaultReviewLayout,
};

/** Resolve the review layout for a template id, falling back to the default layout. */
export function getReviewLayout(templateId: string | null | undefined): ComponentType<TemplateReviewLayoutProps> {
  return (templateId ? REVIEW_LAYOUTS[templateId] : undefined) ?? DefaultReviewLayout;
}
