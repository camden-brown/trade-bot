import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { GraphQLModule } from '@nestjs/graphql';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { ApolloServerPluginLandingPageLocalDefault } from '@apollo/server/plugin/landingPage/default';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { UsersModule } from '../users/users.module';
import { SchwabModule } from '../schwab/schwab.module';
import { DiscordModule } from '../discord/discord.module';
import { getDatabaseConfig } from '../config/database.config';
import { LLMModule } from '../llm/llm.module';
import { ScannerModule } from '../scanner/scanner.module';
import { StrategyModule } from '../strategy/strategy.module';
import { BrokerModule } from '../broker/broker.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    TypeOrmModule.forRoot(getDatabaseConfig()),
    GraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      autoSchemaFile: 'schema.gql',
      playground: false,
      introspection: true,
      csrfPrevention: false,
      plugins: [ApolloServerPluginLandingPageLocalDefault({ embed: true })],
    }),
    UsersModule,
    SchwabModule,
    DiscordModule,
    LLMModule,
    ScannerModule,
    StrategyModule,
    BrokerModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
