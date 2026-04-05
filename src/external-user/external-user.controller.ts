import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  Res,
  UploadedFile,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ExternalUserService } from './external-user.service';
import CreateExternalUserDto from './dtos/create.dto';
import BaseUserCredentialsDto from 'src/common/dtos/base-user-credentials.dto';
import { RequiredPermissions } from 'src/permission/permission.decorator';
import { Permission } from 'src/permission/generated/permissions.enum';
import PermissionGuard from 'src/permission/guards/permission.guard';
import UserRolesDto from 'src/common/dtos/user-roles.dto';
import { IdIncludedParamDto } from 'src/common/dtos/param.id.dto';
import { ActionVerifiedGuardFactory } from 'src/common/guards/action.verified.guard';
import { JwtAction } from 'src/common/enums/jwt.action.enum';
import {
  ActionTokenRequest,
  AuthenticatedRequest,
} from 'src/common/interfaces/requests.interfaces';
import { Response } from 'express';
import { PasswordDto } from 'src/common/dtos/password.dto';
import BasicPaginationDto from 'src/common/dtos/basic-pagination.dto';
import BaseUserSelfUpdateDto from 'src/common/dtos/base-user-self-update.dto';
import {
  FileFieldsInterceptor,
  FileInterceptor,
} from '@nestjs/platform-express';
import { SingleFileValidationPipe } from 'src/common/pipes/single-file-validation.pipe';
import {
  IDENTITY_DOC_FILE_MAX_SIZE,
  USER_SIGNATURE_MAX_SIZE,
} from 'src/common/constants/file-sizes';
import {
  Ctx,
  EventPattern,
  MessagePattern,
  NatsContext,
  RedisContext,
} from '@nestjs/microservices';
import { EventPatterns } from 'src/common/enums/event-patterns.enum';
import { ExternalUserEnrolmentMessageDataPayload } from './interfaces/register.interface';
import PlatformRegistrationDto from './dtos/register.dto';
import KYCDataRequest from 'src/common/dtos/KycData.dto';
import KYCFiles from 'src/common/interfaces/kyc.interfaces';
import CommonDocumentAnalyseDto from 'src/common/dtos/document-anylyse.dto';
import DocumentAnalyzeFiles from 'src/common/interfaces/document-analyse-files';
import KYCSessionRequest from 'src/common/dtos/kyc-session.dto';

@Controller('external-user')
export class ExternalUserController {
  constructor(private readonly service: ExternalUserService) {}

  // @Get('without-pagination')
  // async getWithoutPagination() {
  //   return await this.service.getWithoutPagination();
  // }

  // @UseGuards(PermissionGuard)
  // @RequiredPermissions(Permission.EXTERNAL_USER_READ)
  // @Get()
  // async get(@Query() query: BasicPaginationDto) {
  //   return this.service.get(query);
  // }

  // @UseGuards(PermissionGuard)
  // @RequiredPermissions(Permission.EXTERNAL_USER_CREATE)
  // @Post()
  // async create(@Body() body: CreateExternalUserDto) {
  //   return await this.service.create(body);
  // }

  // @UseGuards(PermissionGuard)
  // @RequiredPermissions(Permission.EXTERNAL_USER_UPDATE)
  // @Patch('/:id/roles')
  // async manageRoles(
  //   @Body() body: UserRolesDto,
  //   @Param() params: IdIncludedParamDto,
  // ) {
  //   return this.service.manageRoles(params.id, body);
  // }

  // @UseGuards(ActionVerifiedGuardFactory(JwtAction.EMAIL_VERIFICATION, 'token'))
  // @Get('email/verification/:token')
  // async emailVerification(
  //   @Req() req: ActionTokenRequest,
  //   @Res() res: Response,
  // ) {
  //   const redirection = await this.service.verifyEmail(req);
  //   res.redirect(redirection);
  // }

  // @UseGuards(ActionVerifiedGuardFactory(JwtAction.PASSWORD_SETUP))
  // @Patch('setup/account')
  // async setupAccount(
  //   @Body() body: PasswordDto,
  //   @Req() req: ActionTokenRequest,
  // ) {
  //   return this.service.setupAccount(body, req);
  // }

  // Updated Endpoint - DDFV2 Vault Platform Related Endpoints Start Here

  @Post('sign-in')
  async signIn(@Body() body: BaseUserCredentialsDto) {
    return this.service.signIn(body);
  }

  @UseGuards(PermissionGuard)
  @UseInterceptors(FileInterceptor('file'))
  @Patch('self')
  async selfUpdate(
    @Req() req: AuthenticatedRequest,
    @Body() body: BaseUserSelfUpdateDto,
    @UploadedFile(
      new SingleFileValidationPipe(
        /image\/(jpeg|png)/,
        USER_SIGNATURE_MAX_SIZE,
        false,
      ),
    )
    file?: Express.Multer.File,
  ) {
    return this.service.selfUpdate(req, body, file);
  }

  @UseGuards(ActionVerifiedGuardFactory(JwtAction.PLATFORM_ENROLMENT, 'token'))
  @Get('email/verification/:token')
  async emailVerificationForPlatformEnrolment(
    @Req() req: ActionTokenRequest,
    @Res() res: Response,
  ) {
    const redirection = await this.service.verifyEmail(req);
    res.redirect(redirection);
  }

  @UseGuards(ActionVerifiedGuardFactory(JwtAction.PASSWORD_SETUP))
  @Post('setup/platform-account')
  async setupPlatformAccount(
    @Body() body: PlatformRegistrationDto,
    @Req() req: ActionTokenRequest,
  ) {
    return this.service.setupAccount(body, req);
  }

  @UseGuards(PermissionGuard)
  @Patch('kyc/register')
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'documentFront', maxCount: 1 },
        { name: 'documentBack', maxCount: 1 },
      ],
      {
        limits: {
          fileSize: IDENTITY_DOC_FILE_MAX_SIZE,
        },
      },
    ),
  )
  async registerForNICKyc(
    @Req() req: AuthenticatedRequest,
    @Body() body: KYCDataRequest,
    @UploadedFiles()
    files: KYCFiles,
  ) {
    return await this.service.registerForKyc(req, body, files);
  }

  @UseGuards(PermissionGuard)
  @Get('kyc/session')
  async getKycSession(@Req() req: AuthenticatedRequest) {
    return await this.service.getKycSession(req);
  }

  @UseGuards(PermissionGuard)
  @Post('kyc/verification')
  async kycVerification(
    @Req() req: AuthenticatedRequest,
    @Body() body: KYCSessionRequest,
  ) {
    return await this.service.kycVerification(req, body);
  }

  @UseGuards(PermissionGuard)
  @Post('document/analyse')
  @UseInterceptors(
    FileFieldsInterceptor([{ name: 'documentFront', maxCount: 1 }], {
      limits: {
        fileSize: IDENTITY_DOC_FILE_MAX_SIZE,
      },
    }),
  )
  async documentAnalyse(
    @Req() req: AuthenticatedRequest,
    @Body() body: CommonDocumentAnalyseDto,
    @UploadedFiles() files: DocumentAnalyzeFiles,
  ) {
    return await this.service.documentAnalyse(req, body, files);
  }

  @UseGuards(PermissionGuard)
  @Get('kyc')
  async getKYCInformation(@Req() req: AuthenticatedRequest) {
    return await this.service.getKYCInformation(req);
  }
}
