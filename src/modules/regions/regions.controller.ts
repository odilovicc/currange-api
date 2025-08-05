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
import {RegionsService} from "./regions.service";
import {ApiBearerAuth, ApiBody, ApiParam, ApiTags} from "@nestjs/swagger";
import {AuthGuard} from "src/guard/auth.guard";
import {IAnyObject, ICrudListResponse, IServiceResponse} from "@/types/global";
import {RegionsCreateDto, RegionsListQueryDto, RegionsUpdateDto} from "@/types/regions";

@ApiBearerAuth()
@UseGuards(AuthGuard)
@ApiTags("regions")
@Controller("regions")
export class RegionsController {
	constructor(private readonly regionsService: RegionsService) {}

	@HttpCode(HttpStatus.OK)
	@Get()
	async getListByPagination(
		@Query() query: RegionsListQueryDto,
	): Promise<IServiceResponse<ICrudListResponse<IAnyObject>>> {
		return await this.regionsService.getListByPagination(query);
	}

	@HttpCode(HttpStatus.OK)
	@Get("deleted")
	async getDeletedListByPagination(
		@Query() query: RegionsListQueryDto,
	): Promise<IServiceResponse<ICrudListResponse<IAnyObject>>> {
		return await this.regionsService.getListByPagination(query, true);
	}

	@ApiParam({name: "id"})
	@HttpCode(HttpStatus.OK)
	@Get(":id")
	async getById(@Param("id", ParseIntPipe) id: number): Promise<IServiceResponse<IAnyObject>> {
		return await this.regionsService.getById(id);
	}

	@ApiBody({type: RegionsCreateDto})
	@HttpCode(HttpStatus.CREATED)
	@Post()
	async create(@Body() data: RegionsCreateDto): Promise<IServiceResponse<IAnyObject>> {
		return this.regionsService.create(data);
	}

	@ApiBody({type: RegionsUpdateDto})
	@HttpCode(HttpStatus.OK)
	@Put(":id")
	async update(
		@Param("id", ParseIntPipe) id: number,
		@Body() data: RegionsUpdateDto,
	): Promise<IServiceResponse<IAnyObject>> {
		return await this.regionsService.update(id, data);
	}

	@HttpCode(HttpStatus.OK)
	@Delete(":id")
	async delete(@Param("id", ParseIntPipe) id: number): Promise<IServiceResponse<any>> {
		return this.regionsService.delete(id);
	}

	@HttpCode(HttpStatus.OK)
	@Delete(":id/hard")
	async deleteHard(@Param("id", ParseIntPipe) id: number): Promise<IServiceResponse<any>> {
		return this.regionsService.delete(id, true);
	}

	@HttpCode(HttpStatus.OK)
	@Put(":id/restore")
	async restore(@Param("id", ParseIntPipe) id: number): Promise<IServiceResponse<any>> {
		return this.regionsService.restore(id);
	}
}
