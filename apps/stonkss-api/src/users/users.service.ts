import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './entities/user.entity';

type UserUpdateData = Partial<Pick<User, 'firstName' | 'lastName' | 'isActive' | 'communityId'>>;

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
  ) {}

  async findAll(): Promise<User[]> {
    return this.userRepository.find();
  }

  async findOne(id: string): Promise<User | null> {
    return this.userRepository.findOneBy({ id });
  }

  async create(firstName: string, lastName: string): Promise<User> {
    const user = this.userRepository.create({ firstName, lastName });
    return this.userRepository.save(user);
  }

  async update(id: string, updateData: UserUpdateData): Promise<User | null> {
    await this.userRepository.update(id, updateData);
    return this.userRepository.findOneBy({ id });
  }

  async remove(id: string): Promise<boolean> {
    const result = await this.userRepository.delete(id);
    return (result.affected ?? 0) > 0;
  }
}
