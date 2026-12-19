import type { NextFunction, Request, Response } from 'express';
import type { AuthenticatedUser } from '../../shared/types/express';
import { ApiResponse } from '../../shared/utils/apiResponse';
import { AppError } from '../../shared/utils/AppError';
import type { PlacementIdParamsDTO } from './placements.validation';
import {
  downloadMyCompanyIssuedRecommendationPdf,
  getIssuedRecommendationAssetForCompany,
  getMyCompanyRecommendationTemplate,
  getMyCompanyRecommendationTemplateAssetFile,
  getMyCompanyRecommendationWorkspace,
  issueMyCompanyRecommendationLetter,
  listEligibleCompletedPlacementsForRecommendation,
  removeMyCompanyRecommendationAsset,
  updateMyCompanyRecommendationTemplate,
  uploadMyCompanyRecommendationAsset,
} from './recommendations.service';
import type {
  AssetKindParamsDTO,
  IssueRecommendationLetterDTO,
  UpdateRecommendationTemplateDTO,
} from './recommendations.validation';

function requireUser(req: Request): AuthenticatedUser {
  if (!req.user) {
    throw new AppError('Authentication required.', 401, 'UNAUTHENTICATED');
  }
  return req.user;
}

export async function getMyCompanyRecommendationTemplateHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const template = await getMyCompanyRecommendationTemplate(requireUser(req));
    ApiResponse.success(res, template);
  } catch (error) {
    next(error);
  }
}

export async function uploadMyCompanyRecommendationAssetHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { assetKind } = req.params as unknown as AssetKindParamsDTO;
    const rawHeader = req.headers['x-file-name'];
    const encodedName = Array.isArray(rawHeader) ? rawHeader[0] : rawHeader;
    const fileName = encodedName
      ? decodeURIComponent(encodedName)
      : `${assetKind}`;
    const contentType = req.headers['content-type'] ?? '';
    const buffer = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);

    const template = await uploadMyCompanyRecommendationAsset(
      requireUser(req),
      assetKind,
      fileName,
      contentType,
      buffer
    );
    ApiResponse.success(
      res,
      template,
      `Recommendation ${assetKind} uploaded successfully.`
    );
  } catch (error) {
    next(error);
  }
}

export async function removeMyCompanyRecommendationAssetHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { assetKind } = req.params as unknown as AssetKindParamsDTO;
    const template = await removeMyCompanyRecommendationAsset(
      requireUser(req),
      assetKind
    );
    ApiResponse.success(
      res,
      template,
      `Recommendation ${assetKind} removed successfully.`
    );
  } catch (error) {
    next(error);
  }
}

export async function updateMyCompanyRecommendationTemplateHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const dto = req.body as UpdateRecommendationTemplateDTO;
    const template = await updateMyCompanyRecommendationTemplate(
      requireUser(req),
      dto
    );
    ApiResponse.success(
      res,
      template,
      'Recommendation letter template settings saved.'
    );
  } catch (error) {
    next(error);
  }
}

export async function getMyCompanyRecommendationTemplateAssetFileHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { assetKind } = req.params as unknown as AssetKindParamsDTO;
    const asset = await getMyCompanyRecommendationTemplateAssetFile(
      requireUser(req),
      assetKind
    );
    res.setHeader('Content-Type', asset.mimeType);
    res.setHeader('Cache-Control', 'private, max-age=300');
    res.setHeader(
      'Content-Disposition',
      `inline; filename="${asset.fileName.replace(/"/g, '')}"`
    );
    res.status(200).send(asset.buffer);
  } catch (error) {
    next(error);
  }
}

export async function listEligibleCompletedPlacementsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const items = await listEligibleCompletedPlacementsForRecommendation(
      requireUser(req)
    );
    ApiResponse.success(res, items);
  } catch (error) {
    next(error);
  }
}

export async function getMyCompanyRecommendationWorkspaceHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { placementId } = req.params as unknown as PlacementIdParamsDTO;
    const data = await getMyCompanyRecommendationWorkspace(
      requireUser(req),
      placementId
    );
    ApiResponse.success(res, data);
  } catch (error) {
    next(error);
  }
}

export async function issueMyCompanyRecommendationLetterHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { placementId } = req.params as unknown as PlacementIdParamsDTO;
    const dto = req.body as IssueRecommendationLetterDTO;
    const issued = await issueMyCompanyRecommendationLetter(
      requireUser(req),
      placementId,
      dto
    );
    ApiResponse.created(
      res,
      issued,
      'Recommendation letter issued successfully and shared with the student.'
    );
  } catch (error) {
    next(error);
  }
}

export async function getIssuedRecommendationAssetHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { placementId, assetKind } = req.params as unknown as PlacementIdParamsDTO &
      AssetKindParamsDTO;
    const asset = await getIssuedRecommendationAssetForCompany(
      requireUser(req),
      placementId,
      assetKind
    );
    res.setHeader('Content-Type', asset.mimeType);
    res.setHeader('Cache-Control', 'private, max-age=300');
    res.setHeader(
      'Content-Disposition',
      `inline; filename="${asset.fileName.replace(/"/g, '')}"`
    );
    res.status(200).send(asset.buffer);
  } catch (error) {
    next(error);
  }
}

export async function downloadMyCompanyIssuedRecommendationPdfHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { placementId } = req.params as unknown as PlacementIdParamsDTO;
    const { buffer, fileName } = await downloadMyCompanyIssuedRecommendationPdf(
      requireUser(req),
      placementId
    );
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).send(buffer);
  } catch (error) {
    next(error);
  }
}
