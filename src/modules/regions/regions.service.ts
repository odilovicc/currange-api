import {HttpException, HttpStatus, Injectable} from "@nestjs/common";
import {PrismaService} from "../prisma/prisma.service";
import {
	appCheckDbError,
	appGenerateCrudListResponse,
	appGenerateResponse,
	appGenerationPaginate,
	DefaultStatus,
	hasField,
	IAnyObject,
	ICrudListResponse,
	IServiceResponse,
	RegionsType,
} from "@/types/global";
import {Prisma} from "@prisma/client";
import {generateDefaultQueryFilters} from "@/types/global";
import {
	RegionsCreateDto,
	RegionsListQueryDto,
	RegionsTypes,
	RegionsUpdateDto,
} from "@/types/regions";

@Injectable()
export class RegionsService {
	private model: Prisma.RegionsDelegate<any>;

	constructor(private readonly prisma: PrismaService) {
		this.model = this.prisma.regions;
	}

	async getListByPagination(
		query: RegionsListQueryDto,
		deleted = false,
	): Promise<IServiceResponse<ICrudListResponse<IAnyObject>>> {
		const filter: Prisma.RegionsWhereInput = this.generateFilterByQuery(query, deleted);
		if (query.all) {
			filter.status = DefaultStatus.ACTIVE;
		}

		const totalCount = await this.model.count({
			where: filter,
		});

		let result = [];

		if (query.onlyCountry) {
			filter.type = RegionsTypes.COUNTRY;
			result = await this.model.findMany({
				select: {
					id: true,
					titleRu: true,
					codeIso: true,
				},
				where: filter,
				orderBy: [{title: Prisma.SortOrder.asc}],
				skip: query.all ? undefined : (query.page - 1) * query.limit,
				take: query.all ? undefined : query.limit,
			});
			result = result.map((x) => ({
				id: x.id,
				title: x.titleRu,
				codeIso: x.codeIso,
			}));
		} else if (query.onlyRegion) {
			filter.type = RegionsTypes.REGION;
			result = await this.model.findMany({
				select: {
					id: true,
					titleRu: true,
					parent: {
						select: {
							id: true,
							titleRu: true,
							codeIso: true,
						},
					},
				},
				where: filter,
				orderBy: [{parentId: Prisma.SortOrder.asc}, {title: Prisma.SortOrder.asc}],
				skip: query.all ? undefined : (query.page - 1) * query.limit,
				take: query.all ? undefined : query.limit,
			});
			result = result.map((x) => ({
				id: x.id,
				title: x.titleRu,
				countryId: x.parent.id,
				countryTitle: x.parent.titleRu,
				codeIso: x.parent.codeIso,
			}));
		} else if (query.onlyStreet) {
			// street
		} else {
			result = await this.model.findMany({
				select: {
					id: true,
					status: true,
					type: true,
					title: true,
					titleRu: true,
					titleEn: true,
					codeIso: true,
					codeIso3: true,
					codePhone: true,
				},
				where: filter,
				orderBy: {
					status: Prisma.SortOrder.desc,
				},
				skip: query.all ? undefined : (query.page - 1) * query.limit,
				take: query.all ? undefined : query.limit,
			});
		}

		return appGenerateResponse(
			appGenerateCrudListResponse(
				result.map((x) => {
					return x;
				}),
				appGenerationPaginate(totalCount, query.page, query.limit),
			),
		);
	}

	generateFilterByQuery(query: RegionsListQueryDto, deleted = false): Prisma.RegionsWhereInput {
		let where: Prisma.RegionsWhereInput = {};
		where = generateDefaultQueryFilters<any, Prisma.RegionsWhereInput>(
			query,
			where,
			["status", "type"],
			["title", "titleRu", "titleEn"],
			{
				status: deleted ? DefaultStatus.DELETED : {notIn: [DefaultStatus.DELETED]},
			},
		);
		return where;
	}

	async create(data: RegionsCreateDto): Promise<IServiceResponse<IAnyObject>> {
		try {
			if (!!data.parentId) {
				data.type = RegionsType.REGION;
			} else {
				data.type = RegionsType.COUNTRY;
			}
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
			throw new HttpException(
				appGenerateResponse(null, ["Content does not found!"], HttpStatus.NOT_FOUND),
				HttpStatus.NOT_FOUND,
			);
		}

		return appGenerateResponse(result);
	}

	async update(
		id: number,
		data: RegionsUpdateDto,
		deleted = false,
	): Promise<IServiceResponse<IAnyObject>> {
		await this.getById(id, deleted);

		try {
			if (hasField(data, "parentId")) {
				if (!!data.parentId) {
					data.type = RegionsType.REGION;
				} else {
					data.type = RegionsType.COUNTRY;
				}
			}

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
		if (confirm) {
			await this.getById(id);
			const result = await this.model.delete({where: {id}});
			return appGenerateResponse({id: result.id});
		} else {
			await this.update(id, {status: DefaultStatus.DELETED});
			return appGenerateResponse({id});
		}
	}

	async restore(id: number): Promise<IServiceResponse<any>> {
		await this.update(id, {status: DefaultStatus.ACTIVE}, true);
		return appGenerateResponse({id});
	}
}
