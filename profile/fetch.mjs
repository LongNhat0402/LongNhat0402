import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CONFIG_PATH = path.join(__dirname, 'config.json');
const DATA_DIR = path.join(__dirname, 'data');
const OUT_PATH = path.join(DATA_DIR, 'github.json');

const QUERY = `
query ($login: String!) {
  user(login: $login) {
    login
    followers {
      totalCount
    }
    contributionsCollection {
      totalCommitContributions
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
    pullRequests(states: [OPEN, CLOSED, MERGED]) {
      totalCount
    }
    issues(states: [OPEN, CLOSED]) {
      totalCount
    }
    repositories(
      first: 100
      ownerAffiliations: OWNER
      isFork: false
      privacy: PUBLIC
      orderBy: { field: STARGAZERS, direction: DESC }
    ) {
      totalCount
      nodes {
        name
        stargazerCount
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

async function main() {
  const token = process.env.GITHUB_TOKEN;
  if (!token) {
    console.log(
      'No GITHUB_TOKEN found in environment. Skipping GitHub GraphQL fetch; renderer will use sample data.'
    );
    process.exit(0);
  }

  const config = JSON.parse(await readFile(CONFIG_PATH, 'utf8'));
  const login = config.username;
  if (!login) {
    throw new Error('Missing "username" in profile/config.json');
  }

  const response = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': `${login}-profile-cards`,
    },
    body: JSON.stringify({ query: QUERY, variables: { login } }),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`GitHub GraphQL API error (${response.status}): ${body}`);
  }

  const payload = await response.json();
  if (payload.errors?.length) {
    throw new Error(
      `GitHub GraphQL errors: ${payload.errors.map((e) => e.message).join('; ')}`
    );
  }

  const user = payload.data?.user;
  if (!user) {
    throw new Error(`GitHub user "${login}" not found.`);
  }

  const repoNodes = user.repositories?.nodes ?? [];
  const totalStars = repoNodes.reduce(
    (sum, repo) => sum + (repo.stargazerCount ?? 0),
    0
  );

  const languageMap = new Map();
  for (const repo of repoNodes) {
    for (const edge of repo.languages?.edges ?? []) {
      const name = edge.node?.name;
      if (!name) continue;
      const existing = languageMap.get(name) ?? {
        name,
        color: edge.node.color || '#1463E1',
        size: 0,
      };
      existing.size += edge.size ?? 0;
      languageMap.set(name, existing);
    }
  }

  const languages = [...languageMap.values()].sort((a, b) => b.size - a.size);

  const contrib = user.contributionsCollection;
  const calendar = contrib.contributionCalendar;

  const data = {
    fetchedAt: new Date().toISOString(),
    username: user.login,
    stats: {
      commits:
        (contrib.totalCommitContributions ?? 0) +
        (contrib.restrictedContributionsCount ?? 0),
      prs: user.pullRequests?.totalCount ?? 0,
      issues: user.issues?.totalCount ?? 0,
      stars: totalStars,
      repos: user.repositories?.totalCount ?? repoNodes.length,
      followers: user.followers?.totalCount ?? 0,
    },
    languages,
    calendar: {
      totalContributions: calendar.totalContributions ?? 0,
      weeks: calendar.weeks ?? [],
    },
  };

  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(OUT_PATH, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
  console.log(
    `Saved GitHub data for ${user.login} to ${path.relative(ROOT, OUT_PATH)}`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
