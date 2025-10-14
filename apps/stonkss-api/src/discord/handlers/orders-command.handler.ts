import { Injectable } from '@nestjs/common';
import { DMChannel } from 'discord.js';
import { BaseDMCommandHandler } from './base-dm-command.handler';
import { BrokerServiceFactory } from '../../broker/broker-service.factory';
import { OrderStatus, OrderSide } from '../../broker/interfaces/broker.interface';

/**
 * Handler for !orders command.
 * Displays recent orders across brokers with status.
 */
@Injectable()
export class OrdersCommandHandler extends BaseDMCommandHandler {
  constructor(brokerServiceFactory: BrokerServiceFactory) {
    super(brokerServiceFactory, OrdersCommandHandler.name);
  }

  getCommandName(): string {
    return 'orders';
  }

  async handle(dmChannel: DMChannel, userId: string): Promise<void> {
    this.logger.log(`Handling !orders command for user ${userId} in DM`);

    const authenticatedBrokers = await this.getAuthenticatedBrokers(userId);

    if (authenticatedBrokers.length === 0) {
      await this.sendNoBrokersMessage(dmChannel);
      return;
    }

    const embed = this.createEmbed('📋 Your Recent Orders', 0xeb459e); // Pink

    let totalOrders = 0;
    let filledOrders = 0;

    for (const provider of authenticatedBrokers) {
      try {
        const brokerService = this.brokerServiceFactory.getBrokerService(provider);
        const accounts = await brokerService.getAccounts(userId);

        for (const account of accounts) {
          const orders = await brokerService.getOrders(userId, account.accountNumber);

          if (orders.length === 0) {
            continue;
          }

          for (const order of orders) {
            const sideEmoji = order.side === OrderSide.BUY ? '🟢' : '🔴';
            const statusEmoji = this.getOrderStatusEmoji(order.status);
            const priceDisplay = order.price ? this.formatCurrency(order.price) : 'Market';

            embed.addFields({
              name: `${this.getProviderEmoji(provider)} ${order.symbol} - ${sideEmoji} ${order.side}`,
              value:
                `**Quantity:** ${this.formatNumber(order.quantity)} shares\n` +
                `**Type:** ${order.type}\n` +
                `**Price:** ${priceDisplay}\n` +
                `**Status:** ${statusEmoji} ${order.status}`,
              inline: true,
            });

            totalOrders++;
            if (order.status === OrderStatus.FILLED) {
              filledOrders++;
            }
          }
        }
      } catch (error) {
        this.logger.error(`Failed to fetch orders from ${provider}`);
        embed.addFields({
          name: `${this.getProviderEmoji(provider)} ${this.formatProviderName(provider)}`,
          value: '⚠️ _Error fetching order data_',
          inline: false,
        });
      }
    }

    if (totalOrders > 0) {
      embed.setDescription(
        `You have **${totalOrders}** recent order${totalOrders !== 1 ? 's' : ''} (${filledOrders} filled)`,
      );
    } else {
      embed.setDescription('_You have no recent orders_');
    }

    await dmChannel.send({ embeds: [embed] });
  }

  private getOrderStatusEmoji(status: OrderStatus): string {
    const statusEmojis: Record<OrderStatus, string> = {
      [OrderStatus.FILLED]: '✅',
      [OrderStatus.PENDING]: '⏳',
      [OrderStatus.OPEN]: '🔵',
      [OrderStatus.CANCELLED]: '❌',
      [OrderStatus.REJECTED]: '🚫',
      [OrderStatus.EXPIRED]: '⏰',
      [OrderStatus.PARTIALLY_FILLED]: '◐',
    };
    return statusEmojis[status] || '⚪';
  }
}
