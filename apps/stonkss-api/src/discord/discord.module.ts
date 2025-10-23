import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DiscordBot } from './entities/discord-bot.entity';
import { DiscordBotAuthorizedUser } from './entities/discord-bot-authorized-user.entity';
import { Scanner, ScannerSymbol } from '../scanner/entities';
import { TradingStrategy } from '../strategy/entities/trading-strategy.entity';
import { DiscordBotService } from './services/discord-bot.service';
import { DiscordCommandService } from './services/discord-command.service';
import { DiscordClientService } from './services/discord-client.service';
import { DiscordBotLifecycleService } from './services/discord-bot-lifecycle.service';
import { DiscordAuthorizationService } from './services/discord-authorization.service';
import { DiscordChannelAuthorizationService } from './services/discord-channel-authorization.service';
import { DiscordHelpService } from './services/discord-help.service';
import { DiscordDMService } from './services/discord-dm.service';
import { DiscordEmbedFormatterService } from './services/discord-embed-formatter.service';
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
  DiscordScannerCommandHandler,
  ResetScannerSymbolsCommandHandler,
  ViewStrategyPromptCommandHandler,
  SetStrategyPromptCommandHandler,
} from './handlers';
import { DiscordTradeInteractionHandler } from './handlers/discord-trade-interaction.handler';
import { FinnhubModule } from '../finnhub/finnhub.module';
import { UsersModule } from '../users/users.module';
import { BrokerModule } from '../broker/broker.module';
import { ScannerModule } from '../scanner/scanner.module';
import { StrategyModule } from '../strategy/strategy.module';
import { AlpacaModule } from '../alpaca/alpaca.module';
import { LLMModule } from '../llm/llm.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      DiscordBot,
      DiscordBotAuthorizedUser,
      Scanner,
      ScannerSymbol,
      TradingStrategy,
    ]),
    FinnhubModule,
    UsersModule,
    BrokerModule,
    ScannerModule,
    StrategyModule,
    AlpacaModule,
    LLMModule,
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
    DiscordEmbedFormatterService,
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
    DiscordScannerCommandHandler,
    ResetScannerSymbolsCommandHandler,
    ViewStrategyPromptCommandHandler,
    SetStrategyPromptCommandHandler,
    // Interaction Handlers
    DiscordTradeInteractionHandler,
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
