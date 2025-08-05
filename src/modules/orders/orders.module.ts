import {forwardRef, Module} from "@nestjs/common";
import {OrdersService} from "./orders.service";
import {OrdersController} from "./orders.controller";
import {AuthModule} from "../auth/auth.module";
import {UsersModule} from "@/modules/users/users.module";
import {CompaniesModule} from "@/modules/companies/companies.module";
import {CommissionModule} from "@/modules/commission/commission.module";
import {DealsModule} from "@/modules/deals/deals.module";
import {HelpersModule} from "@/modules/helpers/helpers.module";
import {BanksModule} from "@/modules/banks/banks.module";
import {CurrencyModule} from "@/modules/currency/currency.module";
import {RabbitMqModule} from "@/modules/rabbit-mq/rabbit-mq.module";
import {ReviewsModule} from "@/modules/reviews/reviews.module";

@Module({
	imports: [
		forwardRef(() => AuthModule),
		forwardRef(() => CompaniesModule),
		forwardRef(() => UsersModule),
		forwardRef(() => CommissionModule),
		forwardRef(() => DealsModule),
		forwardRef(() => HelpersModule),
		forwardRef(() => BanksModule),
		forwardRef(() => CurrencyModule),
		forwardRef(() => ReviewsModule),
		RabbitMqModule,
	],
	controllers: [OrdersController],
	providers: [OrdersService],
	exports: [OrdersService],
})
export class OrdersModule {}
