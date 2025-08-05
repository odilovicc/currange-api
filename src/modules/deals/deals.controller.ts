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
import {DealsService} from "./deals.service";
import {ApiBearerAuth, ApiBody, ApiParam, ApiTags} from "@nestjs/swagger";
import {AuthGuard} from "@/guard/auth.guard";
import {DealsListQueryDto, DealsUpdateDto} from "@/types/deals";
import {IAnyObject, ICrudListResponse, IServiceResponse} from "@/types/global";

@ApiBearerAuth()
@UseGuards(AuthGuard)
@ApiTags("deals")
@Controller("deals")
export class DealsController {
	constructor(private readonly dealsService: DealsService) {}

	@HttpCode(HttpStatus.OK)
	@Get()
	async getListByPagination(
		@Query() query: DealsListQueryDto,
	): Promise<IServiceResponse<ICrudListResponse<IAnyObject>>> {
		return await this.dealsService.getListByPagination(query);
	}

	@HttpCode(HttpStatus.OK)
	@Get("deleted")
	async getDeletedListByPagination(
		@Query() query: DealsListQueryDto,
	): Promise<IServiceResponse<ICrudListResponse<IAnyObject>>> {
		return await this.dealsService.getListByPagination(query, true);
	}

	@ApiParam({name: "id"})
	@HttpCode(HttpStatus.OK)
	@Get(":id")
	async getById(@Param("id", ParseIntPipe) id: number): Promise<IServiceResponse<IAnyObject>> {
		return await this.dealsService.getById(id);
	}

	@ApiBody({type: DealsUpdateDto})
	@HttpCode(HttpStatus.OK)
	@Put(":id")
	async update(
		@Param("id", ParseIntPipe) id: number,
		@Body() data: DealsUpdateDto,
	): Promise<IServiceResponse<IAnyObject>> {
		return await this.dealsService.update(id, data);
	}

	@HttpCode(HttpStatus.OK)
	@Delete(":id")
	async delete(@Param("id", ParseIntPipe) id: number): Promise<IServiceResponse<any>> {
		return this.dealsService.delete(id);
	}

	@HttpCode(HttpStatus.OK)
	@Delete(":id/hard")
	async deleteHard(@Param("id", ParseIntPipe) id: number): Promise<IServiceResponse<any>> {
		return this.dealsService.delete(id, true);
	}

	@HttpCode(HttpStatus.OK)
	@Put(":id/restore")
	async restore(@Param("id", ParseIntPipe) id: number): Promise<IServiceResponse<any>> {
		return this.dealsService.restore(id);
	}
}
