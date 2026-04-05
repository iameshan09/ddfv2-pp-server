import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { CUSTOM_COLLECTION_NAME_VAULT_ITEM_VIEW_INVITATION } from '../constants/custom_collection_names.constants';
import { VaultItem } from './vault-item.schema';
import {
  ShareNotifyType,
  SupportedAuthorityUse,
  SupportedInviteeType,
} from '../enums/shared-vitem.enums';
import VaultItemViewInvitationStatus from '../enums/vault-item_view_invitation_status.enum';
import { ExternalUser } from './external-user.schema';

export type VaultItemViewInvitationDocument =
  HydratedDocument<VaultItemViewInvitation>;

@Schema({
  timestamps: true,
  collection: CUSTOM_COLLECTION_NAME_VAULT_ITEM_VIEW_INVITATION,
  autoIndex: true,
})
export class VaultItemViewInvitation {
  @Prop({
    required: true,
    type: Types.ObjectId,
    ref: VaultItem.name,
    index: true,
  })
  doc: Types.ObjectId;

  @Prop({
    required: true,
    ref: ExternalUser.name,
  })
  inviter: Types.ObjectId;

  @Prop({
    required: true,
    trim: true,
    lowercase: true,
    index: true,
  })
  invitee: string;

  @Prop({ required: true })
  inviteeName: string;

  @Prop({ required: true, enum: SupportedInviteeType })
  inviteeType: string;

  @Prop({ required: true, index: true })
  expiresIn: Date;

  @Prop({ required: true })
  maxAttempts: number;

  @Prop({ default: 0 })
  attempt: number;

  @Prop({
    enum: VaultItemViewInvitationStatus,
    default: VaultItemViewInvitationStatus.ACTIVE,
  })
  status: string;

  @Prop({
    required: true,
    enum: ShareNotifyType,
    default: ShareNotifyType.EMAIL,
  })
  notifyBy: string;

  @Prop({ required: true, enum: SupportedAuthorityUse })
  authorityFor: string;

  @Prop({ required: false })
  msg?: string;
}

export const VaultItemViewInvitationSchema = SchemaFactory.createForClass(
  VaultItemViewInvitation,
);

// Add compound indexes for common query patterns
VaultItemViewInvitationSchema.index(
  { invitee: 1, status: 1 },
  { name: 'invitee_status_index' },
);

VaultItemViewInvitationSchema.index(
  { expiresIn: 1, status: 1 },
  { name: 'expiration_status_index' },
);
