import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios, { AxiosInstance } from 'axios';
import { randomBytes, createHash } from 'crypto';
import { SchwabConfig, SchwabTokens } from './interfaces/schwab.interface';
import { SchwabTokenService } from './schwab-token.service';

@Injectable()
export class SchwabAuthService {
  private readonly logger = new Logger(SchwabAuthService.name);
  private readonly httpClient: AxiosInstance;
  private config: SchwabConfig;

  constructor(
    private configService: ConfigService,
    private tokenService: SchwabTokenService,
  ) {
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
  async exchangeCodeForToken(
    userId: string,
    code: string,
    codeVerifier: string,
  ): Promise<SchwabTokens> {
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

      await this.tokenService.saveTokens(userId, tokens);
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
  async refreshToken(userId: string): Promise<SchwabTokens> {
    const currentTokens = await this.tokenService.getTokens(userId);
    if (!currentTokens?.refresh_token) {
      throw new Error('No refresh token available');
    }

    try {
      const params = new URLSearchParams({
        grant_type: 'refresh_token',
        refresh_token: currentTokens.refresh_token,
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

      await this.tokenService.updateTokens(userId, tokens);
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
  async getValidAccessToken(userId: string): Promise<string> {
    const tokens = await this.tokenService.getTokens(userId);
    if (!tokens) {
      throw new Error('No tokens available. Please authenticate first.');
    }

    if (tokens.expires_at && Date.now() >= tokens.expires_at) {
      await this.refreshToken(userId);
      // Get updated tokens after refresh
      const updatedTokens = await this.tokenService.getTokens(userId);
      if (!updatedTokens) {
        throw new Error('Failed to refresh tokens');
      }
      return updatedTokens.access_token;
    }

    return tokens.access_token;
  }

  isAuthenticated(userId: string): Promise<boolean> {
    return this.tokenService.isAuthenticated(userId);
  }

  async logout(userId: string): Promise<void> {
    await this.tokenService.deleteTokens(userId);
    this.logger.log(`User ${userId} logged out`);
  }
}
