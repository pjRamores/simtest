import {useEffect, useMemo, useState} from 'react';
import {Link, useLocation} from 'react-router-dom';
import {isExamComingSoon} from '@simtest/shared';
import {helpApi} from '@lib/helpApi';
import {useExamPath, useOptionalExam} from '@/contexts/ExamContext';
import {useAuthStore} from '@/stores/authStore';
import {useToastStore} from '@/stores/toastStore';
import {useUiChromeStore} from '@/stores/uiChromeStore';
import {useExamVisibilityFilter} from '@/stores/publicSettingsStore';

function routeToKeywords(pathname: string): string [] {
    if (pathname.startsWith('/practice')) return ['practice', 'configure', 'results'];
    if (pathname.startsWith('/exam')) return ['mock exam', 'timer', 'flag'];
    if (pathname.startsWith('/stats')) return ['statistics', 'weak areas', 'predicted score'];
    if (pathname.startsWith('/study-plan')) return ['study plan', 'diagnostic', 'assessment'];
    if (pathname.startsWith('/profile') || pathname.startsWith('/leaderboard')) return ['xp', 'achievements', 'weekly challenge'];
    if (pathname.startsWith('/payment')) return ['premium', 'payment'];
    return ['welcome', 'dashboard', 'getting started'];
}

function routeToReplayFlowId(pathname: string): string {
    if (pathname.startsWith('/practice')) return 'first_practice_tour';
    if (pathname.startsWith('/exam') || pathname.startsWith('/mock')) return 'first_mock_tour';
    return 'new_user_tour';
}

export default function HelpFab() {
    const location = useLocation();
    const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
    const isAdmin = useAuthStore((s) => s.isAdmin());
    const addToast = useToastStore((s) => s.addToast);
    const xp = useExamPath();
    const exam = useOptionalExam();
    const visibility = useExamVisibilityFilter();
    // Tours don't apply while an exam is still "coming soon" (no practice content).
    const comingSoon = exam ? isExamComingSoon(exam, visibility) : false;
    // Lift the FAB above the cookie consent banner while it is visible.
    const cookieBannerOpen = useUiChromeStore((s) => s.cookieBannerOpen);
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState('');
    const [results, setResults] = useState<Array<{ slug: string; title: string; excerpt: string }>>([]);

// Match tour/keyword rules against the exam-relative path (strip the
// `//`:examSlug` prefix) so per-page detection works on exam-scoped routes.
    const relativePath = exam && location.pathname.startsWith(`/${exam.slug}`) ? location.pathname.slice(exam.slug.length + 1) || '/' : location.pathname;
    const defaultKeywords = useMemo(() => routeToKeywords(relativePath), [relativePath]);
    const replayFlowId = useMemo(() => routeToReplayFlowId(relativePath), [relativePath]);

    async function replayTour() {
        try {
            await helpApi.onboardingFlow(replayFlowId, {page: location.pathname, manual: true});
            localStorage.setItem('upcat.onboarding.state.v1', JSON.stringify({
                flowId: replayFlowId,
                stepIndex: 0,
                completedSteps: []
            }));
            setOpen(false);
            window.location.href = `${location.pathname}${location.search}${location.hash}`;
        } catch {
            addToast('error', 'Unable to start this tour right now.');
        }
    }

    useEffect(() => {
        if (isAdmin) return;
        const onKeyDown = (event: KeyboardEvent) => {
            const target = event.target as HTMLElement | null;
            const isInput = target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);
            if (!isInput && event.key === '?') {
                event.preventDefault();
                setOpen((prev) => !prev);
            }
            if (event.key === 'Escape') setOpen(false);
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [isAdmin]);

    useEffect(() => {
        if (!open || isAdmin) return;
        const q = query.trim() || defaultKeywords[0] || 'help';
        helpApi
            .search(q)
            .then((data) => setResults(data.items.slice(0, 5)))
            .catch(() => setResults([]));
    }, [open, query, defaultKeywords, isAdmin]);

    if (isAdmin) return null;

// Exam sessions are slug-prefixed (/:examSlug/exam/:sessionId), so match the relative path.
    const isExamSession = relativePath.startsWith('/exam/');
    const showFab = (isAuthenticated || !location.pathname.startsWith('/admin')) && !isExamSession;
    if (!showFab) return null;
    return (
        <>
            <button type="button"
                    onClick={() => setOpen((prev) => !prev)}
                    className={`fixed ${cookieBannerOpen ? 'bottom-28 sm:bottom-24' : 'bottom-5'} right-5 z-[75] inline-flex items-center gap-2 rounded-full bg-primary-600 px-4 py-3 text-sm font-semibold text-white shadow-lg transition-[bottom] duration-200 ease-out hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-400`}
                    aria-label="Open quick help"
            >
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-white/20">?</span>
                <span className="hidden sm:inline">Help</span>
            </button>

            {open && (
                <div className="fixed inset-0 z-[85]" role="dialog" aria-modal="true">
                    <button type="button" className="absolute inset-0 bg-black/30" onClick={() => setOpen(false)}
                            aria-label="Close"/>
                    <section
                        className="absolute bottom-0 right-0 w-full max-w-md rounded-t-2x1 border border-slate-200 bg-white p-4 shadow-x1 sm:bottom-4 sm:right-4 sm:rounded-2x1">
                        <div className="mb-2 flex items-center justify-between gap-3">
                            <h3 className="text-base font-semibold text-slate-900">What can I help with?</h3>
                            <button type="button" onClick={() => setOpen(false)}
                                    className="rounded p-1 text-slate-500 hover:bg-slate-100">
                                ×
                            </button>
                        </div>

                        <input
                            value={query}
                            onChange={(event) => setQuery(event.target.value)}
                            placeholder="Search help articles..."
                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-100"
                        />

                        <div className="mt-3 space-y-2">
                            {/* Results will populate here when search is implemented */}
                        </div>

                        <div className="mt-4 flex flex-wrap gap-3 text-sm">
                            <Link to={xp('/help')} onClick={() => setOpen(false)}
                                  className="font-medium text-primary-700 hover:underline">
                                View Full Help Center
                            </Link>
                            <Link to={xp('/contact')} onClick={() => setOpen(false)}
                                  className="text-slate-700 hover:underline">
                                Contact Support
                            </Link>
                            {isAuthenticated && !comingSoon && (
                                <button type="button" onClick={() => void replayTour()}
                                        className="text-slate-700 hover:underline">
                                    Replay Tour
                                </button>
                            )}
                        </div>
                    </section>
                </div>
            )}
        </>
    );
}
