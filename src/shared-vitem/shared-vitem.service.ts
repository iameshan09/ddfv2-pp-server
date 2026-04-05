import { Injectable } from '@nestjs/common';
import { AuthenticatedRequest } from 'src/common/interfaces/requests.interfaces';
import PublishDocumentInvitationDto from './dto/publish.dto';
import VaultItemHelperService from 'src/common/services/helpers/vault-item.helper.service';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import {
  VaultItemViewInvitation,
  VaultItemViewInvitationDocument,
} from 'src/common/schemas/vault-item_view_invitation.schema';
import { ClientSession, Connection, Model } from 'mongoose';
import { InjectQueue } from '@nestjs/bull';
import SystemQueueEnum from 'src/common/enums/system.queues.enum';
import { Queue } from 'bull';
import { ExternalUser } from 'src/common/schemas/external-user.schema';
import { ExternalUserHelper } from 'src/common/services/helpers/external-user.helper';
import {
  IOtpMailContext,
  IVaultItemViewInvitationMailContext,
} from 'src/common/interfaces/mail-contexts.interface';
import { MailSubjectEnum, MailTemplateEnum } from 'src/common/enums/mails.enum';
import EnvVariableService from 'src/common/services/env-variable.service';
import { MongoPlainJsObject } from 'src/common/types/mongoose.types';
import { TMailerQueueJob } from 'src/common/types/queue.types';
import Mail from 'nodemailer/lib/mailer';
import { WinstonLoggerService } from 'src/common/services/winston-logger.service';
import { DocumentShareInvitationPayload } from './types/share.token.types';
import CryptoService from 'src/common/services/crypto.service';
import { PublicInvitation } from './types/public-invitation.type';
import { SupportedAuthorityUseMap } from 'src/common/enums/shared-vitem.enums';
import VitemViewInvitationInvalidTokenException from 'src/common/exceptions/http/vitem-view-invitation/vitem-view-invitation-invalid-token.exception';
import { isOfType } from 'src/utils/object.utils';
import SharedVitemHelperService from 'src/common/services/helpers/shared-vitem-helper.service';
import { OTPService } from 'src/common/services/otp.service';
import { InvitationAccessDto, ShareDocumentDto } from './types/access.dto';
import OtpInvalidException from 'src/common/exceptions/http/common/otp-invalid.exception';
import { InvitationAccess } from 'src/common/schemas/invitation.access.schema';
import { toObjectId } from 'src/utils/string.utils';

@Injectable()
export class SharedVitemService {
  constructor(
    private readonly vItemHelperService: VaultItemHelperService,
    @InjectModel(VaultItemViewInvitation.name)
    private readonly model: Model<VaultItemViewInvitation>,
    @InjectQueue(SystemQueueEnum.MailerQ) private mailerQ: Queue,
    private readonly userHelperService: ExternalUserHelper,
    private readonly env: EnvVariableService,
    private readonly logger: WinstonLoggerService,
    private readonly cryptoService: CryptoService,
    private readonly sharedVitemHelperService: SharedVitemHelperService,
    private readonly otpService: OTPService,
    @InjectConnection() private readonly connection: Connection,
    @InjectModel(InvitationAccess.name)
    private readonly invitationAccessModel: Model<InvitationAccess>,
  ) {}

  private async sendInvitationMail(
    invitation: MongoPlainJsObject<VaultItemViewInvitation>,
  ) {
    const owner = await this.userHelperService.findByIdOrThrow(
      invitation.inviter,
    );
    const inviter = `${owner.firstName} ${owner.lastName}`;
    const payload: DocumentShareInvitationPayload = {
      id: invitation._id,
    };

    const token = this.cryptoService.encrypt(JSON.stringify(payload));
    const context: IVaultItemViewInvitationMailContext = {
      subject: MailSubjectEnum.VAULT_ITEM_VIEW_INVITATION,
      invitee: invitation.inviteeName,
      inviter,
      href: `${this.env.getExternalClientAppBaseUrl()}/document/share/${token}`,
      sender: inviter,
    };
    const mailerQJobData: TMailerQueueJob['data'] = {
      to: invitation.invitee,
      subject: MailSubjectEnum.VAULT_ITEM_VIEW_INVITATION,
      template: MailTemplateEnum.VAULT_ITEM_VIEW_INVITATION,
      context,
    };
    return this.mailerQ.add(mailerQJobData);
  }

  async publishInvitation(
    { user }: AuthenticatedRequest,
    body: PublishDocumentInvitationDto,
  ) {
    const vItem = await this.vItemHelperService.findByIntRefAndOwnerOrThrow(
      body.id,
      user._id,
    );

    const invitationDocument = new this.model({
      doc: vItem._id,
      inviter: user._id,
      invitee: body.invitee,
      inviteeName: body.inviteeName,
      inviteeType: body.inviteeType,
      expiresIn: new Date(body.expiresIn),
      maxAttempts: body.maxAttempts,
      authorityFor: body.authorityFor,
      msg: body.msg,
      notifyBy: body.notifyBy,
    });

    await invitationDocument.save();

    const invitation = invitationDocument.toObject();

    await this.sendInvitationMail(invitation);

    return invitation;
  }

  private getInvitationPaloadFromToken(token: string) {
    try {
      const decrypted = this.cryptoService.decrypt(token);
      const payload = JSON.parse(decrypted);
      const isValid = isOfType<DocumentShareInvitationPayload>(payload, {
        id: 'string',
      });
      if (!isValid) throw new Error('Invalid Token');
      return payload;
    } catch (err) {
      throw new VitemViewInvitationInvalidTokenException('Invalid Token');
    }
  }

  private async getInvitationFromToken(token: string) {
    const payload = this.getInvitationPaloadFromToken(token);
    const invitation = await this.sharedVitemHelperService.findByIdOrThrow(
      payload.id,
    );
    this.sharedVitemHelperService.validateInvitation(invitation);
    return invitation;
  }

  async getInvitationData(token: string): Promise<PublicInvitation> {
    const invitation = await this.getInvitationFromToken(token);
    return {
      authorized: invitation.invitee,
      expiresIn: invitation.expiresIn,
      remainingAttempts: invitation.maxAttempts - invitation.attempt,
      purpose: SupportedAuthorityUseMap[invitation.authorityFor],
    };
  }

  async processRequestGrant(token: string) {
    const invitation = await this.getInvitationFromToken(token);
    const { otp } = await this.otpService.generate(invitation.invitee, token);
    const context: IOtpMailContext = {
      from: 'DDFV2 Support Team',
      otp,
      receiverName: invitation.inviteeName,
      subject: MailSubjectEnum.OTP,
    };
    const mailerQJobData: TMailerQueueJob['data'] = {
      to: invitation.invitee,
      subject: MailSubjectEnum.OTP,
      template: MailTemplateEnum.OTP,
      context,
    };
    return this.mailerQ.add(mailerQJobData);
  }

  async verifyAccessGrant(token: string, dto: InvitationAccessDto) {
    const invitation = await this.getInvitationFromToken(token);

    const verified = await this.otpService.verify(token, dto.otp);
    if (invitation.invitee.toLowerCase() !== verified.toLowerCase()) {
      throw new OtpInvalidException('Invalid Otp');
    }
    const session = await this.connection.startSession();
    try {
      session.startTransaction();
      const access = await new this.invitationAccessModel({
        invitation: invitation._id,
        deviceFingerprint: dto.fingerprint,
        expiresIn: new Date(Date.now() + 24 * 60 * 60 * 1000),
      }).save({ session });

      await this.model.findByIdAndUpdate(
        invitation._id,
        {
          $inc: { attempt: 1 },
        },
        { session },
      );
      await session.commitTransaction();
      const accessPayload: DocumentShareInvitationPayload = {
        id: access._id,
      };
      return this.cryptoService.encrypt(JSON.stringify(accessPayload));
    } catch (error) {
      await session?.abortTransaction();
      throw error;
    } finally {
      session?.endSession();
    }
  }

  private async getInvitationAccessFromToken(
    token: string,
    fingerprint: string,
  ) {
    const payload = this.getInvitationPaloadFromToken(token);
    const access = await this.sharedVitemHelperService.findAccessByIdOrThrow(
      payload.id,
    );
    this.sharedVitemHelperService.validateInvitationAccess(access);
    const invitation =
      access.invitation as unknown as VaultItemViewInvitationDocument;
    this.sharedVitemHelperService.validateInvitation(invitation);

    return invitation;
  }

  async viewSharedDoc(token: string, dto: ShareDocumentDto) {
    const invitation = await this.getInvitationAccessFromToken(
      token,
      dto.fingerprint,
    );
    const docDocument = await this.vItemHelperService.findByIdOrThrow(
      toObjectId(invitation.doc),
    );
    const doc = docDocument.toObject();
    return this.vItemHelperService.getViewablePayload(doc);
  }
}
