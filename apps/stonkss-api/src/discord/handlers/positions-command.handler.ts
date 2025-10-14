import { Injectable } from '@nestjs/common';
import { DMChannel } from 'discord.js';
import { BaseDMCommandHandler } from './base-dm-command.handler';
import { BrokerServiceFactory } from '../../broker/broker-service.factory';

/**
 * Handler for !positions command.
 * Displays all open positions across brokers with P/L.
 */
@Injectable()
export class PositionsCommandHandler extends BaseDMCommandHandler {
  constructor(brokerServiceFactory: BrokerServiceFactory) {
    super(brokerServiceFactory, PositionsCommandHandler.name);
  }

  getCommandName(): string {
    return 'positions';
  }

  async handle(dmChannel: DMChannel, userId: string): Promise<void> {
    this.logger.log(`Handling !positions command for user ${userId} in DM`);

    const authenticatedBrokers = await this.getAuthenticatedBrokers(userId);

    if (authenticatedBrokers.length === 0) {
      await this.sendNoBrokersMessage(dmChannel);
      return;
    }

    const embed = this.createEmbed('📈 Your Open Positions', 0xfee75c); // Gold

    let totalPositions = 0;
    let totalMarketValue = 0;

    for (const provider of authenticatedBrokers) {
      try {
        const brokerService = this.brokerServiceFactory.getBrokerService(provider);
        const accounts = await brokerService.getAccounts(userId);

        for (const account of accounts) {
          const positions = await brokerService.getPositions(userId, account.accountNumber);

          if (positions.length === 0) {
            continue;
          }

          for (const position of positions) {
            const profitLoss = position.unrealizedPnL || 0;
            const plEmoji = profitLoss >= 0 ? '📈' : '📉';
            const plColor = profitLoss >= 0 ? '+' : '';
            const plPercent = position.unrealizedPnLPercent?.toFixed(2) || '0.00';
            const currentPrice = position.marketValue / position.quantity;

            embed.addFields({
              name: `${this.getProviderEmoji(provider)} ${position.symbol}`,
              value:
                `**Quantity:** ${this.formatNumber(position.quantity)} shares\n` +
                `**Current Price:** ${this.formatCurrency(currentPrice)}\n` +
                `**Market Value:** ${this.formatCurrency(position.marketValue)}\n` +
                `${plEmoji} **P/L:** ${plColor}${this.formatCurrency(profitLoss)} (${plColor}${plPercent}%)`,
              inline: true,
            });

            totalPositions++;
            totalMarketValue += position.marketValue;
          }
        }
      } catch (error) {
        this.logger.error(`Failed to fetch positions from ${provider}`);
        embed.addFields({
          name: `${this.getProviderEmoji(provider)} ${this.formatProviderName(provider)}`,
          value: '⚠️ _Error fetching position data_',
          inline: false,
        });
      }
    }

    if (totalPositions > 0) {
      embed.setDescription(
        `You have **${totalPositions}** open position${totalPositions !== 1 ? 's' : ''} with a total market value of **${this.formatCurrency(totalMarketValue)}**`,
      );
    } else {
      embed.setDescription('_You currently have no open positions_');
    }

    await dmChannel.send({ embeds: [embed] });
  }
}
