import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Scanner, ScannerSymbol } from './entities';
import { CreateScannerInput } from './dto/create-scanner.input';

@Injectable()
export class ScannerService {
  private readonly logger = new Logger(ScannerService.name);

  constructor(
    @InjectRepository(Scanner)
    private scannerRepository: Repository<Scanner>,
    @InjectRepository(ScannerSymbol)
    private scannerSymbolRepository: Repository<ScannerSymbol>,
  ) {}

  async create(input: CreateScannerInput): Promise<Scanner> {
    this.logger.log(`Creating scanner: ${input.name}`);

    const scanner = this.scannerRepository.create({
      userId: input.userId,
      strategyId: input.strategyId,
      name: input.name,
      description: input.description,
      isActive: input.isActive,
      cronExpression: input.cronExpression,
      brokerId: input.brokerId,
      brokerProvider: input.brokerProvider,
      autoExecute: input.autoExecute,
      allocatedCash: input.allocatedCash,
      positionSizingMethod: input.positionSizingMethod,
      maxPositionsCount: input.maxPositionsCount,
    });

    const savedScanner = await this.scannerRepository.save(scanner);

    if (input.symbols && input.symbols.length > 0) {
      const scannerSymbols = input.symbols.map((symbol) =>
        this.scannerSymbolRepository.create({
          scannerId: savedScanner.id,
          symbol,
          isActive: true,
        }),
      );

      await this.scannerSymbolRepository.save(scannerSymbols);
    }

    return this.findOne(savedScanner.id);
  }

  async findAll(): Promise<Scanner[]> {
    return this.scannerRepository.find({
      relations: ['strategy', 'symbols'],
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: string): Promise<Scanner> {
    const scanner = await this.scannerRepository.findOne({
      where: { id },
      relations: ['strategy', 'symbols'],
    });

    if (!scanner) {
      throw new NotFoundException(`Scanner with ID ${id} not found`);
    }

    return scanner;
  }

  async findByUserId(userId: string): Promise<Scanner[]> {
    return this.scannerRepository.find({
      where: { userId },
      relations: ['strategy', 'symbols'],
      order: { createdAt: 'DESC' },
    });
  }

  async remove(id: string): Promise<boolean> {
    const result = await this.scannerRepository.delete(id);
    return (result.affected ?? 0) > 0;
  }

  async addSymbols(scannerId: string, symbols: string[]): Promise<Scanner> {
    this.logger.log(`Adding ${symbols.length} symbols to scanner ${scannerId}`);

    const scanner = await this.findOne(scannerId);
    const existingSymbols = scanner.symbols?.map((s) => s.symbol.toUpperCase()) || [];
    const newSymbols = symbols
      .map((s) => s.toUpperCase())
      .filter((s) => !existingSymbols.includes(s));

    if (newSymbols.length === 0) {
      this.logger.log(`All symbols already exist in scanner ${scannerId}`);
      return scanner;
    }

    const scannerSymbols = newSymbols.map((symbol) =>
      this.scannerSymbolRepository.create({
        scannerId,
        symbol,
        isActive: true,
      }),
    );

    await this.scannerSymbolRepository.save(scannerSymbols);
    this.logger.log(`Added ${newSymbols.length} new symbols to scanner ${scannerId}`);

    return this.findOne(scannerId);
  }

  async removeSymbol(scannerId: string, symbol: string): Promise<Scanner> {
    this.logger.log(`Removing symbol ${symbol} from scanner ${scannerId}`);

    await this.findOne(scannerId);

    await this.scannerSymbolRepository.delete({
      scannerId,
      symbol: symbol.toUpperCase(),
    });

    this.logger.log(`Removed symbol ${symbol} from scanner ${scannerId}`);

    return this.findOne(scannerId);
  }

  async removeAllSymbols(scannerId: string): Promise<Scanner> {
    this.logger.log(`Removing all symbols from scanner ${scannerId}`);
    await this.scannerSymbolRepository.delete({ scannerId });

    this.logger.log(`Removed all symbols from scanner ${scannerId}`);

    return this.findOne(scannerId);
  }
}
