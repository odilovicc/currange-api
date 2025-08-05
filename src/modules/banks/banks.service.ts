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
import {BankCreateDto, BankListQueryDto, BankUpdateDto} from "@/types/banks";

@Injectable()
export class BanksService {
	private model: Prisma.BanksDelegate<any>;

	constructor(private readonly prisma: PrismaService) {
		this.model = prisma.banks;
	}

	async getBanksByIds(ids: number[]) {
		return this.model.findMany({
			select: {
				id: true,
				countryId: true,
			},
			where: {
				id: {in: ids},
			},
		});
	}

	async getListByPagination(
		query: BankListQueryDto,
		deleted = false,
	): Promise<IServiceResponse<ICrudListResponse<IAnyObject>>> {
		const filter: Prisma.BanksWhereInput = this.generateFilterByQuery(query, deleted);
		const totalCount = await this.model.count({
			where: filter,
		});

		const result = await this.model.findMany({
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

	generateFilterByQuery(query: BankListQueryDto, deleted = false): Prisma.BanksWhereInput {
		let where: Prisma.BanksWhereInput = {};
		where = generateDefaultQueryFilters<any, Prisma.BanksWhereInput>(
			query,
			where,
			["status", "title"],
			[],
			{
				status: deleted ? DefaultStatus.DELETED : {notIn: [DefaultStatus.DELETED]},
			},
		);
		return where;
	}

	async create(data: BankCreateDto): Promise<IServiceResponse<IAnyObject>> {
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

	async getById(id: number, deleted = false, form = false): Promise<IServiceResponse<IAnyObject>> {
		const result = await this.model.findUnique({
			where: {id, status: deleted ? DefaultStatus.DELETED : {notIn: [DefaultStatus.DELETED]}},
		});

		if (!result) {
			throw new RpcException(
				appGenerateResponse(null, ["Bank does not found!"], HttpStatus.NOT_FOUND),
			);
		}
		return appGenerateResponse(result);
	}

	async update(
		id: number,
		data: BankUpdateDto,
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
