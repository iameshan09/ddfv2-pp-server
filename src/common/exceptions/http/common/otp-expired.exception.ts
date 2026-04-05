import CommonExceptionType from 'src/common/enums/exceptions/common_exception_type.enum';
import { GoneException } from '../gone.exception';

class OtpExpiredException extends GoneException {
  constructor(message: string, type: string = CommonExceptionType.OTP_EXPIRED) {
    super(message, type);
  }
}

export default OtpExpiredException;
