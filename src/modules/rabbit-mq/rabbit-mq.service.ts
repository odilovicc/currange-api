import {Injectable, Inject} from "@nestjs/common";
import {ClientProxy} from "@nestjs/microservices";
import {firstValueFrom} from "rxjs";
import {RABBITMQ_SERVICE_LOG, RABBITMQ_SERVICE_MAIL} from "@/config/configuration";
import {IAnyObject, RMQ_EMITS} from "@/types/global";

@Injectable()
export class RabbitMQService {
	constructor(
		@Inject(RABBITMQ_SERVICE_MAIL) private readonly rmqMailService: ClientProxy,
		@Inject(RABBITMQ_SERVICE_LOG) private readonly rmqLogService: ClientProxy,
	) {}

	async sendMessage(type: string, pattern: RMQ_EMITS, data: IAnyObject = {}): Promise<boolean> {
		try {
			if (type === RABBITMQ_SERVICE_MAIL) {
				await firstValueFrom(this.rmqMailService.emit(pattern, data));
			} else if (type === RABBITMQ_SERVICE_LOG) {
				await firstValueFrom(this.rmqLogService.emit(pattern, data));
			}
			console.log("Сообщение успешно доставлено в RabbitMQ");
			return true;
		} catch (error) {
			console.error("Ошибка при доставке сообщения:", error);
			return false;
		}
	}
}
