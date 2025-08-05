import {Controller, Post, Body, HttpStatus, UseGuards, HttpCode} from "@nestjs/common";
import {ApiBody, ApiTags} from "@nestjs/swagger";
import {LoginDto} from "@/types/auth/dto/login.dto";
import {TokensInterface} from "@/types/auth/interfaces/token.interface";
import {AuthGuard} from "@/guard/auth.guard";
import {Token} from "@/decorators/token.decorator";
import {AuthService} from "./auth.service";
import {IServiceResponse} from "@/types/global/general";

@ApiTags("auth")
@Controller("auth")
export class AuthController {
	constructor(private readonly authService: AuthService) {}

	@ApiBody({type: LoginDto})
	@Post("login")
	async loginUser(@Body() data: LoginDto): Promise<IServiceResponse<TokensInterface>> {
		return await this.authService.loginUser(data);
	}

	@UseGuards(AuthGuard)
	@HttpCode(HttpStatus.NO_CONTENT)
	@Post("logout")
	async logoutUser(@Token() token: string): Promise<IServiceResponse<{success: boolean}>> {
		return await this.authService.logoutUser({token});
	}

	@UseGuards(AuthGuard)
	@HttpCode(HttpStatus.OK)
	@Post("user-data")
	async getUserData() {
		return this.authService.getUserData();
	}
}
