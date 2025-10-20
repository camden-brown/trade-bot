import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './entities/user.entity';
import { UserApiKey } from './entities/user-api-keys.entity';
import { UsersResolver } from './users.resolver';
import { UsersService } from './users.service';
import { UserApiKeyService } from './services/user-api-key.service';
import { UserRepository } from './repositories/user.repository';
import { BrokerModule } from '../broker/broker.module';
import { OAuthModule } from '../oauth/oauth.module';
import { ScannerModule } from '../scanner/scanner.module';
import { StrategyModule } from '../strategy/strategy.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([User, UserApiKey]),
    BrokerModule,
    OAuthModule,
    ScannerModule,
    StrategyModule,
  ],
  providers: [UsersResolver, UsersService, UserApiKeyService, UserRepository],
  exports: [UsersService, UserApiKeyService, UserRepository],
})
export class UsersModule {}
