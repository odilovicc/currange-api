import {Module} from "@nestjs/common";
import {ClientsModule, Transport} from "@nestjs/microservices";
import {
	RABBITMQ_SERVICE_LOG,
	RABBITMQ_SERVICE_MAIL,
	RMQ_LOG_QUEUE,
	RMQ_MAIL_QUEUE,
	RMQ_QUEUE_OPTIONS,
} from "@/config/configuration";
import {ConfigModule, ConfigService} from "@nestjs/config";
import {RabbitMQService} from "@/modules/rabbit-mq/rabbit-mq.service";

@Module({
	imports: [
		ClientsModule.registerAsync([
			{
				name: RABBITMQ_SERVICE_MAIL,
				imports: [ConfigModule],
				useFactory: (configService: ConfigService) => ({
					transport: Transport.RMQ,
					options: {
						urls: [configService.get<string>("RABBIT_MQ_URL")],
						queue: RMQ_MAIL_QUEUE,
						queueOptions: RMQ_QUEUE_OPTIONS,
					},
				}),
				inject: [ConfigService],
			},
			{
				name: RABBITMQ_SERVICE_LOG,
				imports: [ConfigModule],
				useFactory: (configService: ConfigService) => ({
					transport: Transport.RMQ,
					options: {
						urls: [configService.get<string>("RABBIT_MQ_URL")],
						queue: RMQ_LOG_QUEUE,
						queueOptions: RMQ_QUEUE_OPTIONS,
					},
				}),
				inject: [ConfigService],
			},
		]),
	],
	providers: [RabbitMQService],
	exports: [RabbitMQService],
})
export class RabbitMqModule {}
