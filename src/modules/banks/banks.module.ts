import {forwardRef, Module} from "@nestjs/common";
import {BanksController} from "./banks.controller";
import {BanksService} from "./banks.service";
import {AuthModule} from "@/modules/auth/auth.module";

@Module({
	imports: [forwardRef(() => AuthModule)],
	controllers: [BanksController],
	providers: [BanksService],
	exports: [BanksService],
})
export class BanksModule {}
