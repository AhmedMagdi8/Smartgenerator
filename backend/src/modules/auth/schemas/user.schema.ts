import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';

@Schema({ autoIndex: false })
export class User {
  @Prop({ required: true, unique: true })
  email: string;

  @Prop({ required: true })
  name: string;

  @Prop({ required: true, select: false })
  passwordHash: string;
}

export const UserSchema = SchemaFactory.createForClass(User);
