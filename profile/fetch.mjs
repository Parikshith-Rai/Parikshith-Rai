import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const CONFIG_PATH = path.join(__dirname, "config.json");
const DATA_DIR = path.join(__dirname, "data");
const OUTPUT_PATH = path.join(DATA_DIR, "github.json");

const GRAPHQL_URL = "https://api.github.com/graphql";

const PROFILE_QUERY = `
  query ProfileData($login: String!, $repoCursor: String) {
    user(login: $login) {
      login
      name
      avatarUrl(size: 460)
      followers {
        totalCount
      }
      following {
        totalCount
      }
      pullRequests(states: [OPEN, MERGED, CLOSED]) {
        totalCount
      }
      issues(states: [OPEN, CLOSED]) {
        totalCount
      }
      contributionsCollection {
        totalCommitContributions
        totalPullRequestContributions
        totalIssueContributions
        totalPullRequestReviewContributions
        restrictedContributionsCount
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              date
              contributionCount
              contributionLevel
            }
          }
        }
      }
      repositories(
        first: 100
        ownerAffiliations: OWNER
        privacy: PUBLIC
        isFork: false
        orderBy: { field: UPDATED_AT, direction: DESC }
        after: $repoCursor
      ) {
        totalCount
        pageInfo {
          hasNextPage
          endCursor
        }
        nodes {
          name
          stargazerCount
          forkCount
          primaryLanguage {
            name
            color
          }
          languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
            edges {
              size
              node {
                name
                color
              }
            }
          }
        }
      }
    }
  }
`;

async function graphqlRequest(token, query, variables) {
  const res = await fetch(GRAPHQL_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      "User-Agent": "parikshith-rai-profile-cards",
    },
    body: JSON.stringify({ query, variables }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`GitHub GraphQL HTTP ${res.status}: ${body.slice(0, 300)}`);
  }

  const json = await res.json();
  if (json.errors?.length) {
    throw new Error(`GitHub GraphQL error: ${json.errors.map((e) => e.message).join("; ")}`);
  }
  return json.data;
}

function levelToNumber(level) {
  switch (level) {
    case "FIRST_QUARTILE":
      return 1;
    case "SECOND_QUARTILE":
      return 2;
    case "THIRD_QUARTILE":
      return 3;
    case "FOURTH_QUARTILE":
      return 4;
    default:
      return 0;
  }
}

function computeStreaks(days) {
  const sorted = [...days].sort((a, b) => a.date.localeCompare(b.date));

  let longest = { length: 0, start: null, end: null };
  let runLen = 0;
  let runStart = null;

  for (const day of sorted) {
    if (day.count > 0) {
      if (runLen === 0) runStart = day.date;
      runLen += 1;
      if (runLen > longest.length) {
        longest = { length: runLen, start: runStart, end: day.date };
      }
    } else {
      runLen = 0;
      runStart = null;
    }
  }

  // Current streak: walk backward from the latest day. If today has 0 commits,
  // allow the streak ending yesterday to still count as active.
  let current = { length: 0, start: null, end: null };
  if (sorted.length > 0) {
    let idx = sorted.length - 1;
    if (sorted[idx].count === 0 && idx > 0 && sorted[idx - 1].count > 0) {
      idx -= 1;
    }
    if (sorted[idx].count > 0) {
      const end = sorted[idx].date;
      let start = end;
      let len = 0;
      while (idx >= 0 && sorted[idx].count > 0) {
        start = sorted[idx].date;
        len += 1;
        idx -= 1;
      }
      current = { length: len, start, end };
    }
  }

  return { current, longest };
}

async function main() {
  const token = process.env.GITHUB_TOKEN?.trim();
  if (!token) {
    console.log("No GITHUB_TOKEN set — skipping live fetch. Render will use cached data or sample data.");
    return;
  }

  const config = JSON.parse(await fs.readFile(CONFIG_PATH, "utf8"));
  const login = config.username;

  let firstPage = null;
  const allRepos = [];
  let cursor = null;

  do {
    const data = await graphqlRequest(token, PROFILE_QUERY, { login, repoCursor: cursor });
    const user = data?.user;
    if (!user) {
      throw new Error(`GitHub user "${login}" not found.`);
    }
    if (!firstPage) firstPage = user;
    allRepos.push(...(user.repositories?.nodes ?? []));
    cursor = user.repositories?.pageInfo?.hasNextPage
      ? user.repositories.pageInfo.endCursor
      : null;
  } while (cursor);

  const calendar = firstPage.contributionsCollection.contributionCalendar;
  const weeks = calendar.weeks.map((week) =>
    week.contributionDays.map((d) => ({
      date: d.date,
      count: d.contributionCount,
      level: levelToNumber(d.contributionLevel),
    }))
  );
  const flatDays = weeks.flat();
  const streaks = computeStreaks(flatDays);

  let totalStars = 0;
  let totalForks = 0;
  const languageTotals = new Map();

  for (const repo of allRepos) {
    totalStars += repo.stargazerCount ?? 0;
    totalForks += repo.forkCount ?? 0;
    for (const edge of repo.languages?.edges ?? []) {
      const name = edge.node?.name;
      if (!name) continue;
      const prev = languageTotals.get(name) ?? { name, size: 0, color: edge.node.color ?? null };
      prev.size += edge.size ?? 0;
      languageTotals.set(name, prev);
    }
  }

  const totalLangBytes = [...languageTotals.values()].reduce((sum, l) => sum + l.size, 0);
  const languages = [...languageTotals.values()]
    .sort((a, b) => b.size - a.size)
    .map((l) => ({
      name: l.name,
      bytes: l.size,
      percent: totalLangBytes > 0 ? Number(((l.size / totalLangBytes) * 100).toFixed(2)) : 0,
      color: l.color,
    }));

  const contrib = firstPage.contributionsCollection;
  const totalCommits =
    (contrib.totalCommitContributions ?? 0) + (contrib.restrictedContributionsCount ?? 0);

  const payload = {
    fetchedAt: new Date().toISOString(),
    source: "github-graphql",
    user: {
      login: firstPage.login,
      name: firstPage.name,
      avatarUrl: firstPage.avatarUrl,
      followers: firstPage.followers?.totalCount ?? 0,
      following: firstPage.following?.totalCount ?? 0,
    },
    stats: {
      commits: totalCommits,
      pullRequests: firstPage.pullRequests?.totalCount ?? contrib.totalPullRequestContributions ?? 0,
      issues: firstPage.issues?.totalCount ?? contrib.totalIssueContributions ?? 0,
      stars: totalStars,
      forks: totalForks,
      repos: firstPage.repositories?.totalCount ?? allRepos.length,
      followers: firstPage.followers?.totalCount ?? 0,
    },
    contributions: {
      total: calendar.totalContributions ?? 0,
      weeks,
      streaks,
    },
    languages,
  };

  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(OUTPUT_PATH, JSON.stringify(payload, null, 2) + "\n", "utf8");
  console.log(
    `Fetched GitHub data for @${login}: ${payload.stats.commits} commits, ${payload.stats.repos} repos, ${payload.contributions.total} yearly contributions -> ${path.relative(ROOT, OUTPUT_PATH)}`
  );
}

main().catch((err) => {
  console.error("Failed to fetch GitHub data:", err.message);
  process.exit(1);
});
