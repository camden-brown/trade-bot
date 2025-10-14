import { Module } from '@nestjs/common';
import { BrokerResolver } from './broker.resolver';
import { BrokerServiceFactory } from './broker-service.factory';
import { SchwabBrokerAdapter } from './adapters/schwab-broker.adapter';
import { AlpacaBrokerAdapter } from './adapters/alpaca-broker.adapter';
import { SchwabModule } from '../schwab/schwab.module';
import { AlpacaModule } from '../alpaca/alpaca.module';

/**
 * Broker Abstraction Module
 *
 * Provides a unified interface for interacting with multiple broker providers:
 * - Charles Schwab (traditional stocks/options)
 * - Alpaca Markets (paper trading & stocks)
 * - Kraken (crypto - coming soon)
 * - Coinbase (crypto - coming soon)
 * - Robinhood (coming soon)
 * - Interactive Brokers (coming soon)
 *
 * Features:
 * - Provider-agnostic GraphQL API
 * - Consistent data models across brokers
 * - Easy to add new broker integrations
 * - Type-safe broker operations
 *
 * @remarks
 * This module acts as an abstraction layer, allowing the application to work
 * with multiple broker providers through a single, consistent API.
 *
 * GraphQL API Example:
 * ```graphql
 * query {
 *   brokerAccounts(userId: "123", provider: "schwab") {
 *     accountNumber
 *     provider
 *     balances { total }
 *   }
 * }
 * ```
 */
@Module({
  imports: [SchwabModule, AlpacaModule],
  providers: [BrokerResolver, BrokerServiceFactory, SchwabBrokerAdapter, AlpacaBrokerAdapter],
  exports: [BrokerServiceFactory],
})
export class BrokerModule {}
