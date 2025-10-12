import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './entities/user.entity';
import { UserApiKey } from './entities/user-api-keys.entity';
import { UsersResolver } from './users.resolver';
import { UsersService } from './users.service';
import { UserApiKeyService } from './services/user-api-key.service';
import { UserRepository } from './repositories/user.repository';

@Module({
  imports: [TypeOrmModule.forFeature([User, UserApiKey])],
  providers: [UsersResolver, UsersService, UserApiKeyService, UserRepository],
  exports: [UsersService, UserApiKeyService, UserRepository],
})
export class UsersModule {}
