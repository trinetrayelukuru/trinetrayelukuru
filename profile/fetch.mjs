#!/usr/bin/env node
/* fetch.mjs - Fetches GitHub profile data using GraphQL API */
import fs from 'fs';
import path from 'path';

const GITHUB_TOKEN = process.env.GITHUB_TOKEN;
const USERNAME = 'trinetrayelukuru';

const API_URL = 'https://api.github.com/graphql';

if (!GITHUB_TOKEN) {
  console.log('ℹ️  GITHUB_TOKEN not set - using sample data');
  // Create sample data structure when no token
  fs.mkdirSync(path.resolve('profile/data'), { recursive: true });
  const sampleData = {
    name: 'yelukuru trinetra naga sai',
    bio: 'chill',
    avatarUrl: 'https://avatars.githubusercontent.com/u/198341820?v=4',
    contributionsCollection: {
      contributionCalendar: {
        totalContributions: 42
      }
    },
    publicRepositories: 8,
    followers: { totalCount: 2 },
    pullRequests: { totalCount: 15 },
    issues: { totalCount: 10 },
    starredRepositories: { totalCount: 5 },
    login: 'trinetrayelukuru'
  };
  fs.writeFileSync(
    path.join(path.resolve('profile/data'), 'github.json'),
    JSON.stringify(sampleData, null, 2)
  );
}

const query = `
  query($login: String!) {
    user(login: $login) {
      name
      bio
      avatarUrl
      twitterUsername
      linkedinUsername
      websiteUrl
      createdAt
      reputation
      followers {
        totalCount
      }
      following {
        totalCount
      }
      publicRepositories
      repositories(licenseInfo: null, last: 100) {
        nodes {
          name
          description
          url
          primaryLanguage {
            name
          }
          diskUsage
          languages(first: 10) {
            edges {
              node {
                name
                size
              }
            }
          }
          updatedAt
        }
      }
      pullRequests(first: 50) {
        totalCount
      }
      issues(first: 50) {
        totalCount
      }
      starredRepositories(first: 100) {
        totalCount
      }
      contributionsCollection {
        contributionCalendar {
          totalContributions
        }
      }
    }
  }
`;

async function fetchData() {
  try {
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(GITHUB_TOKEN && { Authorization: `Bearer ${GITHUB_TOKEN}` }),
      },
      body: JSON.stringify({
        query,
        variables: { login: USERNAME }
      }),
    });

    if (response.status === 404) {
      console.error('❌ User not found');
      process.exit(1);
    }

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`GitHub API error: ${response.status} - ${errText}`);
    }

    const result = await response.json();
    
    if (result.errors) {
      console.error('❌ GraphQL errors:', result.errors);
      process.exit(1);
    }

    const userData = result.data.user;
    const outputPath = path.resolve('profile/data');
    
    if (!fs.existsSync(outputPath)) {
      fs.mkdirSync(outputPath, { recursive: true });
    }
    
    fs.writeFileSync(
      path.join(outputPath, 'github.json'),
      JSON.stringify(userData, null, 2)
    );
    
    console.log('✅ GitHub data fetched successfully');
    console.log(`   Repos: ${userData.publicRepositories}`);
    console.log(`   Followers: ${userData.followers.totalCount}`);
    console.log(`   Contributions: ${userData.contributionsCollection.contributionCalendar.totalContributions}`);
  } catch (error) {
    console.error('❌ Fetch error:', error.message);
    process.exit(1);
  }
}

fetchData();