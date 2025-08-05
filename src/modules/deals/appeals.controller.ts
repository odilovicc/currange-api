import {
	Controller,
	Get,
	Body,
	Param,
	Delete,
	HttpCode,
	HttpStatus,
	Query,
	ParseIntPipe,
	UseGuards,
	Put, Post,
} from "@nestjs/common";
import {ApiBearerAuth, ApiBody, ApiParam, ApiTags} from "@nestjs/swagger";
import {AuthGuard} from "@/guard/auth.guard";
import {DealsAppealItemDto, DealsChatItemDto} from "@/types/deals";
import {
	appGenerateResponse,
	IAnyObject,
	ICrudListResponse,
	IServiceResponse,
	ListQueryDto,
} from "@/types/global";
import {AppealsService} from "@/modules/deals/appeals.service";
import {WebMainGateway} from "@/modules/web/socket/web-main.gateway";

@ApiBearerAuth()
@UseGuards(AuthGuard)
@ApiTags("appeals")
@Controller("appeals")
export class AppealsController {
	constructor(
		private readonly appealsService: AppealsService,
		private readonly wsMainGateway: WebMainGateway,
	) {}

	@HttpCode(HttpStatus.OK)
	@Get()
	async getListByPagination(
		@Query() query: ListQueryDto,
	): Promise<IServiceResponse<ICrudListResponse<IAnyObject>>> {
		return await this.appealsService.getListByPagination(query);
	}

	@ApiParam({name: "id"})
	@HttpCode(HttpStatus.OK)
	@Get(":id")
	async getById(@Param("id", ParseIntPipe) id: number): Promise<IServiceResponse<IAnyObject>> {
		return await this.appealsService.getById(id);
	}

	@ApiBody({type: DealsAppealItemDto})
	@HttpCode(HttpStatus.OK)
	@Put(":id")
	async update(
		@Param("id", ParseIntPipe) id: number,
		@Body() data: IAnyObject,
	): Promise<IServiceResponse> {
		return await this.appealsService.update(id, data);
	}

	@HttpCode(HttpStatus.OK)
	@Post("set-chat/:id")
	async setChat(
		@Param("id", ParseIntPipe) id: number,
		@Body() data: DealsAppealItemDto,
	): Promise<IAnyObject> {
		const res = await this.appealsService.setChat(id, data);
		if (res.userIds && Array.isArray(res.userIds)) {
			this.wsMainGateway.emitSendUpdateChatListByUserIds(
				[...new Set(res.userIds)],
				res.result.dealId,
			);
		}
		return appGenerateResponse(res.result);
	}

	@HttpCode(HttpStatus.OK)
	@Delete(":id")
	async delete(@Param("id", ParseIntPipe) id: number): Promise<IServiceResponse<any>> {
		return this.appealsService.delete(id);
	}

	@HttpCode(HttpStatus.OK)
	@Delete(":id/hard")
	async deleteHard(@Param("id", ParseIntPipe) id: number): Promise<IServiceResponse<any>> {
		return this.appealsService.delete(id, true);
	}

	@HttpCode(HttpStatus.OK)
	@Put(":id/restore")
	async restore(@Param("id", ParseIntPipe) id: number): Promise<IServiceResponse<any>> {
		return this.appealsService.restore(id);
	}
}
