import { platform } from "os";

const expireIns = {
  interanalUserSession: '6h',
  externalUserSession: '6h',
  internalUserVerification: '48h',
  externalUserVerification: '48h',
  platformEnrolment: '48h',
  passwordReset: '10m',
};

export default expireIns;
