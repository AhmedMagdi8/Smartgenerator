import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { MongooseModule } from '@nestjs/mongoose';
import { seconds, ThrottlerModule } from '@nestjs/throttler';
import { RedisModule } from '../redis/redis.module.js';
import { createJwtOptions } from './auth.config.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { AuthSessionsRepository } from './repositories/auth-sessions.repository.js';
import { UsersRepository } from './repositories/users.repository.js';
import {
  AuthSession,
  AuthSessionSchema,
} from './schemas/auth-session.schema.js';
import { User, UserSchema } from './schemas/user.schema.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema },
      { name: AuthSession.name, schema: AuthSessionSchema },
    ]),
    RedisModule,
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: createJwtOptions,
    }),
    ThrottlerModule.forRoot([{ ttl: seconds(60), limit: 10 }]),
  ],
  controllers: [AuthController],
  providers: [AuthService, UsersRepository, AuthSessionsRepository],
})
export class AuthModule {}
