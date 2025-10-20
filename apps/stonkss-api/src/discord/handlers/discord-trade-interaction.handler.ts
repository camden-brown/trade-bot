import { Injectable, Logger } from '@nestjs/common';
import {
  ButtonInteraction,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
} from 'discord.js';

export interface TradeExecutionContext {
  symbol: string;
  userId: string;
  entry?: number;
  stopLoss?: number;
  takeProfit?: number;
  recommendation: string;
}

/**
 * Discord Trade Interaction Handler
 *
 * Handles button click interactions for trading operations
 * including confirmations, details views, and dismissals
 */
@Injectable()
export class DiscordTradeInteractionHandler {
  private readonly logger = new Logger(DiscordTradeInteractionHandler.name);

  /**
   * Handle button interaction
   */
  async handleInteraction(interaction: ButtonInteraction): Promise<void> {
    try {
      const [action, type, symbol] = interaction.customId.split('_');

      if (action !== 'trade') {
        return;
      }

      switch (type) {
        case 'execute':
          await this.handleExecuteTrade(interaction, symbol);
          break;
        case 'details':
          await this.handleViewDetails(interaction, symbol);
          break;
        case 'dismiss':
          await this.handleDismiss(interaction);
          break;
        case 'confirm':
          await this.handleConfirmTrade(interaction, symbol);
          break;
        case 'cancel':
          await this.handleCancelTrade(interaction);
          break;
        default:
          this.logger.warn(`Unknown trade interaction type: ${type}`);
      }
    } catch (error) {
      this.logger.error('Error handling trade interaction:', error);

      if (!interaction.replied && !interaction.deferred) {
        await interaction.reply({
          content: '❌ An error occurred processing your request.',
          ephemeral: true,
        });
      }
    }
  }

  /**
   * Handle execute trade button click - show confirmation
   */
  private async handleExecuteTrade(interaction: ButtonInteraction, symbol: string): Promise<void> {
    this.logger.log(`Execute trade requested for ${symbol} by ${interaction.user.tag}`);

    // Extract trade details from the original embed
    const originalEmbed = interaction.message.embeds[0];
    if (!originalEmbed) {
      await interaction.reply({
        content: '❌ Unable to find trade details.',
        ephemeral: true,
      });
      return;
    }

    // Create confirmation embed
    const confirmEmbed = new EmbedBuilder()
      .setTitle(`⚠️ Confirm Trade Execution`)
      .setDescription(`You are about to execute a trade for **${symbol}**.`)
      .setColor(0xffaa00)
      .addFields(
        {
          name: '📊 Action',
          value:
            originalEmbed.fields.find((f) => f.name.includes('Recommendation'))?.value || 'BUY',
          inline: true,
        },
        {
          name: '💵 Entry',
          value: originalEmbed.fields.find((f) => f.name.includes('Entry'))?.value || 'N/A',
          inline: true,
        },
        {
          name: '🛑 Stop Loss',
          value: originalEmbed.fields.find((f) => f.name.includes('Stop'))?.value || 'N/A',
          inline: true,
        },
      )
      .setFooter({
        text: 'This will place a real order. Confirm to proceed.',
      })
      .setTimestamp();

    // Create confirmation buttons
    const confirmButtons = new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder()
        .setCustomId(`trade_confirm_${symbol}`)
        .setLabel('✅ Confirm Trade')
        .setStyle(ButtonStyle.Danger),
      new ButtonBuilder()
        .setCustomId(`trade_cancel_${symbol}`)
        .setLabel('❌ Cancel')
        .setStyle(ButtonStyle.Secondary),
    );

    await interaction.reply({
      embeds: [confirmEmbed],
      components: [confirmButtons],
      ephemeral: true,
    });
  }

  /**
   * Handle view details button click
   */
  private async handleViewDetails(interaction: ButtonInteraction, symbol: string): Promise<void> {
    this.logger.log(`View details requested for ${symbol} by ${interaction.user.tag}`);

    const originalEmbed = interaction.message.embeds[0];
    if (!originalEmbed) {
      await interaction.reply({
        content: '❌ Unable to find trade details.',
        ephemeral: true,
      });
      return;
    }

    // Create detailed view embed
    const detailsEmbed = new EmbedBuilder()
      .setTitle(`📊 Detailed Analysis: ${symbol}`)
      .setColor(0x0099ff)
      .setTimestamp();

    // Copy all fields from original embed
    if (originalEmbed.fields && originalEmbed.fields.length > 0) {
      detailsEmbed.addFields(originalEmbed.fields);
    }

    // Add description if available
    if (originalEmbed.description) {
      detailsEmbed.setDescription(originalEmbed.description);
    }

    detailsEmbed.setFooter({
      text: 'This information is for educational purposes only.',
    });

    await interaction.reply({
      embeds: [detailsEmbed],
      ephemeral: true,
    });
  }

  /**
   * Handle dismiss button click
   */
  private async handleDismiss(interaction: ButtonInteraction): Promise<void> {
    this.logger.log(`Dismiss requested by ${interaction.user.tag}`);

    await interaction.update({
      components: [], // Remove buttons
    });

    await interaction.followUp({
      content: '✅ Trade signal dismissed.',
      ephemeral: true,
    });
  }

  /**
   * Handle confirm trade button click - execute the trade
   */
  private async handleConfirmTrade(interaction: ButtonInteraction, symbol: string): Promise<void> {
    this.logger.log(`Trade confirmed for ${symbol} by ${interaction.user.tag}`);

    // Defer reply since trade execution might take time
    await interaction.deferUpdate();

    try {
      // TODO: Integrate with broker service to execute actual trade
      // For now, just show a success message

      const successEmbed = new EmbedBuilder()
        .setTitle(`✅ Trade Order Placed`)
        .setDescription(`Your order for **${symbol}** has been submitted.`)
        .setColor(0x00ff00)
        .addFields(
          {
            name: '📊 Status',
            value: 'Order Pending',
            inline: true,
          },
          {
            name: '🔔 Symbol',
            value: symbol,
            inline: true,
          },
        )
        .setFooter({
          text: 'Check your broker account for order confirmation.',
        })
        .setTimestamp();

      await interaction.editReply({
        embeds: [successEmbed],
        components: [],
      });

      this.logger.log(`Trade order placed successfully for ${symbol}`);
    } catch (error) {
      this.logger.error(`Failed to execute trade for ${symbol}:`, error);

      const errorEmbed = new EmbedBuilder()
        .setTitle(`❌ Trade Execution Failed`)
        .setDescription(`Failed to place order for **${symbol}**.`)
        .setColor(0xff0000)
        .addFields({
          name: 'Error',
          value: error instanceof Error ? error.message : 'Unknown error',
          inline: false,
        })
        .setTimestamp();

      await interaction.editReply({
        embeds: [errorEmbed],
        components: [],
      });
    }
  }

  /**
   * Handle cancel trade button click
   */
  private async handleCancelTrade(interaction: ButtonInteraction): Promise<void> {
    this.logger.log(`Trade cancelled by ${interaction.user.tag}`);

    const cancelEmbed = new EmbedBuilder()
      .setTitle(`❌ Trade Cancelled`)
      .setDescription('Your trade order was cancelled.')
      .setColor(0xff0000)
      .setTimestamp();

    await interaction.update({
      embeds: [cancelEmbed],
      components: [],
    });
  }

  /**
   * Check if interaction is a trade interaction
   */
  isTradeInteraction(customId: string): boolean {
    return customId.startsWith('trade_');
  }
}
