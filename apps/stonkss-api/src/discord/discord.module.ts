import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DiscordBot } from './entities/discord-bot.entity';
import { DiscordBotAuthorizedUser } from './entities/discord-bot-authorized-user.entity';
import { DiscordBotService } from './services/discord-bot.service';
import { DiscordCommandService } from './services/discord-command.service';
import { DiscordClientService } from './services/discord-client.service';
import { DiscordBotLifecycleService } from './services/discord-bot-lifecycle.service';
import { DiscordAuthorizationService } from './services/discord-authorization.service';
import { DiscordChannelAuthorizationService } from './services/discord-channel-authorization.service';
import { DiscordHelpService } from './services/discord-help.service';
import { DiscordDMService } from './services/discord-dm.service';
import {
  // DM Command Handlers
  AccountsCommandHandler,
  PositionsCommandHandler,
  OrdersCommandHandler,
  // Regular Command Handlers
  PingCommandHandler,
  PriceCommandHandler,
  HelpCommandHandler,
  AuthorizeCommandHandler,
  RevokeCommandHandler,
  AuthorizedCommandHandler,
  AuthorizeChannelCommandHandler,
  DeauthorizeChannelCommandHandler,
} from './handlers';
import { FinnhubModule } from '../finnhub/finnhub.module';
import { UsersModule } from '../users/users.module';
import { BrokerModule } from '../broker/broker.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([DiscordBot, DiscordBotAuthorizedUser]),
    FinnhubModule,
    UsersModule,
    BrokerModule,
  ],
  providers: [
    DiscordBotService,
    DiscordCommandService,
    DiscordClientService,
    DiscordBotLifecycleService,
    DiscordAuthorizationService,
    DiscordChannelAuthorizationService,
    DiscordHelpService,
    DiscordDMService,
    // DM Command Handlers
    AccountsCommandHandler,
    PositionsCommandHandler,
    OrdersCommandHandler,
    // Regular Command Handlers
    PingCommandHandler,
    PriceCommandHandler,
    HelpCommandHandler,
    AuthorizeCommandHandler,
    RevokeCommandHandler,
    AuthorizedCommandHandler,
    AuthorizeChannelCommandHandler,
    DeauthorizeChannelCommandHandler,
  ],
  exports: [
    DiscordBotService,
    DiscordCommandService,
    DiscordClientService,
    DiscordBotLifecycleService,
    DiscordAuthorizationService,
    DiscordChannelAuthorizationService,
    DiscordHelpService,
    DiscordDMService,
  ],
})
export class DiscordModule {}
