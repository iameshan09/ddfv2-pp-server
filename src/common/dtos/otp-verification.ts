import { IsString, Length } from 'class-validator';

class DefaultOTPVerificationDto {
  @IsString()
  @Length(6, 6)
  otp: string;
}

export default DefaultOTPVerificationDto;
