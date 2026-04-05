import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import DocStatus from 'src/common/enums/doc_status.enum';
import { UnauthorizedUserException } from 'src/common/exceptions/http/common.exception';
import { DocDresponse } from 'src/common/interfaces/doc.interfaces';
import {
  VaultItem,
  VaultItemDocument,
} from 'src/common/schemas/vault-item.schema';
import { MongoPlainJsObject } from 'src/common/types/mongoose.types';
import CryptoService from '../crypto.service';
import Web3Service from '../web3.service';
import { InternalErrorException } from 'src/common/exceptions/http/internal-error.exception';
import HederaService from '../hedera.service';
import FilebaseService from '../filebase.service';
import DocValidityStatus from 'src/common/enums/doc-validity.enum';
import Severity from 'src/common/enums/severity.enum';
import { DocNotFoundException } from 'src/common/exceptions/http/vault-items/doc.exception';
import { toObjectId } from 'src/utils/string.utils';
import {
  AuditTrail,
  CustomEvmTransaction,
  CustomHcsData,
  IPersistedAuditTrailData,
  ViewDocPayload,
} from 'src/vault-item/vault-item.interfaces';
import DConfigType from 'src/common/enums/d-config-type.enum';
import PersistedEvmConfig from 'src/common/schemas/persisted-evm-config.schema';
import EnvVariableService from '../env-variable.service';

@Injectable()
class VaultItemHelperService {
  private endorsementPrivateKey: string;
  constructor(
    @InjectModel(VaultItem.name) private readonly model: Model<VaultItem>,
    private readonly cryptoService: CryptoService,
    private readonly web3Service: Web3Service,
    private readonly hederaService: HederaService,
    private readonly filebaseService: FilebaseService,
    private readonly env: EnvVariableService,
  ) {
    this.endorsementPrivateKey = this.env.getEndorsementPrivateKey();
  }

  async findByIdOrThrow(id: string | Types.ObjectId) {
    const item = await this.model.findById(id);
    if (!item) {
      throw new DocNotFoundException(
        `Document not found for _id ${id.toString()}`,
      );
    }
    return item;
  }

  async findByIntRefOrThrow(int_ref: string | Types.ObjectId) {
    const item = await this.model.findOne({ int_ref });
    if (!item) {
      throw new Error('Vault item not found');
    }
    return item;
  }

  async findByIntRefAndThrow(int_ref: string | Types.ObjectId) {
    const item = await this.model.findOne({ int_ref });
    if (item) {
      throw new Error(`Vault item from ${int_ref} already exists`);
    }
  }

  ensureDocOwnerShouldBeUser(
    doc: VaultItemDocument | MongoPlainJsObject<VaultItem>,
    authUser: Types.ObjectId,
  ) {
    if (!doc.owner.equals(authUser)) {
      throw new UnauthorizedUserException('User is not the owner of the doc');
    }
  }

  async getDocDresponseForSmartContract(
    orgId: Types.ObjectId,
    docId: Types.ObjectId,
    network: number,
  ): Promise<DocDresponse> {
    const orgIdBinaryAddr = this.cryptoService.getBinaryAddress(
      orgId.toString(),
    );
    const docIdBinaryAddr = this.cryptoService.getBinaryAddress(
      docId.toString(),
    );
    return this.web3Service.getCidNsha256(
      orgIdBinaryAddr,
      docIdBinaryAddr,
      network,
    );
  }

  ensureMessageTxIdExists(endorsementMetadata: VaultItem) {
    if (!endorsementMetadata?.messageTxId) {
      throw new InternalErrorException('Message tx id undefined');
    }

    return endorsementMetadata.messageTxId;
  }

  async getDocDresponseForConsensus(
    messageTxId: string,
  ): Promise<DocDresponse> {
    return this.hederaService.getCidNsha256(messageTxId);
  }

  async getPublicDocumentBuffer(
    cid: string,
    doc: VaultItem,
    privateKey: string,
  ) {
    const encryptedBuffer = await this.filebaseService.getFile(cid);
    const decryptedBuffer = this.cryptoService.decryptFile(
      encryptedBuffer,
      privateKey,
      {
        enc_pass: doc.encPass,
        iv: doc.iv,
        salt: doc.salt,
      },
    );
    return decryptedBuffer;
  }

  getVerificationMetadata(fileBuffer: Buffer, sha256: string) {
    const bufferHash = this.cryptoService.hashBuffer(fileBuffer);

    let status = DocValidityStatus.VERIFIED;
    let severity = Severity.SUCCESS;

    if (sha256 !== bufferHash) {
      status = DocValidityStatus.TAMPERED;
      severity = Severity.ERROR;
    }

    return { status, severity };
  }

  async findByIntRefAndOwnerOrThrow(
    int_ref: string | Types.ObjectId,
    owner: Types.ObjectId,
  ) {
    const item = await this.model.findOne({
      int_ref: toObjectId(int_ref),
      owner,
    });
    if (!item) {
      throw new Error('Vault item not found');
    }
    return item;
  }

  private async getPersistedAuditData(cid: string) {
    const data = await this.filebaseService.getText(cid);
    return JSON.parse(data) as IPersistedAuditTrailData;
  }

  async getViewablePayload(doc: MongoPlainJsObject<VaultItem>) {
    let docCidAndHash: DocDresponse;
    let dData: CustomHcsData | CustomEvmTransaction;
    let persistedAuditData: IPersistedAuditTrailData | undefined;

    const fetchPersistedAuditData = async (cid?: string) =>
      cid ? await this.getPersistedAuditData(cid) : undefined;

    if (doc.dConfig.type === DConfigType.SMART_CONTRACT) {
      const { network } = doc.dConfig.evmConfig as PersistedEvmConfig;
      [docCidAndHash, dData] = await Promise.all([
        this.getDocDresponseForSmartContract(doc.org, doc._id, network),
        this.web3Service.getTransaction(doc.txHash as string, network),
      ]);
      // TODO: No audit log for smart contract
      persistedAuditData = undefined;
    } else {
      const messageTxId = this.ensureMessageTxIdExists(doc);
      docCidAndHash = await this.getDocDresponseForConsensus(messageTxId);
      dData = { messageTxId };
      persistedAuditData = await fetchPersistedAuditData(
        docCidAndHash.auditLogCid,
      );
    }

    const buffer = await this.getPublicDocumentBuffer(
      docCidAndHash.cid,
      doc,
      this.endorsementPrivateKey,
    );

    const verificationMetadata = this.getVerificationMetadata(
      buffer,
      docCidAndHash.sha256,
    );

    let auditTrail: AuditTrail | undefined = persistedAuditData
      ? {
          ...persistedAuditData,
          dDataType: doc.dConfig.type as DConfigType,
          dData,
        }
      : undefined;

    const payload: ViewDocPayload = {
      id: doc._id,
      verificationMetadata,
      auditTrail,
    };

    return { payload, buffer };
  }
}

export default VaultItemHelperService;
