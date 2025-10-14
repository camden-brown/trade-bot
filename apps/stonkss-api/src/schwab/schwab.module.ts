import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { SchwabAuthService } from './schwab-auth.service';
import { SchwabApiService } from './schwab-api.service';
import { SchwabTokenService } from './schwab-token.service';
import { SchwabResolver } from './schwab.resolver';
import { OAuthModule } from '../oauth/oauth.module';

@Module({
  imports: [HttpModule, OAuthModule],
  providers: [SchwabAuthService, SchwabApiService, SchwabTokenService, SchwabResolver],
  exports: [SchwabAuthService, SchwabApiService, SchwabTokenService],
})
export class SchwabModule {}
