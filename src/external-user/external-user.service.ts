import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { ExternalUserHelper } from 'src/common/services/helpers/external-user.helper';
import {
  ExternalOnboardMailContext,
  ExternalUserRegistrationCalldata,
} from './interfaces/register.interface';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import {
  ExternalUser,
  ExternalUserDocument,
} from 'src/common/schemas/external-user.schema';
import { Connection, FilterQuery, Model, Types } from 'mongoose';
import CreateExternalUserDto from './dtos/create.dto';
import BaseUserCredentialsDto from 'src/common/dtos/base-user-credentials.dto';
import { AuthService } from 'src/common/services/auth/auth.service';
import PermissionGroupHelper from 'src/common/services/helpers/permission-group-helper.service';
import { JwtUtilService } from 'src/common/services/jwt-util.service';
import { JwtAction } from 'src/common/enums/jwt.action.enum';
import expireIns from 'src/common/constants/expires-ins';
import {
  getExternalUserOnboardView,
  getExternalUserVerificationView,
  getPlatformEnrolmentView,
  getPlatformLoginView,
} from 'src/utils/views.utils';
import { ConfigService } from '@nestjs/config';
import mailSenders from 'src/common/constants/mail-senders';
import { TMailerQueueJob } from 'src/common/types/queue.types';
import { MailSubjectEnum, MailTemplateEnum } from 'src/common/enums/mails.enum';
import { InjectQueue } from '@nestjs/bull';
import SystemQueueEnum from 'src/common/enums/system.queues.enum';
import { Queue } from 'bull';
import UserRolesDto from 'src/common/dtos/user-roles.dto';
import { ActionTokenRequest, AuthenticatedRequest } from 'src/common/interfaces/requests.interfaces';
import AccountDeactivateException from 'src/common/exceptions/http/base-user/base-useraccount-deactivate.exception';
import PasswordAlreadyAddedException from 'src/common/exceptions/http/base-user/base-user-password-already-added.exception';
import { hashPassword } from 'src/utils/bcrypt.utils';
import BasicPaginationDto from 'src/common/dtos/basic-pagination.dto';
import { createCaseInsensitiveExactMatchRegex } from 'src/utils/regex.utils';
import BaseUserSelfUpdateDto from 'src/common/dtos/base-user-self-update.dto';
import { generateRandomV4 } from 'src/utils/helper.utils';
import { getFileExtensionFromOriginalName } from 'src/utils/file.utils';
import { S3Bucket } from 'src/common/enums/s3_bucket.enum';
import S3Service from 'src/common/services/s3.service';
import SignerHelperService from 'src/common/services/helpers/signer-helper.service';
import { Signer, SignerDocument } from 'src/common/schemas/signer.schema';
import { PublisherService } from 'src/common/services/publisher.service';
import { ExternalUserEvents } from './enum/events';
import {
  IExternalUserAttachmentMessage,
  IExternalUserEmailVerifiedEvent,
  IExternalUserKYCUpdateEvent,
  IExternalUserSignatureUpdateEvent,
} from './interfaces/events.interface';
import PlatformRegistrationDto from './dtos/register.dto';
import NicVerificationStatus from 'src/common/enums/nic-verification-status.enum';
import BaseUserKycVerificationRequiredException from 'src/common/exceptions/http/base-user/base-user-kyc-verification-required.exception';
import { CustomAnalysisType } from 'src/common/enums/custom-kyc-types.enum';
import KYCFiles from 'src/common/interfaces/kyc.interfaces';
import DocumentAnalyzeFiles from 'src/common/interfaces/document-analyse-files';
import { KYC_DOC_BACK_SUFFIX, KYC_DOC_FRONT_SUFFIX, TEXTRACTION_SUFFIX } from 'src/common/constants/suffixes';
import KYCDataRequest from 'src/common/dtos/KycData.dto';
import { KYCCachedData, KYCStatusResponse } from 'src/external-user/interfaces/kyc.interfaces';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';
import { DefaultKYCCacheTiming } from 'src/common/enums/kyc-caching-times';
import FaceRekognitionService from 'src/common/services/face-rekognition.service';
import BaseUserKYCSessionTimeoutException from 'src/common/exceptions/http/base-user/base-user-kyc-session-timeout.exception';
import KYCSessionRequest from 'src/common/dtos/kyc-session.dto';
import { AnalyzedDocResult } from 'src/common/types/textextraction.types';
import TextractionService from 'src/common/services/textextraction/textraction.service';
import CommonDocumentAnalyseDto from 'src/common/dtos/document-anylyse.dto';

@Injectable()
export class ExternalUserService {
  private clientapplication: string | undefined;
  private serverapplication: string | undefined;
  constructor(
    private readonly config: ConfigService,
    private readonly externalUserHelper: ExternalUserHelper,
    private readonly permissionGroupHelper: PermissionGroupHelper,
    private readonly authService: AuthService,
    private readonly jwtUtils: JwtUtilService,
    private readonly s3Service: S3Service,
    private readonly signerHelper: SignerHelperService,
    private readonly publisherService: PublisherService,
    private readonly faceRekognitionService: FaceRekognitionService,
    private readonly textractionService: TextractionService,
    @InjectConnection() private readonly connection: Connection,
    @InjectModel(ExternalUser.name) private readonly model: Model<ExternalUser>,
    @InjectModel(Signer.name) private readonly signerModel: Model<Signer>,
    @InjectQueue(SystemQueueEnum.MailerQ) private mailerQ: Queue,
    @Inject(CACHE_MANAGER) private readonly cacheManager: Cache
  ) {
    this.clientapplication = config.get<string>('SYSTEM_EXT_CLIENT_APP');
    this.serverapplication = config.get<string>('SYSTEM_SERVER_APP');
  }

  async getWithoutPagination() {
    return this.model.aggregate([
      {
        $project: {
          id: '$_id',
          firstName: 1,
          lastName: 1,
          email: 1,
          isActive: 1,
          emailVerification: 1,
          permissionGroups: 1,
          nicVerification: 1,
          createdAt: 1,
          updatedAt: 1,
          signer: 1,
          _id: 0,
        },
      },
    ]);
  }

  async get(q: BasicPaginationDto) {
    const { skip, limit } = q;
    const filter: FilterQuery<Omit<ExternalUserDocument, 'password'>> = {};
    if (q.search) {
      const $regex = createCaseInsensitiveExactMatchRegex(q.search);
      filter.$or = [
        { firstName: { $regex } },
        { lastName: { $regex } },
        { email: { $regex } },
      ];
    }
    const query = this.model
      .find(filter)
      .sort({ createdAt: -1 })
      .select('-password');
    if (skip) query.skip(skip);
    if (limit) query.limit(limit);
    const [total, data] = await Promise.all([
      this.model.countDocuments(filter),
      query.exec(),
    ]);
    return {
      data,
      total,
    };
  }

  async create(dto: CreateExternalUserDto) {
    return await this.register(this.mapDtoToRegister(dto));
  }

  private async queueVerificationEmail(user: ExternalUserDocument) {
    const token = this.jwtUtils.encode({
      sub: user._id.toString(),
      action: JwtAction.EMAIL_VERIFICATION,
      expierdIn: expireIns.externalUserVerification,
    });
    const view = getExternalUserVerificationView(token);
    const context: ExternalOnboardMailContext = {
      recipient: user.firstName + ' ' + user.lastName,
      from: mailSenders.default,
      href: `${this.serverapplication}${view}`,
    };
    const mail: TMailerQueueJob['data'] = {
      context,
      subject: MailSubjectEnum.EXTERNAL_USER_ONBOARD,
      template: MailTemplateEnum.EXTERNAL_USER_ONBOARD,
      to: user.email || '',
    };
    await this.mailerQ.add(mail);
  }

  private async register(data: ExternalUserRegistrationCalldata) {
    await this.externalUserHelper.validateRegistration(data.email);
    await this.permissionGroupHelper.findMultipleByIdOrThrow(
      data.permissionGroups,
    );
    const user = await new this.model({
      firstName: data.firstName,
      lastName: data.lastName,
      email: data.email,
      permissionGroups: data.permissionGroups,
    }).save();
    await this.queueVerificationEmail(user);
    return true;
  }

  private mapDtoToRegister(
    dto: CreateExternalUserDto,
  ): ExternalUserRegistrationCalldata {
    const { firstName, lastName, email, permissionGroups } = dto;
    return {
      firstName,
      lastName,
      email,
      permissionGroups: permissionGroups.map((id) => new Types.ObjectId(id)),
    };
  }

  async signIn(body: BaseUserCredentialsDto) {
    return this.authService.externalUserSignIn(body);
  }

  async manageRoles(id: string, body: UserRolesDto) {
    const user = await this.externalUserHelper.findByIdOrThrow(id);
    // const ids = await this.permissionGroupHelper.validateRoleGrant(
    //   body.roles,
    //   user.permissionGroups,
    // );
    // user.permissionGroups = ids;
    await user.save();
    return true;
  }

  async selfUpdate(
    req: AuthenticatedRequest,
    body: BaseUserSelfUpdateDto,
    file?: Express.Multer.File,
  ) {
    let signature_src: string | undefined;
    if (file) {
      const fileKey = `${req.user._id}_signature_${generateRandomV4()}.${getFileExtensionFromOriginalName(file.originalname)}`;
      signature_src = await this.s3Service.getSingleFileUrlAsync(
        file.buffer,
        S3Bucket.PUBLIC,
        fileKey,
      );
    }
    const session = await this.connection.startSession();
    try {
      session.startTransaction();
      const user = await this.externalUserHelper.findByIdOrThrow(req.user._id);
      user.firstName = body.firstName;
      user.lastName = body.lastName;
      if (signature_src) {
        let signer: SignerDocument | undefined;
        if (user.signer) {
          signer = await this.signerHelper.findByIdOrThrow(user.signer);
          signer.signature_src = signature_src;
        } else {
          signer = new this.signerModel({
            signature_src,
          });
        }
        await signer.save({ session });
        user.signer = signer._id;
        this.publisherService.publishEvent<IExternalUserSignatureUpdateEvent>(
          ExternalUserEvents.EXTERNAL_USER_SIGNATURE_UPDATE,
          {
            externalUserId: user._id.toString(),
            url: signature_src || '',
          },
        );
      }
      await user.save({ session });
      await session.commitTransaction();
    } catch (e) {
      await session.abortTransaction();
      throw e;
    } finally {
      await session.endSession();
    }
    return true;
  }

  // Updated Endpoint - DDFV2 Vault Platform Related Endpoints Start Here
  async inviteUserToVaultPlatform(email: string) {
    const token = this.jwtUtils.encode({
      sub: email,
      action: JwtAction.PLATFORM_ENROLMENT,
      expierdIn: expireIns.platformEnrolment,
    });
    const view = getPlatformEnrolmentView(token);
    const context: ExternalOnboardMailContext = {
      recipient: 'User',
      from: mailSenders.default,
      href: `${this.serverapplication}${view}`,
    };
    const mail: TMailerQueueJob['data'] = {
      context,
      subject: MailSubjectEnum.EXTERNAL_USER_ONBOARD,
      template: MailTemplateEnum.EXTERNAL_USER_ONBOARD,
      to: email,
    };
    await this.mailerQ.add(mail);
  }

  private async initExternalUserForPlatformEnrolment(email: string) {
    return await new this.model({
      email,
      emailVerification: { isEmailVerified: true, verifiedAt: new Date() },
      isActive: false,
    }).save();
  }

  private async updateRecordAndBuildRedirectionUrl(
    exist: ExternalUserDocument | null,
    email: string,
  ): Promise<string> {
    let user = exist;
    let requiresPasswordSetup = false;

    if (!user) {
      user = await this.initExternalUserForPlatformEnrolment(email);
      // need to sync with other instances
      this.publisherService.publishEvent<IExternalUserAttachmentMessage>(
        ExternalUserEvents.EXTERNAL_USER_ATTACHMENT,
        { externalUserEmail: user.email, attachmentId: user._id.toString() },
      );
      requiresPasswordSetup = true;
    }

    if (user && !user.isActive) {
      requiresPasswordSetup = true;
    }

    if (requiresPasswordSetup) {
      const refreshToken = this.jwtUtils.encode({
        sub: user._id.toString(),
        action: JwtAction.PASSWORD_SETUP,
        expierdIn: expireIns.passwordReset,
      });

      return `${this.clientapplication}${getExternalUserOnboardView(refreshToken)}`;
    }

    return `${this.clientapplication}${getPlatformLoginView()}`;
  }

  async verifyEmail({ auth }: ActionTokenRequest) {
    const user = await this.externalUserHelper.findByEmailOrNull(auth.sub);
    this.publisherService.publishEvent<IExternalUserEmailVerifiedEvent>(
      ExternalUserEvents.EXTERNAL_USER_EMAIL_VERIFIED,
      { externalUserEmail: auth.sub },
    );
    return await this.updateRecordAndBuildRedirectionUrl(user, auth.sub);
  }

  private async activatePlatformAccount(
    user: ExternalUserDocument,
    dto: PlatformRegistrationDto,
  ) {
    const hashed = await hashPassword(dto.password);
    user.password = hashed;
    user.passwordAdded = {
      isAdded: true,
      lastPasswordResetAt: new Date(),
    };
    user.firstName = dto.firstName;
    user.lastName = dto.lastName;
    user.isActive = true;
    return await user.save();
  }

  async setupAccount(
    dto: PlatformRegistrationDto,
    { auth }: ActionTokenRequest,
  ) {
    console.log('Setting up account for user:', auth.sub);
    const user = await this.externalUserHelper.findByIdOrThrow(auth.sub);
    if (!user.emailVerification.isEmailVerified) {
      throw new AccountDeactivateException(
        'Your email is not verified. Please verify your email to continue.',
      );
    }
    if (user.isActive) {
      throw new PasswordAlreadyAddedException(
        'You have already added a password. Please login to continue.',
      );
    }
    await this.activatePlatformAccount(user, dto);
    return;
  }

  private validateKycVerification(user: ExternalUserDocument) {
    if (user.nicVerification.status === NicVerificationStatus.VERIFIED) {
      throw new BaseUserKycVerificationRequiredException('KYC verification is already completed.');
    }
  }

  private validateKYCRegistration(user: ExternalUserDocument, type: CustomAnalysisType, files: KYCFiles) {
    this.validateKycVerification(user);
    if (type === CustomAnalysisType.NIC) {
      if (!files.documentFront.length || !files.documentBack.length) {
        throw new BadRequestException('Missing Document Attachments')
      }
    } else {
      if (!files.documentFront.length) {
        throw new BadRequestException('Missing Document Attachments')
      }
    }
  }

  private async uploadKYCDocuments(
    userId: Types.ObjectId | string,
    files: KYCFiles | DocumentAnalyzeFiles
  ) {
    const keyPrefix = userId.toString();
    const frontKey = `${keyPrefix}${KYC_DOC_FRONT_SUFFIX}`;

    const tasks = [
      this.s3Service.uploadSingle(
        frontKey,
        files.documentFront[0].buffer,
        S3Bucket.PRIVATE
      ),
    ];

    let backKey: string | undefined;
    if ('documentBack' in files && files.documentBack?.[0]) {
      backKey = `${keyPrefix}${KYC_DOC_BACK_SUFFIX}`;
      tasks.push(
        this.s3Service.uploadSingle(
          backKey,
          files.documentBack[0].buffer,
          S3Bucket.PRIVATE
        )
      );
    }

    await Promise.all(tasks);

    return {
      frontKey,
      ...(backKey ? { backKey } : {}),
      keyPrefix,
    } as const;
  }

  async registerForKyc(
    { user: _user }: AuthenticatedRequest,
    dto: KYCDataRequest,
    files: KYCFiles
  ) {
    try {
      const user = await this.externalUserHelper.findByIdOrThrow(_user._id);
      this.validateKYCRegistration(user, dto.documentType, files);
      const { frontKey, backKey, keyPrefix } = await this.uploadKYCDocuments(user._id, files);
      const cache: KYCCachedData = {
        ...dto,
        backKey,
        frontKey
      }
      await this.cacheManager.set(keyPrefix, cache, DefaultKYCCacheTiming.Register);
      return true;
    } catch (e) {
      throw e;
    }
  }

  async getKycSession({ user: _user }: AuthenticatedRequest) {
    const user = await this.externalUserHelper.findByIdOrThrow(_user._id);
    this.validateKycVerification(user);
    return await this.faceRekognitionService.createSession();
  }

  private async getCacheKycSession(userId: Types.ObjectId | string) {
    const payload: KYCCachedData | undefined = await this.cacheManager.get(userId.toString());
    if (!payload) {
      throw new BaseUserKYCSessionTimeoutException('Document Analyse Timeout, Please Re Upload Documents')
    }
    return payload;
  }

  async kycVerification({ user: _user }: AuthenticatedRequest, dto: KYCSessionRequest) {
    const user = await this.externalUserHelper.findByIdOrThrow(_user._id);
    this.validateKycVerification(user);
    const cache = await this.getCacheKycSession(user._id);
    const proof = await this.s3Service.getFileBuffer(cache.frontKey, S3Bucket.PRIVATE);

    const { confident, img } = await this.faceRekognitionService.processRekognition(
      dto.sessionId,
      proof
    )
    if (confident && img) {
      user.nicVerification = {
        docType: cache.documentType,
        status: NicVerificationStatus.VERIFIED,
        no: cache.no,
        name: cache.name,
        kycVerifiedImgKeys: {
          front: cache.frontKey,
          back: cache.backKey
        }
      }
      await user.save();
      this.publisherService.publishEvent<IExternalUserKYCUpdateEvent>(ExternalUserEvents.EXTERNAL_USER_KYC_UPDATE, {
        externalUserId: user._id.toString(),
        kycStatus: NicVerificationStatus.VERIFIED
      })
    }
    return confident;
  }

  private async processAnalyze(userId: Types.ObjectId | string, type: CustomAnalysisType, files: DocumentAnalyzeFiles): Promise<AnalyzedDocResult & { frontKey: string }> {
    try {
      let extraction: AnalyzedDocResult;
      if (!files.documentFront?.length) {
        throw new BadRequestException('Document attachment missing');
      }
      const key = `${userId.toString()}_${type}_${TEXTRACTION_SUFFIX}`
      await this.s3Service.uploadSingle(key, files.documentFront[0].buffer, S3Bucket.PRIVATE);
      extraction = await this.textractionService.check(type, key, S3Bucket.PRIVATE);
      return { ...extraction, frontKey: key };
    } catch (e) {
      throw e;
    }
  }

  async documentAnalyse({ user: _user }: AuthenticatedRequest,
    dto: CommonDocumentAnalyseDto,
    files: DocumentAnalyzeFiles): Promise<{ data: KYCCachedData }> {
    const user = await this.externalUserHelper.findByIdOrThrow(_user._id);
    this.validateKycVerification(user);
    const analyseData = await this.processAnalyze(user._id, dto.documentType, files);
    const { frontKey, backKey, keyPrefix } = await this.uploadKYCDocuments(user._id, files);
    const cache: KYCCachedData = {
      ...dto,
      backKey,
      frontKey,
      no: analyseData.nic,
      name: analyseData.fullname
    }
    await this.cacheManager.set(keyPrefix, cache, DefaultKYCCacheTiming.Register);
    user.nicVerification.docType = dto.documentType;
    await user.save();

    return { data: { no: analyseData.nic, name: analyseData.fullname, documentType: dto.documentType, frontKey: analyseData.frontKey } }
  }

  async getKYCInformation(
    { user: _user }: AuthenticatedRequest
  ): Promise<KYCStatusResponse> {
    const user = await this.externalUserHelper.findByIdOrThrow(_user._id);
    const { nicVerification } = user;

    let frontKey: string | undefined;
    let backKey: string | undefined;

    if (nicVerification.kycVerifiedImgKeys?.front) {
      frontKey = await this.s3Service.getSignedUrlFromKey(
        nicVerification.kycVerifiedImgKeys.front,
        S3Bucket.PRIVATE
      );
    }

    if (nicVerification.kycVerifiedImgKeys?.back) {
      backKey = await this.s3Service.getSignedUrlFromKey(
        nicVerification.kycVerifiedImgKeys.back,
        S3Bucket.PRIVATE
      );
    }

    return {
      status: nicVerification.status as NicVerificationStatus,
      documentType: nicVerification.docType as CustomAnalysisType,
      verifiedIdentity: nicVerification.no,
      verifiedName: nicVerification.name,
      frontKey,
      backKey,
    };
  }
}
