import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { DataSourceOptions } from 'typeorm';
import { User } from '../users/entities/user.entity';
import { Community } from '../users/entities/community.entity';
import { IntegrationToken } from '../integrations/entities/integration-token.entity';
import { DiscordBot } from '../discord/entities/discord-bot.entity';
import { DiscordBotAuthorizedUser } from '../discord/entities/discord-bot-authorized-user.entity';
import { UserApiKey } from '../users/entities/user-api-keys.entity';
import { TradingStrategy } from '../strategy/entities/trading-strategy.entity';
import { Scanner } from '../scanner/entities/scanner.entity';
import { ScannerSymbol } from '../scanner/entities/scanner-symbol.entity';
import { StrategyEntryCondition } from '../strategy/entities/strategy-entry-condition.entity';
import { StrategyExitCondition } from '../strategy/entities/strategy-exit-condition.entity';

const baseConfig = {
  type: 'postgres' as const,
  host: process.env.DATABASE_HOST || 'localhost',
  port: parseInt(process.env.DATABASE_PORT || '5432', 10),
  username: process.env.DATABASE_USERNAME || 'postgres',
  password: process.env.DATABASE_PASSWORD || 'password',
  database: process.env.DATABASE_NAME || 'stonkss_db',
  entities: [
    User,
    Community,
    IntegrationToken,
    DiscordBot,
    DiscordBotAuthorizedUser,
    UserApiKey,
    TradingStrategy,
    Scanner,
    ScannerSymbol,
    StrategyEntryCondition,
    StrategyExitCondition,
  ],
  migrations: ['src/migrations/*.ts'],
};

export const getDatabaseConfig = (): TypeOrmModuleOptions => ({
  ...baseConfig,
  synchronize: process.env.NODE_ENV !== 'production',
});

export const getDataSourceConfig = (): DataSourceOptions => ({
  ...baseConfig,
  synchronize: false, // Always disable for CLI operations
});
