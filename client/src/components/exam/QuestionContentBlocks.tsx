import { useEffect, useState } from 'react';
import type { RichContentBlock } from '@simtest/shared';
import MathText from '@/components/MathText';
import { fetchQuestionMediaUrl } from '@/lib/mediaAssets';

interface Props {
  blocks?: RichContentBlock[] | null;
  /** Exam slug override for media fetches (admin pages managing another exam). */
  examSlug?: string;
}

/**
 * Read-only renderer for a question/passage's rich content blocks. Media blocks
 * with an uploaded assetId are fetched and rendered inline; blocks without one
 * fall back to a caption/alt placeholder.
 */
export default function QuestionContentBlocks({ blocks, examSlug }: Props) {
  if (!blocks || blocks.length === 0) return null;
  return (
    <div className="space-y-3">
      {blocks.map((block) => (
        <ContentBlock key={block.id} block={block} examSlug={examSlug} />
      ))}
    </div>
  );
}

function ContentBlock({ block, examSlug }: { block: RichContentBlock; examSlug?: string }) {
  switch (block.type) {
    case 'paragraph':
      return (
        <div className="prose prose-slate max-w-none text-slate-800">
          <MathText>{block.text ?? ''}</MathText>
        </div>
      );
    case 'math':
      return (
        <div className="text-slate-800">
          <MathText>{block.text ?? ''}</MathText>
        </div>
      );
    case 'html':
      // Admin-authored HTML, same trust level as blog/help content in this app.
      return <div className="prose prose-slate max-w-none text-slate-800" dangerouslySetInnerHTML={{ __html: block.text ?? '' }} />
    case 'image':
    case 'audio':
    case 'video':
      return <MediaBlock block={block} examSlug={examSlug} />
    default:
      return null;
  }
}
function MediaBlock({ block, examSlug }: { block: RichContentBlock; examSlug?: string }) {
  const inlineUrl = typeof block.dataUrl === 'string' && block.dataUrl.startsWith('data:') ? block.dataUrl : null;
  const [fetchedUrl, setFetchedUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    // Inline base64 needs no network fetch.
    if (inlineUrl || !block.assetId) return;
    let url: string | null = null;
    let cancelled = false;
    fetchQuestionMediaUrl(block.assetId, examSlug)
      .then((u) => {
        url = u;
        if (cancelled) {
          URL.revokeObjectURL(u);
        } else {
          setFetchedUrl(u);
        }
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [block.assetId, examSlug, inlineUrl]);

  const src = inlineUrl ?? fetchedUrl;
  if (src && !failed) {
    const caption = block.caption && <figcaption className="mt-1 text-xs italic text-slate-500">{block.caption}</figcaption>;
    if (block.type === 'image') {
      return (
        <figure className="my-2">
          <img src={src} alt={block.altText ?? ''} className="h-auto max-w-full rounded" loading="lazy" />
          {caption}
        </figure>
      );
    }
    if (block.type === 'audio') {
      return (
        <figure className="my-2">
          <audio controls src={src} className="w-full" />
          {caption}
        </figure>
      );
    }
    if (block.type === 'video') {
      return (
        <figure className="my-2">
          <video controls src={src} className="max-w-full rounded" />
          {caption}
        </figure>
      );
    }
  }

  return <MediaPlaceholder block={block} failed={failed} />;
}

function MediaPlaceholder({ block, failed }: { block: RichContentBlock; failed: boolean }) {
  const label = block.type.charAt(0).toUpperCase() + block.type.slice(1);
  return (
    <div className="rounded-md border border-dashed border-slate-300 bg-slate-50 p-3 text-sm text-slate-600">
      <span className="font-semibold">{label}</span>
      {failed && <span className="ml-2 text-xs text-red-500">(failed to load)</span>}
      {block.altText && <span className="ml-2">- {block.altText}</span>}
      {block.assetId && <span className="ml-2 text-xs text-slate-400">{block.assetId}</span>}
      {block.caption && <div className="mt-1 text-xs italic text-slate-500">{block.caption}</div>}
    </div>
  );
}
