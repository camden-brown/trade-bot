import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ScannerResolver } from './scanner.resolver';
import { ScannerOrchestratorService } from './scanner-orchestrator.service';
import { Scanner, ScannerSymbol } from './entities';
import { TradingStrategy } from '../strategy/entities';

@Module({
  imports: [TypeOrmModule.forFeature([Scanner, ScannerSymbol, TradingStrategy])],
  providers: [ScannerResolver, ScannerOrchestratorService],
  exports: [ScannerOrchestratorService],
})
export class ScannerModule {}
