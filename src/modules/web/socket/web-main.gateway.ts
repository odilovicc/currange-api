import {
	WebSocketGateway,
	SubscribeMessage,
	MessageBody,
	OnGatewayConnection,
	OnGatewayDisconnect,
	WebSocketServer,
	OnGatewayInit,
	ConnectedSocket,
} from "@nestjs/websockets";
import {CLIENT_WS_PORT} from "@/config/configuration";
import {UseFilters} from "@nestjs/common";
import {Server, Socket} from "socket.io";
import {getField, IObjectList, JsonValue} from "@/types/global";
import {WebSocketExceptionFilter} from "@/filters/web-socket-exception.filter";
import {WsAuthMiddleware} from "@/middleware/ws-auth.middleware";

@WebSocketGateway(CLIENT_WS_PORT, {
	// path: CLIENT_WS_NAMESPACE,
	// path: "main",
	cors: {origin: "*"},
})
@UseFilters(new WebSocketExceptionFilter())
export class WebMainGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
	@WebSocketServer()
	server: Server;

	private readonly clients: IObjectList<{clientId: string; client: Socket}[]> = {};

	constructor(private wsAuthMiddleware: WsAuthMiddleware) {}

	@SubscribeMessage("getMe")
	getMe(@MessageBody() data: JsonValue, @ConnectedSocket() client: Socket): JsonValue {
		// const userId = this.getUserId(client);
		// console.log("GET ME", data, client.id, userId);
		return data;
	}

	emitSendUpdateChatListByUserIds(userIds: number[] = [], dealId: number) {
		userIds.forEach((userId) => {
			const clients = typeof this.clients[userId] !== "undefined" ? this.clients[userId] : [];
			clients.forEach((x) => {
				x.client.emit("updateChatList", {dealId});
			});
		});
	}

	emitSendUpdateDealPageByUserIds(userIds: number[] = [], dealId: number) {
		userIds.forEach((userId) => {
			const clients = typeof this.clients[userId] !== "undefined" ? this.clients[userId] : [];
			clients.forEach((x) => {
				x.client.emit("updateDeal", {dealId});
			});
		});
	}

	handleConnection(client: Socket) {
		const userId = this.getUserId(client);
		console.log("Client connected:", client.id, userId);
		this.setUserSession(userId, client.id, client);
	}

	handleDisconnect(client: Socket) {
		const userId = this.getUserId(client);
		console.log("Client disconnected:", client.id, userId);
		this.removeUserSessionByClientId(userId, client.id);
	}

	getUserId(client: Socket) {
		return getField(client.data?.user, "id");
	}

	setUserSession(userId: number, clientId: string, client: Socket) {
		if (typeof this.clients[userId] === "undefined") {
			this.clients[userId] = [];
		}
		this.clients[userId].push({
			clientId,
			client,
		});
	}

	removeUserSessionByClientId(userId: number, clientId: string) {
		if (typeof this.clients[userId] !== "undefined") {
			const index = this.clients[userId].findIndex((x) => x.clientId === clientId);
			if (index >= 0) {
				this.clients[userId].splice(index, 1);
			}
		}
		return true;
	}

	afterInit() {
		console.log("WebSocket server initialized");
		this.server.use(this.wsAuthMiddleware.use.bind(this.wsAuthMiddleware));
	}
}
