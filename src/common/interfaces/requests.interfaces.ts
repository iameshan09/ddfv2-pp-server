import { Request } from "express";
import { JwtAction } from "../enums/jwt.action.enum";
import { AuthenticatedUser } from "./auth-module.interfaces";

interface ActionTokenRequest extends Request {
    auth: {
        sub: string;
        action: JwtAction;
    }
}

interface AuthenticatedRequest extends Request {
    user: AuthenticatedUser;
}

export { ActionTokenRequest, AuthenticatedRequest }