import { createHash } from 'node:crypto';
import { ObjectId } from 'mongodb';
import { MAX_INLINE_MEDIA_BYTES } from '@simtest/shared';
import { sanitizeHtml } from './security/sanitize.js';

export type QuestionPublicationStatus = 'draft' | 'in_review' | 'published' | 'archived';

export interface RichContentBlock {
  id: string;
  type: 'paragraph' | 'image' | 'audio' | 'video' | 'math' | 'html';
  text?: string;
  assetId?: ObjectId | null;
  dataUrl?: string;
  mimeType?: string;
  altText?: string;
  caption?: string;
}

const VALID_TRANSITIONS: Record<QuestionPublicationStatus, QuestionPublicationStatus[]> = {
  draft: ['in_review', 'published', 'archived'],
  in_review: ['draft', 'published', 'archived'],
  published: ['draft', 'archived'],
  archived: ['draft', 'in_review'],
};

const RICH_BLOCK_TYPES = new Set(['paragraph', 'image', 'audio', 'video', 'math', 'html']);

export function canTransitionQuestionStatus(fromStatus: QuestionPublicationStatus, toStatus: QuestionPublicationStatus): boolean {
  if (fromStatus === toStatus) return true;
  return VALID_TRANSITIONS[fromStatus]?.includes(toStatus) ?? false;
}

function normalizeText(input: string): string {
  return input.normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').replace(/[“\”]/g, '"').replace(/[‘\’]/g, "'").trim();
}

export function buildQuestionFingerprint(input: { subjectArea: string; subtopic: string; difficulty: string; questionText: string; choices: Array<{ text?: string }> }): string {
  const canonical = [
    normalizeText(input.subjectArea),
    normalizeText(input.subtopic),
    normalizeText(input.difficulty),
    normalizeText(input.questionText),
    ...input.choices.map((c) => normalizeText(String(c.text ?? ''))),
  ].join('|');
  return createHash('sha256').update(canonical).digest('hex');
}

/**
 * Common English function words stripped before similarity scoring so the
 * comparison focuses on content words. Non-English tokens are left intact.
 */
const SIMILARITY_STOPWORDS = new Set([
  'a',
  'an',
  'the',
  'is',
  'are',
  'was',
  'were',
  'be',
  'been',
  'being',
  'of',
  'to',
  'in',
  'on',
  'at',
  'for',
  'with',
  'and',
  'or',
  'as',
  'by',
  'that',
  'this',
  'these',
  'those',
  'it',
  'its',
  'which',
  'what',
  'who',
  'whom',
  'how',
  'does',
  'do',
  'did',
  'called',
  'from',
  'into',
  'than',
  'then',
  'so',
  'if',
  'not',
  'no',
  'will',
  'would',
  'can',
  'could',
]);

/** Tokenize question text into a set of content words for similarity scoring. */
export function tokenizeForSimilarity(text: string): Set<string> {
  // Unicode-aware split keeps non-ASCII (e.g. Filipino/CJK) tokens instead of dropping them.
  const raw = normalizeText(text)
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
  const content = raw.filter((t) => !SIMILARITY_STOPWORDS.has(t));
  // Fall back to all tokens when stopword removal empties the set (very short
  // or non-English text) so we never score against an empty token set.
  return new Set(content.length > 0 ? content : raw);
}

/**
 * Sørensen-Dice coefficient over two token sets. Preferred over Jaccard for
 * near-duplicate detection because it is far less sensitive to length
 * differences (a paraphrase with extra words is not penalized as heavily).
 */
export function tokenSetDice(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 && b.size === 0) return 1;
  if (a.size === 0 || b.size === 0) return 0;
  let intersection = 0;
  for (const token of a) {
    if (b.has(token)) intersection += 1;
  }
  return (2 * intersection) / (a.size + b.size);
}

export function estimateSimilarity(a: string, b: string): number {
  return tokenSetDice(tokenizeForSimilarity(a), tokenizeForSimilarity(b));
}

/** Minimum Dice similarity for two questions to be treated as near-duplicates. */
export const NEAR_DUPLICATE_SIMILARITY_THRESHOLD = 0.6;
export function normalizeRichContentBlocks(input: unknown): RichContentBlock[] {
  if (!Array.isArray(input)) return [];
  const blocks: RichContentBlock[] = [];

  input.forEach((raw, idx) => {
    if (!raw || typeof raw !== 'object') return;
    const obj = raw as Record<string, unknown>;
    const type = String(obj.type ?? 'paragraph')
      .trim()
      .toLowerCase();
    if (!RICH_BLOCK_TYPES.has(type)) return;

    const id = String(obj.id ?? `block_${idx + 1}`).trim() || `block_${idx + 1}`;
    const text = typeof obj.text === 'string' ? obj.text : undefined;
    const mimeType = typeof obj.mimeType === 'string' ? obj.mimeType : undefined;
    const altText = typeof obj.altText === 'string' ? obj.altText : undefined;
    const caption = typeof obj.caption === 'string' ? obj.caption : undefined;

    let assetId: ObjectId | null = null;
    if (obj.assetId && ObjectId.isValid(String(obj.assetId))) {
      assetId = new ObjectId(String(obj.assetId));
    }

    blocks.push({
      id,
      type: type as RichContentBlock['type'],
      // Admin-authored HTML is rendered raw in clients: strip scripts, event
      // handlers, and javascript: URIs at write time.
      text: type === 'html' && typeof text === 'string' ? sanitizeHtml(text) : text,
      assetId,
      dataUrl: normalizeInlineDataUrl(obj.dataUrl, type),
      mimeType,
      altText,
      caption,
    });
  });

  return blocks;
}

// Accepts a small base64 image/audio/video data URL for direct embedding.
function normalizeInlineDataUrl(value: unknown, type: string): string | undefined {
  if (typeof value !== 'string') return undefined;
  if (type !== 'image' && type !== 'audio' && type !== 'video') return undefined;
  const match = /^data:(image|audio|video)\/[a-zA-Z0-9.-]+;base64,([A-Za-z0-9+/=]+)$/.exec(value.trim());
  if (!match) return undefined;
  const bytes = Buffer.from(match[2], 'base64').length;
  if (bytes === 0 || bytes > MAX_INLINE_MEDIA_BYTES) return undefined;
  return value.trim();
}

export function inferDuplicateTier(input: {
  existingFingerprint?: string | null;
  candidateFingerprint: string;
  existingQuestionText?: string;
  candidateQuestionText: string;
}): 'none' | 'exact' | 'near' {
  if (input.existingFingerprint && input.existingFingerprint === input.candidateFingerprint) {
    return 'exact';
  }
  const similarity = estimateSimilarity(input.existingQuestionText ?? '', input.candidateQuestionText);
  return similarity >= NEAR_DUPLICATE_SIMILARITY_THRESHOLD ? 'near' : 'none';
}
