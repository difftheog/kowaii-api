import type { Logger } from 'pino';
import type { AppConfig } from '../config/env';
import { errorMessage } from '../utils/errors';

export interface WorkerDispatcher {
  readonly enabled: boolean;
  /** Ask GitHub Actions to run the worker workflow now. Never throws. */
  wake(reason: string): Promise<{ dispatched: boolean; detail?: string }>;
}

/**
 * Vercel cannot run FFmpeg for tens of minutes, so conversion runs in a GitHub
 * Actions workflow (see .github/workflows/worker.yml). This wakes it up as soon
 * as the API has queued something instead of waiting for the next schedule.
 */
export function createWorkerDispatcher(
  config: AppConfig,
  logger: Logger,
  fetchImpl: typeof fetch = fetch,
): WorkerDispatcher {
  const target = config.workerDispatch;
  if (!target) {
    return { enabled: false, wake: async () => ({ dispatched: false, detail: 'WORKER_GITHUB_* is not configured' }) };
  }
  return {
    enabled: true,
    async wake(reason: string) {
      try {
        const url = `https://api.github.com/repos/${target.repo}/actions/workflows/${encodeURIComponent(target.workflow)}/dispatches`;
        const response = await fetchImpl(url, {
          method: 'POST',
          headers: {
            accept: 'application/vnd.github+json',
            authorization: `Bearer ${target.token}`,
            'x-github-api-version': '2022-11-28',
            'content-type': 'application/json',
            'user-agent': 'kowaii-api',
          },
          body: JSON.stringify({ ref: target.ref, inputs: { reason: reason.slice(0, 100) } }),
          signal: AbortSignal.timeout(8000),
        });
        if (response.status === 204) return { dispatched: true };
        const detail = `GitHub responded ${response.status}`;
        logger.warn({ status: response.status }, 'Could not dispatch the worker workflow');
        return { dispatched: false, detail };
      } catch (error) {
        const detail = errorMessage(error);
        logger.warn({ error: detail }, 'Could not dispatch the worker workflow');
        return { dispatched: false, detail };
      }
    },
  };
}
