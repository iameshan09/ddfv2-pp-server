import { IsString, IsEnum, IsOptional, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import DConfigType from '../enums/d-config-type.enum';
import PersistedEvmConfigDto from './persisted-evm-config.dto';

class PersistedDConfigDto {
  @IsString()
  @IsEnum(DConfigType)
  type: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => PersistedEvmConfigDto)
  evmConfig?: PersistedEvmConfigDto;
}

export default PersistedDConfigDto;
