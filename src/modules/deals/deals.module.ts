import {forwardRef, Module} from "@nestjs/common";
import {DealsService} from "./deals.service";
import {DealsController} from "./deals.controller";
import {AuthModule} from "../auth/auth.module";
import {UsersModule} from "@/modules/users/users.module";
import {OrdersModule} from "@/modules/orders/orders.module";
import {CommissionModule} from "@/modules/commission/commission.module";
import {CompaniesModule} from "@/modules/companies/companies.module";
import {HelpersModule} from "@/modules/helpers/helpers.module";
import {RabbitMqModule} from "@/modules/rabbit-mq/rabbit-mq.module";
import {RmqConsumerController} from "@/modules/deals/rmq.consumer.controller";
import {AppealsService} from "@/modules/deals/appeals.service";
import {AppealsController} from "@/modules/deals/appeals.controller";
import {WebMainGateway} from "@/modules/web/socket/web-main.gateway";
import {WsAuthMiddleware} from "@/middleware/ws-auth.middleware";

@Module({
	imports: [
		forwardRef(() => AuthModule),
		forwardRef(() => UsersModule),
		forwardRef(() => HelpersModule),
		forwardRef(() => OrdersModule),
		forwardRef(() => CommissionModule),
		forwardRef(() => CompaniesModule),
		RabbitMqModule,
	],
	controllers: [DealsController, AppealsController, RmqConsumerController],
	providers: [DealsService, AppealsService, WsAuthMiddleware, WebMainGateway],
	exports: [DealsService],
})
export class DealsModule {}
