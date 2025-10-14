import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ScannerResolver } from './scanner.resolver';
import { ScannerOrchestratorService } from './scanner-orchestrator.service';
import { Scanner } from '../trading/entities/scanner.entity';
import { ScannerSymbol } from '../trading/entities/scanner-symbol.entity';
import { TradingStrategy } from '../trading/entities/trading-strategy.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Scanner, ScannerSymbol, TradingStrategy])],
  providers: [ScannerResolver, ScannerOrchestratorService],
  exports: [ScannerOrchestratorService],
})
export class ScannerModule {}
