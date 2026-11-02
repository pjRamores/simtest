<FIXED_CODE>
import { describe, expect, it } from 'vitest';
import { buildQuestionFingerprint, canTransitionQuestionStatus, estimateSimilarity, inferDuplicateTier, normalizeRichContentBlocks } from '../src/questionManagement.js';

describe('question management helpers', () => {
  it('builds stable fingerprint for semantically same text', () => {
    const a = buildQuestionFingerprint({
      subjectArea: 'Science',
      subtopic: 'Biology',
      difficulty: 'easy',
      questionText: 'What is DNA?',
      choices: [{ text: 'A' }, { text: 'B' }, { text: 'C' }, { text: 'D' }],
    });
    const b = buildQuestionFingerprint({
      subjectArea: 'science',
      subtopic: 'BIOLOGY',
      difficulty: 'easy',
      questionText: 'What is DNA?',
      choices: [{ text: 'A' }, { text: 'B' }, { text: 'C' }, { text: 'D' }],
    });
    expect(a).toBe(b);
  });

  it('validates workflow transitions', () => {
    expect(canTransitionQuestionStatus('draft', 'in_review')).toBe(true);
    expect(canTransitionQuestionStatus('published', 'in_review')).toBe(false);
  });

  it('normalizes rich blocks with invalid entries removed', () => {
    const blocks = normalizeRichContentBlocks([
      { id: 'a', type: 'paragraph', text: 'Hello' },
      { id: 'b', type: 'invalid' },
      { type: 'image', assetId: '64f19b39ca4a5f4269712345' },
    ]);
    expect(blocks).toHaveLength(2);
    expect(blocks[0].type).toBe('paragraph');
    expect(blocks[1].type).toBe('image');
  });

  it('classifies near duplicates by similarity', () => {
    const similarity = estimateSimilarity('What is the powerhouse of the cell?', 'Which organelle is called the powerhouse of a cell?');
    expect(similarity).toBeGreaterThan(0.4);

    const tier = inferDuplicateTier({
      existingFingerprint: 'x',
      candidateFingerprint: 'y',
      existingQuestionText: 'Which organelle is called the powerhouse of the cell?',
      candidateQuestionText: 'Which organelle is called the powerhouse of the cell?',
    });
    expect(tier).toBe('near');
  });

  it('flags length-varied paraphrases as near-duplicates', () => {
    const tier = inferDuplicateTier({
      existingFingerprint: 'x',
      candidateFingerprint: 'y',
      existingQuestionText: 'What is the capital of France?',
      candidateQuestionText: 'What is the capital city of France today?',
    });
    expect(tier).toBe('near');
  });

  it('does not flag unrelated questions', () => {
    const tier = inferDuplicateTier({
      existingFingerprint: 'x',
      candidateFingerprint: 'y',
      existingQuestionText: 'What is the capital of France?',
      candidateQuestionText: 'Who wrote the play Hamlet?',
    });
    expect(tier).toBe('none');
  });
});
