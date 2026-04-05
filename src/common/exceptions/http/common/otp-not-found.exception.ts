import CommonExceptionType from 'src/common/enums/exceptions/common_exception_type.enum';
import { NotFoundException } from '../not-found.exception';

class OtpNotFoundException extends NotFoundException {
  constructor(
    message: string,
    type: string = CommonExceptionType.OTP_NOT_FOUND,
  ) {
    super(message, type);
  }
}

export default OtpNotFoundException;
