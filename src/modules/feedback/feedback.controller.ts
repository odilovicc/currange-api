import {
	Controller,
	Get,
	Post,
	Body,
	Param,
	Delete,
	HttpCode,
	HttpStatus,
	Query,
	ParseIntPipe,
	UseGuards,
	Put,
} from "@nestjs/common";
import {FeedbackService} from "./feedback.service";
import {ApiBearerAuth, ApiBody, ApiParam, ApiTags} from "@nestjs/swagger";
import {AuthGuard} from "@/guard/auth.guard";
import {IAnyObject, ICrudListResponse, IServiceResponse} from "@/types/global";
import {FeedbackCreateDto, FeedbackListQueryDto, FeedbackUpdateDto} from "@/types/feedback";

@ApiBearerAuth()
@UseGuards(AuthGuard)
@ApiTags("feedback")
@Controller("feedback")
export class FeedbackController {
	constructor(private readonly feedbackService: FeedbackService) {}

	@HttpCode(HttpStatus.OK)
	@Get()
	async getListByPagination(
		@Query() query: FeedbackListQueryDto,
	): Promise<IServiceResponse<ICrudListResponse<IAnyObject>>> {
		return await this.feedbackService.getListByPagination(query);
	}

	@HttpCode(HttpStatus.OK)
	@Get("deleted")
	async getDeletedListByPagination(
		@Query() query: FeedbackListQueryDto,
	): Promise<IServiceResponse<ICrudListResponse<IAnyObject>>> {
		return await this.feedbackService.getListByPagination(query, true);
	}

	@ApiParam({name: "id"})
	@HttpCode(HttpStatus.OK)
	@Get(":id")
	async getById(@Param("id", ParseIntPipe) id: number): Promise<IServiceResponse> {
		return await this.feedbackService.getById(id);
	}

	@ApiBody({type: FeedbackCreateDto})
	@HttpCode(HttpStatus.CREATED)
	@Post()
	async create(@Body() data: FeedbackCreateDto): Promise<IServiceResponse> {
		return this.feedbackService.create(data);
	}

	@ApiBody({type: FeedbackUpdateDto})
	@HttpCode(HttpStatus.OK)
	@Put(":id")
	async update(
		@Param("id", ParseIntPipe) id: number,
		@Body() data: FeedbackUpdateDto,
	): Promise<IServiceResponse> {
		return await this.feedbackService.update(id, data);
	}

	@HttpCode(HttpStatus.OK)
	@Delete(":id")
	async delete(@Param("id", ParseIntPipe) id: number): Promise<IServiceResponse<any>> {
		return this.feedbackService.delete(id);
	}

	@HttpCode(HttpStatus.OK)
	@Delete(":id/hard")
	async deleteHard(@Param("id", ParseIntPipe) id: number): Promise<IServiceResponse<any>> {
		return this.feedbackService.delete(id, true);
	}

	@HttpCode(HttpStatus.OK)
	@Put(":id/restore")
	async restore(@Param("id", ParseIntPipe) id: number): Promise<IServiceResponse<any>> {
		return this.feedbackService.restore(id);
	}
}
