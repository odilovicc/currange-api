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
import {ApiBearerAuth, ApiBody, ApiParam, ApiTags} from "@nestjs/swagger";
import {AuthGuard} from "@/guard/auth.guard";
import {
	CompanyAccountsCreateDto,
	CompanyAccountsListQueryDto,
	CompanyAccountsUpdateDto,
} from "@/types/companies";
import {IAnyObject, ICrudListResponse, IServiceResponse} from "@/types/global";
import {CompanyAccountsService} from "@/modules/companies/company-accounts.service";

@ApiBearerAuth()
@UseGuards(AuthGuard)
@ApiTags("company-accounts")
@Controller("company-accounts")
export class CompanyAccountsController {
	constructor(private readonly companyAccountsService: CompanyAccountsService) {}

	@HttpCode(HttpStatus.OK)
	@Get()
	async getListByPagination(
		@Query() query: CompanyAccountsListQueryDto,
	): Promise<IServiceResponse<ICrudListResponse<IAnyObject>>> {
		return await this.companyAccountsService.getListByPagination(query);
	}

	@HttpCode(HttpStatus.OK)
	@Get("deleted")
	async getDeletedListByPagination(
		@Query() query: CompanyAccountsListQueryDto,
	): Promise<IServiceResponse<ICrudListResponse<IAnyObject>>> {
		return await this.companyAccountsService.getListByPagination(query, true);
	}

	@ApiParam({name: "id"})
	@HttpCode(HttpStatus.OK)
	@Get(":id")
	async getById(@Param("id", ParseIntPipe) id: number): Promise<IServiceResponse> {
		return await this.companyAccountsService.getById(id);
	}

	@ApiBody({type: CompanyAccountsCreateDto})
	@HttpCode(HttpStatus.CREATED)
	@Post()
	async create(@Body() data: CompanyAccountsCreateDto): Promise<IServiceResponse> {
		return this.companyAccountsService.create(data);
	}

	@ApiBody({type: CompanyAccountsUpdateDto})
	@HttpCode(HttpStatus.OK)
	@Put(":id")
	async update(
		@Param("id", ParseIntPipe) id: number,
		@Body() data: CompanyAccountsUpdateDto,
	): Promise<IServiceResponse> {
		return await this.companyAccountsService.update(id, data);
	}

	@HttpCode(HttpStatus.OK)
	@Delete(":id")
	async delete(@Param("id", ParseIntPipe) id: number): Promise<IServiceResponse<any>> {
		return this.companyAccountsService.delete(id);
	}

	@HttpCode(HttpStatus.OK)
	@Put(":id/restore")
	async restore(@Param("id", ParseIntPipe) id: number): Promise<IServiceResponse<any>> {
		return this.companyAccountsService.restore(id);
	}
}
