import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { DocCategory } from 'src/common/schemas/doc-category.schema';
import CreateDocCategoryDto from './dtos/create-doc-category.dto';
import DocCategoryHelperService from 'src/common/services/helpers/doc-category.helper.service';
import { AuthenticatedRequest } from 'src/common/interfaces/requests.interfaces';

@Injectable()
export class DocCategoryService {
  constructor(
    @InjectModel(DocCategory.name)
    private docCategoryModel: Model<DocCategory>,
    private docCategoryHelperService: DocCategoryHelperService,
  ) {}

  async create(req: AuthenticatedRequest, body: CreateDocCategoryDto) {
    const docCategory = new this.docCategoryModel({
      ...body,
      createdBy: req.user._id,
    });
    return docCategory.save();
  }

  async update(
    req: AuthenticatedRequest,
    id: string,
    body: CreateDocCategoryDto,
  ) {
    const docCategory = await this.docCategoryHelperService.findByIdOrThrow(id);
    this.docCategoryHelperService.ensureCreatedBy(docCategory, req.user._id);
    docCategory.name = body.name;
    return docCategory.save();
  }

  async getAll(req: AuthenticatedRequest) {
    return this.docCategoryModel.find({
      createdBy: req.user._id,
    });
  }
}
