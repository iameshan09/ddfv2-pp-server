export type PublicInvitation = {
  authorized: string;
  purpose: string;
  remainingAttempts: number;
  expiresIn: Date;
};
