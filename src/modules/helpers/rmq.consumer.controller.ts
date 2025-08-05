import {Controller, OnModuleInit} from "@nestjs/common";
import {EventPattern, Payload} from "@nestjs/microservices";
import {IAnyObject, RMQ_EMITS} from "@/types/global";
import {NotificationsService} from "@/modules/helpers/notifications.service";
import {ModuleRef} from "@nestjs/core";
import {NotificationType} from "@/types/notifications";

@Controller()
export class RmqConsumerController implements OnModuleInit {
	private notificationsService: NotificationsService;

	constructor(private readonly moduleRef: ModuleRef) {}

	async onModuleInit() {
		this.notificationsService = await this.moduleRef.resolve(NotificationsService);
	}

	@EventPattern(RMQ_EMITS.SEND_MAIL) // Ключ маршрутизации
	async rmqSendNotification(@Payload() payload: IAnyObject) {
		await this.notificationsService.sendNotification(
			payload.type as NotificationType,
			payload.user,
			payload.params || {},
			payload.sendMail || true,
			payload.saveDb || true,
		);
	}
}
