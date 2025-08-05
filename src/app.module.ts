import {Module} from "@nestjs/common";
import {ConfigModule} from "@nestjs/config";
import {
	accessTokenConfig,
	ADMIN_APP_ENDPOINT_PREFIX,
	appConfig,
	CLIENT_APP_ENDPOINT_PREFIX,
	dbConfig,
} from "@/config/configuration";
import {PrismaModule} from "@/modules/prisma/prisma.module";
import {AuthModule} from "@/modules/auth/auth.module";
import {UsersModule} from "@/modules/users/users.module";
import {RegionsModule} from "@/modules/regions/regions.module";
import {FilesModule} from "@/modules/files/files.module";
import {RouterModule} from "@nestjs/core";
import {CompaniesModule} from "@/modules/companies/companies.module";
import {WebModule} from "@/modules/web/web.module";
import {HelpersModule} from "@/modules/helpers/helpers.module";
import {BanksModule} from "@/modules/banks/banks.module";
import {CurrencyModule} from "@/modules/currency/currency.module";
import {DealsModule} from "@/modules/deals/deals.module";
import {PostsModule} from "@/modules/posts/posts.module";
import {OrdersModule} from "@/modules/orders/orders.module";
import {CommissionModule} from "@/modules/commission/commission.module";
import {RabbitMqModule} from "@/modules/rabbit-mq/rabbit-mq.module";
import {ReviewsModule} from "@/modules/reviews/reviews.module";
import {FeedbackModule} from "@/modules/feedback/feedback.module";

@Module({
	imports: [
		ConfigModule.forRoot({
			isGlobal: true,
			load: [appConfig, dbConfig, accessTokenConfig],
			envFilePath: [".env.local", ".env"],
		}),
		PrismaModule,
		RabbitMqModule,
		HelpersModule,
		AuthModule,
		UsersModule,
		CompaniesModule,
		FilesModule,
		RegionsModule,
		BanksModule,
		CurrencyModule,
		OrdersModule,
		DealsModule,
		PostsModule,
		CommissionModule,
		ReviewsModule,
		FeedbackModule,
		WebModule,
		RouterModule.register([
			{path: ADMIN_APP_ENDPOINT_PREFIX, module: AuthModule},
			{path: ADMIN_APP_ENDPOINT_PREFIX, module: UsersModule},
			{path: ADMIN_APP_ENDPOINT_PREFIX, module: CompaniesModule},
			{path: ADMIN_APP_ENDPOINT_PREFIX, module: FilesModule},
			{path: ADMIN_APP_ENDPOINT_PREFIX, module: RegionsModule},
			{path: ADMIN_APP_ENDPOINT_PREFIX, module: BanksModule},
			{path: ADMIN_APP_ENDPOINT_PREFIX, module: CurrencyModule},
			{path: ADMIN_APP_ENDPOINT_PREFIX, module: OrdersModule},
			{path: ADMIN_APP_ENDPOINT_PREFIX, module: DealsModule},
			{path: ADMIN_APP_ENDPOINT_PREFIX, module: PostsModule},
			{path: ADMIN_APP_ENDPOINT_PREFIX, module: CommissionModule},
			{path: ADMIN_APP_ENDPOINT_PREFIX, module: HelpersModule},
			{path: ADMIN_APP_ENDPOINT_PREFIX, module: ReviewsModule},
			{path: ADMIN_APP_ENDPOINT_PREFIX, module: FeedbackModule},
			{path: CLIENT_APP_ENDPOINT_PREFIX, module: WebModule},
		]),
	],
})
export class AppModule {}
