import DefaultOTPVerificationDto from 'src/common/dtos/otp-verification';
import IsCustomString from 'src/common/decorators/validators/is-custom-string';

export class InvitationAccessDto extends DefaultOTPVerificationDto {
  @IsCustomString()
  fingerprint: string;
}

export class ShareDocumentDto {
  @IsCustomString()
  fingerprint: string;
}
