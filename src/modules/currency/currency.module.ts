import {forwardRef, Module} from "@nestjs/common";
import {CurrencyController} from "./currency.controller";
import {CurrencyService} from "./currency.service";
import {AuthModule} from "@/modules/auth/auth.module";

@Module({
	imports: [forwardRef(() => AuthModule)],
	controllers: [CurrencyController],
	providers: [CurrencyService],
	exports: [CurrencyService],
})
export class CurrencyModule {}
