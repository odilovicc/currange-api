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
	HttpException,
} from "@nestjs/common";
import {ApiBearerAuth, ApiBody, ApiParam, ApiTags} from "@nestjs/swagger";
import {AuthGuard} from "@/guard/auth.guard";
import {
	CompanyBalanceCreateDto,
	CompanyBalanceListQueryDto,
	CompanyBalanceUpdateDto,
} from "@/types/companies";
import {appGenerateResponse, IAnyObject, ICrudListResponse, IServiceResponse} from "@/types/global";
import {CompanyBalanceService} from "@/modules/companies/company-balance.service";

@ApiBearerAuth()
@UseGuards(AuthGuard)
@ApiTags("company-balance")
@Controller("company-balance")
export class CompanyBalanceController {
	constructor(private readonly companyBalanceService: CompanyBalanceService) {}

	@HttpCode(HttpStatus.OK)
	@Get()
	async getListByPagination(
		@Query() query: CompanyBalanceListQueryDto,
	): Promise<IServiceResponse<ICrudListResponse<IAnyObject>>> {
		return await this.companyBalanceService.getListByPagination(query);
	}

	@HttpCode(HttpStatus.OK)
	@Get("deleted")
	async getDeletedListByPagination(
		@Query() query: CompanyBalanceListQueryDto,
	): Promise<IServiceResponse<ICrudListResponse<IAnyObject>>> {
		return await this.companyBalanceService.getListByPagination(query, true);
	}

	@ApiParam({name: "id"})
	@HttpCode(HttpStatus.OK)
	@Get(":id")
	async getById(@Param("id", ParseIntPipe) id: number): Promise<IServiceResponse> {
		return await this.companyBalanceService.getById(id);
	}

	@ApiBody({type: CompanyBalanceCreateDto})
	@HttpCode(HttpStatus.CREATED)
	@Post()
	async create(@Body() data: CompanyBalanceCreateDto): Promise<IServiceResponse> {
		throw new HttpException(
			appGenerateResponse(null, ["Forbidden!"], HttpStatus.FORBIDDEN),
			HttpStatus.FORBIDDEN,
		);
		// return this.companyBalanceService.create(data);
	}

	@ApiBody({type: CompanyBalanceUpdateDto})
	@HttpCode(HttpStatus.OK)
	@Put(":id")
	async update(
		@Param("id", ParseIntPipe) id: number,
		@Body() data: CompanyBalanceUpdateDto,
	): Promise<IServiceResponse> {
		return await this.companyBalanceService.update(id, data);
	}

	@HttpCode(HttpStatus.OK)
	@Delete(":id")
	async delete(@Param("id", ParseIntPipe) id: number): Promise<IServiceResponse<any>> {
		return this.companyBalanceService.delete(id);
	}

	@HttpCode(HttpStatus.OK)
	@Put(":id/restore")
	async restore(@Param("id", ParseIntPipe) id: number): Promise<IServiceResponse<any>> {
		return this.companyBalanceService.restore(id);
	}
}
