import VitemViewInvitationExceptionType from 'src/common/enums/exceptions/vitem_view_invitation_exception_types.enum';
import { ForbiddenException } from '../forbidden.exception';

class VitemViewInvitationExpiredException extends ForbiddenException {
  constructor(
    message: string,
    type: string = VitemViewInvitationExceptionType.VITEM_VIEW_INVITATION_EXPIRED,
  ) {
    super(message, type);
  }
}

export default VitemViewInvitationExpiredException;
