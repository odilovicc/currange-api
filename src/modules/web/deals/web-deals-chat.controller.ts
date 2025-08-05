import {Body, Controller, HttpCode, HttpStatus, Post, UseGuards} from "@nestjs/common";
import {ApiBearerAuth, ApiBody, ApiTags} from "@nestjs/swagger";
import {CLIENT_APP_ENDPOINT_PREFIX} from "@/config/configuration";
import {DealsChatItemDto} from "@/types/deals";
import {WebAuthGuard} from "@/guard/web-auth.guard";
import {DealsService} from "@/modules/deals/deals.service";
import {WebMainGateway} from "@/modules/web/socket/web-main.gateway";

@ApiBearerAuth()
@UseGuards(WebAuthGuard)
@ApiTags(`${CLIENT_APP_ENDPOINT_PREFIX}/deals-chat`)
@Controller("deals-chat")
export class WebDealsChatController {
	constructor(
		private readonly dealsService: DealsService,
		private readonly wsMainGateway: WebMainGateway,
	) {}

	@ApiBody({type: DealsChatItemDto})
	@HttpCode(HttpStatus.CREATED)
	@Post()
	async newOrder(@Body() data: DealsChatItemDto) {
		const res = await this.dealsService.webSetChatToDeal(data);
		if (res.userIds && Array.isArray(res.userIds)) {
			this.wsMainGateway.emitSendUpdateChatListByUserIds([...new Set(res.userIds)], data.dealId);
		}
		return res.result;
	}
}
