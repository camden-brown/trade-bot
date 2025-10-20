import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TradingStrategy } from '../entities/trading-strategy.entity';

@Injectable()
export class TradingStrategyService {
  constructor(
    @InjectRepository(TradingStrategy)
    private readonly strategyRepo: Repository<TradingStrategy>,
  ) {}

  async findAll(): Promise<TradingStrategy[]> {
    return this.strategyRepo.find();
  }

  async findOne(id: string): Promise<TradingStrategy | null> {
    return this.strategyRepo.findOne({ where: { id } });
  }

  async findByOwnerId(ownerId: string): Promise<TradingStrategy[]> {
    return this.strategyRepo.find({ where: { ownerId } });
  }
}
