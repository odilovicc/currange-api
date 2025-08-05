process.env.TZ = "Asia/Tashkent";

import {NestExpressApplication} from "@nestjs/platform-express";
import {NestFactory} from "@nestjs/core";
import {ValidationPipe} from "@nestjs/common";
import {ConfigService} from "@nestjs/config";
import {AppModule} from "./app.module";
import {SwaggerModule, DocumentBuilder} from "@nestjs/swagger";
import {
	AppConfig,
	CONFIG_APP_TOKEN, RMQ_LOG_QUEUE,
	RMQ_MAIL_QUEUE,
	RMQ_QUEUE_OPTIONS,
} from "@/config/configuration";
import {AllExceptionFilter} from "@/filters/all-exception.filter";
import {join} from "path";
import {MicroserviceOptions, Transport} from "@nestjs/microservices";

async function bootstrap() {
	const app = await NestFactory.create<NestExpressApplication>(AppModule, {
		logger: ["error", "warn"],
	});
	const configService = app.get(ConfigService);
	const appConfig = configService.get<AppConfig>(CONFIG_APP_TOKEN);

	// Подключение RabbitMQ для очереди currange_mail_queue
	app.connectMicroservice<MicroserviceOptions>({
		transport: Transport.RMQ,
		options: {
			urls: [appConfig.rmq_url], // RabbitMQ URL
			queue: RMQ_MAIL_QUEUE,
			queueOptions: RMQ_QUEUE_OPTIONS,
		},
	});
	app.connectMicroservice<MicroserviceOptions>({
		transport: Transport.RMQ,
		options: {
			urls: [appConfig.rmq_url], // RabbitMQ URL
			queue: RMQ_LOG_QUEUE,
			queueOptions: RMQ_QUEUE_OPTIONS,
		},
	});

	await app.startAllMicroservices();

	const corsOrigin: string[] = appConfig.cors_domains.split(",");
	app.setGlobalPrefix("v1");

	// console.log("IS_PROD", process.env.IS_PROD, isDev());

	/* FILE PATH */
	app.useStaticAssets(join(__dirname, "../..", "uploads"), {
		prefix: "/uploads/",
	});

	/* CORS */
	app.enableCors({
		origin: corsOrigin,
		methods: "GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS",
		preflightContinue: false,
		optionsSuccessStatus: 204,
		credentials: true,
	});

	app.useGlobalPipes(
		new ValidationPipe({
			stopAtFirstError: true,
			whitelist: true,
			transform: true,
		}),
	);

	app.useGlobalFilters(new AllExceptionFilter());

	const options = new DocumentBuilder()
		.setTitle("Currency Exchange API Documentation")
		.setVersion("1.0")
		.addBearerAuth()
		.build();

	const document = SwaggerModule.createDocument(app, options, {
		include: [],
	});
	SwaggerModule.setup("/docs", app, document);

	await app.listen(appConfig.port).then(() => {
		console.log(`API: http://${appConfig.host}:${appConfig.port}`);
		console.log(`DOCS: http://${appConfig.host}:${appConfig.port}/docs`);
		console.log(`CORS ORIGIN: [${corsOrigin}]`);
	});
	return true;
}
bootstrap();
