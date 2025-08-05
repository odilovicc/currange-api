import {
	Body,
	Controller,
	Get,
	HttpCode,
	HttpStatus,
	Param,
	ParseIntPipe,
	Post,
	Query,
	UseGuards,
} from "@nestjs/common";
import {ApiBearerAuth, ApiBody, ApiTags} from "@nestjs/swagger";
import {CLIENT_APP_ENDPOINT_PREFIX} from "@/config/configuration";
import {
	DealsAppealItemDto,
	DealsConfirmCodeDto,
	DealsCreateDto,
	DealsListQueryDto,
	DealsRequestPrivateDto,
} from "@/types/deals";
import {WebAuthGuard} from "@/guard/web-auth.guard";
import {DealsService} from "@/modules/deals/deals.service";
import {WebMainGateway} from "@/modules/web/socket/web-main.gateway";
import {appGenerateResponse} from "@/types/global";

@ApiBearerAuth()
@UseGuards(WebAuthGuard)
@ApiTags(`${CLIENT_APP_ENDPOINT_PREFIX}/deals`)
@Controller("deals")
export class WebDealsController {
	constructor(
		private readonly dealsService: DealsService,
		private readonly wsMainGateway: WebMainGateway,
	) {}

	@HttpCode(HttpStatus.OK)
	@Get()
	async getDealsByFilter(@Query() query: DealsListQueryDto) {
		return this.dealsService.webGetDealsByFilter(query);
	}

	@HttpCode(HttpStatus.OK)
	@Get(":id")
	async getDealById(@Param("id", ParseIntPipe) id: number) {
		return this.dealsService.webGetDealById(id);
	}

	@HttpCode(HttpStatus.OK)
	@Post(":id/pre-confirm")
	async preConfirmDeal(@Param("id", ParseIntPipe) id: number) {
		return this.dealsService.webGenerateConfirmCode(id);
	}

	@HttpCode(HttpStatus.OK)
	@Post(":id/confirm")
	async confirmDeal(@Param("id", ParseIntPipe) id: number, @Body() data: DealsConfirmCodeDto) {
		const res = await this.dealsService.webConfirmDeal(id, data.confirmCode);
		if (res.data.wsIds && Array.isArray(res.data.wsIds)) {
			this.wsMainGateway.emitSendUpdateDealPageByUserIds(
				[...new Set(res.data.wsIds as number[])],
				id,
			);
		}
		return res;
	}

	@HttpCode(HttpStatus.OK)
	@Post(":id/activate")
	async activate(@Param("id", ParseIntPipe) id: number) {
		const res = await this.dealsService.activateFromBuyer(id);
		if (res.data.wsIds && Array.isArray(res.data.wsIds)) {
			this.wsMainGateway.emitSendUpdateDealPageByUserIds(
				[...new Set(res.data.wsIds as number[])],
				id,
			);
		}
		return res;
	}

	@HttpCode(HttpStatus.OK)
	@Post(":id/reject")
	async rejectDeal(@Param("id", ParseIntPipe) id: number) {
		const res = await this.dealsService.webRejectDeal(id);
		if (res.data.wsIds && Array.isArray(res.data.wsIds)) {
			this.wsMainGateway.emitSendUpdateDealPageByUserIds(
				[...new Set(res.data.wsIds as number[])],
				id,
			);
		}
		return res;
	}

	@HttpCode(HttpStatus.OK)
	@Post(":id/private-request")
	async privateRequest(@Param("id", ParseIntPipe) id: number) {
		const res = await this.dealsService.privateRequest(id);
		if (res.data.wsIds && Array.isArray(res.data.wsIds)) {
			this.wsMainGateway.emitSendUpdateDealPageByUserIds(
				[...new Set(res.data.wsIds as number[])],
				id,
			);
		}
		return res;
	}

	@HttpCode(HttpStatus.OK)
	@Post(":id/private-confirm")
	async privateConfirm(
		@Param("id", ParseIntPipe) id: number,
		@Body() data: DealsRequestPrivateDto,
	) {
		const res = await this.dealsService.confirmRequest(id, data);
		if (res.data.wsIds && Array.isArray(res.data.wsIds)) {
			this.wsMainGateway.emitSendUpdateDealPageByUserIds(
				[...new Set(res.data.wsIds as number[])],
				id,
			);
		}
		return res;
	}

	@HttpCode(HttpStatus.OK)
	@Post(":id/appeal")
	async createAppeals(@Param("id", ParseIntPipe) id: number, @Body() data: DealsAppealItemDto) {
		const res = await this.dealsService.webCreateAppeals(id, data);
		if (res.userIds && Array.isArray(res.userIds)) {
			this.wsMainGateway.emitSendUpdateChatListByUserIds([...new Set(res.userIds)], data.dealId);
		}
		return appGenerateResponse();
	}

	@ApiBody({type: DealsCreateDto})
	@HttpCode(HttpStatus.CREATED)
	@Post()
	async newDeal(@Body() data: DealsCreateDto) {
		return this.dealsService.webCreateNewDeal(data);
	}
}
