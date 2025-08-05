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
import {UsersService} from "./users.service";
import {ApiBearerAuth, ApiBody, ApiParam, ApiTags} from "@nestjs/swagger";
import {AuthGuard} from "@/guard/auth.guard";
import {UsersCreateDto, UsersListQueryDto, UsersUpdateDto} from "@/types/users";
import {IAnyObject, ICrudListResponse, IServiceResponse} from "@/types/global";

@ApiBearerAuth()
@UseGuards(AuthGuard)
@ApiTags("users")
@Controller("users")
export class UsersController {
	constructor(private readonly usersService: UsersService) {}

	@HttpCode(HttpStatus.OK)
	@Get()
	async getListByPagination(
		@Query() query: UsersListQueryDto,
	): Promise<IServiceResponse<ICrudListResponse<IAnyObject>>> {
		return await this.usersService.getListByPagination(query);
	}

	@HttpCode(HttpStatus.OK)
	@Get("deleted")
	async getDeletedListByPagination(
		@Query() query: UsersListQueryDto,
	): Promise<IServiceResponse<ICrudListResponse<IAnyObject>>> {
		return await this.usersService.getListByPagination(query, true);
	}

	@ApiParam({name: "id"})
	@HttpCode(HttpStatus.OK)
	@Get(":id")
	async getById(@Param("id", ParseIntPipe) id: number): Promise<IServiceResponse<IAnyObject>> {
		return await this.usersService.getById(id);
	}

	@ApiBody({type: UsersCreateDto})
	@HttpCode(HttpStatus.CREATED)
	@Post()
	async create(@Body() data: UsersCreateDto): Promise<IServiceResponse<IAnyObject>> {
		return this.usersService.create(data);
	}

	@ApiBody({type: UsersUpdateDto})
	@HttpCode(HttpStatus.OK)
	@Put(":id")
	async update(
		@Param("id", ParseIntPipe) id: number,
		@Body() data: UsersUpdateDto,
	): Promise<IServiceResponse<IAnyObject>> {
		return await this.usersService.update(id, data);
	}

	@HttpCode(HttpStatus.OK)
	@Delete(":id")
	async delete(@Param("id", ParseIntPipe) id: number): Promise<IServiceResponse<any>> {
		return this.usersService.delete(id);
	}

	@HttpCode(HttpStatus.OK)
	@Delete(":id/hard")
	async deleteHard(@Param("id", ParseIntPipe) id: number): Promise<IServiceResponse<any>> {
		return this.usersService.delete(id, true);
	}

	@HttpCode(HttpStatus.OK)
	@Put(":id/restore")
	async restore(@Param("id", ParseIntPipe) id: number): Promise<IServiceResponse<any>> {
		return this.usersService.restore(id);
	}
}
