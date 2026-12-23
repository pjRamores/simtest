import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { API_ROUTES } from '@simtest/shared';
import apiClient from '@/lib/api';
import Seo from '@/components/Seo';

export default function UnsubscribePage() {
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const [state, setState] = useState<'loading' | 'done' | 'error'>('loading');

  useEffect(() => {
    if (!token) {
      setState('error');
      return;
    }
    apiClient
      .post(API_ROUTES.EMAIL_UNSUBSCRIBE, { token })
      .then(() => setState('done'))
      .catch(() => setState('error'));
  }, [token]);

  return (
    <div className="flex min-h-[60vh] items-center justify-center px-4 py-12">
      <Seo title="Unsubscribe" description="Manage your SimTest email preferences." noindex />
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        {state === 'loading' && <p className="text-slate-600">Updating your preferences...</p>}
        {state === 'done' && (
          <>
            <div className="flex justify-center text-emerald-600">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden className="h-10 w-10">
                <circle cx="12" cy="12" r="9" />
                <path d="M8 12.5l2.5 2.5L16 9.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <h1 className="mt-3 text-xl font-bold text-slate-900">You're unsubscribed</h1>
            <p className="mt-2 text-sm text-slate-600">You won't receive marketing emails from SimTest anymore. You can re-enable them anytime from your account settings.</p>
          </>
        )}
        {state === 'error' && (
          <>
            <div className="flex justify-center text-amber-600">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} aria-hidden className="h-10 w-10">
                <path d="M12 9v4m0 4h.01M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <h1 className="mt-3 text-xl font-bold text-slate-900">Link not valid</h1>
            <p className="mt-2 text-sm text-slate-600">This unsubscribe link is missing or invalid. You can manage email preferences from your account settings.</p>
          </>
        )}
        <Link to="/" className="mt-6 inline-block text-sm font-medium text-sky-700 hover:underline">
          Back to home
        </Link>
      </div>
    </div>
  );
}
