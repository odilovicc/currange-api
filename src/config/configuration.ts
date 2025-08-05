import {registerAs} from "@nestjs/config";
import {JwtModuleOptions} from "@nestjs/jwt";
import * as process from "process";

export const CONFIG_APP_TOKEN = "app";
export const CONFIG_PRISMA_DB_TOKEN = "db";
export const CONFIG_ACCESS_TOKEN = "access-token";
export const CONFIG_REFRESH_TOKEN = "refresh-token";
export const ADMIN_APP_ENDPOINT_PREFIX = "prv";
export const CLIENT_APP_ENDPOINT_PREFIX = "client-api";
export const CLIENT_WS_NAMESPACE = "client-ws";
export const CLIENT_WS_PORT = parseInt(process.env.WS_PORT) || 5001;
export const RABBITMQ_SERVICE_MAIL = "RABBITMQ_SERVICE_MAIL";
export const RABBITMQ_SERVICE_LOG = "RABBITMQ_SERVICE_LOG";
export const RMQ_MAIL_QUEUE = "currange_mail_queue";
export const RMQ_LOG_QUEUE = "currange_log_queue";

export const RMQ_QUEUE_OPTIONS = {
	durable: true, // Очередь сохраняется после перезапуска
	autoDelete: false, // Очередь не удаляется автоматически
	arguments: {
		"x-message-ttl": 86400000, // TTL для сообщений (24 часа)
		"x-max-length": 100000, // Максимальное количество сообщений
		"x-max-length-bytes": 104857600, // Максимальный объём очереди (100 МБ)
		"x-dead-letter-exchange": "dead_letters", // Dead Letter Exchange
	},
};

export const appConfig = registerAs(CONFIG_APP_TOKEN, (): AppConfig => {
	return {
		mode: process.env.NODE_ENV || "development",
		host: process.env.APP_HOST || "0.0.0.0",
		port: parseInt(process.env.APP_PORT) || 5000,
		cors_domains: process.env.APP_CORS_ORIGIN || "*",
		rmq_url: process.env.RABBIT_MQ_URL || null,
	};
});

export const accessTokenConfig = registerAs(
	CONFIG_ACCESS_TOKEN,
	(): JwtModuleOptions => ({
		global: true,
		secret: process.env.ACCESS_TOKEN_SECRET || "secret",
		signOptions: {
			expiresIn: process.env.ACCESS_TOKEN_EXPIRE || "24h",
		},
	}),
);

export const dbConfig = registerAs(
	CONFIG_PRISMA_DB_TOKEN,
	(): DbConfig => ({
		url: process.env.DATABASE_URL,
	}),
);

export type AppConfig = {
	mode: string;
	host: string;
	port: number;
	cors_domains: string;
	rmq_url: string;
};

export type DbConfig = {
	url: string;
};
