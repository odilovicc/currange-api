import {Injectable, OnModuleInit} from "@nestjs/common";
import {IAnyObject, RMQ_EMITS} from "@/types/global";
import {appEventEmitter} from "@/helpers/event-emitter";
import {ModuleRef} from "@nestjs/core";
import {NotificationsService} from "@/modules/helpers/notifications.service";
import {NotificationType} from "@/types/notifications";

@Injectable()
export class NotificationEventListener implements OnModuleInit {
	private notificationsService: NotificationsService;

	constructor(private readonly moduleRef: ModuleRef) {
		console.log("YEBAAAAAAAAAAAAAAAAAAAAAAAAAAT");
		this.onInstallEvents();
	}

	async onModuleInit() {
		console.log(`The module has been initialized.`);
		this.notificationsService = await this.moduleRef.resolve(NotificationsService);
	}

	async onInstallEvents() {
		// Подписка на событие
		console.log("[NotificationEventListener - OnApplicationBootstrap]");
		appEventEmitter.on(RMQ_EMITS.SEND_MAIL, async (payload: IAnyObject) => {
			console.log(`Получено событие: ${RMQ_EMITS.SEND_MAIL}`);
			await this.notificationsService.sendNotification(
				payload.type as NotificationType,
				payload.user,
				payload.params || {},
				payload.sendMail || true,
				payload.saveDb || true,
			);
		});
	}
}
