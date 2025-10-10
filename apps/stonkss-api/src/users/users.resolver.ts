import { Resolver, Query, Mutation, Args, Int } from '@nestjs/graphql';
import { UserType } from './user.type';
import { UsersService } from './users.service';
import { CreateUserInput } from './dto/create-user.input';
import { UpdateUserInput } from './dto/update-user.input';

@Resolver(() => UserType)
export class UsersResolver {
  constructor(private usersService: UsersService) {}

  @Query(() => [UserType])
  async users(): Promise<UserType[]> {
    return this.usersService.findAll();
  }

  @Query(() => UserType, { nullable: true })
  async user(@Args('id', { type: () => Int }) id: number): Promise<UserType | null> {
    return this.usersService.findOne(id);
  }

  @Mutation(() => UserType)
  async createUser(@Args('createUserInput') createUserInput: CreateUserInput): Promise<UserType> {
    return this.usersService.create(createUserInput.firstName, createUserInput.lastName);
  }

  @Mutation(() => UserType, { nullable: true })
  async updateUser(
    @Args('updateUserInput') updateUserInput: UpdateUserInput,
  ): Promise<UserType | null> {
    const { id, ...updateData } = updateUserInput;
    return this.usersService.update(id, updateData);
  }

  @Mutation(() => Boolean)
  async deleteUser(@Args('id', { type: () => Int }) id: number): Promise<boolean> {
    return this.usersService.remove(id);
  }
}
