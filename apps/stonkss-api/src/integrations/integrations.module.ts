import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { IntegrationToken } from './entities/integration-token.entity';
import { IntegrationTokenService } from './services/integration-token.service';

@Module({
  imports: [TypeOrmModule.forFeature([IntegrationToken])],
  providers: [IntegrationTokenService],
  exports: [TypeOrmModule, IntegrationTokenService],
})
export class IntegrationsModule {}
