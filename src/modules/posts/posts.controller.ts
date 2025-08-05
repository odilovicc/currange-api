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
import {PostsService} from "./posts.service";
import {ApiBearerAuth, ApiBody, ApiParam, ApiTags} from "@nestjs/swagger";
import {AuthGuard} from "@/guard/auth.guard";
import {IAnyObject, ICrudListResponse, IServiceResponse, PostType} from "@/types/global";
import {PostsCreateDto, PostsListQueryDto, PostsUpdateDto} from "@/types/posts";

@ApiBearerAuth()
@UseGuards(AuthGuard)
@ApiTags("posts")
@Controller("posts")
export class PostsController {
	constructor(private readonly postsService: PostsService) {}

	@HttpCode(HttpStatus.OK)
	@Get()
	async getListByPagination(
		@Query() query: PostsListQueryDto,
	): Promise<IServiceResponse<ICrudListResponse<IAnyObject>>> {
		query.type = PostType.POST;
		return await this.postsService.getListByPagination(query);
	}

	@HttpCode(HttpStatus.OK)
	@Get("deleted")
	async getDeletedListByPagination(
		@Query() query: PostsListQueryDto,
	): Promise<IServiceResponse<ICrudListResponse<IAnyObject>>> {
		query.type = PostType.POST;
		return await this.postsService.getListByPagination(query, true);
	}

	@ApiParam({name: "id"})
	@HttpCode(HttpStatus.OK)
	@Get(":id")
	async getById(@Param("id", ParseIntPipe) id: number): Promise<IServiceResponse<IAnyObject>> {
		return await this.postsService.getById(id);
	}

	@ApiBody({type: PostsCreateDto})
	@HttpCode(HttpStatus.CREATED)
	@Post()
	async create(@Body() data: PostsCreateDto): Promise<IServiceResponse<IAnyObject>> {
		data.type = PostType.POST;
		return this.postsService.create(data);
	}

	@ApiBody({type: PostsUpdateDto})
	@HttpCode(HttpStatus.OK)
	@Put(":id")
	async update(
		@Param("id", ParseIntPipe) id: number,
		@Body() data: PostsUpdateDto,
	): Promise<IServiceResponse<IAnyObject>> {
		data.type = PostType.POST;
		return await this.postsService.update(id, data);
	}

	@HttpCode(HttpStatus.OK)
	@Delete(":id")
	async delete(@Param("id", ParseIntPipe) id: number): Promise<IServiceResponse<any>> {
		return this.postsService.delete(id);
	}

	@HttpCode(HttpStatus.OK)
	@Delete(":id/hard")
	async deleteHard(@Param("id", ParseIntPipe) id: number): Promise<IServiceResponse<any>> {
		return this.postsService.delete(id, true);
	}

	@HttpCode(HttpStatus.OK)
	@Put(":id/restore")
	async restore(@Param("id", ParseIntPipe) id: number): Promise<IServiceResponse<any>> {
		return this.postsService.restore(id);
	}
}
