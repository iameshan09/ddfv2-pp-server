import { Type } from 'class-transformer';
import { IsArray, ValidateNested } from 'class-validator';
import VaultItemDto from './vault-item.dto';
import { IsUniqueWhenDefined } from 'src/common/decorators/validators/unique-when-defined-array-constraints';

class VaultItemsDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => VaultItemDto)
  @IsUniqueWhenDefined('_id')
  items: VaultItemDto[] = [];
}

export default VaultItemsDto;
