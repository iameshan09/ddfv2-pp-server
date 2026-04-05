import CommonExceptionType from 'src/common/enums/exceptions/common_exception_type.enum';
import { BadRequestException } from '../bad-request.exception';

class OtpInvalidException extends BadRequestException {
  constructor(message: string, type: string = CommonExceptionType.OTP_INVALID) {
    super(message, type);
  }
}

export default OtpInvalidException;
