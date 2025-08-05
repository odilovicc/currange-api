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
	Put,
} from "@nestjs/common";
import {ReviewsService} from "./reviews.service";
import {ApiBearerAuth, ApiBody, ApiParam, ApiTags} from "@nestjs/swagger";
import {AuthGuard} from "@/guard/auth.guard";
import {ReviewsListQueryDto, ReviewsUpdateDto} from "@/types/reviews";
import {IAnyObject, ICrudListResponse, IServiceResponse} from "@/types/global";

@ApiBearerAuth()
@UseGuards(AuthGuard)
@ApiTags("reviews")
@Controller("reviews")
export class ReviewsController {
	constructor(private readonly reviewsService: ReviewsService) {}

	@HttpCode(HttpStatus.OK)
	@Get()
	async getListByPagination(
		@Query() query: ReviewsListQueryDto,
	): Promise<IServiceResponse<ICrudListResponse<IAnyObject>>> {
		return await this.reviewsService.getListByPagination(query);
	}

	@HttpCode(HttpStatus.OK)
	@Get("deleted")
	async getDeletedListByPagination(
		@Query() query: ReviewsListQueryDto,
	): Promise<IServiceResponse<ICrudListResponse<IAnyObject>>> {
		return await this.reviewsService.getListByPagination(query, true);
	}

	@ApiParam({name: "id"})
	@HttpCode(HttpStatus.OK)
	@Get(":id")
	async getById(@Param("id", ParseIntPipe) id: number): Promise<IServiceResponse<IAnyObject>> {
		return await this.reviewsService.getById(id);
	}

	@ApiBody({type: ReviewsUpdateDto})
	@HttpCode(HttpStatus.OK)
	@Put(":id")
	async update(
		@Param("id", ParseIntPipe) id: number,
		@Body() data: ReviewsUpdateDto,
	): Promise<IServiceResponse> {
		return await this.reviewsService.update(id, data);
	}

	@HttpCode(HttpStatus.OK)
	@Delete(":id")
	async delete(@Param("id", ParseIntPipe) id: number): Promise<IServiceResponse<any>> {
		return this.reviewsService.delete(id);
	}
}
