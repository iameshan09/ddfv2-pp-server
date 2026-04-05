import IsCustomString from "src/common/decorators/validators/is-custom-string";
import { PasswordDto } from "src/common/dtos/password.dto";

class PlatformRegistrationDto extends PasswordDto {

    @IsCustomString()
    firstName: string;

    @IsCustomString()
    lastName: string;
}

export default PlatformRegistrationDto;