import { Module } from '@nestjs/common';
import { BrokerResolver } from './broker.resolver';
import { BrokerServiceFactory } from './broker-service.factory';
import { SchwabBrokerAdapter } from './adapters/schwab-broker.adapter';
import { SchwabModule } from '../schwab/schwab.module';

/**
 * Broker Abstraction Module
 *
 * Provides a unified interface for interacting with multiple broker providers:
 * - Charles Schwab (traditional stocks/options)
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
  imports: [SchwabModule],
  providers: [BrokerResolver, BrokerServiceFactory, SchwabBrokerAdapter],
  exports: [BrokerServiceFactory],
})
export class BrokerModule {}
