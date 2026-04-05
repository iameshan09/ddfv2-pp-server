import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { CUSTOM_COLLECTION_NAME_EXTERNAL_USER } from '../constants/custom_collection_names.constants';
import { BaseUser } from './common/base_user.schema';
import { HydratedDocument, Types } from 'mongoose';
import { PermissionGroup } from './permission-group.schema';

export type ExternalUserDocument = HydratedDocument<ExternalUser>;

@Schema({ timestamps: true, collection: CUSTOM_COLLECTION_NAME_EXTERNAL_USER })
export class ExternalUser extends BaseUser {}

export const ExternalUserSchema = SchemaFactory.createForClass(ExternalUser);
