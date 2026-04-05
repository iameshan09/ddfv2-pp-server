import { Transform } from 'class-transformer';
import {
  IsDateString,
  IsEmail,
  IsEnum,
  IsISO8601,
  IsMongoId,
  IsNotEmpty,
  Min,
  IsString,
  IsOptional,
} from 'class-validator';
import IsAfterNow from 'src/common/decorators/validators/is-after-now.contraint';
import {
  ShareNotifyType,
  SupportedAuthorityUse,
  SupportedInviteeType,
} from 'src/common/enums/shared-vitem.enums';

class PublishDocumentInvitationDto {
  @IsMongoId()
  @IsNotEmpty()
  @Transform(({ value }) => value.trim())
  id: string;

  @IsEmail()
  @IsNotEmpty()
  @Transform(({ value }) => value.trim())
  invitee: string;

  @IsString()
  @IsNotEmpty()
  @Transform(({ value }) => value.trim())
  inviteeName: string;

  @IsNotEmpty()
  @IsString()
  @IsEnum(SupportedInviteeType)
  inviteeType: string;

  @Min(1)
  @IsNotEmpty()
  maxAttempts: number;

  @IsAfterNow()
  @IsISO8601()
  @IsDateString()
  @IsNotEmpty()
  @Transform(({ value }) => value.trim())
  expiresIn: string;

  @IsNotEmpty()
  @IsString()
  @IsEnum(ShareNotifyType)
  notifyBy: string;

  @IsNotEmpty()
  @IsString()
  @IsEnum(SupportedAuthorityUse)
  authorityFor: string;

  @IsString()
  @IsOptional()
  msg: string;
}

export default PublishDocumentInvitationDto;
