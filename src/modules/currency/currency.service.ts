import {HttpStatus, Injectable} from "@nestjs/common";
import {Prisma} from "@prisma/client";
import {PrismaService} from "@/modules/prisma/prisma.service";
import {
	appCheckDbError,
	appGenerateCrudListResponse,
	appGenerateResponse,
	appGenerationPaginate,
	DefaultStatus,
	generateDefaultQueryFilters,
	IAnyObject,
	ICrudListResponse,
	IServiceResponse,
} from "@/types/global";
import {RpcException} from "@nestjs/microservices";
import {CurrencyCreateDto, CurrencyListQueryDto, CurrencyUpdateDto} from "@/types/currency";

@Injectable()
export class CurrencyService {
	private model: Prisma.CurrenciesDelegate<any>;

	constructor(private readonly prisma: PrismaService) {
		this.model = prisma.currencies;
	}

	async checkIsMainCurrency(id: number): Promise<boolean> {
		const result = await this.model.findUnique({
			select: {id: true},
			where: {id, isMain: true},
		});
		return !!result;
	}

	async getListByPagination(
		query: CurrencyListQueryDto,
		deleted = false,
	): Promise<IServiceResponse<ICrudListResponse<IAnyObject>>> {
		const filter: Prisma.CurrenciesWhereInput = this.generateFilterByQuery(query, deleted);
		const totalCount = await this.model.count({
			where: filter,
		});

		const result = await this.model.findMany({
			select: {
				id: true,
				status: true,
				isMain: true,
				code: true,
				codeNumber: true,
				title: true,
			},
			where: filter,
			orderBy: {id: Prisma.SortOrder.desc},
			skip: query.all ? undefined : (query.page - 1) * query.limit,
			take: query.all ? undefined : query.limit,
		});

		return appGenerateResponse(
			appGenerateCrudListResponse(
				result,
				appGenerationPaginate(totalCount, query.page, query.limit),
			),
		);
	}

	generateFilterByQuery(query: CurrencyListQueryDto, deleted = false): Prisma.CurrenciesWhereInput {
		let where: Prisma.CurrenciesWhereInput = {};
		where = generateDefaultQueryFilters<any, Prisma.CurrenciesWhereInput>(
			query,
			where,
			["status", "isMain"],
			["title"],
			{
				status: deleted ? DefaultStatus.DELETED : {notIn: [DefaultStatus.DELETED]},
			},
		);
		return where;
	}

	async create(data: CurrencyCreateDto): Promise<IServiceResponse<IAnyObject>> {
		try {
			const result = await this.model.create({
				data,
			});

			return appGenerateResponse({id: result.id});
		} catch (e) {
			appCheckDbError(e, data);
			throw e;
		}
	}

	async getById(id: number, deleted = false): Promise<IServiceResponse<IAnyObject>> {
		const result = await this.model.findUnique({
			where: {id, status: deleted ? DefaultStatus.DELETED : {notIn: [DefaultStatus.DELETED]}},
		});

		if (!result) {
			throw new RpcException(
				appGenerateResponse(null, ["Content does not found!"], HttpStatus.NOT_FOUND),
			);
		}

		return appGenerateResponse(result);
	}

	async update(
		id: number,
		data: CurrencyUpdateDto,
		deleted = false,
	): Promise<IServiceResponse<IAnyObject>> {
		await this.getById(id, deleted);
		try {
			const result = await this.model.update({
				where: {id},
				data,
			});

			return appGenerateResponse({id: result.id});
		} catch (e) {
			appCheckDbError(e, data);
			throw e;
		}
	}

	async delete(id: number, confirm = false): Promise<IServiceResponse<IAnyObject>> {
		await this.getById(id);

		if (confirm) {
			const result = await this.model.delete({where: {id}});
			return appGenerateResponse({id: result.id});
		}

		return this.update(id, {status: DefaultStatus.DELETED});
	}

	async restore(id: number): Promise<IServiceResponse<any>> {
		try {
			await this.getById(id, true);
			return this.update(id, {status: DefaultStatus.ACTIVE}, true);
		} catch (e) {
			appCheckDbError(e, {id});
			throw e;
		}
	}
}
