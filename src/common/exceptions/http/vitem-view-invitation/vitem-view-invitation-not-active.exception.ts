import VitemViewInvitationExceptionType from 'src/common/enums/exceptions/vitem_view_invitation_exception_types.enum';
import { ForbiddenException } from '../forbidden.exception';

class VitemViewInvitationNotActiveException extends ForbiddenException {
  constructor(
    message: string,
    type: string = VitemViewInvitationExceptionType.VITEM_VIEW_INVITATION_NOT_ACTIVE,
  ) {
    super(message, type);
  }
}

export default VitemViewInvitationNotActiveException;
