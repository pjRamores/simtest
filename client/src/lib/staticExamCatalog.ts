export interface StaticExamCatalog {
  version: number;
  publishedAt: string;
  publishedBy: string;
  meta: {
    hiddenExams: number;
    hiddenCategories: number;
    comingSoonExams: number;
  };
  exams: {
    disabledSlugs: string[];
    disabledCategories: string[];
    comingSoonSlugs: string[];
    templates?: import('@simtest/shared').ExamTemplateMapping;
  };
}

let cached: StaticExamCatalog | null = null;
let loadAttempted = false;
let loadError: Error | null = null;
let inFlight: Promise<StaticExamCatalog | null> | null = null;

export async function loadStaticExamCatalog(forceReload = false): Promise<StaticExamCatalog | null> {
  if (forceReload) {
    cached = null;
    loadAttempted = false;
    loadError = null;
    inFlight = null;
  }

  if (cached) return cached;
  if (loadAttempted && loadError) return null;
  if (inFlight) return inFlight;

  inFlight = (async () => {
    try {
      const res = await fetch('/data/exam-catalog.json', {
        cache: 'no-store',
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) {
        loadError = new Error(`HTTP ${res.status}`);
        loadAttempted = true;
        return null;
      }

      const data = (await res.json()) as StaticExamCatalog;
      if (typeof data.version !== 'number' || typeof data.exams !== 'object' || data.exams === null) {
        throw new Error('Invalid exam-catalog.json structure');
      }

      cached = data;
      loadError = null;
      loadAttempted = true;
      return cached;
    } catch (err) {
      loadError = err instanceof Error ? err : new Error(String(err));
      loadAttempted = true;
      return null;
    } finally {
      inFlight = null;
    }
  })();

  return inFlight;
}

export function hasUsableStaticExamCatalog(data: StaticExamCatalog | null): data is StaticExamCatalog {
  return data !== null;
}

export function clearStaticExamCatalogCache(): void {
  cached = null;
  loadAttempted = false;
  loadError = null;
  inFlight = null;
}
