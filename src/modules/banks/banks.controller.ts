import {
	Body,
	Controller,
	Delete,
	Get,
	HttpCode,
	HttpStatus,
	Param,
	ParseIntPipe,
	Post,
	Put,
	Query,
	UseGuards,
} from "@nestjs/common";
import {BankCreateDto, BankListQueryDto, BankUpdateDto} from "@/types/banks";
import {BanksService} from "@/modules/banks/banks.service";
import {ApiBearerAuth, ApiBody, ApiParam, ApiTags} from "@nestjs/swagger";
import {AuthGuard} from "@/guard/auth.guard";
import {IAnyObject, ICrudListResponse, IServiceResponse} from "@/types/global";

@ApiBearerAuth()
@UseGuards(AuthGuard)
@ApiTags("banks")
@Controller("banks")
export class BanksController {
	constructor(private readonly banksService: BanksService) {}

	@HttpCode(HttpStatus.OK)
	@Get()
	async getDeletedListByPagination(
		@Query() query: BankListQueryDto,
	): Promise<IServiceResponse<ICrudListResponse<IAnyObject>>> {
		return this.banksService.getListByPagination(query);
	}

	@ApiParam({name: "id"})
	@HttpCode(HttpStatus.OK)
	@Get(":id")
	async getById(@Param("id", ParseIntPipe) id: number): Promise<IServiceResponse> {
		return this.banksService.getById(id);
	}

	@ApiBody({type: BankCreateDto})
	@HttpCode(HttpStatus.CREATED)
	@Post()
	async create(@Body() data: BankCreateDto): Promise<IServiceResponse> {
		return this.banksService.create(data);
	}

	@ApiBody({type: BankUpdateDto})
	@HttpCode(HttpStatus.OK)
	@Put(":id")
	async update(
		@Param("id", ParseIntPipe) id: number,
		@Body() data: BankUpdateDto,
	): Promise<IServiceResponse> {
		return this.banksService.update(id, data);
	}

	@HttpCode(HttpStatus.OK)
	@Delete(":id")
	async delete(@Param("id", ParseIntPipe) id: number): Promise<IServiceResponse<any>> {
		return this.banksService.delete(id);
	}

	@HttpCode(HttpStatus.OK)
	@Put(":id/restore")
	async restore(@Param("id", ParseIntPipe) id: number): Promise<IServiceResponse<any>> {
		return this.banksService.restore(id);
	}
}
