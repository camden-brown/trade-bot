import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AlpacaApiService } from './alpaca-api.service';
import { AlpacaCredentialsService } from './alpaca-credentials.service';
import { AlpacaResolver } from './alpaca.resolver';
import { AlpacaHistoricalDataResolver } from './alpaca-historical-data.resolver';
import { UserApiKey } from '../users/entities/user-api-keys.entity';

/**
 * Alpaca Module
 *
 * Provides integration with Alpaca Markets API for paper and live trading.
 * Supports:
 * - Account management
 * - Order placement and management
 * - Position tracking
 * - Real-time and historical market data
 * - GraphQL API for managing user credentials
 *
 * User API keys are stored encrypted in the database per user.
 *
 * API Documentation: https://alpaca.markets/docs/api-references/trading-api/
 */
@Module({
  imports: [HttpModule, TypeOrmModule.forFeature([UserApiKey])],
  providers: [
    AlpacaApiService,
    AlpacaCredentialsService,
    AlpacaResolver,
    AlpacaHistoricalDataResolver,
  ],
  exports: [AlpacaApiService, AlpacaCredentialsService],
})
export class AlpacaModule {}
