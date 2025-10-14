import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { OAuthToken } from './entities/oauth-token.entity';
import { OAuthTokenService } from './services/oauth-token.service';

@Module({
  imports: [TypeOrmModule.forFeature([OAuthToken])],
  providers: [OAuthTokenService],
  exports: [TypeOrmModule, OAuthTokenService],
})
export class OAuthModule {}
