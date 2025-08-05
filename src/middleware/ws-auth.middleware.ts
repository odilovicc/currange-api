import {HttpStatus, Injectable, NestMiddleware} from "@nestjs/common";
import {JwtService} from "@nestjs/jwt";
import {Socket} from "socket.io";
import {WsException} from "@nestjs/websockets";
import {appGenerateResponse, getField} from "@/types/global";
import {JwtPayloadInterface} from "@/types/auth/interfaces/jwt.payload.interface";
import process from "process";

@Injectable()
export class WsAuthMiddleware implements NestMiddleware {
	constructor(private jwtService: JwtService) {}

	async use(socket: Socket, next: (err?: Error) => void) {
		try {
			const token = this.extractTokenFromHeader(socket.handshake?.auth?.token);
			const exceptionData = appGenerateResponse(null, ["Unauthorized"], HttpStatus.UNAUTHORIZED);
			if (!!token) {
				const payload = await this.jwtService.verifyAsync<JwtPayloadInterface>(token, {
					secret: process.env.ACCESS_TOKEN_SECRET || "secret",
				});
				console.log("MIDDLEWARE USER ID: ", getField(payload, "id"));
				socket.data.user = payload;
				next();
			} else {
				next(new WsException(exceptionData));
			}
		} catch (err) {
			console.error(err);
			next(new WsException("Unauthorized"));
		}
	}

	private extractTokenFromHeader(str: any): string | undefined {
		const [type, token] = !!str ? str.split(" ") : [];
		return type === "Bearer" ? token : undefined;
	}
}
