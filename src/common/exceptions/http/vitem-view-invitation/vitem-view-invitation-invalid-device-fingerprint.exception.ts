import VitemViewInvitationExceptionType from 'src/common/enums/exceptions/vitem_view_invitation_exception_types.enum';
import { ForbiddenException } from '../forbidden.exception';
import { de } from 'zod/v4/locales/index.cjs';

class VitemViewInvitationInvalidDeviceFingerprintException extends ForbiddenException {
  constructor(
    message: string,
    type: string = VitemViewInvitationExceptionType.VITEM_VIEW_INVITATION_INVALID_DEVICE_FINGERPRINT,
  ) {
    super(message, type);
  }
}

export default VitemViewInvitationInvalidDeviceFingerprintException;
