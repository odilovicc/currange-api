import {forwardRef, Module} from "@nestjs/common";
import {AuthController} from "./auth.controller";
import {AuthService} from "./auth.service";
import {JwtModule, JwtService} from "@nestjs/jwt";
import {ConfigModule, ConfigService} from "@nestjs/config";
import {accessTokenConfig} from "@/config/configuration";
import {AuthGuard} from "@/guard/auth.guard";
import {UsersModule} from "@/modules/users/users.module";

@Module({
	imports: [
		JwtModule.registerAsync({
			imports: [ConfigModule],
			inject: [ConfigService],
			useFactory: accessTokenConfig,
		}),
		forwardRef(() => UsersModule),
	],
	controllers: [AuthController],
	providers: [AuthService, AuthGuard, JwtService],
	exports: [AuthGuard, AuthService, JwtService],
})
export class AuthModule {}
