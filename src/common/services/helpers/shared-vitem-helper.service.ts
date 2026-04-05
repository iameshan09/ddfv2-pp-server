import { Inject, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import VaultItemViewInvitationStatus from 'src/common/enums/vault-item_view_invitation_status.enum';
import VitemViewInvitationExpiredException from 'src/common/exceptions/http/vitem-view-invitation/vitem-view-invitation-expired.exception';
import VitemViewInvitationNotActiveException from 'src/common/exceptions/http/vitem-view-invitation/vitem-view-invitation-not-active.exception';
import VitemViewInvitationNotFoundException from 'src/common/exceptions/http/vitem-view-invitation/vitem-view-invitation-not-found.exception';
import VitemViewInvitationViewCountExceededException from 'src/common/exceptions/http/vitem-view-invitation/vitem-view-invitation-view-count-exceeded.exception';
import {
  InvitationAccess,
  InvitationAccessDocument,
} from 'src/common/schemas/invitation.access.schema';
import {
  VaultItemViewInvitation,
  VaultItemViewInvitationDocument,
} from 'src/common/schemas/vault-item_view_invitation.schema';
import { toObjectId } from 'src/utils/string.utils';

@Injectable()
class SharedVitemHelperService {
  constructor(
    @InjectModel(VaultItemViewInvitation.name)
    private readonly model: Model<VaultItemViewInvitation>,
    @InjectModel(InvitationAccess.name)
    private readonly invitationAccessModel: Model<InvitationAccess>,
  ) {}

  async findByIdOrThrow(id: string | Types.ObjectId) {
    const invitation = await this.model.findById(toObjectId(id));
    if (!invitation) {
      throw new VitemViewInvitationNotFoundException('Invitation not found');
    }
    return invitation;
  }

  validateInvitation(invitation: VaultItemViewInvitationDocument) {
    if (invitation.status !== VaultItemViewInvitationStatus.ACTIVE) {
      throw new VitemViewInvitationNotActiveException(
        'Invitation no longer valid',
      );
    }
    if (invitation.expiresIn.getTime() < Date.now()) {
      throw new VitemViewInvitationExpiredException('Invitation expired');
    }

    if (invitation.attempt > invitation.maxAttempts) {
      throw new VitemViewInvitationViewCountExceededException(
        'Invitation view count exceeded',
      );
    }
  }

  async findAccessByIdOrThrow(id: string | Types.ObjectId) {
    const result = await this.invitationAccessModel
      .findById(toObjectId(id))
      .populate('invitation');
    if (!result)
      throw new VitemViewInvitationNotFoundException('Invitation not found');
    return result;
  }

  validateInvitationAccess(access: InvitationAccessDocument) {
    if (access.status !== VaultItemViewInvitationStatus.ACTIVE) {
      throw new VitemViewInvitationNotActiveException(
        'Invitation no longer valid',
      );
    }
  }
}

export default SharedVitemHelperService;
