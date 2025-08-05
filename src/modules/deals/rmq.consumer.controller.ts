import {Controller, OnModuleInit} from "@nestjs/common";
import {EventPattern, Payload} from "@nestjs/microservices";
import {IAnyObject, RMQ_EMITS} from "@/types/global";
import {ModuleRef} from "@nestjs/core";
import {DealsService} from "@/modules/deals/deals.service";

@Controller()
export class RmqConsumerController implements OnModuleInit {
	private dealsService: DealsService;

	constructor(private readonly moduleRef: ModuleRef) {}

	async onModuleInit() {
		this.dealsService = await this.moduleRef.resolve(DealsService);
	}

	@EventPattern(RMQ_EMITS.ADD_DEAL_LOG) // Ключ маршрутизации
	async rmqAddDealLog(@Payload() payload: IAnyObject) {
		await this.dealsService.addDealLog(payload);
	}
}
