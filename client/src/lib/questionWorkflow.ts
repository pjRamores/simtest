import type { QuestionPublicationStatus } from '@simtest/shared';

export const WORKFLOW_TRANSITIONS: Record<QuestionPublicationStatus, QuestionPublicationStatus[]> = {
    draft: ['in_review', 'published', 'archived'],
    in_review: ['draft', 'published', 'archived'],
    published: ['draft', 'archived'],
    archived: ['draft', 'in_review'],
};

export const PUBLICATION_STATUS_LABELS: Record<QuestionPublicationStatus, string> = {
    draft: 'Draft',
    in_review: 'In Review',
    published: 'Published',
    archived: 'Archived',
};

export function normalizePublicationStatus(status: string | null | undefined): QuestionPublicationStatus {
    if (status === 'draft' || status === 'in_review' || status === 'published' || status === 'archived') {
        return status;
    }
    return 'draft';
}

export function canTransition(from: QuestionPublicationStatus, to: QuestionPublicationStatus): boolean {
    if (from === to) return false;
    return WORKFLOW_TRANSITIONS[from]?.includes(to) ?? false;
}
