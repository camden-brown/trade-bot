import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { HttpModule } from '@nestjs/axios';
import { SchwabAuthService } from './schwab-auth.service';
import { SchwabApiService } from './schwab-api.service';
import { SchwabTokenService } from './schwab-token.service';
import { SchwabResolver } from './schwab.resolver';
import { SchwabToken } from './entities/schwab-token.entity';

@Module({
  imports: [HttpModule, TypeOrmModule.forFeature([SchwabToken])],
  providers: [SchwabAuthService, SchwabApiService, SchwabTokenService, SchwabResolver],
  exports: [SchwabAuthService, SchwabApiService, SchwabTokenService],
})
export class SchwabModule {}
