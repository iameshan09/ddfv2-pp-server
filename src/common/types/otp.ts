export type OTPBindWithActionPayload = {
  token: string;
  expiresAt: number;
};

export type OTPRemainingResponse = {
  remaining: number;
  expiresAt: Date;
};

export type OtpData = {
  email: string;
  otp: string;
  system: boolean;
  expiresAt: number;
};
