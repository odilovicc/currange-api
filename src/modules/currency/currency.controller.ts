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
import {CurrencyCreateDto, CurrencyListQueryDto, CurrencyUpdateDto} from "@/types/currency";
import {CurrencyService} from "@/modules/currency/currency.service";
import {ApiBearerAuth, ApiBody, ApiParam, ApiTags} from "@nestjs/swagger";
import {AuthGuard} from "@/guard/auth.guard";
import {IAnyObject, ICrudListResponse, IServiceResponse} from "@/types/global";

@ApiBearerAuth()
@UseGuards(AuthGuard)
@ApiTags("currency")
@Controller("currency")
export class CurrencyController {
	constructor(private readonly currencyService: CurrencyService) {}

	@HttpCode(HttpStatus.OK)
	@Get()
	async getDeletedListByPagination(
		@Query() query: CurrencyListQueryDto,
	): Promise<IServiceResponse<ICrudListResponse<IAnyObject>>> {
		return this.currencyService.getListByPagination(query);
	}

	@ApiParam({name: "id"})
	@HttpCode(HttpStatus.OK)
	@Get(":id")
	async getById(@Param("id", ParseIntPipe) id: number): Promise<IServiceResponse> {
		return this.currencyService.getById(id);
	}

	@ApiBody({type: CurrencyCreateDto})
	@HttpCode(HttpStatus.CREATED)
	@Post()
	async create(@Body() data: CurrencyCreateDto): Promise<IServiceResponse> {
		return this.currencyService.create(data);
	}

	@ApiBody({type: CurrencyUpdateDto})
	@HttpCode(HttpStatus.OK)
	@Put(":id")
	async update(
		@Param("id", ParseIntPipe) id: number,
		@Body() data: CurrencyUpdateDto,
	): Promise<IServiceResponse> {
		return this.currencyService.update(id, data);
	}

	@HttpCode(HttpStatus.OK)
	@Delete(":id")
	async delete(@Param("id", ParseIntPipe) id: number): Promise<IServiceResponse<any>> {
		return this.currencyService.delete(id);
	}

	@HttpCode(HttpStatus.OK)
	@Put(":id/restore")
	async restore(@Param("id", ParseIntPipe) id: number): Promise<IServiceResponse<any>> {
		return this.currencyService.restore(id);
	}
}
