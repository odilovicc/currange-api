import {Controller, Post, Body, HttpStatus, UseGuards, HttpCode, Get, Query} from "@nestjs/common";
import {ApiTags} from "@nestjs/swagger";
import {TokensInterface} from "@/types/auth/interfaces/token.interface";
import {Token} from "@/decorators/token.decorator";
import {WebAuthService} from "./web-auth.service";
import {IServiceResponse} from "@/types/global/general";
import {WebAuthGuard} from "@/guard/web-auth.guard";
import {CLIENT_APP_ENDPOINT_PREFIX} from "@/config/configuration";
import {
	WebRecoverPasswordConfirmDto,
	WebRecoverPasswordDto,
	WebSignInDto,
	WebSignUpConfirmDto,
	WebSignUpDto,
} from "@/types/auth";
import {DealsService} from "@/modules/deals/deals.service";

@ApiTags(`${CLIENT_APP_ENDPOINT_PREFIX}/auth`)
@Controller("auth")
export class WebAuthController {
	constructor(
		private readonly authService: WebAuthService,
		private readonly dealsService: DealsService,
	) {}

	@HttpCode(HttpStatus.CREATED)
	@Post("sign-up")
	async signUp(@Body() data: WebSignUpDto): Promise<IServiceResponse> {
		return await this.authService.signUpNewUserByEmail(data);
	}

	@HttpCode(HttpStatus.OK)
	@Get("sign-up/confirm")
	async signUpConfirm(@Query() query: WebSignUpConfirmDto): Promise<IServiceResponse> {
		return await this.authService.signUpConfirmByToken(query.checkToken);
	}

	@HttpCode(HttpStatus.OK)
	@Post("sign-in")
	async loginUser(@Body() data: WebSignInDto): Promise<IServiceResponse<TokensInterface>> {
		return await this.authService.signInUser(data);
	}

	@HttpCode(HttpStatus.CREATED)
	@Post("recover-password")
	async recoverPassword(@Body() data: WebRecoverPasswordDto): Promise<IServiceResponse> {
		return await this.authService.recoverPasswordByEmail(data.email);
	}

	@HttpCode(HttpStatus.CREATED)
	@Post("recover-password/confirm")
	async recoverPasswordConfirm(
		@Body() data: WebRecoverPasswordConfirmDto,
	): Promise<IServiceResponse> {
		return await this.authService.recoverPasswordByEmailConfirm(data);
	}

	@UseGuards(WebAuthGuard)
	@HttpCode(HttpStatus.NO_CONTENT)
	@Post("logout")
	async logoutUser(@Token() token: string): Promise<IServiceResponse<{success: boolean}>> {
		return await this.authService.logoutUser({token});
	}

	@UseGuards(WebAuthGuard)
	@HttpCode(HttpStatus.OK)
	@Post("user-data")
	async getUserData() {
		return this.authService.getUserData();
	}
}
