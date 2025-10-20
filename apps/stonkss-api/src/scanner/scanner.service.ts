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
}
