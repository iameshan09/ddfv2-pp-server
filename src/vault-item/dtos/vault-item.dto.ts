import { IsMongoId } from 'class-validator';
import IsCustomString from 'src/common/decorators/validators/is-custom-string';
import EndorsementMetadataDto from 'src/common/dtos/endorsement-metadata.dto';

class VaultItemDto extends EndorsementMetadataDto {
  @IsCustomString()
  int_ref: string;

  @IsCustomString()
  title: string;

  @IsMongoId()
  @IsCustomString()
  owner: string;
}

export default VaultItemDto;
