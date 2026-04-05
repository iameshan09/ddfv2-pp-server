import { IsNumber, IsOptional } from 'class-validator';

class PersistedEvmConfigDto {
  @IsOptional()
  @IsNumber()
  network?: number;
}

export default PersistedEvmConfigDto;
