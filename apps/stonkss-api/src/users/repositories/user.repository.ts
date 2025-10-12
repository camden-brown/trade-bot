import { Injectable } from '@nestjs/common';
import { DataSource, Repository } from 'typeorm';
import { User } from '../entities/user.entity';

/**
 * Custom repository for User entity with helper methods
 * Provides Rails-like convenience methods while maintaining performance control
 */
@Injectable()
export class UserRepository extends Repository<User> {
  constructor(private dataSource: DataSource) {
    super(User, dataSource.createEntityManager());
  }

  /**
   * Find user by ID with all API keys loaded
   * Usage: const user = await userRepo.findWithApiKeys(id)
   */
  async findWithApiKeys(id: string): Promise<User | null> {
    return this.findOne({
      where: { id },
      relations: ['userApiKeys'],
    });
  }

  /**
   * Find user by ID with all integration tokens loaded
   */
  async findWithIntegrations(id: string): Promise<User | null> {
    return this.findOne({
      where: { id },
      relations: ['integrationTokens'],
    });
  }

  /**
   * Find user by ID with all relations loaded
   * Usage: const user = await userRepo.findWithAllRelations(id)
   */
  async findWithAllRelations(id: string): Promise<User | null> {
    return this.findOne({
      where: { id },
      relations: ['userApiKeys', 'integrationTokens'],
    });
  }

  /**
   * Find all active users with API keys loaded
   */
  async findActiveUsersWithApiKeys(): Promise<User[]> {
    return this.find({
      where: { isActive: true },
      relations: ['userApiKeys'],
    });
  }

  /**
   * Get all users with valid API keys
   */
  async findUsersWithValidApiKeys(): Promise<User[]> {
    return this.createQueryBuilder('user')
      .leftJoinAndSelect('user.userApiKeys', 'keys')
      .where('keys.isValid = :valid', { valid: true })
      .getMany();
  }
}
