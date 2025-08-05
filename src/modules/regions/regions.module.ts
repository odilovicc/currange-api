import {Module, forwardRef} from "@nestjs/common";
import {RegionsService} from "./regions.service";
import {RegionsController} from "./regions.controller";
import {AuthModule} from "../auth/auth.module";

@Module({
	imports: [forwardRef(() => AuthModule)],
	controllers: [RegionsController],
	providers: [RegionsService],
	exports: [RegionsService],
})
export class RegionsModule {}
