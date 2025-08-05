import {HttpException, HttpStatus, Inject, Injectable} from "@nestjs/common";
import {
	appCheckDbError,
	appGenerateCrudListResponse,
	appGenerateResponse,
	appGenerationPaginate,
	CustomRequest,
	DefaultStatus,
	generateDefaultQueryFilters,
	IAnyObject,
	ICrudListResponse,
	IServiceResponse,
} from "@/types/global";
import {Prisma} from "@prisma/client";
import {
	CommissionCreateDto,
	CommissionListQueryDto,
	CommissionType,
	CommissionUpdateDto,
} from "@/types/commission";
import {PrismaService} from "@/modules/prisma/prisma.service";
import {REQUEST} from "@nestjs/core";
import {UsersService} from "@/modules/users/users.service";
import {DealsStatus} from "@/types/deals";

@Injectable()
export class CommissionService {
	private model: Prisma.CommissionDelegate<any>;

	constructor(
		private readonly prisma: PrismaService,
		private readonly userService: UsersService,
		@Inject(REQUEST) private request: CustomRequest,
	) {
		this.model = this.prisma.commission;
	}

	async webGetCurrentCommission(){
		const user = await this.userService.getClientById(this.request.user.id);
		return this.getCurrentCommissionByCompanyId(user.companyId);
	}

	async getCurrentCommission() {
		const result = await this.model.findFirst({
			select: {
				id: true,
				commissionFrom: true,
				commissionTo: true,
			},
			where: {
				companyId: null,
				status: DefaultStatus.ACTIVE,
				type: CommissionType.DEAL,
			},
		});
		return appGenerateResponse({
			id: result.id,
			commissionFrom: Number(result.commissionFrom),
			commissionTo: Number(result.commissionTo),
		});
	}

	async getCurrentCommissionByCompanyId(companyId: number) {
		const result = await this.model.findFirst({
			select: {
				id: true,
				companyId: true,
				commissionFrom: true,
				commissionTo: true,
			},
			where: {
				companyId,
				status: DefaultStatus.ACTIVE,
				type: CommissionType.DEAL,
			},
		});
		return !!result
			? appGenerateResponse({
					id: result.id,
					companyId: result.companyId,
					commissionFrom: Number(result.commissionFrom),
					commissionTo: Number(result.commissionTo),
			  })
			: await this.getCurrentCommission();
	}

	async getListByPagination(
		query: CommissionListQueryDto,
		deleted = false,
	): Promise<IServiceResponse<ICrudListResponse<IAnyObject>>> {
		const filter: Prisma.CommissionWhereInput = this.generateFilterByQuery(query, deleted);
		const totalCount = await this.model.count({where: filter});

		const result = await this.model.findMany({
			where: filter,
			include: {
				company: {select: {title: true}},
			},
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

	generateFilterByQuery(
		query: CommissionListQueryDto,
		deleted = false,
	): Prisma.CommissionWhereInput {
		let where: Prisma.CommissionWhereInput = {};
		where = generateDefaultQueryFilters<any, Prisma.CommissionWhereInput>(
			query,
			where,
			["status", "type", "userId", "companyId"],
			[],
			{
				status: deleted ? DefaultStatus.DELETED : {notIn: [DefaultStatus.DELETED]},
			},
		);
		return where;
	}

	async create(data: CommissionCreateDto): Promise<IServiceResponse> {
		try {
			data.userId = this.request.user.id;
			const result = await this.model.create({data});

			// INACTIVE OLD COMMISSIONS
			await this.model.updateMany({
				where: {
					companyId: !!data.companyId ? data.companyId : null,
					status: DefaultStatus.ACTIVE,
					id: {notIn: [result.id]},
				},
				data: {status: DefaultStatus.INACTIVE},
			});

			return appGenerateResponse({id: result.id});
		} catch (e) {
			appCheckDbError(e, data);
			throw e;
		}
	}

	async getById(id: number, deleted = false): Promise<IServiceResponse> {
		const result = await this.model.findUnique({
			include: {
				company: {select: {title: true}},
				dealsTo: {
					select: {id: true},
					where: {status: {notIn: [DealsStatus.DELETED]}},
					take: 1,
				},
				dealsFrom: {
					select: {id: true},
					where: {status: {notIn: [DealsStatus.DELETED]}},
					take: 1,
				},
			},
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

	async update(id: number, data: CommissionUpdateDto, deleted = false): Promise<IServiceResponse> {
		const commission = await this.getById(id, deleted);
		try {
			if (!!commission && (commission.data.dealsTo.length > 0 || commission.data.dealsFrom.length > 0)) {
				throw new HttpException(
					appGenerateResponse(
						null,
						[
							"Комиссию невозможно редактировать, так как она уже привязана к одной или нескольким сделкам.!",
						],
						HttpStatus.BAD_REQUEST,
					),
					HttpStatus.BAD_REQUEST,
				);
			} else {
				await this.model.update({
					where: {id},
					data,
				});
				return appGenerateResponse({id});
			}
		} catch (e) {
			appCheckDbError(e, data);
			throw e;
		}
	}

	async delete(id: number, confirm = false): Promise<IServiceResponse> {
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
