import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, PipelineStage, Types } from 'mongoose';
import { VaultItem } from 'src/common/schemas/vault-item.schema';
import { toObjectId } from 'src/utils/string.utils';
import VaultItemHelperService from 'src/common/services/helpers/vault-item.helper.service';
import { VaultItemType } from 'src/common/enums/vault-item-type.enum';
import { CUSTOM_COLLECTION_NAME_DOC_CATEGORY } from 'src/common/constants/custom_collection_names.constants';
import SortingMethod from 'src/common/enums/sorting-method.enum';
import { CustomDocResponse } from 'src/vault-item/vault-item.interfaces';
import { createCaseInsensitiveExactMatchRegex } from 'src/utils/regex.utils';
import FilebaseService from 'src/common/services/filebase.service';
import Web3Service from 'src/common/services/web3.service';
import EnvVariableService from 'src/common/services/env-variable.service';
import { AuthenticatedRequest } from 'src/common/interfaces/requests.interfaces';
import GetVaultItemsQueryDto from './dtos/get-vault-items-query.dto';
import VaultItemsDto from './dtos/vault-items.dto';
import ModifyDocsCategoryDto from 'src/common/dtos/modify-docs-category.dto';
import DocCategoryHelperService from 'src/common/services/helpers/doc-category.helper.service';
import { WinstonLoggerService } from 'src/common/services/winston-logger.service';

@Injectable()
export class VaultItemService {
  constructor(
    @InjectModel(VaultItem.name) private readonly model: Model<VaultItem>,
    private readonly helperService: VaultItemHelperService,
    private readonly docCategoryHelperService: DocCategoryHelperService,
    private readonly logger: WinstonLoggerService,
  ) {}

  async create(dto: VaultItemsDto) {
    const records = dto.items.map((e) => ({
      ...e,
      owner: toObjectId(e.owner),
      int_ref: toObjectId(e.int_ref),
    }));
    return await this.model.create(records);
  }

  async getVaultItems(req: AuthenticatedRequest, query: GetVaultItemsQueryDto) {
    const userId = req.user._id;
    const { skip, limit, search, sortMethod, sortField } = query;

    const pipeline: PipelineStage[] = [
      {
        $match: {
          owner: userId,
          category: { $exists: false },
        },
      },
      {
        $unionWith: {
          coll: CUSTOM_COLLECTION_NAME_DOC_CATEGORY,
          pipeline: [
            {
              $match: {
                createdBy: userId,
              },
            },
            {
              $project: {
                name: '$name',
                addedAt: '$createdAt',
                updatedAt: '$updatedAt',
                type: VaultItemType.FOLDER,
              },
            },
          ],
        },
      },
    ];

    if (search) {
      const $regex = createCaseInsensitiveExactMatchRegex(search);
      pipeline.push({
        $match: {
          $or: [
            {
              title: { $regex },
            },
            {
              name: { $regex },
            },
          ],
        },
      });
    }

    const projectFieldsStage: PipelineStage.FacetPipelineStage = {
      $project: {
        _id: 0,
        id: { $ifNull: ['$int_ref', '$_id'] },
        title: '$title',
        fileUrl: '$fileUrl',
        name: 1,
        updatedAt: 1,
        addedAt: {
          $cond: [{ $ifNull: ['$title', false] }, '$createdAt', '$addedAt'],
        },
        type: {
          $cond: [{ $ifNull: ['$title', false] }, VaultItemType.DOC, '$type'],
        },
        sortPriority: {
          $cond: [
            {
              $eq: [
                {
                  $cond: [
                    { $ifNull: ['$title', false] },
                    VaultItemType.DOC,
                    '$type',
                  ],
                },
                VaultItemType.FOLDER,
              ],
            },
            0,
            1,
          ],
        },
      },
    };

    let customSort: Record<string, 1 | -1> | undefined = undefined;
    if (sortMethod && sortField) {
      customSort = {
        [sortField]: sortMethod === SortingMethod.ASC ? 1 : -1,
      };
    }

    const sortStage: PipelineStage.FacetPipelineStage = {
      $sort: {
        ...(customSort || { sortPriority: 1, addedAt: -1 }),
      },
    };

    const dataFacetStages: PipelineStage.FacetPipelineStage[] = [
      projectFieldsStage,
      sortStage,
    ];

    if (skip) dataFacetStages.push({ $skip: skip });
    if (limit) dataFacetStages.push({ $limit: limit });

    pipeline.push({
      $facet: {
        data: dataFacetStages,
        totalRecords: [{ $count: 'count' }],
      },
    });

    const result = await this.model
      .aggregate<CustomDocResponse>(pipeline)
      .exec();

    const data = result[0]?.data || [];
    const totalRecords = result[0]?.totalRecords?.[0]?.count || 0;

    return { data, totalRecords };
  }

  async getDoc(req: AuthenticatedRequest, id: string) {
    const docDocument = await this.helperService.findByIntRefAndOwnerOrThrow(
      toObjectId(id),
      toObjectId(req.user._id),
    );
    const doc = docDocument.toObject();
    return this.helperService.getViewablePayload(doc);
  }

  async getDocsByCategory(
    req: AuthenticatedRequest,
    query: GetVaultItemsQueryDto,
    categoryId: string,
  ) {
    const userId = req.user._id;
    const { skip, limit, search, sortField, sortMethod } = query;
    const category = toObjectId(categoryId);

    const pipeline: PipelineStage[] = [
      {
        $match: {
          owner: userId,
          category,
          ...(search
            ? {
                title: {
                  $regex: createCaseInsensitiveExactMatchRegex(search),
                },
              }
            : {}),
        },
      },
    ];

    const projectFieldsStage: PipelineStage.FacetPipelineStage = {
      $project: {
        id: '$int_ref',
        title: '$title',
        addedAt: '$endorsedAt',
        updatedAt: '$updatedAt',
        fileUrl: '$fileUrl',
        _id: 0,
      },
    };
    let customSort: Record<string, 1 | -1> | undefined = undefined;
    if (sortMethod && sortField) {
      customSort = {
        [sortField]: sortMethod === SortingMethod.ASC ? 1 : -1,
      };
    }

    const sortStage: PipelineStage.FacetPipelineStage = {
      $sort: {
        ...(customSort || { sortPriority: 1, addedAt: -1 }),
      },
    };

    const dataFacetStages: PipelineStage.FacetPipelineStage[] = [
      projectFieldsStage,
      sortStage,
    ];
    if (skip) dataFacetStages.push({ $skip: skip });
    if (limit) dataFacetStages.push({ $limit: limit });

    pipeline.push({
      $facet: {
        data: dataFacetStages,
        totalRecords: [{ $count: 'count' }],
      },
    });

    const result = await this.model
      .aggregate<CustomDocResponse>(pipeline)
      .exec();

    const data = result[0]?.data || [];
    const totalRecords = result[0]?.totalRecords?.[0]?.count || 0;
    return { data, totalRecords };
  }

  async modifyDocsCategory(
    req: AuthenticatedRequest,
    body: ModifyDocsCategoryDto,
  ) {
    const docCategory = await this.docCategoryHelperService.findByIdOrThrow(
      body.categoryId,
    );
    this.docCategoryHelperService.ensureCreatedBy(docCategory, req.user._id);
    const $in = body.docs.map((doc) => new Types.ObjectId(doc));
    const updateWriteOpResult = await this.model.updateMany(
      { int_ref: { $in }, owner: req.user._id },
      { $set: { category: docCategory._id } },
    );

    this.logger.log(
      `Found ${updateWriteOpResult.matchedCount} docs and modified ${updateWriteOpResult.modifiedCount} no of docs category to ${docCategory.name}`,
    );

    return true;
  }

  async getDocShareMetaData(
    { user }: AuthenticatedRequest,
    id: string,
  ): Promise<VaultItem> {
    return this.helperService.findByIntRefAndOwnerOrThrow(id, user._id);
  }
}
