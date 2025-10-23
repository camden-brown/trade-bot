import { Injectable } from '@nestjs/common';
import { APIEmbed, ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder } from 'discord.js';

export interface ScannerAnalysisResult {
  symbol: string;
  recommendation: string;
  confidence: number;
  entry?: number;
  stopLoss?: number;
  takeProfit?: number;
  reasoning?: string;
  currentPrice?: number;
  error?: string;
}

export interface ScannerInfo {
  name: string;
  strategyName?: string;
  strategyDescription?: string;
}

/**
 * Discord Embed Formatter Service
 *
 * Formats trading scanner analysis results into rich Discord embeds
 * with proper layout, character limits, and interactive buttons
 */
@Injectable()
export class DiscordEmbedFormatterService {
  private readonly MAX_FIELD_LENGTH = 1024;
  private readonly MAX_EMBED_DESCRIPTION = 4096;
  private readonly MAX_FIELDS = 25;

  /**
   * Create scanner analysis results embed with trade details
   */
  createScannerResultsEmbed(
    scanner: ScannerInfo,
    results: ScannerAnalysisResult[],
  ): { embeds: APIEmbed[]; components?: ActionRowBuilder<ButtonBuilder>[] } {
    const buySignals = results.filter((r) => r.recommendation.includes('BUY'));
    const sellSignals = results.filter((r) => r.recommendation.includes('SELL'));
    const holdSignals = results.filter((r) => r.recommendation.includes('HOLD'));
    const errors = results.filter((r) => r.error);

    const embed = new EmbedBuilder()
      .setTitle(`📊 Scanner Analysis: ${this.truncate(scanner.name, 200)}`)
      .setColor(this.getEmbedColor(buySignals.length, sellSignals.length))
      .setTimestamp();

    if (scanner.strategyName) {
      embed.setDescription(
        `**Strategy:** ${scanner.strategyName}\n${scanner.strategyDescription || ''}`.substring(
          0,
          this.MAX_EMBED_DESCRIPTION,
        ),
      );
    }

    // Summary field
    embed.addFields({
      name: '📈 Summary',
      value: this.createSummary(buySignals, sellSignals, holdSignals, errors),
      inline: false,
    });

    // Buy signals with trade details
    if (buySignals.length > 0) {
      this.addTradeSignalFields(embed, buySignals, '📈 BUY Signals', '🟢');
    }

    // Sell signals
    if (sellSignals.length > 0) {
      this.addTradeSignalFields(embed, sellSignals, '📉 SELL Signals', '🔴');
    }

    // Hold signals (condensed)
    if (holdSignals.length > 0 && holdSignals.length <= 10) {
      const holdValue = holdSignals
        .map((r) => `${r.symbol} (${r.confidence}% confidence)`)
        .join(', ')
        .substring(0, this.MAX_FIELD_LENGTH);

      embed.addFields({
        name: '⏸️ HOLD Signals - No clear trend detected',
        value: holdValue || 'None',
        inline: false,
      });
    } else if (holdSignals.length > 10) {
      embed.addFields({
        name: '⏸️ HOLD Signals - No clear trend detected',
        value: `${holdSignals.length} symbols in neutral territory. No action recommended at this time.`,
        inline: false,
      });
    }

    // Errors
    if (errors.length > 0) {
      embed.addFields({
        name: '⚠️ Analysis Errors',
        value: `${errors.length} symbol${errors.length > 1 ? 's' : ''} failed analysis`,
        inline: false,
      });
    }

    embed.setFooter({
      text: `Analyzed ${results.length} symbols | BUY/SELL = Action recommended | HOLD = No clear trend | Not financial advice`,
    });

    return {
      embeds: [embed.toJSON()],
    };
  }

  /**
   * Create individual trade signal embed with action buttons
   */
  createTradeSignalEmbed(result: ScannerAnalysisResult): {
    embeds: APIEmbed[];
    components: ActionRowBuilder<ButtonBuilder>[];
  } {
    const embed = new EmbedBuilder()
      .setTitle(`${this.getSignalEmoji(result.recommendation)} ${result.symbol} Trade Signal`)
      .setColor(this.getSignalColor(result.recommendation))
      .setTimestamp();

    // Trade details
    const fields: { name: string; value: string; inline: boolean }[] = [
      {
        name: '📊 Recommendation',
        value: `**${result.recommendation}**`,
        inline: true,
      },
      {
        name: '🎯 Confidence',
        value: `${result.confidence}%`,
        inline: true,
      },
    ];

    if (result.currentPrice) {
      fields.push({
        name: '💵 Current Price',
        value: `$${result.currentPrice.toFixed(2)}`,
        inline: true,
      });
    }

    if (result.entry) {
      fields.push({
        name: '🎯 Entry',
        value: `$${result.entry.toFixed(2)}`,
        inline: true,
      });
    }

    if (result.stopLoss) {
      fields.push({
        name: '🛑 Stop Loss',
        value: `$${result.stopLoss.toFixed(2)}`,
        inline: true,
      });
    }

    if (result.takeProfit) {
      fields.push({
        name: '✅ Take Profit',
        value: `$${result.takeProfit.toFixed(2)}`,
        inline: true,
      });
    }

    if (result.stopLoss && result.entry) {
      const riskPercent = ((result.entry - result.stopLoss) / result.entry) * 100;
      fields.push({
        name: '⚠️ Risk',
        value: `${riskPercent.toFixed(2)}%`,
        inline: true,
      });
    }

    if (result.takeProfit && result.entry) {
      const rewardPercent = ((result.takeProfit - result.entry) / result.entry) * 100;
      fields.push({
        name: '💰 Reward',
        value: `${rewardPercent.toFixed(2)}%`,
        inline: true,
      });
    }

    if (result.takeProfit && result.stopLoss && result.entry) {
      const riskAmount = result.entry - result.stopLoss;
      const rewardAmount = result.takeProfit - result.entry;
      const riskRewardRatio = rewardAmount / riskAmount;
      fields.push({
        name: '📊 Risk/Reward',
        value: `1:${riskRewardRatio.toFixed(2)}`,
        inline: true,
      });
    }

    embed.addFields(fields);

    if (result.reasoning) {
      embed.addFields({
        name: '💡 Analysis',
        value: this.truncate(result.reasoning, this.MAX_FIELD_LENGTH),
        inline: false,
      });
    }

    embed.setFooter({
      text: 'This is not financial advice. Trade at your own risk.',
    });

    // Create action buttons
    const buttons = this.createTradeActionButtons(result);

    return {
      embeds: [embed.toJSON()],
      components: buttons,
    };
  }

  /**
   * Create progress/status embed
   */
  createProgressEmbed(message: string, color: 'info' | 'success' | 'warning' | 'error'): APIEmbed {
    const colorMap = {
      info: 0x0099ff,
      success: 0x00ff00,
      warning: 0xffaa00,
      error: 0xff0000,
    };

    const emojiMap = {
      info: '🔍',
      success: '✅',
      warning: '⚠️',
      error: '❌',
    };

    return new EmbedBuilder()
      .setDescription(`${emojiMap[color]} ${message}`)
      .setColor(colorMap[color])
      .setTimestamp()
      .toJSON();
  }

  /**
   * Create action buttons for trade signals
   */
  private createTradeActionButtons(
    result: ScannerAnalysisResult,
  ): ActionRowBuilder<ButtonBuilder>[] {
    const row = new ActionRowBuilder<ButtonBuilder>();

    if (result.recommendation === 'BUY' && result.entry) {
      row.addComponents(
        new ButtonBuilder()
          .setCustomId(`trade_execute_${result.symbol}`)
          .setLabel('Execute Trade')
          .setStyle(ButtonStyle.Success)
          .setEmoji('💰'),
      );
    }

    row.addComponents(
      new ButtonBuilder()
        .setCustomId(`trade_details_${result.symbol}`)
        .setLabel('View Details')
        .setStyle(ButtonStyle.Primary)
        .setEmoji('📊'),
    );

    row.addComponents(
      new ButtonBuilder()
        .setCustomId(`trade_dismiss_${result.symbol}`)
        .setLabel('Dismiss')
        .setStyle(ButtonStyle.Secondary)
        .setEmoji('✖️'),
    );

    return [row];
  }

  /**
   * Add trade signal fields to embed with proper formatting
   */
  private addTradeSignalFields(
    embed: EmbedBuilder,
    signals: ScannerAnalysisResult[],
    title: string,
    emoji: string,
  ): void {
    // If too many signals, split into multiple fields
    const chunks = this.chunkSignals(signals, 5);

    chunks.forEach((chunk, index) => {
      const fieldTitle = chunks.length > 1 ? `${title} (${index + 1}/${chunks.length})` : title;

      const value = chunk
        .map((r) => {
          let detail = `${emoji} **${r.symbol}** (${r.confidence}%)`;

          if (r.entry) {
            detail += `\n   Entry: $${r.entry.toFixed(2)}`;
            if (r.stopLoss) detail += ` | Stop: $${r.stopLoss.toFixed(2)}`;
            if (r.takeProfit) detail += ` | Target: $${r.takeProfit.toFixed(2)}`;
          }

          if (r.reasoning) {
            const shortReason = this.truncate(r.reasoning, 100);
            detail += `\n   _${shortReason}_`;
          }

          return detail;
        })
        .join('\n\n');

      embed.addFields({
        name: fieldTitle,
        value: this.truncate(value, this.MAX_FIELD_LENGTH),
        inline: false,
      });
    });
  }

  /**
   * Create summary text
   */
  private createSummary(
    buySignals: ScannerAnalysisResult[],
    sellSignals: ScannerAnalysisResult[],
    holdSignals: ScannerAnalysisResult[],
    errors: ScannerAnalysisResult[],
  ): string {
    const parts: string[] = [];

    if (buySignals.length > 0) {
      parts.push(`🟢 **${buySignals.length}** BUY`);
    }
    if (sellSignals.length > 0) {
      parts.push(`🔴 **${sellSignals.length}** SELL`);
    }
    if (holdSignals.length > 0) {
      parts.push(`⚪ **${holdSignals.length}** HOLD`);
    }
    if (errors.length > 0) {
      parts.push(`⚠️ **${errors.length}** Errors`);
    }

    return parts.join(' | ') || 'No signals';
  }

  /**
   * Chunk signals into groups
   */
  private chunkSignals(signals: ScannerAnalysisResult[], size: number): ScannerAnalysisResult[][] {
    const chunks: ScannerAnalysisResult[][] = [];
    for (let i = 0; i < signals.length; i += size) {
      chunks.push(signals.slice(i, i + size));
    }
    return chunks;
  }

  /**
   * Get embed color based on signals
   */
  private getEmbedColor(buyCount: number, sellCount: number): number {
    if (buyCount > sellCount) return 0x00ff00; // Green
    if (sellCount > buyCount) return 0xff0000; // Red
    return 0xffaa00; // Orange/Yellow
  }

  /**
   * Get signal-specific color
   */
  private getSignalColor(recommendation: string): number {
    if (recommendation.includes('BUY')) return 0x00ff00;
    if (recommendation.includes('SELL')) return 0xff0000;
    return 0xffaa00;
  }

  /**
   * Get signal emoji
   */
  private getSignalEmoji(recommendation: string): string {
    if (recommendation.includes('BUY')) return '📈';
    if (recommendation.includes('SELL')) return '📉';
    return '⏸️';
  }

  /**
   * Truncate text to max length
   */
  private truncate(text: string, maxLength: number): string {
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength - 3) + '...';
  }
}
