/**
 * Generic interface for OAuth tokens from any integration provider
 */
export interface IntegrationTokens {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
  expires_at?: number;
  scope: string;
}
