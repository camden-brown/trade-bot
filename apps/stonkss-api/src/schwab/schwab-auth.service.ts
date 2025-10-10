import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios, { AxiosInstance } from 'axios';
import { randomBytes, createHash } from 'crypto';
import { SchwabConfig, SchwabTokens } from './interfaces/schwab.interface';

@Injectable()
export class SchwabAuthService {
  private readonly logger = new Logger(SchwabAuthService.name);
  private readonly httpClient: AxiosInstance;
  private config: SchwabConfig;
  private tokens: SchwabTokens | null = null;

  constructor(private configService: ConfigService) {
    this.config = {
      clientId: this.configService.get<string>('SCHWAB_CLIENT_ID') || '',
      clientSecret: this.configService.get<string>('SCHWAB_CLIENT_SECRET') || '',
      redirectUri: this.configService.get<string>('SCHWAB_REDIRECT_URI') || '',
      baseUrl: 'https://api.schwabapi.com/v1',
      tokenUrl: 'https://api.schwabapi.com/v1/oauth/token',
      authorizationUrl: 'https://api.schwabapi.com/v1/oauth/authorize',
    };

    this.httpClient = axios.create({
      baseURL: this.config.baseUrl,
      timeout: 30000,
    });
  }

  /**
   * Generate PKCE code verifier and challenge
   */
  generatePKCE(): { codeVerifier: string; codeChallenge: string } {
    const codeVerifier = randomBytes(32).toString('base64url');
    const codeChallenge = createHash('sha256').update(codeVerifier).digest('base64url');

    return { codeVerifier, codeChallenge };
  }

  /**
   * Get authorization URL for user consent
   */
  getAuthorizationUrl(): { url: string; codeVerifier: string } {
    const { codeVerifier, codeChallenge } = this.generatePKCE();

    const params = new URLSearchParams({
      client_id: this.config.clientId,
      redirect_uri: this.config.redirectUri,
      response_type: 'code',
      scope: 'readonly',
      code_challenge: codeChallenge,
      code_challenge_method: 'S256',
      state: randomBytes(16).toString('hex'),
    });

    const url = `${this.config.authorizationUrl}?${params.toString()}`;

    this.logger.log(`Generated authorization URL: ${url}`);
    return { url, codeVerifier };
  }

  /**
   * Exchange authorization code for access token
   */
  async exchangeCodeForToken(code: string, codeVerifier: string): Promise<SchwabTokens> {
    try {
      const params = new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: this.config.redirectUri,
        client_id: this.config.clientId,
        code_verifier: codeVerifier,
      });

      const response = await axios.post(this.config.tokenUrl, params, {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        auth: {
          username: this.config.clientId,
          password: this.config.clientSecret,
        },
      });

      const tokens: SchwabTokens = response.data;
      tokens.expires_at = Date.now() + tokens.expires_in * 1000;

      this.tokens = tokens;
      this.logger.log('Successfully exchanged code for tokens');

      return tokens;
    } catch (error) {
      this.logger.error('Failed to exchange code for token', error);
      throw error;
    }
  }

  /**
   * Refresh access token
   */
  async refreshToken(): Promise<SchwabTokens> {
    if (!this.tokens?.refresh_token) {
      throw new Error('No refresh token available');
    }

    try {
      const params = new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: this.tokens.refresh_token,
      });

      const response = await axios.post(this.config.tokenUrl, params, {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        auth: {
          username: this.config.clientId,
          password: this.config.clientSecret,
        },
      });

      const tokens: SchwabTokens = response.data;
      tokens.expires_at = Date.now() + tokens.expires_in * 1000;

      this.tokens = tokens;
      this.logger.log('Successfully refreshed tokens');

      return tokens;
    } catch (error) {
      this.logger.error('Failed to refresh token', error);
      throw error;
    }
  }

  /**
   * Get valid access token (refresh if needed)
   */
  async getValidAccessToken(): Promise<string> {
    if (!this.tokens) {
      throw new Error('No tokens available. Please authenticate first.');
    }

    if (this.tokens.expires_at && Date.now() >= this.tokens.expires_at) {
      await this.refreshToken();
    }

    return this.tokens.access_token;
  }

  /**
   * Check if user is authenticated
   */
  isAuthenticated(): boolean {
    return this.tokens !== null;
  }

  /**
   * Clear stored tokens
   */
  logout(): void {
    this.tokens = null;
    this.logger.log('User logged out');
  }
}
