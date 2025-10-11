import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './entities/user.entity';
import { UserApiKey } from './entities/user-api-keys.entity';
import { UsersResolver } from './users.resolver';
import { UsersService } from './users.service';
import { UserApiKeyService } from './services/user-api-key.service';

@Module({
  imports: [TypeOrmModule.forFeature([User, UserApiKey])],
  providers: [UsersResolver, UsersService, UserApiKeyService],
  exports: [UsersService, UserApiKeyService],
})
export class UsersModule {}
