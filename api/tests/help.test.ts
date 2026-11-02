import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ObjectId } from 'mongodb';
import { makeCollection, makeMockDb } from './helpers/mockDb.js';
import { makeMockRequest, makeMockResponse } from './helpers/mockReqRes.js';
import { getDb } from '../src/db.js';
import { getExamDbForRequest, getExamSlug } from '../src/examRequest.js';
import { requireUser } from '../src/auth.js';
import helpArticlesHandler from '../functions/help/articles.js';
import helpArticleDetailHandler from '../functions/help/article-detail.js';
import helpSearchHandler from '../functions/help/search.js';
import helpContextualHandler from '../functions/help/contextual.js';
import helpOnboardingHandler from '../functions//help/onboarding.js';
import helpOnboardingCheckHandler from '../functions/help/onboarding-check.js';

vi.mock('../src/db.js', () => ({ getDb: vi.fn() }));
vi.mock('../src/examRequest.js', () => ({
  getExamDbForRequest: vi.fn(),
  getExamSlug: vi.fn(),
}));
vi.mock('../src/auth.js', () => ({
  requireUser: vi.fn(),
  requireAdmin: vi.fn(),
  extractToken: vi.fn(),
}));
vi.mock('../src/gamification.js', () => ({ applyRewards: vi.fn() }));

const mockGetDb = vi.mocked(getDb);
const mockGetExamDbForRequest = vi.mocked(getExamDbForRequest);
const mockGetExamSlug = vi.mocked(getExamSlug);
const mockRequireUser = vi.mocked(requireUser);
describe('help public endpoints', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetExamDbForRequest.mockImplementation(() => mockGetDb());
    mockGetExamSlug.mockReturnValue('upcat');
  });
});
it('lists published help articles with pagination', async () => {
  const find = vi.fn().mockReturnValue({
    project: vi.fn().mockReturnThis(),
    sort: vi.fn().mockReturnThis(),
    skip: vi.fn().mockReturnThis(),
    limit: vi.fn().mockReturnThis(),
    toArray: vi.fn().mockResolvedValue([
      {
        slug: 'welcome',
        title: 'Welcome',
        subtitle: 'Start here',
        category: 'getting-started',
        content: { body: '## Intro\nhello world' },
      },
    ]),
  });
  const countDocuments = vi.fn().mockResolvedValue(1);
  mockGetDb.mockResolvedValue(
    makeMockDb({
      help_articles: makeCollection({ find, countDocuments }),
    }) as never,
  );

  const req = makeMockRequest({ method: 'GET', query: { page: '1', limit: '10' } });
  const res = makeMockResponse();
  await helpArticlesHandler(req, res);

  expect(res.statusCode).toBe(200);
  const body = res.body as { data: { items: Array<{ slug: string; estimatedReadingMinutes: number }> } };
  expect(body.data.items[0]?.slug).toBe('welcome');
  expect(body.data.items[0]?.estimatedReadingMinutes).toBeGreaterThan(0);
});

it('gets article detail with related articles', async () => {
  const articleId = new ObjectId();
  const findOne = vi.fn().mockResolvedValue({
    _id: articleId,
    slug: 'how-practice-test-works',
    title: 'How Practice Tests Work',
    subtitle: 'Purpose, structure, and when to use practice mode.',
    category: 'practice-test',
    content: { body: '## What is a Practice Test?\nA Practice Test is a configurable...', format: 'markdown' },
    relatedArticles: ['configuring-practice-test', 'taking-practice-test'],
    status: 'published',
    viewCount: 0,
  });
  const find = vi.fn().mockReturnValue({
    project: vi.fn().mockReturnThis(),
    toArray: vi.fn().mockResolvedValue([
      {
        slug: 'configuring-practice-test',
        title: 'Configuring Practice Tests',
        subtitle: 'Choose your settings',
        category: 'practice-test',
      },
      {
        slug: 'taking-practice-test',
        title: 'Taking Practice Tests',
        subtitle: 'Start your session',
        category: 'practice-test',
      },
    ]),
  });
  const updateOne = vi.fn().mockResolvedValue({});

  mockGetDb.mockResolvedValue(
    makeMockDb({
      help_articles: makeCollection({ findOne, find, updateOne }),
    }) as never,
  );

  const req = makeMockRequest({ method: 'GET', query: { slug: 'how-practice-test-works' } });
  const res = makeMockResponse();
  await helpArticleDetailHandler(req, res);

  expect(res.statusCode).toBe(200);
  const body = res.body as {
    data: { article: { slug: string; title: string }; relatedArticles: Array<{ slug: string }> } };
  };
  expect(body.data.article.slug).toBe('how-practice-test-works');
  expect(body.data.article.title).toBe('How Practice Tests Work');
  expect(body.data.relatedArticles).toHaveLength(2);
  expect(updateOne).toHaveBeenCalledWith({ _id: articleId }, { $inc: { viewCount: 1 } });
});
it('search returns highlighted excerpts', async () => {
  const find = vi.fn().mockReturnValue({
    project: vi.fn().mockReturnThis(),
    limit: vi.fn().mockReturnThis(),
    toArray: vi.fn().mockResolvedValue([
      {
        slug: 'how-practice-test-works',
        title: 'How Practice Tests Work',
        category: 'practice-test',
        content: { body: 'Practice tests help learning and confidence.' },
      },
    ]),
  });
  const updateOne = vi.fn().mockResolvedValue({});
  mockGetDb.mockResolvedValue(
    makeMockDb({
      help_articles: makeCollection({ find }),
      help_search_analytics: makeCollection({ updateOne }),
    }) as never,
  );

  const req = makeMockRequest({ method: 'GET', query: { q: 'practice' } });
  const res = makeMockResponse();
  await helpSearchHandler(req, res);

  expect(res.statusCode).toBe(200);
  const body = res.body as { data: { items: Array<{ excerpt: string }> } };
  expect(body.data.items[0]?.excerpt).toContain('<mark>');
  expect(updateOne).toHaveBeenCalledTimes(1);
});
});
describe('contextual help and onboarding checks', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetExamDbForRequest.mockImplementation(() => mockGetDb());
    mockGetExamSlug.mockReturnValue('upcat');
    mockRequireUser.mockResolvedValue({
      _id: new ObjectId(),
      createdAt: new Date(),
      role: 'reviewee',
      isActive: true,
      help: {
        dismissedHelp: ['pt_shuffle'],
        helpPreferences: { showTooltips: true, showOnboarding: true, reducedHelp: false },
        onboardingCompleted: {},
      },
      gamification: { xp: 0 },
    } as never);
  });

  it('filters dismissed contextual help ids', async () => {
    const find = vi.fn().mockReturnValue({
      sort: vi.fn().mockReturnThis(),
      toArray: vi.fn().mockResolvedValue([
        {
          _id: 'pt_shuffle',
          page: '/practice-test/configure',
          elementRef: "[data-help='pt_shuffle']",
          type: 'tooltip',
          title: 'Randomization',
          shortDescription: 'desc',
          showForNewUsers: false,
          showIcon: true,
          triggerOnHover: true,
          dismissable: true,
          isActive: true,
          order: 1,
        },
        {
          _id: 'pt questions_count',
          page: '/practice-test/configure',
          elementRef: "[data-help='pt question_count']",
          type: 'tooltip',
          title: 'Questions',
          shortDescription: 'desc',
          showForNewUsers: false,
          showIcon: true,
          triggerOnHover: true,
          dismissable: true,
          isActive: true,
          order: 2,
        },
      ]),
    });

    mockGetDb.mockResolvedValue(
      makeMockDb({
        contextual_help: makeCollection({ find }),
      }) as never,
    );

    const req = makeMockRequest({ method: 'GET', query: { page: '/practice-test/configure' } });
    const res = makeMockResponse();
    await helpContextualHandler(req, res);

    expect(res.statusCode).toBe(200);
    const body = res.body as { data: { items: Array<{ id: string }> } };
    expect(body.data.items).toHaveLength(1);
    expect(body.data.items[0]?.id).toBe('pt question_count');
  });

  it('suggests new_user_tour on onboarding check', async () => {
    const find = vi.fn().mockReturnValue({
      project: vi.fn().mockReturnThis(),
      toArray: vi.fn().mockResolvedValue([{ _id: 'new_user_tour', triggerCondition: 'first_login', canBeReplayed: true }]),
    });
    mockGetDb.mockResolvedValue(makeMockDb({ onboarding_flows: makeCollection({ find }) }) as never);

    const req = makeMockRequest({ method: 'GET', query: { page: '/dashboard' } });
    const res = makeMockResponse();
    await helpOnboardingCheckHandler(req, res);

    expect(res.statusCode).toBe(200);
    const body = res.body as { data: { items: Array<{ flowId: string }> } };
    expect(body.data.items.some((item) => item.flowId === 'new_user_tour')).toBe(true);
  });
  it('serves replayable onboarding flow by id even when page trigger does not match', async () => {
    const findOne = vi.fn().mockResolvedValue({
      _id: 'gamification_intro',
      triggerCondition: 'first_xp_earned',
      canBeReplayed: true,
      isActive: true,
      steps: [],
    });
    mockGetDb.mockResolvedValue(makeMockDb({ onboarding_flows: makeCollection({ findOne }) }) as never);

    const req = makeMockRequest({
      method: 'GET',
      query: { flowId: 'gamification_intro', page: '/practice-test/configure' },
    });

    const res = makeMockResponse();
    await helpOnboardingHandler(req, res);

    expect(res.statusCode).toBe(200);
    const body = res.body as { data: { flow: { _id: string } } };
    expect(body.data.flow._id).toBe('gamification_intro');
  });
});
