export interface DiscordConfig {
  botToken: string;
  clientId: string;
  serverId?: string;
}

export interface DiscordBotCredentials {
  userId: string;
  botToken: string;
  clientId: string;
  isActive: boolean;
}

export interface PriceCommandResult {
  symbol: string;
  price: number;
  change: number;
  changePercent: number;
  timestamp: number;
}
