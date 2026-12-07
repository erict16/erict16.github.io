// Keeps the GitHub star counts live: the total across all public repositories
// owned by a user, and the count for single repos marked with data-repo-stars.
// Each is cached in localStorage for one hour so the GitHub API is called rarely.
const CACHE_KEY = 'erict16-gh-stars';
const CACHE_TTL = 3_600_000;
const USERNAME = 'erict16';

interface CachedStars {
  count: number;
  time: number;
}

interface RepoSummary {
  stargazers_count?: number;
}

function readCache(key: string): CachedStars | null {
  try {
    const raw = localStorage.getItem(key);
    const cached = raw ? (JSON.parse(raw) as CachedStars) : null;
    return cached && Number.isFinite(cached.count) ? cached : null;
  } catch {
    return null;
  }
}

function writeCache(key: string, count: number) {
  try {
    localStorage.setItem(key, JSON.stringify({ count, time: Date.now() }));
  } catch {
    // Ignore storage errors in private mode.
  }
}

// Shows the cached count at once, then refreshes it when the cache is stale.
function sync(
  key: string,
  load: () => Promise<number | null>,
  render: (count: number) => void,
) {
  const cached = readCache(key);
  if (cached) {
    render(cached.count);
    if (Date.now() - cached.time < CACHE_TTL) return;
  }
  load()
    .then((count) => {
      if (count === null || !Number.isFinite(count)) return;
      render(count);
      writeCache(key, count);
    })
    .catch(() => {});
}

function formatStars(count: number): string {
  if (count >= 10_000) return `${Math.round(count / 1000)}k`;
  if (count >= 1000) return `${(count / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  return String(count);
}

async function fetchTotalStars(): Promise<number | null> {
  let total = 0;
  for (let page = 1; page <= 5; page++) {
    const response = await fetch(
      `https://api.github.com/users/${USERNAME}/repos?per_page=100&type=owner&page=${page}`,
    );
    if (!response.ok) return null;
    const repos = (await response.json()) as RepoSummary[];
    if (!Array.isArray(repos)) return null;
    for (const repo of repos) {
      if (typeof repo.stargazers_count === 'number') {
        total += repo.stargazers_count;
      }
    }
    if (repos.length < 100) break;
  }
  return total;
}

async function fetchRepoStars(repo: string): Promise<number | null> {
  const response = await fetch(`https://api.github.com/repos/${repo}`);
  if (!response.ok) return null;
  const data = (await response.json()) as RepoSummary;
  return typeof data.stargazers_count === 'number'
    ? data.stargazers_count
    : null;
}

const plural = (count: number) => `${count} ${count === 1 ? 'star' : 'stars'}`;

function startTotalStars() {
  const badges = document.querySelectorAll<HTMLElement>('[data-total-stars]');
  if (badges.length === 0) return;

  sync(CACHE_KEY, fetchTotalStars, (count) => {
    for (const badge of badges) {
      const value = badge.querySelector<HTMLElement>('[data-star-count]');
      if (value) value.textContent = formatStars(count);
      badge.setAttribute(
        'aria-label',
        `GitHub, ${plural(count)} across all repositories`,
      );
    }
  });
}

function startRepoStars() {
  const groups = new Map<string, HTMLElement[]>();
  for (const badge of document.querySelectorAll<HTMLElement>(
    '[data-repo-stars]',
  )) {
    const repo = badge.dataset.repoStars;
    if (!repo) continue;
    groups.set(repo, [...(groups.get(repo) ?? []), badge]);
  }

  for (const [repo, badges] of groups) {
    sync(
      `${CACHE_KEY}:${repo}`,
      () => fetchRepoStars(repo),
      (count) => {
        for (const badge of badges) {
          const value = badge.querySelector<HTMLElement>('[data-star-count]');
          if (value) value.textContent = formatStars(count);
          badge.setAttribute(
            'aria-label',
            `Source on GitHub, ${plural(count)}`,
          );
        }
      },
    );
  }
}

export function startGitHubStars() {
  startTotalStars();
  startRepoStars();
}
