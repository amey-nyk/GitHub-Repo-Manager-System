import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Octokit } from '@octokit/rest';
import axios from 'axios';
import { UserSession } from '@repo-manager/shared';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(private readonly config: ConfigService) {}

  getGitHubAuthUrl(state: string): string {
    const clientId = this.config.get<string>('GITHUB_CLIENT_ID');
    const redirectUri = `${this.config.get<string>('BACKEND_URL')}/auth/callback`;
    const scope = 'repo delete_repo user admin:org';

    return `https://github.com/login/oauth/authorize?client_id=${clientId}&redirect_uri=${encodeURIComponent(
      redirectUri,
    )}&scope=${encodeURIComponent(scope)}&state=${encodeURIComponent(state)}`;
  }

  async handleCallback(code: string): Promise<UserSession> {
    const clientId = this.config.get<string>('GITHUB_CLIENT_ID');
    const clientSecret = this.config.get<string>('GITHUB_CLIENT_SECRET');

    this.logger.log('Exchanging authorization code for GitHub access token...');

    try {
      const response = await axios.post(
        'https://github.com/login/oauth/access_token',
        {
          client_id: clientId,
          client_secret: clientSecret,
          code,
        },
        {
          headers: {
            Accept: 'application/json',
          },
        },
      );

      const { access_token, error, error_description } = response.data;

      if (error || !access_token) {
        this.logger.error(`GitHub OAuth error: ${error_description || error}`);
        throw new UnauthorizedException(error_description || 'Failed to obtain access token from GitHub');
      }

      // Fetch user profile from GitHub API
      const octokit = new Octokit({ auth: access_token });
      const { data: user } = await octokit.users.getAuthenticated();

      this.logger.log(`User authenticated successfully via GitHub: ${user.login}`);

      return {
        username: user.login,
        avatarUrl: user.avatar_url,
        name: user.name || user.login,
        accessToken: access_token,
      };
    } catch (err: any) {
      this.logger.error(`OAuth callback error: ${err.message}`);
      throw new UnauthorizedException('Authentication failed: Invalid authorization code or credentials.');
    }
  }

  async loginByUsername(rawUsername: string): Promise<UserSession> {
    const username = rawUsername.trim().replace(/^@/, '');
    if (!username) {
      throw new UnauthorizedException('GitHub username is required.');
    }

    this.logger.log(`Fetching GitHub user profile for username: ${username}`);

    try {
      const response = await axios.get(`https://api.github.com/users/${encodeURIComponent(username)}`, {
        headers: {
          'User-Agent': 'PT-Repo-Manager-App',
          Accept: 'application/vnd.github.v3+json',
        },
        timeout: 5000,
      });

      const user = response.data;
      return {
        username: user.login || username,
        avatarUrl: user.avatar_url || `https://avatars.githubusercontent.com/${encodeURIComponent(username)}`,
        name: user.name || user.login || username,
        accessToken: `account-session-${Date.now()}`,
      };
    } catch (err: any) {
      this.logger.warn(`Could not fetch GitHub user info from GitHub API for ${username}: ${err.message}. Using fallback profile.`);
      // Fallback if user doesn't exist or API fails/rate limited
      return {
        username: username,
        avatarUrl: `https://avatars.githubusercontent.com/${encodeURIComponent(username)}`,
        name: username,
        accessToken: `account-session-${Date.now()}`,
      };
    }
  }
}

