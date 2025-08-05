import {ExceptionFilter, Catch, ArgumentsHost, HttpException, HttpStatus} from "@nestjs/common";
import {
	appGenerateResponse,
	getField,
	getFields,
	hasField,
	IAnyObject,
	typeOfObject,
} from "@/types/global";

@Catch()
export class AllExceptionFilter implements ExceptionFilter {
	catch(exception: unknown, host: ArgumentsHost) {
		const ctx = host.switchToHttp();
		const response = ctx.getResponse();
		// const request = ctx.getRequest();
		// const request = ctx.getRequest();
		// console.log('EXCEPTION REQUEST: ', request);
		console.log("EXCEPTION ERR: ", exception);
		if (typeOfObject(exception) && hasField(exception, "response")) {
			if (hasField(exception["response"], "time")) {
				response
					.status(getFields(exception, "response", "statusCode"))
					.json(getField(exception, "response"));
			} else {
				const rs: IAnyObject = getField(exception, "response", {});
				const status =
					exception instanceof HttpException
						? exception.getStatus()
						: HttpStatus.INTERNAL_SERVER_ERROR;
				let messageList: string[] = [];
				if (hasField(rs, "message") && Array.isArray(rs.message)) {
					messageList = getField(rs, "message", []);
				} else {
					console.log(rs["message"]);
				}
				response.status(status).json(appGenerateResponse(null, messageList, status));
			}
		} else {
			const status =
				exception instanceof HttpException
					? exception.getStatus()
					: HttpStatus.INTERNAL_SERVER_ERROR;
			let excRes: any = {};
			let messageList: string[] = [];
			if (exception instanceof HttpException) {
				excRes = exception.getResponse();
				if (typeof excRes === "string") {
					messageList.push(excRes);
				} else if (typeof excRes === "object") {
					if (typeof excRes.message === "string") {
						messageList.push(excRes.message);
					} else if (Array.isArray(excRes.message)) {
						messageList = excRes.message;
					}
				}
			}
			// console.log('HttpExceptionFilter: ', excRes, status);

			response.status(status).json(appGenerateResponse(null, messageList, status));
		}
	}
}
