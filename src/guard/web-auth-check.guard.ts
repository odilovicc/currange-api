import {CanActivate, ExecutionContext, Injectable} from "@nestjs/common";
import {JwtService} from "@nestjs/jwt";
import {Request} from "express";
import process from "process";
import {JwtPayloadInterface} from "@/types/auth/interfaces/jwt.payload.interface";
import {WebAuthService} from "@/modules/web/auth/web-auth.service";
import {UserRolesEnum} from "@/types/users";

@Injectable()
export class WebAuthCheckGuard implements CanActivate {
	constructor(
		private jwtService: JwtService,
		private readonly authService: WebAuthService,
	) {}

	async canActivate(context: ExecutionContext): Promise<boolean> {
		const request = context.switchToHttp().getRequest();
		const token = this.extractTokenFromHeader(request);
		try {
			if (!!token) {
				request["token"] = token;
				const payload = await this.jwtService.verifyAsync<JwtPayloadInterface>(token, {
					secret: process.env.ACCESS_TOKEN_SECRET || "secret",
				});
				if (!!payload) {
					const user = await this.authService.getUserByToken(token);
					if (!!user) {
						if ([UserRolesEnum.CLIENT_ADMIN, UserRolesEnum.CLIENT_USER].includes(user.roleId)) {
							request["user"] = user;
						}
					}
				}
			}
		} catch (error) {
			console.error(error.message); // Локальная обработка ошибки
		}
		return true;
	}

	private extractTokenFromHeader(request: Request): string | undefined {
		const [type, token] = request.headers.authorization?.split(" ") ?? [];
		return type === "Bearer" ? token : undefined;
	}
}
