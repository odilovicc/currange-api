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
import {CompanyAccounts, Prisma} from "@prisma/client";
import {
	CompanyAccountsCreateDto,
	CompanyAccountsListQueryDto,
	CompanyAccountsUpdateDto,
} from "@/types/companies";
import {PrismaService} from "@/modules/prisma/prisma.service";
import {REQUEST} from "@nestjs/core";
import {UsersService} from "@/modules/users/users.service";
import {OrdersService} from "@/modules/orders/orders.service";

@Injectable()
export class CompanyAccountsService {
	private model: Prisma.CompanyAccountsDelegate<any>;

	constructor(
		private readonly prisma: PrismaService,
		private readonly userService: UsersService,
		@Inject(REQUEST) private request: CustomRequest,
	) {
		this.model = this.prisma.companyAccounts;
	}

	async getCountryIdsCompanyAccounts(companyId: number) {
		const result = await this.model.findMany({
			select: {
				bank: {select: {countryId: true}},
			},
			where: {
				companyId,
				status: DefaultStatus.ACTIVE,
			},
		});
		return [...new Set(result.map((x) => x.bank.countryId))];
	}

	async getCompanyFirstAccountByCurrency(companyId: number, currencyId: number) {
		return this.model.findFirst({
			select: {
				bank: {
					select: {
						title: true,
					},
				},
				title: true,
				branch: true,
				code: true,
				account: true,
				swift: true,
				iban: true,
				currency: {select: {code: true}},
				company: {
					select: {
						title: true,
						directorName: true,
						country: {select: {titleRu: true, titleEn: true}},
					},
				},
			},
			where: {companyId, currencyId, status: DefaultStatus.ACTIVE},
		});
	}

	async getCompanyAccountById(companyId: number, accountId: number) {
		return this.model.findFirst({
			select: {
				bank: {
					select: {
						title: true,
					},
				},
				title: true,
				branch: true,
				code: true,
				account: true,
				swift: true,
				iban: true,
				currency: {select: {code: true}},
				company: {
					select: {
						title: true,
						directorName: true,
						country: {select: {titleRu: true, titleEn: true}},
					},
				},
			},
			where: {
				id: accountId,
				status: DefaultStatus.ACTIVE,
				AND: {
					OR: [{companyId}, {company: {parentId: companyId}}],
				},
			},
		});
	}

	async webGetActiveAccounts() {
		const {companyId} = await this.userService.getClientById(this.request.user.id);
		if (!!companyId) {
			const myAccounts = await this.model.findMany({
				select: {
					id: true,
					companyId: true,
					account: true,
					title: true,
					currencyId: true,
					bankId: true,
					currency: {select: {code: true}},
					bank: {select: {title: true}},
				},
				where: {
					companyId,
					status: DefaultStatus.ACTIVE,
				},
			});
			const partnerAccounts = await this.model.findMany({
				select: {
					id: true,
					companyId: true,
					account: true,
					title: true,
					currencyId: true,
					bankId: true,
					currency: {select: {code: true}},
					bank: {select: {title: true}},
				},
				where: {
					company: {
						parentId: companyId,
						status: DefaultStatus.ACTIVE,
					},
					status: DefaultStatus.ACTIVE,
				},
			});

			return appGenerateResponse({
				myAccounts,
				partnerAccounts,
			});
		} else {
			return appGenerateResponse([]);
		}
	}

	async webGetAccounts(companyId: number = null) {
		if (!companyId) {
			const user = await this.userService.getClientById(this.request.user.id);
			if (!user.companyId) {
				return appGenerateResponse([]);
			}
			companyId = user.companyId;
		}
		return await this.getListByPagination({
			companyId,
			status: DefaultStatus.ACTIVE,
			page: 1,
			limit: 30,
			all: false,
		});
	}

	async webGetAccountById(id: number, companyId: number = null) {
		if (!companyId) {
			const user = await this.userService.getClientById(this.request.user.id);
			if (!user.companyId) {
				throw new HttpException(
					appGenerateResponse(null, ["Company does not found!"], HttpStatus.NOT_FOUND),
					HttpStatus.NOT_FOUND,
				);
			}
			companyId = user.companyId;
		}
		const result = await this.model.findUnique({
			where: {
				id,
				companyId,
				status: DefaultStatus.ACTIVE,
			},
		});

		if (!result) {
			throw new HttpException(
				appGenerateResponse(null, ["Content does not found!"], HttpStatus.NOT_FOUND),
				HttpStatus.NOT_FOUND,
			);
		}

		return appGenerateResponse(result);
	}

	async webDeleteAccountById(id: number, companyId: number = null) {
		if (!companyId) {
			const user = await this.userService.getClientById(this.request.user.id);
			if (!user.companyId) {
				throw new HttpException(
					appGenerateResponse(null, ["Company does not found!"], HttpStatus.NOT_FOUND),
					HttpStatus.NOT_FOUND,
				);
			}
			companyId = user.companyId;
		}
		const result = await this.model.update({
			where: {
				id,
				companyId,
				status: DefaultStatus.ACTIVE,
			},
			data: {
				status: DefaultStatus.DELETED,
			},
		});

		return appGenerateResponse(result);
	}

	async webSetAccount(
		data: CompanyAccountsCreateDto,
		id: number | null = null,
		companyId: number = null,
	) {
		const user = await this.userService.getClientById(this.request.user.id);
		if (!user.companyId) {
			throw new HttpException(
				appGenerateResponse(null, ["Company not found."], HttpStatus.BAD_REQUEST),
				HttpStatus.BAD_REQUEST,
			);
		}
		if (!companyId) {
			companyId = data.companyId;
		}
		return !!id
			? this.update(id, {
					...data,
					status: DefaultStatus.ACTIVE,
					userId: user.id,
					companyId,
			  })
			: this.create({
					...data,
					status: DefaultStatus.ACTIVE,
					userId: user.id,
					companyId,
			  });
	}

	async checkCompanyAccountById(companyId: number, id: number, currencyId: number) {
		const result = await this.model.findUnique({where: {id, companyId, currencyId}});
		return !!result;
	}

	async checkCompanyAccountByCurrency(currencyId: number, companyId: number) {
		const check = await this.model.findFirst({
			select: {id: true},
			where: {
				currencyId,
				status: DefaultStatus.ACTIVE,
				AND: {
					OR: [{companyId}, {company: {parentId: companyId}}],
				},
			},
		});
		return !!check;
	}

	async getListByPagination(
		query: CompanyAccountsListQueryDto,
		deleted = false,
	): Promise<IServiceResponse<ICrudListResponse<IAnyObject>>> {
		const filter: Prisma.CompanyAccountsWhereInput = this.generateFilterByQuery(query, deleted);
		const totalCount = await this.model.count({
			where: filter,
		});

		const result = await this.model.findMany({
			include: {
				currency: {
					select: {
						code: true,
					},
				},
				bank: {
					select: {
						title: true,
					},
				},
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

	generateFilterByQuery(
		query: CompanyAccountsListQueryDto,
		deleted = false,
	): Prisma.CompanyAccountsWhereInput {
		let where: Prisma.CompanyAccountsWhereInput = {};
		where = generateDefaultQueryFilters<any, Prisma.CompanyAccountsWhereInput>(
			query,
			where,
			["status", "companyId", "bankId"],
			[],
			{
				status: deleted ? DefaultStatus.DELETED : {notIn: [DefaultStatus.DELETED]},
			},
		);
		return where;
	}

	async create(data: CompanyAccountsCreateDto): Promise<IServiceResponse> {
		try {
			const result = await this.model.create({data});

			return appGenerateResponse({id: result.id});
		} catch (e) {
			appCheckDbError(e, data);
			throw e;
		}
	}

	async getById(id: number, deleted = false): Promise<IServiceResponse<CompanyAccounts>> {
		const result = await this.model.findUnique({
			where: {
				id,
				status: deleted ? DefaultStatus.DELETED : {notIn: [DefaultStatus.DELETED]},
			},
		});

		if (!result) {
			throw new HttpException(
				appGenerateResponse(null, ["Content does not found!"], HttpStatus.NOT_FOUND),
				HttpStatus.NOT_FOUND,
			);
		}

		return appGenerateResponse<CompanyAccounts>(result);
	}

	async update(
		id: number,
		data: CompanyAccountsUpdateDto,
		deleted = false,
	): Promise<IServiceResponse> {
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
		await this.update(id, {status: DefaultStatus.INACTIVE}, true);
		return appGenerateResponse({id});
	}
}
