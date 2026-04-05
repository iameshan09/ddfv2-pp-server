import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { Cache } from 'cache-manager';
import { v4 as uuidv4 } from 'uuid';
import OtpNotFoundException from '../exceptions/http/common/otp-not-found.exception';
import {
  OTPBindWithActionPayload,
  OtpData,
  OTPRemainingResponse,
} from '../types/otp';
import OtpExpiredException from '../exceptions/http/common/otp-expired.exception';
import OtpInvalidException from '../exceptions/http/common/otp-invalid.exception';

@Injectable()
export class OTPService {
  private OTP_LIVE_DURATION = 300000;
  constructor(@Inject(CACHE_MANAGER) private readonly cacheManager: Cache) {}

  async generate(
    email: string,
    identifier?: string,
    system = true,
  ): Promise<{ token: string; otp: string }> {
    let tempToken;
    if (identifier) {
      tempToken = identifier;
    } else {
      tempToken = uuidv4();
    }
    const otp = Math.floor(100000 + Math.random() * 900000).toString(); //Comment for Development stage
    // const otp = '123456';
    // Store OTP with 5 minute expiration
    const expiresAt = Date.now() + this.OTP_LIVE_DURATION;
    await this.cacheManager.set(
      tempToken,
      {
        system,
        email,
        otp,
        expiresAt,
      },
      this.OTP_LIVE_DURATION,
    );
    // todo:Send OTP Via Email
    return { token: tempToken, otp };
  }

  async verify(tempToken: string, otp: string): Promise<string> {
    const storeData: OtpData | undefined =
      await this.cacheManager.get(tempToken);
    if (!storeData) {
      throw new OtpNotFoundException('OTP not found');
    }

    if (storeData.expiresAt < Date.now()) {
      await this.cacheManager.del(tempToken);
      throw new OtpExpiredException('OTP Expired');
    }

    if (storeData.otp !== otp) {
      throw new OtpInvalidException('Invalid OTP');
    }

    await this.cacheManager.del(tempToken);

    return storeData.email;
  }

  async remainingTime(tempToken: string): Promise<OTPRemainingResponse> {
    const storeData: OtpData | undefined =
      await this.cacheManager.get(tempToken);
    if (!storeData) {
      throw new UnauthorizedException('Invalid OTP or OTP expired');
    }
    if (storeData.expiresAt < Date.now()) {
      await this.cacheManager.del(tempToken);
      throw new UnauthorizedException('OTP Expired');
    }
    const remainingTime = storeData.expiresAt - Date.now();
    return {
      remaining: remainingTime,
      expiresAt: new Date(storeData.expiresAt),
    };
  }

  async otpBindWithAction(actionId: string, token: string) {
    const expiresAt = Date.now() + this.OTP_LIVE_DURATION;
    await this.cacheManager.set(
      actionId,
      {
        token,
        expiresAt,
      },
      this.OTP_LIVE_DURATION,
    );
  }

  async verifyActionWithOtp(actionId: string, otp: string) {
    const actionData: OTPBindWithActionPayload | undefined =
      await this.cacheManager.get(actionId);
    if (!actionData) {
      throw new UnauthorizedException('Action Expired or Invalid');
    }

    if (actionData.expiresAt < Date.now()) {
      await this.cacheManager.del(actionId);
      throw new UnauthorizedException('Action Expired or Invalid');
    }
    const response = await this.verify(actionData.token, otp);
    await this.cacheManager.del(actionId);
    return response;
  }

  async generateCommon(
    email: string,
    identifier?: string,
    system = true,
  ): Promise<{ token: string; otp: string }> {
    let tempToken: string;
    if (identifier) {
      tempToken = identifier;
    } else {
      tempToken = uuidv4();
    }
    const otp = '123456';
    const expiresAt = Date.now() + this.OTP_LIVE_DURATION;
    await this.cacheManager.set(
      tempToken,
      {
        system,
        email,
        otp,
        expiresAt,
      },
      this.OTP_LIVE_DURATION,
    );
    return { token: tempToken, otp };
  }
}
