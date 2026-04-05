import VitemViewInvitationExceptionType from 'src/common/enums/exceptions/vitem_view_invitation_exception_types.enum';
import { NotFoundException } from '../not-found.exception';

class VitemViewInvitationNotFoundException extends NotFoundException {
  constructor(
    message: string,
    type: string = VitemViewInvitationExceptionType.VITEM_VIEW_INVITATION_NOT_FOUND,
  ) {
    super(message, type);
  }
}

export default VitemViewInvitationNotFoundException;
