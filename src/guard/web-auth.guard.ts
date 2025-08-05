import {CanActivate, ExecutionContext, Injectable, UnauthorizedException} from "@nestjs/common";
import {JwtService} from "@nestjs/jwt";
import {Request} from "express";
import process from "process";
import {JwtPayloadInterface} from "@/types/auth/interfaces/jwt.payload.interface";
import {WebAuthService} from "@/modules/web/auth/web-auth.service";
import {UserRolesEnum} from "@/types/users";
import {WsException} from "@nestjs/websockets";

@Injectable()
export class WebAuthGuard implements CanActivate {
	constructor(
		private jwtService: JwtService,
		private readonly authService: WebAuthService,
	) {}

	async canActivate(context: ExecutionContext): Promise<boolean> {
		const request = context.switchToHttp().getRequest();
		const token = this.extractTokenFromHeader(request);
		if (!token) {
			throw new UnauthorizedException();
		}
		try {
			request["token"] = token;
			const payload = await this.jwtService.verifyAsync<JwtPayloadInterface>(token, {
				secret: process.env.ACCESS_TOKEN_SECRET || "secret",
			});
			if (!!token && !!payload) {
				const user = await this.authService.getUserByToken(token);
				if (!!user) {
					if (![UserRolesEnum.CLIENT_ADMIN, UserRolesEnum.CLIENT_USER].includes(user.roleId)) {
						throw new WsException("Unauthorized");
					}
					request["user"] = user;
				} else {
					throw new UnauthorizedException();
				}
			} else {
				throw new UnauthorizedException();
			}
		} catch (error) {
			console.error(error.message); // Локальная обработка ошибки
			throw new UnauthorizedException();
		}
		return true;
	}

	private extractTokenFromHeader(request: Request): string | undefined {
		const [type, token] = request.headers.authorization?.split(" ") ?? [];
		return type === "Bearer" ? token : undefined;
	}
}
