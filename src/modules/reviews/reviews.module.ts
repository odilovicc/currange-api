import {forwardRef, Module} from "@nestjs/common";
import {ReviewsService} from "./reviews.service";
import {ReviewsController} from "./reviews.controller";
import {AuthModule} from "../auth/auth.module";
import {UsersModule} from "@/modules/users/users.module";
import {DealsModule} from "@/modules/deals/deals.module";

@Module({
	imports: [
		forwardRef(() => AuthModule),
		forwardRef(() => DealsModule),
		forwardRef(() => UsersModule),
	],
	controllers: [ReviewsController],
	providers: [ReviewsService],
	exports: [ReviewsService],
})
export class ReviewsModule {}
