import apiClient from '@/lib/api';
import { API_ROUTES } from '@simtest/shared';

/**
 * Fetches an uploaded question media asset as an object URL. The caller owns the
 * returned URL and must revoke it when done. `examSlug` is only needed when the
 * caller's active-exam header doesn't match the asset's exam (e.g. admin pages).
 */
export async function fetchQuestionMediaUrl(assetId: string, examSlug?: string): Promise<string> {
  const res = await apiClient.get(API_ROUTES.MEDIA.QUESTION_ASSET(assetId), {
    params: examSlug ? { slug: examSlug } : undefined,
    responseType: 'blob',
  });
  return URL.createObjectURL(res.data as Blob);
}
