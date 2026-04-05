import { Prop, Schema } from '@nestjs/mongoose';
import { VerifiedEmail } from './verified_email.schema';
import { HydratedDocument, Types } from 'mongoose';
import { PermissionGroup } from '../permission-group.schema';
import { Signer } from '../signer.schema';
import NicVerification from './nic-verification.schema';
import NicVerificationStatus from 'src/common/enums/nic-verification-status.enum';
import PasswordAdded from './password_added.schema';

export type BaseUserDocument = HydratedDocument<BaseUser>;

@Schema()
export class BaseUser {
  @Prop({ trim: true, maxlength: 50 })
  firstName?: string;

  @Prop({ trim: true, maxlength: 50 })
  lastName?: string;

  @Prop({
    trim: true,
    lowercase: true,
    unique: true,
  })
  email: string;

  @Prop({ default: true })
  isActive: boolean;

  @Prop({ default: { isEmailVerified: false } })
  emailVerification: VerifiedEmail;

  @Prop({ default: { isAdded: false } })
  passwordAdded: PasswordAdded;

  @Prop({
    type: NicVerification,
    default: { status: NicVerificationStatus.INITIATED },
  })
  nicVerification: NicVerification;

  @Prop()
  createdAt: Date;

  @Prop()
  updatedAt: Date;

  @Prop({ trim: true })
  password?: string;

  @Prop({ type: Types.ObjectId, ref: Signer.name })
  signer?: Types.ObjectId;
}
