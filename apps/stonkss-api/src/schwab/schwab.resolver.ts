import { Resolver, Query, Mutation, Args } from '@nestjs/graphql';
import { SchwabAuthService } from './schwab-auth.service';
import { SchwabAuthUrlType } from './schwab.type';

/**
 * Schwab-specific GraphQL resolver for OAuth authentication.
 *
 * Basic broker operations (accounts, orders, quotes, historical data) are now handled
 * by the unified BrokerResolver. This resolver only exposes Schwab's OAuth flow:
 * - Get authorization URL with PKCE
 * - Exchange authorization code for tokens
 * - Check authentication status
 * - Logout
 *
 * @see BrokerResolver for all trading operations
 * @see BrokerResolver.brokerHistoricalData() for price history / candlestick data
 */
@Resolver()
export class SchwabResolver {
  constructor(private readonly schwabAuthService: SchwabAuthService) {}

  // ========================================
  // Schwab OAuth Authentication Flow
  // ========================================

  /**
   * Get Schwab OAuth authorization URL with PKCE.
   * Client should redirect user to this URL to begin OAuth flow.
   *
   * @returns Authorization URL and code verifier (store for token exchange)
   */
  @Query(() => SchwabAuthUrlType)
  async getSchwabAuthUrl(): Promise<SchwabAuthUrlType> {
    return this.schwabAuthService.getAuthorizationUrl();
  }

  /**
   * Exchange OAuth authorization code for access/refresh tokens.
   * Call this after user completes OAuth flow and you receive the code.
   *
   * @param userId - User identifier
   * @param code - Authorization code from OAuth callback
   * @param codeVerifier - PKCE code verifier from getAuthUrl() call
   * @returns Success message
   */
  @Mutation(() => String)
  async exchangeSchwabCodeForToken(
    @Args('userId') userId: string,
    @Args('code') code: string,
    @Args('codeVerifier') codeVerifier: string,
  ): Promise<string> {
    await this.schwabAuthService.exchangeCodeForToken(userId, code, codeVerifier);
    return 'Schwab token exchanged successfully';
  }

  /**
   * Check if user has valid Schwab authentication.
   *
   * @param userId - User identifier
   * @returns True if user has valid Schwab tokens
   */
  @Query(() => Boolean)
  async isSchwabAuthenticated(@Args('userId') userId: string): Promise<boolean> {
    return this.schwabAuthService.isAuthenticated(userId);
  }

  /**
   * Logout user from Schwab (remove tokens).
   *
   * @param userId - User identifier
   * @returns Success message
   */
  @Mutation(() => String)
  async logoutSchwab(@Args('userId') userId: string): Promise<string> {
    await this.schwabAuthService.logout(userId);
    return 'Logged out from Schwab successfully';
  }
}
