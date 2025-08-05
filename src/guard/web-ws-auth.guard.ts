import {CanActivate, ExecutionContext, HttpStatus, Injectable} from "@nestjs/common";
import {JwtService} from "@nestjs/jwt";
import {WsException} from "@nestjs/websockets";
import {JwtPayloadInterface} from "@/types/auth/interfaces/jwt.payload.interface";
import process from "process";
import {UserRolesEnum} from "@/types/users";
import {WebAuthService} from "@/modules/web/auth/web-auth.service";
import {appGenerateResponse} from "@/types/global";

@Injectable()
export class WebWsAuthGuard implements CanActivate {
	constructor(
		private jwtService: JwtService,
		private readonly authService: WebAuthService,
	) {}

	async canActivate(context: ExecutionContext): Promise<boolean> {
		const client = context.switchToWs().getClient();
		const token = this.extractTokenFromHeader(client);
		const exceptionData = appGenerateResponse(null, ["Unauthorized"], HttpStatus.UNAUTHORIZED);
		if (!token) {
			throw new WsException(exceptionData);
		}
		try {
			client["token"] = token;
			const payload = await this.jwtService.verifyAsync<JwtPayloadInterface>(token, {
				secret: process.env.ACCESS_TOKEN_SECRET || "secret",
			});
			if (!!token && !!payload) {
				// const user = await this.authService.getUserByToken(token);
				if (!!payload) {
					if (![UserRolesEnum.CLIENT_ADMIN, UserRolesEnum.CLIENT_USER].includes(payload.roleId)) {
						throw new WsException(exceptionData);
					}
					client["user"] = payload;
					return true;
				} else {
					throw new WsException(exceptionData);
				}
			} else {
				throw new WsException(exceptionData);
			}
			return false;
		} catch (err) {
			console.log(err);
			throw new WsException(exceptionData);
		}
	}

	private extractTokenFromHeader(request: any): string | undefined {
		const [type, token] = request.handshake?.auth?.token?.split(" ") ?? [];
		return type === "Bearer" ? token : undefined;
	}
}
