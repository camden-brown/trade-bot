import { Injectable } from '@nestjs/common';
import { Message } from 'discord.js';
import { BaseCommandHandler } from './base-command.handler';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TradingStrategy } from '../../strategy/entities/trading-strategy.entity';
import { parseQuotedArgs } from '../utils/command-parser.util';

@Injectable()
export class ViewStrategyPromptCommandHandler extends BaseCommandHandler {
  constructor(
    @InjectRepository(TradingStrategy)
    private readonly strategyRepo: Repository<TradingStrategy>,
  ) {
    super(ViewStrategyPromptCommandHandler.name);
  }

  getCommandName(): string {
    return 'view-strategy-prompt';
  }

  async handle(args: string[], message: Message, userId: string): Promise<void> {
    const fullCommand = message.content.slice(1).trim();
    const commandParts = fullCommand.split(/\s+/);
    commandParts.shift();

    const parsedArgs = parseQuotedArgs(commandParts.join(' '));

    if (parsedArgs.length === 0) {
      await message.reply(
        `❌ Please provide a strategy name in quotes.\n\n` +
          `**Usage:** \`!view-strategy-prompt "<strategy-name>"\`\n` +
          `**Example:** \`!view-strategy-prompt "Oversold RSI Bounce"\``,
      );
      return;
    }

    const strategyName = parsedArgs[0];

    try {
      const strategy = await this.strategyRepo.findOne({
        where: {
          ownerId: userId,
          name: strategyName,
        },
      });

      if (!strategy) {
        const userStrategies = await this.strategyRepo.find({
          where: { ownerId: userId },
          select: ['name'],
        });
        const availableStrategies = userStrategies.map((s) => s.name).join(', ');

        await message.reply(
          `❌ Strategy "${strategyName}" not found.\n\n${availableStrategies ? `**Your strategies:** ${availableStrategies}` : '**You have no strategies.**'}`,
        );
        return;
      }

      if (!strategy.aiPromptTemplate) {
        await message.reply(
          `ℹ️ Strategy **${strategy.name}** has no AI prompt template set.\n\n` +
            `You can set one using:\n\`!set-strategy-prompt "${strategy.name}" "your prompt here"\``,
        );
        return;
      }

      const promptPreview =
        strategy.aiPromptTemplate.length > 1800
          ? strategy.aiPromptTemplate.substring(0, 1800) + '...\n\n_(truncated)_'
          : strategy.aiPromptTemplate;

      await message.reply(
        `📋 **AI Prompt for "${strategy.name}"**\n\n` +
          `\`\`\`\n${promptPreview}\n\`\`\`\n\n` +
          `_Character count: ${strategy.aiPromptTemplate.length}_`,
      );

      this.logger.log(`User ${message.author.id} viewed AI prompt for strategy ${strategy.id}`);
    } catch (error) {
      this.logger.error(`Failed to view strategy prompt: ${error}`);
      await message.reply(
        '❌ An error occurred while retrieving the strategy prompt. Please try again later.',
      );
    }
  }
}
