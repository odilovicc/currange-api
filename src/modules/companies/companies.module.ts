import {forwardRef, Module} from "@nestjs/common";
import {CompaniesService} from "./companies.service";
import {CompaniesController} from "./companies.controller";
import {AuthModule} from "../auth/auth.module";
import {UsersModule} from "@/modules/users/users.module";
import {FilesModule} from "@/modules/files/files.module";
import {CompanyBalanceService} from "@/modules/companies/company-balance.service";
import {CompanyBalanceController} from "@/modules/companies/company-balance.controller";
import {OrdersModule} from "@/modules/orders/orders.module";
import {CompanyAccountsController} from "@/modules/companies/company-accounts.controller";
import {CompanyAccountsService} from "@/modules/companies/company-accounts.service";
import {DealsModule} from "@/modules/deals/deals.module";
import {HelpersModule} from "@/modules/helpers/helpers.module";
import {ReviewsModule} from "@/modules/reviews/reviews.module";

@Module({
	imports: [
		forwardRef(() => AuthModule),
		forwardRef(() => UsersModule),
		forwardRef(() => FilesModule),
		forwardRef(() => OrdersModule),
		forwardRef(() => DealsModule),
		forwardRef(() => HelpersModule),
	],
	controllers: [CompaniesController, CompanyBalanceController, CompanyAccountsController],
	providers: [CompaniesService, CompanyBalanceService, CompanyAccountsService],
	exports: [CompaniesService, CompanyBalanceService, CompanyAccountsService],
})
export class CompaniesModule {}
