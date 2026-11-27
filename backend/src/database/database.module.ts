import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';

@Module({
  imports: [
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const uri = config.get<string>('MONGODB_URI')?.trim();

        if (!uri || !/^mongodb(?:\+srv)?:\/\//.test(uri)) {
          throw new Error('Set MONGODB_URI to a valid MongoDB connection URI.');
        }

        return { uri, serverSelectionTimeoutMS: 5000, retryAttempts: 2 };
      },
    }),
  ],
})
export class DatabaseModule {}
