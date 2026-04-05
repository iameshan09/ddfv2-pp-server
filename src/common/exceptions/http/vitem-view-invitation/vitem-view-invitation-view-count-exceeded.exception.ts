import VitemViewInvitationExceptionType from 'src/common/enums/exceptions/vitem_view_invitation_exception_types.enum';
import { ForbiddenException } from '../forbidden.exception';

class VitemViewInvitationViewCountExceededException extends ForbiddenException {
  constructor(
    message: string,
    type: string = VitemViewInvitationExceptionType.VITEM_VIEW_INVITATION_VIEW_COUNT_EXCEEDED,
  ) {
    super(message, type);
  }
}

export default VitemViewInvitationViewCountExceededException;
