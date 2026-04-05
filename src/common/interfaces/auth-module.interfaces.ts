import { BaseUser, BaseUserDocument } from '../schemas/common/base_user.schema';
import { MongoPlainJsObject } from '../types/mongoose.types';
import { PlainBaseUserDocument } from './base-user-schema.interfaces';
import ClientSession from './client-side-user-session.interface';

interface SignInResponse {
  session: ClientSession;
  token: string;
}

interface AuthenticatedUser extends PlainBaseUserDocument {
  sessionId: string;
}

export { SignInResponse, AuthenticatedUser };
