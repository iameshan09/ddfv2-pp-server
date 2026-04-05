export enum ShareNotifyType {
  EMAIL = 'email',
}

export enum SupportedAuthorityUse {
  Employement = 'employement',
  Study = 'study',
}

export enum SupportedInviteeType {
  Organization = 'organization',
  Individual = 'individual'
}

export const SupportedAuthorityUseMap = {
  [SupportedAuthorityUse.Study]: 'University admission/ Student visa',
  [SupportedAuthorityUse.Employement]: 'Job application/ Background Check',
};


