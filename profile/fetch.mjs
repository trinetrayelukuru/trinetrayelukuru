#!/usr/bin/env node
/**
 * fetch.mjs - Fetches public GitHub data via the GraphQL API.
 * Saves results to profile/data/github.json.
 * Exits cleanly without error if GITHUB_TOKEN is not set.
 */
import fs from 'node:fs';
import path from 'node:path';

const CONFIG_PATH = path.resolve('profile/config.json');
const OUTPUT_DIR = path.resolve('profile/data');
const OUTPUT_FILE = path.join(OUTPUT_DIR, 'github.json');
const API_URL = 'https://api.github.com/graphql';

const config = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
const USERNAME = config.username;
const GITHUB_TOKEN = process.env.GITHUB_TOKEN;

if (!GITHUB_TOKEN) {
  console.log('GITHUB_TOKEN is not set. Skipping GitHub GraphQL fetch (render.mjs will use sample data if no cached data exists).');
  process.exit(0);
}

const query = `
  query($login: String!) {
    user(login: $login) {
      login
      name
      avatarUrl
      followers {
        totalCount
      }
      repositories(first: 100, ownerAffiliations: OWNER, isFork: false, privacy: PUBLIC) {
        totalCount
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
      pullRequests(first: 1) {
        totalCount
      }
      issues(first: 1) {
        totalCount
      }
      contributionsCollection {
        totalCommitContributions
        totalPullRequestContributions
        totalIssueContributions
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
    }
  }
`;

async function fetchGitHubData() {
  const response = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': `${USERNAME}-profile-cards`,
      Authorization: `Bearer ${GITHUB_TOKEN}`,
    },
    body: JSON.stringify({
      query,
      variables: { login: USERNAME },
    }),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`GitHub GraphQL API error (${response.status}): ${text}`);
  }

  const payload = await response.json();
  if (payload.errors) {
    throw new Error(`GraphQL errors: ${JSON.stringify(payload.errors)}`);
  }

  const user = payload.data?.user;
  if (!user) {
    throw new Error(`User "${USERNAME}" not found.`);
  }

  const repos = user.repositories?.nodes ?? [];
  const totalStars = repos.reduce((sum, repo) => sum + (repo.stargazerCount ?? 0), 0);
  const repoDetails = Object.fromEntries(
    repos.map((repo) => [
      repo.name,
      {
        stars: repo.stargazerCount ?? 0,
        forks: repo.forkCount ?? 0,
      },
    ]),
  );

  const languageMap = new Map();
  for (const repo of repos) {
    for (const edge of repo.languages?.edges ?? []) {
      const langName = edge.node?.name;
      if (!langName) continue;
      const existing = languageMap.get(langName) ?? { name: langName, size: 0, color: edge.node.color || '#E1141A' };
      existing.size += edge.size ?? 0;
      languageMap.set(langName, existing);
    }
  }

  const languages = [...languageMap.values()].sort((a, b) => b.size - a.size);
  const calendar = user.contributionsCollection?.contributionCalendar ?? { totalContributions: 0, weeks: [] };

  const normalized = {
    fetchedAt: new Date().toISOString(),
    login: user.login,
    name: user.name,
    avatarUrl: user.avatarUrl,
    stats: {
      commits:
        (user.contributionsCollection?.totalCommitContributions ?? 0) +
        (user.contributionsCollection?.restrictedContributionsCount ?? 0),
      prs: user.pullRequests?.totalCount ?? 0,
      issues: user.issues?.totalCount ?? 0,
      stars: totalStars,
      repos: user.repositories?.totalCount ?? repos.length,
      followers: user.followers?.totalCount ?? 0,
    },
    languages,
    repoDetails,
    calendar,
  };

  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  fs.writeFileSync(OUTPUT_FILE, JSON.stringify(normalized, null, 2));
  console.log(`Saved GitHub data for ${USERNAME} to ${OUTPUT_FILE}`);
}

fetchGitHubData().catch((err) => {
  console.error('Failed to fetch GitHub data:', err.message);
  process.exit(1);
});
