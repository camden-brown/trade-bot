import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { SchwabAuthService } from './schwab-auth.service';
import { SchwabApiService } from './schwab-api.service';
import { SchwabResolver } from './schwab.resolver';

@Module({
  imports: [HttpModule],
  providers: [SchwabAuthService, SchwabApiService, SchwabResolver],
  exports: [SchwabAuthService, SchwabApiService],
})
export class SchwabModule {}
