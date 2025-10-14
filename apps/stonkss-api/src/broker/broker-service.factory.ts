import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { BrokerProvider } from './enums/broker-provider.enum';
import { IBrokerService } from './interfaces/broker.interface';
import { SchwabBrokerAdapter } from './adapters/schwab-broker.adapter';
import { AlpacaBrokerAdapter } from './adapters/alpaca-broker.adapter';

/**
 * Factory service for routing broker requests to the appropriate provider.
 *
 * This service acts as a central hub for all broker operations,
 * delegating requests to provider-specific implementations.
 *
 * @remarks
 * Adding a new broker provider:
 * 1. Create provider service implementing IBrokerService
 * 2. Add provider enum value to BrokerProvider
 * 3. Register provider in constructor
 * 4. Add case in getBrokerService() method
 */
@Injectable()
export class BrokerServiceFactory {
  private readonly logger = new Logger(BrokerServiceFactory.name);
  private readonly brokerServices = new Map<BrokerProvider, IBrokerService>();

  constructor(
    // Inject broker services as they're implemented
    private readonly schwabAdapter: SchwabBrokerAdapter,
    private readonly alpacaAdapter: AlpacaBrokerAdapter,
    // private readonly krakenAdapter: KrakenBrokerAdapter,
  ) {
    // Register broker services
    this.registerBroker(BrokerProvider.SCHWAB, schwabAdapter);
    this.registerBroker(BrokerProvider.ALPACA, alpacaAdapter);
    // this.registerBroker(BrokerProvider.KRAKEN, krakenAdapter);
  }

  /**
   * Register a broker service implementation.
   *
   * @param provider - Broker provider enum
   * @param service - Broker service implementation
   */
  private registerBroker(provider: BrokerProvider, service: IBrokerService): void {
    this.brokerServices.set(provider, service);
    this.logger.log(`Registered broker service: ${provider}`);
  }

  /**
   * Get the broker service for a specific provider.
   *
   * @param provider - Broker provider enum
   * @returns Broker service implementation
   * @throws {BadRequestException} If provider is not supported
   */
  getBrokerService(provider: BrokerProvider): IBrokerService {
    const service = this.brokerServices.get(provider);

    if (!service) {
      throw new BadRequestException(`Broker provider "${provider}" is not supported`);
    }

    return service;
  }

  /**
   * Get list of all supported broker providers.
   *
   * @returns Array of supported provider enum values
   */
  getSupportedProviders(): BrokerProvider[] {
    return Array.from(this.brokerServices.keys());
  }

  /**
   * Check if a provider is supported.
   *
   * @param provider - Broker provider enum
   * @returns True if supported
   */
  isProviderSupported(provider: BrokerProvider): boolean {
    return this.brokerServices.has(provider);
  }
}
