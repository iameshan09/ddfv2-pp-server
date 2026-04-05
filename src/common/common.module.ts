import { Global, Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  DigitalWizard,
  DigitalWizardSchema,
} from './schemas/digital_wizard.schema';
import {
  Organization,
  OrganizationSchema,
} from './schemas/organization.schema';
import { PdfToImageService } from './services/pdf-to-img.service';
import S3Service from './services/s3.service';
import { Doc, DocSchema } from './schemas/doc.schema';
import {
  InternalUser,
  InternalUserSchema,
} from './schemas/internal-user.schema';
import { OrganizationHelper } from './services/helpers/organization.helper';
import { InternalUserHelper } from './services/helpers/inernal-user.helper';
import { ExternalUserHelper } from './services/helpers/external-user.helper';
import { PermissionHelper } from './services/helpers/permission.helper';
import {
  ExternalUser,
  ExternalUserSchema,
} from './schemas/external-user.schema';
import {
  PermissionGroup,
  PermissionGroupSchema,
} from './schemas/permission-group.schema';
import { JwtUtilService } from './services/jwt-util.service';
import MailerProcessor from './processors/mailer.processor';
import { WinstonLoggerService } from './services/winston-logger.service';
import { BullModule } from '@nestjs/bull';
import SystemQueueEnum from './enums/system.queues.enum';
import { DummySigner, DummySignerSchema } from './schemas/dummy_signer.schema';
import DummySignerHelperService from './services/helpers/dummy-signer-helper.service';
import { CustomPdfBuilderService } from './services/custom-pdf-builder.service';
import CustomFetchService from './services/custom-fetch.service';
import NotificationService from './services/notification/notification.service';
import FirebaseModule from 'src/firebase/firebase.module';
import NotificationProcessor from './processors/notification.processor';
import { UserSessionHelperService } from './services/helpers/user-session-helper.service';
import { UserSession, UserSessionSchema } from './schemas/session.schema';
import {
  Notification,
  NotificationSchema,
} from './schemas/notification.schema';
import { AuthService } from './services/auth/auth.service';
import { Signer, SignerSchema } from './schemas/signer.schema';
import SignerHelperService from './services/helpers/signer-helper.service';
import PermissionGroupHelper from './services/helpers/permission-group-helper.service';
import EnvVariableService from './services/env-variable.service';
import CryptoService from './services/crypto.service';
import FilebaseService from './services/filebase.service';
import HederaService from './services/hedera.service';
import Web3Service from './services/web3.service';
import { DocCategory, DocCategorySchema } from './schemas/doc-category.schema';
import DocCategoryHelperService from './services/helpers/doc-category.helper.service';
import CommonHelperService from './services/helpers/common-helper.service';
import {
  ExecFlowQueueJob,
  ExecFlowQueueJobSchema,
} from './schemas/flow-execute-queue-jobs';
import { RecordQueueJobService } from './services/record-queue-job.service';
import { CacheModule } from '@nestjs/cache-manager';
import FaceRekognitionService from './services/face-rekognition.service';
import {
  EdocQueueJobGroup,
  EdocQueueJobGroupSchema,
} from './schemas/edoc-queue-job-group';
import { EdocQueueJobGroupService } from './services/edoc-queue-job-group.service';
import TextractionService from './services/textextraction/textraction.service';
import { DocumentTextractionFactoryService } from './services/textextraction/factory.service';
import { PublisherService } from './services/publisher.service';
import { ClientsModule } from '@nestjs/microservices';
import { asyncClientsConfig } from 'src/configs/clients.config';
import { NotificationSubscriber } from './services/notification/notification.subscriber';
import { RegularUserStrategy } from './services/auth/strategies/regular_user.strategy';
import { VaultItem, VaultItemSchema } from './schemas/vault-item.schema';
import VaultItemHelperService from './services/helpers/vault-item.helper.service';
import {
  VaultItemViewInvitation,
  VaultItemViewInvitationSchema,
} from './schemas/vault-item_view_invitation.schema';
import SharedVitemHelperService from './services/helpers/shared-vitem-helper.service';
import { OTPService } from './services/otp.service';
import {
  InvitationAccess,
  InvitationAccessSchema,
} from './schemas/invitation.access.schema';

@Global()
@Module({
  imports: [
    CacheModule.register(),
    ClientsModule.registerAsync(asyncClientsConfig),
    MongooseModule.forFeature([
      { name: DigitalWizard.name, schema: DigitalWizardSchema },
      { name: Organization.name, schema: OrganizationSchema },
      { name: Doc.name, schema: DocSchema },
      { name: InternalUser.name, schema: InternalUserSchema },
      { name: ExternalUser.name, schema: ExternalUserSchema },
      { name: PermissionGroup.name, schema: PermissionGroupSchema },
      { name: DummySigner.name, schema: DummySignerSchema },
      { name: UserSession.name, schema: UserSessionSchema },
      { name: Notification.name, schema: NotificationSchema },
      { name: Signer.name, schema: SignerSchema },
      { name: DocCategory.name, schema: DocCategorySchema },
      { name: ExecFlowQueueJob.name, schema: ExecFlowQueueJobSchema },
      { name: EdocQueueJobGroup.name, schema: EdocQueueJobGroupSchema },
      { name: VaultItem.name, schema: VaultItemSchema },
      {
        name: VaultItemViewInvitation.name,
        schema: VaultItemViewInvitationSchema,
      },
      { name: InvitationAccess.name, schema: InvitationAccessSchema },
    ]),
    BullModule.registerQueueAsync(
      {
        name: SystemQueueEnum.MailerQ,
      },
      {
        name: SystemQueueEnum.NotificationQ,
      },
    ),
    FirebaseModule,
  ],
  controllers: [NotificationSubscriber],
  providers: [
    OrganizationHelper,
    InternalUserHelper,
    ExternalUserHelper,
    PermissionHelper,
    JwtUtilService,
    PdfToImageService,
    S3Service,
    MailerProcessor,
    WinstonLoggerService,
    DummySignerHelperService,
    CustomPdfBuilderService,
    CustomFetchService,
    NotificationService,
    NotificationProcessor,
    UserSessionHelperService,
    AuthService,
    RegularUserStrategy,
    SignerHelperService,
    PermissionGroupHelper,
    EnvVariableService,
    CryptoService,
    FilebaseService,
    HederaService,
    Web3Service,
    DocCategoryHelperService,
    CommonHelperService,
    RecordQueueJobService,
    FaceRekognitionService,
    EdocQueueJobGroupService,
    TextractionService,
    DocumentTextractionFactoryService,
    PublisherService,
    VaultItemHelperService,
    SharedVitemHelperService,
    OTPService,
  ],
  exports: [
    MongooseModule,
    OrganizationHelper,
    InternalUserHelper,
    ExternalUserHelper,
    PermissionHelper,
    JwtUtilService,
    PdfToImageService,
    S3Service,
    WinstonLoggerService,
    DummySignerHelperService,
    CustomPdfBuilderService,
    CustomFetchService,
    NotificationService,
    UserSessionHelperService,
    BullModule,
    AuthService,
    SignerHelperService,
    PermissionGroupHelper,
    EnvVariableService,
    CryptoService,
    FilebaseService,
    HederaService,
    Web3Service,
    DocCategoryHelperService,
    CommonHelperService,
    RecordQueueJobService,
    CacheModule,
    FaceRekognitionService,
    EdocQueueJobGroupService,
    TextractionService,
    DocumentTextractionFactoryService,
    PublisherService,
    VaultItemHelperService,
    SharedVitemHelperService,
    OTPService,
  ],
})
export class CommonModule {}
