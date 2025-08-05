import {forwardRef, Module} from "@nestjs/common";
import {CommissionService} from "./commission.service";
import {CommissionController} from "./commission.controller";
import {AuthModule} from "../auth/auth.module";
import {UsersModule} from "@/modules/users/users.module";

@Module({
	imports: [forwardRef(() => AuthModule), forwardRef(() => UsersModule)],
	controllers: [CommissionController],
	providers: [CommissionService],
	exports: [CommissionService],
})
export class CommissionModule {}
