import {
  IsString,
  IsNotEmpty,
  IsDateString,
  IsOptional,
  IsMongoId,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import PersistedDConfigDto from './persisted-d-config.dto';

class EndorsementMetadataDto {
  @IsMongoId()
  org: string;

  @IsString()
  @IsNotEmpty()
  sha256: string;

  @IsString()
  @IsNotEmpty()
  encPass: string;

  @IsString()
  @IsNotEmpty()
  salt: string;

  @IsString()
  @IsNotEmpty()
  iv: string;

  @IsString()
  @IsNotEmpty()
  cid: string;

  @IsString()
  @IsNotEmpty()
  fileUrl: string;

  @IsDateString()
  endorsedAt: string;

  @ValidateNested()
  @Type(() => PersistedDConfigDto)
  dConfig: PersistedDConfigDto;

  @IsOptional()
  @IsString()
  txHash?: string;

  @IsOptional()
  @IsString()
  messageTxId?: string;

  @IsOptional()
  @IsString()
  auditLogFileUrl?: string;
}

export default EndorsementMetadataDto;
