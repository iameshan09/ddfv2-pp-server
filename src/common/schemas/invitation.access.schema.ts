import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { CUSTOM_COLLECTION_NAME_VITEM_INVITATION_ACCESS } from '../constants/custom_collection_names.constants';
import { VaultItemViewInvitation } from './vault-item_view_invitation.schema';
import VaultItemViewInvitationStatus from '../enums/vault-item_view_invitation_status.enum';

export type InvitationAccessDocument = HydratedDocument<InvitationAccess>;

@Schema({
  timestamps: true,
  collection: CUSTOM_COLLECTION_NAME_VITEM_INVITATION_ACCESS,
})
export class InvitationAccess {
  @Prop({
    required: true,
    type: Types.ObjectId,
    ref: VaultItemViewInvitation.name,
    index: true,
  })
  invitation: Types.ObjectId;

  @Prop({
    required: true,
    trim: true,
  })
  deviceFingerprint: string;

  @Prop({ required: true, index: true })
  expiresIn: Date;

  @Prop({
    enum: VaultItemViewInvitationStatus,
    default: VaultItemViewInvitationStatus.ACTIVE,
  })
  status: string;
}

export const InvitationAccessSchema =
  SchemaFactory.createForClass(InvitationAccess);
