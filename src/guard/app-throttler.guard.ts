import {Injectable} from "@nestjs/common";
import {ThrottlerGuard} from "@nestjs/throttler";

@Injectable()
export class AppThrottlerGuard extends ThrottlerGuard {
	protected getTracker(req: Record<string, any>): Promise<string> {
		return req.headers["authorization"] || req.ip; // Использует токен или IP для трекинга
	}
}
