import { Injectable, type OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { mongo, type Model, type Types } from 'mongoose';
import type { UserProfile } from '../interfaces/user-profile.interface.js';
import { User } from '../schemas/user.schema.js';

@Injectable()
export class UsersRepository implements OnModuleInit {
  constructor(@InjectModel(User.name) private readonly users: Model<User>) {}

  async onModuleInit(): Promise<void> {
    await this.users.createIndexes();
  }

  async create(user: User): Promise<UserProfile | null> {
    try {
      return this.toProfile(await this.users.create(user));
    } catch (error) {
      if (error instanceof mongo.MongoServerError && error.code === 11000) {
        return null;
      }
      throw error;
    }
  }

  async findCredentialsByEmail(
    email: string,
  ): Promise<(UserProfile & { passwordHash: string }) | null> {
    const user = await this.users
      .findOne({ email })
      .select('+passwordHash')
      .lean()
      .exec();
    return user && { ...this.toProfile(user), passwordHash: user.passwordHash };
  }

  async findById(id: string): Promise<UserProfile | null> {
    const user = await this.users.findById(id).lean().exec();
    return user && this.toProfile(user);
  }

  private toProfile(user: {
    _id: Types.ObjectId;
    email: string;
    name: string;
  }): UserProfile {
    return { id: user._id.toHexString(), email: user.email, name: user.name };
  }
}
