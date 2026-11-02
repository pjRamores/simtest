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
            <div className="text-4xl">☑</div>
            <h1 className="mt-3 text-xl font-bold text-slate-900">You're unsubscribed</h1>
            <p className="mt-2 text-sm text-slate-600">You won't receive marketing emails from SimTest anymore. You can re-enable them anytime from your account settings.</p>
          </>
        )}
        {state === 'error' && (
          <>
            <div className="text-4xl">⚠</div>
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
