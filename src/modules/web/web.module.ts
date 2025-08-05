import {forwardRef, Module} from "@nestjs/common";
import {JwtModule, JwtService} from "@nestjs/jwt";
import {ConfigModule, ConfigService} from "@nestjs/config";
import {accessTokenConfig} from "@/config/configuration";
import {UsersModule} from "@/modules/users/users.module";
import {WebAuthController} from "@/modules/web/auth/web-auth.controller";
import {WebAuthService} from "@/modules/web/auth/web-auth.service";
import {HelpersModule} from "@/modules/helpers/helpers.module";
import {RegionsModule} from "@/modules/regions/regions.module";
import {WebDataController} from "@/modules/web/data/web-data.controller";
import {BanksModule} from "@/modules/banks/banks.module";
import {CompaniesModule} from "@/modules/companies/companies.module";
import {WebCabinetController} from "@/modules/web/cabinet/web-cabinet.controller";
import {WebFilesController} from "@/modules/web/files/web-files.controller";
import {FilesModule} from "@/modules/files/files.module";
import {WebOrdersController} from "@/modules/web/orders/web-orders.controller";
import {DealsModule} from "@/modules/deals/deals.module";
import {CurrencyModule} from "@/modules/currency/currency.module";
import {OrdersModule} from "@/modules/orders/orders.module";
import {WebDealsController} from "@/modules/web/deals/web-deals.controller";
import {WebDealsChatController} from "@/modules/web/deals/web-deals-chat.controller";
import {CommissionModule} from "@/modules/commission/commission.module";
import {WebWsAuthGuard} from "@/guard/web-ws-auth.guard";
import {WebMainGateway} from "@/modules/web/socket/web-main.gateway";
import {WsAuthMiddleware} from "@/middleware/ws-auth.middleware";
import {PostsModule} from "@/modules/posts/posts.module";
import {WebCompanyController} from "@/modules/web/company/web-company.controller";
import {ReviewsModule} from "@/modules/reviews/reviews.module";
import {FeedbackModule} from "@/modules/feedback/feedback.module";
import {ThrottlerModule} from "@nestjs/throttler";

@Module({
	imports: [
		JwtModule.registerAsync({
			imports: [ConfigModule],
			inject: [ConfigService],
			useFactory: accessTokenConfig,
		}),
		ThrottlerModule.forRoot([
			{
				ttl: 10 * 1000, // 10 секунд
				limit: 1,
			},
		]),
		forwardRef(() => UsersModule),
		forwardRef(() => HelpersModule),
		RegionsModule,
		BanksModule,
		CurrencyModule,
		CompaniesModule,
		FilesModule,
		OrdersModule,
		DealsModule,
		CommissionModule,
		PostsModule,
		ReviewsModule,
		FeedbackModule,
	],
	controllers: [
		WebAuthController,
		WebDataController,
		WebCabinetController,
		WebFilesController,
		WebOrdersController,
		WebDealsController,
		WebDealsChatController,
		WebCompanyController,
	],
	providers: [
		WebAuthService,
		WsAuthMiddleware,
		WebWsAuthGuard,
		JwtService,
		WebMainGateway,
	],
	exports: [WebAuthService, WsAuthMiddleware, WebWsAuthGuard, JwtService],
})
export class WebModule {}
