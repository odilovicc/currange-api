import {
	BadRequestException,
	forwardRef,
	HttpException,
	HttpStatus,
	Inject,
	Injectable,
	UnauthorizedException,
} from "@nestjs/common";
import {PrismaService} from "@/modules/prisma/prisma.service";
import {IServiceResponse} from "@/types/global/general";
import {TokensInterface} from "@/types/auth/interfaces/token.interface";
import {appGenerateResponse} from "@/types/global/functions.helper";
import {compare} from "bcrypt";
import {JwtPayloadInterface} from "@/types/auth/interfaces/jwt.payload.interface";
import {JwtModuleOptions, JwtService} from "@nestjs/jwt";
import {ConfigService} from "@nestjs/config";
import {CONFIG_ACCESS_TOKEN} from "@/config/configuration";
import {CustomRequest, DefaultStatus, RequestUserData} from "@/types/global";
import {VerifyTokenDto} from "@/types/auth/dto/verify.token.dto";
import {REQUEST} from "@nestjs/core";
import {UsersService} from "@/modules/users/users.service";
import {WebSignUpDto, WebSignInDto, WebRecoverPasswordConfirmDto} from "@/types/auth";
import {MailService} from "@/modules/helpers/mail.service";
import {RecoverPasswordDto} from "@/types/auth/dto/recover-password.dto";
import {ChangeUsernameDto, ChangeEmailDto, ChangeClientDataDto} from "@/types/auth";

@Injectable()
export class WebAuthService {
	private accessTokenConfig: JwtModuleOptions =
		this.configService.get<JwtModuleOptions>(CONFIG_ACCESS_TOKEN);

	constructor(
		private readonly prisma: PrismaService,
		private readonly mailService: MailService,
		private readonly jwtService: JwtService,
		private readonly configService: ConfigService,
		@Inject(forwardRef(() => UsersService))
		private readonly usersService: UsersService,
		@Inject(REQUEST) private request: CustomRequest,
	) {}

	async signUpNewUserByEmail(data: WebSignUpDto) {
		if (data.password !== data.password_repeat) {
			throw new HttpException(
				appGenerateResponse(null, ["password repeat error!"], HttpStatus.BAD_REQUEST),
				HttpStatus.BAD_REQUEST,
			);
		}

		const checkUser = await this.usersService.getUserByEmail(data.email);
		if (!!checkUser) {
			throw new HttpException(
				appGenerateResponse(null, ["email already exist!"], HttpStatus.BAD_REQUEST),
				HttpStatus.BAD_REQUEST,
			);
		}

		const checkToken = await this.usersService.signUpUserByEmail(data.email, data.password);
		if (!!checkToken) {
			await this.mailService.sendConfirmLinkForRegistration(data.email, checkToken);
			return appGenerateResponse(null, [
				"На ваш адрес электронной почты отправлено письмо для подтверждения.",
			]);
		} else {
			throw new HttpException(
				appGenerateResponse(null, ["user create error!"], HttpStatus.BAD_GATEWAY),
				HttpStatus.BAD_GATEWAY,
			);
		}
	}

	async signUpConfirmByToken(token: string) {
		const checkToken = await this.usersService.checkUserToken(token, true);
		if (!!checkToken) {
			return appGenerateResponse(null, [
				"Регистрация успешно завершена. Теперь вы можете войти в свой кабинет",
			]);
		} else {
			throw new HttpException(
				appGenerateResponse(null, ["token not found"], HttpStatus.NOT_FOUND),
				HttpStatus.NOT_FOUND,
			);
		}
	}

	async signInUser(data: WebSignInDto): Promise<IServiceResponse<TokensInterface>> {
		const user = await this.usersService.getClientByEmail(data.email);

		if (!user) {
			throw new BadRequestException(
				appGenerateResponse(data, [`Incorrect email or password.`], HttpStatus.UNAUTHORIZED),
			);
		}

		if (user.status !== DefaultStatus.ACTIVE) {
			throw new UnauthorizedException(
				appGenerateResponse(data, [`User is inactive.`], HttpStatus.UNAUTHORIZED),
			);
		}

		const comparePassword = await compare(data.password, user.password);

		if (!comparePassword) {
			throw new UnauthorizedException(
				appGenerateResponse(data, [`Incorrect username or password.`], HttpStatus.UNAUTHORIZED),
			);
		}

		const payload: JwtPayloadInterface = {
			id: user.id,
			email: user.email,
			phone: user.phone,
			roleId: user.roleId,
			username: user.username,
			firstName: user.firstName,
			lastName: user.lastName,
		};

		const tokens = await this.getTokens(payload);

		await this.prisma.userSession.updateMany({
			where: {userId: user.id},
			data: {status: DefaultStatus.INACTIVE},
		});

		await this.prisma.userSession.create({
			data: {
				userId: user.id,
				status: DefaultStatus.ACTIVE,
				// refreshToken: tokens.refreshToken,
				token: tokens.accessToken,
			},
		});

		return appGenerateResponse(tokens);
	}

	async recoverPasswordByEmail(email: string) {
		const user = await this.usersService.getClientByEmail(email);

		if (!user) {
			throw new BadRequestException(
				appGenerateResponse({email}, [`Incorrect email.`], HttpStatus.UNAUTHORIZED),
			);
		}

		if (user.status !== DefaultStatus.ACTIVE) {
			throw new UnauthorizedException(
				appGenerateResponse({email}, [`User is inactive.`], HttpStatus.UNAUTHORIZED),
			);
		}

		const checkToken = await this.usersService.createTokenForRecoverPassword(email);
		if (!!checkToken) {
			await this.mailService.sendConfirmLinkForRecoverPassword(email, checkToken);
			return appGenerateResponse(null, [
				"На ваш адрес электронной почты отправлено письмо для подтверждения.",
			]);
		} else {
			throw new HttpException(
				appGenerateResponse(null, ["user error!"], HttpStatus.BAD_GATEWAY),
				HttpStatus.BAD_GATEWAY,
			);
		}
	}

	async recoverPasswordByEmailConfirm(data: WebRecoverPasswordConfirmDto) {
		const user = await this.usersService.getClientByToken(data.checkToken);

		if (data.password !== data.password_repeat) {
			throw new HttpException(
				appGenerateResponse(null, ["password repeat error!"], HttpStatus.BAD_REQUEST),
				HttpStatus.BAD_REQUEST,
			);
		}

		if (!user) {
			throw new BadRequestException(
				appGenerateResponse(data, [`Token expire or Incorrect.`], HttpStatus.UNAUTHORIZED),
			);
		}

		const result = await this.usersService.updateUserPassword(user.id, data.password);
		if (!!result) {
			return appGenerateResponse(null, ["Пароль успешно изменен."]);
		} else {
			throw new HttpException(
				appGenerateResponse(null, ["user error!"], HttpStatus.BAD_GATEWAY),
				HttpStatus.BAD_GATEWAY,
			);
		}
	}

	async changeUserPassword(data: RecoverPasswordDto) {
		if (data.password !== data.password_repeat) {
			throw new HttpException(
				appGenerateResponse(null, ["password repeat error!"], HttpStatus.BAD_REQUEST),
				HttpStatus.BAD_REQUEST,
			);
		}
		const checkOldPassword = await this.usersService.checkClientOldPassword(
			this.request.user.id,
			data.old_password,
		);
		if (!checkOldPassword) {
			throw new HttpException(
				appGenerateResponse(null, ["Incorrect old password!"], HttpStatus.BAD_REQUEST),
				HttpStatus.BAD_REQUEST,
			);
		}

		const result = await this.usersService.updateUserPassword(this.request.user.id, data.password);
		if (!!result) {
			return appGenerateResponse(null, ["Пароль успешно изменен."]);
		} else {
			throw new HttpException(
				appGenerateResponse(null, ["user error!"], HttpStatus.BAD_GATEWAY),
				HttpStatus.BAD_GATEWAY,
			);
		}
	}

	async changeUserData(data: ChangeClientDataDto) {
		const user = await this.usersService.getClientById(this.request.user.id);

		if (!!user) {
			const result = await this.usersService.update(user.id, {
				firstName: data.firstName,
				lastName: data.lastName,
				photo: !!data.photo ? data.photo : undefined,
			});
			if (!!result) {
				return appGenerateResponse(null, ["Успешно изменен."]);
			} else {
				throw new HttpException(
					appGenerateResponse(null, ["user error!"], HttpStatus.BAD_GATEWAY),
					HttpStatus.BAD_GATEWAY,
				);
			}
		}
	}

	async changeEmail(data: ChangeEmailDto) {
		const user = await this.usersService.getClientById(this.request.user.id);

		if (!!user) {
			const result = await this.usersService.update(user.id, {
				email: data.email,
			});
			if (!!result) {
				return appGenerateResponse(null, ["Успешно изменен."]);
			} else {
				throw new HttpException(
					appGenerateResponse(null, ["user error!"], HttpStatus.BAD_GATEWAY),
					HttpStatus.BAD_GATEWAY,
				);
			}
		}
	}

	async changeUsername(data: ChangeUsernameDto) {
		const user = await this.usersService.checkClientByUsername(data.username);

		if (!!user && user.id !== this.request.user.id) {
			throw new HttpException(
				appGenerateResponse(null, ["Username already exists."], HttpStatus.BAD_GATEWAY),
				HttpStatus.BAD_GATEWAY,
			);
		} else {
			const result = await this.usersService.update(this.request.user.id, {
				username: data.username,
			});
			if (!!result) {
				return appGenerateResponse(null, ["Успешно изменен."]);
			} else {
				throw new HttpException(
					appGenerateResponse(null, ["user error!"], HttpStatus.BAD_GATEWAY),
					HttpStatus.BAD_GATEWAY,
				);
			}
		}
	}

	async getUserData(): Promise<IServiceResponse<RequestUserData>> {
		const user = await this.usersService.getClientById(this.request.user.id);
		return appGenerateResponse(user);
	}

	async getUserByToken(token: string): Promise<RequestUserData> {
		const query = await this.prisma.userSession.findFirst({
			where: {
				token,
				status: DefaultStatus.ACTIVE,
				user: {
					status: DefaultStatus.ACTIVE,
				},
			},
			select: {
				user: {
					select: {
						id: true,
						roleId: true,
						companyId: true,
						username: true,
						phone: true,
						email: true,
						firstName: true,
						lastName: true,
						middleName: true,
					},
				},
			},
		});
		if (!!query) {
			return query.user;
		}
		return null;
	}

	async logoutUser(data: VerifyTokenDto): Promise<IServiceResponse<{success: boolean}>> {
		const session = await this.prisma.userSession.findFirst({
			where: {
				token: data.token,
				status: DefaultStatus.ACTIVE,
			},
		});

		if (session) {
			await this.prisma.userSession.update({
				where: {id: session.id},
				data: {status: DefaultStatus.INACTIVE},
			});
			return appGenerateResponse({success: true});
		} else {
			return appGenerateResponse({success: false});
		}
	}

	async getTokens(payload: JwtPayloadInterface): Promise<TokensInterface> {
		const [accessToken] = await Promise.all([
			this.jwtService.signAsync(payload, {
				secret: this.accessTokenConfig.secret,
				expiresIn: this.accessTokenConfig.signOptions.expiresIn,
			}),
		]);

		return {
			accessToken,
		};
	}
}
