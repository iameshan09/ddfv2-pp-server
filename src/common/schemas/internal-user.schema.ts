import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { CUSTOM_COLLECTION_NAME_INTERNAL_USER } from '../constants/custom_collection_names.constants';
import { BaseUser } from './common/base_user.schema';
import { HydratedDocument, Types } from 'mongoose';
import { InternalUserType } from '../enums/user-type.enum';

export type InternalUserDocument = HydratedDocument<InternalUser>;

@Schema({ timestamps: true, collection: CUSTOM_COLLECTION_NAME_INTERNAL_USER })
export class InternalUser extends BaseUser {
  @Prop({ enum: InternalUserType, default: InternalUserType.Regular })
  type: InternalUserType;
}

export const InternalUserSchema = SchemaFactory.createForClass(InternalUser);
