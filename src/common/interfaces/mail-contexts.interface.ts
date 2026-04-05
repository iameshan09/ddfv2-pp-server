interface CommonWorkflowMailContext {
  title: string;
  recipient: string;
  wizardTitle: string;
  href: string;
  sender: string;
}

interface WizardFlowStartedMailContext extends CommonWorkflowMailContext {
  stepName: string;
}

interface NewDocOwnerMailContext extends CommonWorkflowMailContext {
  companyName: string;
}

interface ExecuteFlowInstanceMailContext extends CommonWorkflowMailContext {
  stepName: string;
}

interface FinalReviewerActionRequiredMailContext
  extends CommonWorkflowMailContext {}

interface NewDocCreatorAckMailContext extends CommonWorkflowMailContext {}

interface NewDocFlowUsersAckMailContext extends CommonWorkflowMailContext {}

interface IExecStepOnMultipleMailContext
  extends ExecuteFlowInstanceMailContext {
  noOfDocs: number;
}

interface IFinalReviewerActionRequiredMailContext
  extends FinalReviewerActionRequiredMailContext {
  noOfDocs: number;
}

interface INewDocCreatorAckMailV2Context extends NewDocCreatorAckMailContext {
  noOfDocs: number;
}

interface INewDocFlowUsersAckMailV2Context
  extends NewDocFlowUsersAckMailContext {
  noOfDocs: number;
}

interface IVaultItemViewInvitationMailContext {
  subject: string;
  invitee: string;
  inviter: string;
  href: string;
  sender: string;
}

interface IOtpMailContext {
  subject: string;
  receiverName: string;
  otp: string;
  from: string;
}

export {
  WizardFlowStartedMailContext,
  NewDocOwnerMailContext,
  ExecuteFlowInstanceMailContext,
  FinalReviewerActionRequiredMailContext,
  NewDocCreatorAckMailContext,
  NewDocFlowUsersAckMailContext,
  IExecStepOnMultipleMailContext,
  IFinalReviewerActionRequiredMailContext,
  INewDocCreatorAckMailV2Context,
  INewDocFlowUsersAckMailV2Context,
  IVaultItemViewInvitationMailContext,
  IOtpMailContext,
};
