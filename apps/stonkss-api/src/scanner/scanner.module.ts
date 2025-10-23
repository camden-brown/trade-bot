import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ScannerResolver } from './scanner.resolver';
import { ScannerService } from './scanner.service';
import { ScannerOrchestratorService } from './scanner-orchestrator.service';
import { Scanner, ScannerSymbol } from './entities';
import { TradingStrategy } from '../strategy/entities';
import { StrategyModule } from '../strategy/strategy.module';

@Module({
  imports: [TypeOrmModule.forFeature([Scanner, ScannerSymbol, TradingStrategy]), StrategyModule],
  providers: [ScannerResolver, ScannerService, ScannerOrchestratorService],
  exports: [ScannerService, ScannerOrchestratorService],
})
export class ScannerModule {}
