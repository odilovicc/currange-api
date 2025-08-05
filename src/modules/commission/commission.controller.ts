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
import {CommissionService} from "./commission.service";
import {ApiBearerAuth, ApiBody, ApiParam, ApiTags} from "@nestjs/swagger";
import {AuthGuard} from "@/guard/auth.guard";
import {CommissionCreateDto, CommissionListQueryDto, CommissionUpdateDto} from "@/types/commission";
import {IAnyObject, ICrudListResponse, IServiceResponse} from "@/types/global";

@ApiBearerAuth()
@UseGuards(AuthGuard)
@ApiTags("commission")
@Controller("commission")
export class CommissionController {
	constructor(private readonly commissionService: CommissionService) {}

	@HttpCode(HttpStatus.OK)
	@Get()
	async getListByPagination(
		@Query() query: CommissionListQueryDto,
	): Promise<IServiceResponse<ICrudListResponse<IAnyObject>>> {
		return await this.commissionService.getListByPagination(query);
	}

	@HttpCode(HttpStatus.OK)
	@Get("deleted")
	async getDeletedListByPagination(
		@Query() query: CommissionListQueryDto,
	): Promise<IServiceResponse<ICrudListResponse<IAnyObject>>> {
		return await this.commissionService.getListByPagination(query, true);
	}

	@ApiParam({name: "id"})
	@HttpCode(HttpStatus.OK)
	@Get(":id")
	async getById(@Param("id", ParseIntPipe) id: number): Promise<IServiceResponse<IAnyObject>> {
		return await this.commissionService.getById(id);
	}

	@ApiBody({type: CommissionCreateDto})
	@HttpCode(HttpStatus.CREATED)
	@Post()
	async create(@Body() data: CommissionCreateDto): Promise<IServiceResponse<IAnyObject>> {
		return this.commissionService.create(data);
	}

	@ApiBody({type: CommissionUpdateDto})
	@HttpCode(HttpStatus.OK)
	@Put(":id")
	async update(
		@Param("id", ParseIntPipe) id: number,
		@Body() data: CommissionUpdateDto,
	): Promise<IServiceResponse<IAnyObject>> {
		return await this.commissionService.update(id, data);
	}

	@HttpCode(HttpStatus.OK)
	@Delete(":id")
	async delete(@Param("id", ParseIntPipe) id: number): Promise<IServiceResponse<any>> {
		return this.commissionService.delete(id);
	}

	@HttpCode(HttpStatus.OK)
	@Delete(":id/hard")
	async deleteHard(@Param("id", ParseIntPipe) id: number): Promise<IServiceResponse<any>> {
		return this.commissionService.delete(id, true);
	}

	@HttpCode(HttpStatus.OK)
	@Put(":id/restore")
	async restore(@Param("id", ParseIntPipe) id: number): Promise<IServiceResponse<any>> {
		return this.commissionService.restore(id);
	}
}
