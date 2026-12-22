export type RecommendationAssetKind = 'template' | 'logo' | 'signature';

export type RecommendationFieldKey =
  | 'companyLogo'
  | 'companyName'
  | 'issueDate'
  | 'studentName'
  | 'studentId'
  | 'internshipDetails'
  | 'performanceSummary'
  | 'recommendationStatement'
  | 'authorizedSignature'
  | 'signerNameTitle';

export type RecommendationTextAlign = 'left' | 'center' | 'right';
export type RecommendationFontWeight = 'normal' | 'bold';

export interface RecommendationFieldPosition {
  visible: boolean;
  x: number;
  y: number;
  width: number;
  height?: number;
  fontSize: number;
  fontWeight?: RecommendationFontWeight;
  align?: RecommendationTextAlign;
}

export type RecommendationFieldLayout = Record<
  RecommendationFieldKey,
  RecommendationFieldPosition
>;

export interface CompanyRecommendationTemplateDTO {
  id: string | null;
  companyId: string;
  hasTemplateFile: boolean;
  templateFileName: string | null;
  templateMimeType: string | null;
  templateAssetUrl: string | null;
  hasLogoFile: boolean;
  logoFileName: string | null;
  logoMimeType: string | null;
  logoAssetUrl: string | null;
  hasSignatureFile: boolean;
  signatureFileName: string | null;
  signatureMimeType: string | null;
  signatureAssetUrl: string | null;
  signerName: string | null;
  signerTitle: string | null;
  defaultRecommendation: string;
  fieldLayout: RecommendationFieldLayout;
  updatedAt: string | null;
}

export interface RecommendationAutoPopulatedData {
  studentName: string;
  studentIdentifier: string | null;
  department: string | null;
  companyName: string;
  academicYear: string;
  assignedTechnicalArea: string;
  internshipDetails: string;
  performanceSummary: string;
  recommendationStatement: string;
  issueDateText: string;
  signerName: string;
  signerTitle: string;
  supervisorName: string | null;
  evaluationPercentage: number | null;
}

export interface IssuedRecommendationLetterDTO {
  id: string;
  placementId: string;
  companyId: string;
  studentId: string;
  studentName: string;
  studentIdentifier: string | null;
  companyName: string;
  internshipDetails: string;
  performanceSummary: string;
  recommendationStatement: string;
  issueDateText: string;
  signerName: string | null;
  signerTitle: string | null;
  templateMimeType: string | null;
  hasTemplateFile: boolean;
  templateAssetUrl: string | null;
  hasLogoFile: boolean;
  logoAssetUrl: string | null;
  hasSignatureFile: boolean;
  signatureAssetUrl: string | null;
  downloadUrl: string;
  fieldLayout: RecommendationFieldLayout;
  issuedAt: string;
  updatedAt: string;
}

export interface EligibleRecommendationStudentDTO {
  placementId: string;
  studentId: string;
  studentName: string;
  studentIdentifier: string | null;
  department: string | null;
  academicYear: string;
  assignedTechnicalArea: string;
  startDate: string;
  endDate: string;
  supervisorName: string | null;
  evaluationPercentage: number | null;
  hasFinalReport: boolean;
  issuedLetter: {
    id: string;
    issuedAt: string;
  } | null;
}

export interface RecommendationWorkspaceDTO {
  placement: {
    id: string;
    status: string;
    academicYear: string;
    assignedTechnicalArea: string;
    startDate: string;
    endDate: string;
    isEligible: boolean;
  };
  template: CompanyRecommendationTemplateDTO;
  autoPopulated: RecommendationAutoPopulatedData;
  issuedLetter: IssuedRecommendationLetterDTO | null;
}

export interface StudentRecommendationLetterSummaryDTO {
  id: string;
  placementId: string;
  studentName: string;
  studentIdentifier: string | null;
  companyName: string;
  internshipDetails: string;
  performanceSummary: string;
  recommendationStatement: string;
  issueDateText: string;
  signerName: string | null;
  signerTitle: string | null;
  hasTemplateFile: boolean;
  templateMimeType: string | null;
  templateAssetUrl: string | null;
  hasLogoFile: boolean;
  logoAssetUrl: string | null;
  hasSignatureFile: boolean;
  signatureAssetUrl: string | null;
  downloadUrl: string;
  fieldLayout: RecommendationFieldLayout;
  issuedAt: string;
}
