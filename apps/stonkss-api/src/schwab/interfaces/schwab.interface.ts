import { IntegrationTokens } from '../../integrations/interfaces/integration-tokens.interface';

export interface SchwabConfig {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  baseUrl: string;
  tokenUrl: string;
  authorizationUrl: string;
}

export interface SchwabTokens extends IntegrationTokens {
  // Schwab-specific token fields can be added here if needed
}

export interface SchwabAccount {
  accountNumber: string;
  accountType: string;
  balances: {
    cash: number;
    margin: number;
    total: number;
  };
}

export interface SchwabOrder {
  id: string;
  status: string;
  symbol: string;
  quantity: number;
  price: number;
  type: string;
  side: string;
  createdAt: string;
}

export interface SchwabAccountResponse {
  accountNumber: string;
  accountType: string;
  balances?: {
    cash?: number;
    margin?: number;
    total?: number;
  };
}

export interface SchwabOrderResponse {
  id: string;
  status: string;
  symbol: string;
  quantity: number;
  price: number;
  type: string;
  side: string;
  createdAt: string;
}

export interface SchwabQuote {
  symbol: string;
  description: string;
  last: number;
  change: number;
  volume: number;
  [key: string]: unknown;
}

export interface SchwabQuotesResponse {
  [symbol: string]: SchwabQuote;
}

export interface SchwabQuoteResponse {
  symbol: string;
  description: string;
  last: number;
  change: number;
  volume: number;
}

export interface SchwabOrderRequest {
  symbol: string;
  quantity: number;
  price: number;
  type: 'MARKET' | 'LIMIT';
  side: 'BUY' | 'SELL';
}
