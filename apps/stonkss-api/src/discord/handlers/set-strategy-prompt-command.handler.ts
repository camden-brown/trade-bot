import { Injectable } from '@nestjs/common';
import { Message } from 'discord.js';
import { BaseCommandHandler } from './base-command.handler';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TradingStrategy } from '../../strategy/entities/trading-strategy.entity';
import { parseQuotedArgs } from '../utils/command-parser.util';

@Injectable()
export class SetStrategyPromptCommandHandler extends BaseCommandHandler {
  constructor(
    @InjectRepository(TradingStrategy)
    private readonly strategyRepo: Repository<TradingStrategy>,
  ) {
    super(SetStrategyPromptCommandHandler.name);
  }

  getCommandName(): string {
    return 'set-strategy-prompt';
  }

  async handle(args: string[], message: Message, userId: string): Promise<void> {
    const fullCommand = message.content.slice(1).trim();
    const commandParts = fullCommand.split(/\s+/);
    commandParts.shift();

    const parsedArgs = parseQuotedArgs(commandParts.join(' '));

    if (parsedArgs.length < 2) {
      await message.reply(
        `❌ Please provide a strategy name and a prompt text, both in quotes.\n\n` +
          `**Usage:** \`!set-strategy-prompt "<strategy-name>" "<prompt-text>"\`\n` +
          `**Example:** \`!set-strategy-prompt "Oversold RSI Bounce" "Looking for oversold stocks with RSI below 30..."\`\n\n` +
          `**Special:** To reset/clear the prompt, use: \`!set-strategy-prompt "<strategy-name>" ""\``,
      );
      return;
    }

    const strategyName = parsedArgs[0];
    const promptText = parsedArgs[1];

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

      const oldPrompt = strategy.aiPromptTemplate;
      const isClearing = promptText.trim() === '';

      strategy.aiPromptTemplate = isClearing ? undefined : promptText;
      await this.strategyRepo.save(strategy);

      if (isClearing) {
        await message.reply(
          `✅ Successfully cleared AI prompt for strategy **${strategy.name}**.\n\n` +
            `The strategy will no longer use a custom AI prompt template.`,
        );
      } else {
        const promptPreview =
          promptText.length > 200 ? promptText.substring(0, 200) + '...' : promptText;

        await message.reply(
          `✅ Successfully updated AI prompt for strategy **${strategy.name}**.\n\n` +
            `**New prompt preview:**\n\`\`\`\n${promptPreview}\n\`\`\`\n\n` +
            `_Character count: ${promptText.length}_${oldPrompt ? '\n_Previous prompt has been replaced_' : ''}`,
        );
      }

      this.logger.log(
        `User ${message.author.id} ${isClearing ? 'cleared' : 'updated'} AI prompt for strategy ${strategy.id}`,
      );
    } catch (error) {
      this.logger.error(`Failed to set strategy prompt: ${error}`);
      await message.reply(
        '❌ An error occurred while updating the strategy prompt. Please try again later.',
      );
    }
  }
}
