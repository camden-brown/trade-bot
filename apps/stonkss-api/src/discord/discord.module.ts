import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DiscordBot } from './entities/discord-bot.entity';
import { DiscordBotService } from './services/discord-bot.service';
import { DiscordCommandService } from './services/discord-command.service';
import { DiscordClientService } from './services/discord-client.service';
import { DiscordBotLifecycleService } from './services/discord-bot-lifecycle.service';
import { FinnhubModule } from '../finnhub/finnhub.module';
import { UsersModule } from '../users/users.module';

@Module({
  imports: [TypeOrmModule.forFeature([DiscordBot]), FinnhubModule, UsersModule],
  providers: [
    DiscordBotService,
    DiscordCommandService,
    DiscordClientService,
    DiscordBotLifecycleService,
  ],
  exports: [
    DiscordBotService,
    DiscordCommandService,
    DiscordClientService,
    DiscordBotLifecycleService,
  ],
})
export class DiscordModule {}
