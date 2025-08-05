import {ArgumentsHost, Catch, ExceptionFilter} from "@nestjs/common";
import {WsException} from "@nestjs/websockets";
import {Socket} from "socket.io";

@Catch(WsException)
export class WebSocketExceptionFilter implements ExceptionFilter {
	catch(exception: WsException, host: ArgumentsHost) {
		const ctx = host.switchToWs();
		const client: Socket = ctx.getClient<Socket>();
		const error = exception.getError();

		// Отправляем клиенту сообщение об ошибке
		client.emit("exception", error);
	}
}
