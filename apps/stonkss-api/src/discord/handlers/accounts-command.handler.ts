import { Injectable } from '@nestjs/common';
import { DMChannel } from 'discord.js';
import { BaseDMCommandHandler } from './base-dm-command.handler';
import { BrokerServiceFactory } from '../../broker/broker-service.factory';
import { BrokerProvider } from '../../broker/enums/broker-provider.enum';

/**
 * Handler for !accounts command.
 * Displays all user accounts across brokers with portfolio totals.
 */
@Injectable()
export class AccountsCommandHandler extends BaseDMCommandHandler {
  constructor(brokerServiceFactory: BrokerServiceFactory) {
    super(brokerServiceFactory, AccountsCommandHandler.name);
  }

  getCommandName(): string {
    return 'accounts';
  }

  async handle(dmChannel: DMChannel, userId: string): Promise<void> {
    this.logger.log(`Handling !accounts command for user ${userId} in DM`);

    const authenticatedBrokers = await this.getAuthenticatedBrokers(userId);

    if (authenticatedBrokers.length === 0) {
      await this.sendNoBrokersMessage(dmChannel);
      return;
    }

    const embed = this.createEmbed('💼 Your Trading Accounts', 0x5865f2); // Discord Blurple

    let totalValue = 0;
    let accountCount = 0;

    for (const provider of authenticatedBrokers) {
      try {
        const brokerService = this.brokerServiceFactory.getBrokerService(provider);
        const accounts = await brokerService.getAccounts(userId);

        if (accounts.length === 0) {
          embed.addFields({
            name: `${this.getProviderEmoji(provider)} ${this.formatProviderName(provider)}`,
            value: '_No accounts found_',
            inline: false,
          });
          continue;
        }

        for (const account of accounts) {
          const maskedAccount = `****${account.accountNumber.slice(-4)}`;

          embed.addFields({
            name: `${this.getProviderEmoji(provider)} ${this.formatProviderName(provider)} - ${account.accountType}`,
            value:
              `**Account:** ${maskedAccount}\n` +
              `**Cash:** ${this.formatCurrency(account.balances.cash)}\n` +
              `**Total Value:** ${this.formatCurrency(account.balances.total)}\n` +
              `**Status:** 🟢 Active`,
            inline: true,
          });

          totalValue += account.balances.total;
          accountCount++;
        }
      } catch (error) {
        this.logger.error(`Failed to fetch accounts from ${provider}`);
        embed.addFields({
          name: `${this.getProviderEmoji(provider)} ${this.formatProviderName(provider)}`,
          value: '⚠️ _Error fetching account data_',
          inline: false,
        });
      }
    }

    if (accountCount > 0) {
      const totalCash = await this.calculateTotalCash(userId, authenticatedBrokers);
      const totalInvested = totalValue - totalCash;

      embed.setDescription(`You have **${accountCount}** account${accountCount !== 1 ? 's' : ''}`);

      // Add totals section at the bottom
      embed.addFields({
        name: '📊 Portfolio Totals',
        value:
          `💵 **Total Cash:** ${this.formatCurrency(totalCash)}\n` +
          `📈 **Total Invested:** ${this.formatCurrency(totalInvested)}\n` +
          `💰 **Total Portfolio Value:** ${this.formatCurrency(totalValue)}`,
        inline: false,
      });
    }

    await dmChannel.send({ embeds: [embed] });
  }

  private async calculateTotalCash(userId: string, providers: BrokerProvider[]): Promise<number> {
    let totalCash = 0;

    for (const provider of providers) {
      try {
        const brokerService = this.brokerServiceFactory.getBrokerService(provider);
        const accounts = await brokerService.getAccounts(userId);

        for (const account of accounts) {
          totalCash += account.balances.cash;
        }
      } catch (error) {
        this.logger.error(`Failed to fetch accounts from ${provider} for cash calculation`);
      }
    }

    return totalCash;
  }
}
