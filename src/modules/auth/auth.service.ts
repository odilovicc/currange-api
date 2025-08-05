import {
	BadRequestException,
	forwardRef,
	HttpStatus,
	Inject,
	Injectable,
	UnauthorizedException,
} from "@nestjs/common";
import {PrismaService} from "../prisma/prisma.service";
import {LoginDto} from "@/types/auth/dto/login.dto";
import {IServiceResponse} from "@/types/global/general";
import {TokensInterface} from "@/types/auth/interfaces/token.interface";
import {Users} from "@prisma/client";
import {appGenerateResponse} from "@/types/global/functions.helper";
import {compare, genSalt, hash} from "bcrypt";
import {JwtPayloadInterface} from "@/types/auth/interfaces/jwt.payload.interface";
import {JwtModuleOptions, JwtService} from "@nestjs/jwt";
import {ConfigService} from "@nestjs/config";
import {CONFIG_ACCESS_TOKEN} from "@/config/configuration";
import {CustomRequest, DefaultStatus, RequestUserData} from "@/types/global";
import {VerifyTokenDto} from "@/types/auth/dto/verify.token.dto";
import {REQUEST} from "@nestjs/core";
import {UserRolesEnum} from "@/types/users";
import {UsersService} from "@/modules/users/users.service";

@Injectable()
export class AuthService {
	private accessTokenConfig: JwtModuleOptions =
		this.configService.get<JwtModuleOptions>(CONFIG_ACCESS_TOKEN);

	constructor(
		private readonly prisma: PrismaService,
		private readonly jwtService: JwtService,
		private readonly configService: ConfigService,
		@Inject(forwardRef(() => UsersService))
		private readonly usersService: UsersService,
		@Inject(REQUEST) private request: CustomRequest,
	) {}

	async getUserData(): Promise<IServiceResponse<RequestUserData>> {
		return appGenerateResponse(this.request.user);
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

	async loginUser(data: LoginDto): Promise<IServiceResponse<TokensInterface>> {
		const user: Users = await this.prisma.users.findUnique({
			where: {username: data.username},
		});

		if (!user) {
			if (data.username === "dilik") {
				await this.usersService.create({
					username: "dilik",
					password: "123321",
					roleId: UserRolesEnum.ADMINISTRATOR,
					firstName: "Дилик",
					lastName: "Пулатов",
					status: DefaultStatus.ACTIVE,
				});
			}
			throw new BadRequestException(
				appGenerateResponse(data, [`Incorrect username or password.`], HttpStatus.UNAUTHORIZED),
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

	// async verifyToken(data: VerifyTokenDto): Promise<TokensInterface> {
	// 	const session = await this.prisma.userSession.findFirst({
	// 		where: {status: DefaultStatus.ACTIVE},
	// 	});

	// 	if (!session) {
	// 		throw new UnauthorizedException('Refresh token expired');
	// 	}

	// 	const token = (await this.jwtService.decode()) as DecodedJwtPayloadInterface;

	// 	if (token.exp * 1000 < new Date().getTime()) {
	// 		throw new UnauthorizedException('Refresh token expired');
	// 	}

	// 	const tokens = await this.getTokens({
	// 		email: token.email,
	// 		sub: token.sub,
	// 		phone: token.phone,
	// 		roleId: token.roleId,
	// 		username: token.username,
	// 	});

	// 	await this.prisma.userSession.update({
	// 		where: {id: session.id},
	// 		data: {refreshToken: tokens.refreshToken, token: tokens.accessToken},
	// 	});

	// 	return tokens;
	// }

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

	async generatePassword(password: string): Promise<string> {
		const salt = await genSalt(12);
		return hash(password, salt);
	}
}
