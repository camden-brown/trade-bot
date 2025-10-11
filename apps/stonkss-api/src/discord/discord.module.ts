import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DiscordBot } from './entities/discord-bot.entity';
import { DiscordBotService } from './services/discord-bot.service';
import { DiscordCommandService } from './services/discord-command.service';
import { FinnhubModule } from '../finnhub/finnhub.module';
import { UsersModule } from '../users/users.module';

@Module({
  imports: [TypeOrmModule.forFeature([DiscordBot]), FinnhubModule, UsersModule],
  providers: [DiscordBotService, DiscordCommandService],
  exports: [DiscordBotService, DiscordCommandService],
})
export class DiscordModule {}
