import { BaseUser, BaseUserDocument } from '../schemas/common/base_user.schema';
import { PermissionGroup } from '../schemas/permission-group.schema';
import { MongoPlainJsObject } from '../types/mongoose.types';
import { SignerReducedV1 } from './signer-schema.interfaces';

interface BaseUserWithPermissionGroups
  extends Omit<MongoPlainJsObject<BaseUser>, 'permissionGroups'> {
  permissionGroups: MongoPlainJsObject<PermissionGroup>[];
}

type AuthUserWithoutSessionId = MongoPlainJsObject<BaseUser>;

interface PlainBaseUserDocument extends MongoPlainJsObject<BaseUser> {}


interface BaseUserReducedV2
  extends Pick<
    BaseUserDocument,
    '_id' | 'firstName' | 'lastName' | 'email' | 'nicVerification'
  > {
  signer?: SignerReducedV1;
}

interface BaseUserReducedV1
  extends Pick<BaseUserDocument, '_id' | 'firstName' | 'lastName' | 'email'> {}

export {
  BaseUserWithPermissionGroups,
  BaseUserReducedV2,
  BaseUserReducedV1,
  PlainBaseUserDocument,
  AuthUserWithoutSessionId,
};
