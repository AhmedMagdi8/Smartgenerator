import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

@Schema({ autoIndex: false })
export class AuthSession {
  @Prop({ type: String, required: true })
  _id: string;

  @Prop({ required: true })
  userId: string;

  @Prop({ required: true, default: Date.now })
  createdAt: Date;

  @Prop({ required: true, expires: 0 })
  expiresAt: Date;

  @Prop({ type: Date })
  endedAt?: Date;
}

export const AuthSessionSchema = SchemaFactory.createForClass(AuthSession);
