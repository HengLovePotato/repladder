import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UpdateProfileDto } from './dto/user.dto';
import { User } from './user.entity';

@Injectable()
export class UsersService {
  constructor(@InjectRepository(User) private readonly users: Repository<User>) {}

  async findById(id: string): Promise<User> {
    const user = await this.users.findOneBy({ id });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  findByEmailWithPassword(email: string): Promise<User | null> {
    return this.users
      .createQueryBuilder('u')
      .addSelect('u.passwordHash')
      .where('u.email = :email', { email: email.trim().toLowerCase() })
      .getOne();
  }

  async emailExists(email: string): Promise<boolean> {
    return this.users.exists({ where: { email: email.trim().toLowerCase() } });
  }

  async create(input: { email: string; passwordHash: string; displayName: string }): Promise<User> {
    const user = this.users.create({
      email: input.email.trim().toLowerCase(),
      passwordHash: input.passwordHash,
      displayName: input.displayName.trim(),
    });
    const saved = await this.users.save(user);
    return this.findById(saved.id);
  }

  async update(id: string, dto: UpdateProfileDto): Promise<User> {
    const user = await this.findById(id);
    if (dto.displayName !== undefined) user.displayName = dto.displayName.trim();
    if (dto.weeklyGoal !== undefined) user.weeklyGoal = dto.weeklyGoal;
    if (dto.timezone !== undefined) user.timezone = dto.timezone;
    await this.users.save(user);
    return this.findById(id);
  }
}
