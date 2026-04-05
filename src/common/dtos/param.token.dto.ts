import { Transform } from 'class-transformer';
import { IsString, IsNotEmpty } from 'class-validator';

class TokenIncludedParamDto {
  @IsNotEmpty()
  @Transform(({ value }) => String(value).trim())
  @IsString()
  token: string;
}

export default TokenIncludedParamDto;
