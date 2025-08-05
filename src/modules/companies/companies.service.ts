import {forwardRef, HttpException, HttpStatus, Inject, Injectable} from "@nestjs/common";
import {
	appCheckDbError,
	appGenerateCrudListResponse,
	appGenerateResponse,
	appGenerationPaginate,
	CustomRequest,
	DefaultStatus,
	getFieldByKey,
	IAnyObject,
	ICrudListResponse,
	IServiceResponse,
} from "@/types/global";
import {Prisma} from "@prisma/client";
import {
	CompaniesCreateDto,
	CompaniesListQueryDto,
	CompaniesUpdateDto,
	CompanyRateCreateDto,
} from "@/types/companies";
import {generateDefaultQueryFilters} from "@/types/global";
import {PrismaService} from "@/modules/prisma/prisma.service";
import {REQUEST} from "@nestjs/core";
import {UsersService} from "@/modules/users/users.service";
import {FilesService} from "@/modules/files/files.service";
import {UserRolesEnum} from "@/types/users";
import {NotificationsService} from "@/modules/helpers/notifications.service";
import {NotificationType} from "@/types/notifications";
import {OrderPayedBy, OrderStatus, OrderType} from "@/types/orders";
import {DealsStatus} from "@/types/deals";
import {ReviewsStatus, ReviewsType} from "@/types/reviews";
import {CompanyBalanceService} from "@/modules/companies/company-balance.service";
import BigNumber from "bignumber.js";

@Injectable()
export class CompaniesService {
	private model: Prisma.CompaniesDelegate<any>;
	private modelRate: Prisma.CompanyRateDelegate<any>;

	constructor(
		private readonly prisma: PrismaService,
		@Inject(forwardRef(() => UsersService))
		private readonly userService: UsersService,
		@Inject(forwardRef(() => FilesService))
		private readonly fileService: FilesService,
		@Inject(forwardRef(() => CompanyBalanceService))
		private readonly companyBalanceService: CompanyBalanceService,
		@Inject(forwardRef(() => NotificationsService))
		private readonly notificationService: NotificationsService,
		@Inject(REQUEST) private request: CustomRequest,
	) {
		this.model = this.prisma.companies;
		this.modelRate = this.prisma.companyRate;
	}

	async setCompanyRate(data: CompanyRateCreateDto) {
		const checkData = await this.modelRate.findFirst({
			select: {id: true},
			where: {
				companyId: data.companyId,
				orderId: data.orderId,
				dealId: data.dealId,
				status: DefaultStatus.ACTIVE,
			},
		});
		if (!!checkData) {
			await this.modelRate.update({
				where: {id: checkData.id},
				data: {
					baseRate1: !!data.baseRate1 ? {increment: 1} : undefined,
					baseRate2: !!data.baseRate2 ? {increment: 1} : undefined,
					baseRate3: !!data.baseRate3 ? {increment: 1} : undefined,
					executedRate1: !!data.executedRate1 ? {increment: 1} : undefined,
					executedRate2: !!data.executedRate2 ? {increment: 1} : undefined,
					executedRate3: !!data.executedRate3 ? {increment: 1} : undefined,
				},
			});
		} else {
			await this.modelRate.create({
				data: {
					companyId: data.companyId,
					orderId: data.orderId,
					dealId: data.dealId,
					type: data.type,
					status: DefaultStatus.ACTIVE,
					baseRate1: !!data.baseRate1 ? 1 : 0,
					baseRate2: !!data.baseRate2 ? 1 : 0,
					baseRate3: !!data.baseRate3 ? 1 : 0,
					executedRate1: !!data.executedRate1 ? 1 : 0,
					executedRate2: !!data.executedRate2 ? 1 : 0,
					executedRate3: !!data.executedRate3 ? 1 : 0,
				},
			});
		}
	}

	async getCompanyUsersByCompanyId(id: number): Promise<IAnyObject[]> {
		const result = await this.prisma.companies.findUnique({
			select: {
				users: {
					select: {
						id: true,
						firstName: true,
						lastName: true,
						email: true,
					},
					where: {
						status: DefaultStatus.ACTIVE,
						roleId: {in: [UserRolesEnum.CLIENT_ADMIN, UserRolesEnum.CLIENT_USER]},
					},
				},
			},
			where: {id},
		});
		return !!result && Array.isArray(result.users) ? result.users : [];
	}

	async webGetCompanyStatisticByUserId(userId: number) {
		const user = await this.userService.getClientById(userId);
		if (!user || !user.companyId) {
			throw new HttpException(
				appGenerateResponse(null, ["Company not found."], HttpStatus.NOT_FOUND),
				HttpStatus.BAD_REQUEST,
			);
		}
		const sql = Prisma.sql`
    	SELECT 
				 c.id,
				 c.business_form,
				 c.is_private,
				 c.title,
				 r.title_ru as country_title,
				 r.code_iso as country_code,
				 (
						SELECT COUNT(*)
						FROM deals as d
						RIGHT JOIN orders as o ON o.id = d.order_id AND o.type = ${OrderType.BUY}
						WHERE 
								d.status = ${DealsStatus.CONFIRMED} AND 
								(d.company_id = ${user.companyId} OR o.company_id = ${user.companyId})
				 ) as deals_buy,
				 (
						SELECT COUNT(*)
						FROM deals as d
						RIGHT JOIN orders as o ON o.id = d.order_id AND o.type = ${OrderType.SALE}
						WHERE 
							 d.status = ${DealsStatus.CONFIRMED} AND \
							 (d.company_id = ${user.companyId} OR o.company_id = ${user.companyId})
				 ) as deals_sell,
				 (
						SELECT COUNT(*)
						FROM orders as o
						WHERE 
								o.status IN (${OrderStatus.CONFIRMED}, ${OrderStatus.INACTIVE}, ${OrderStatus.CLOSED}) AND 
								o.company_id = ${user.companyId} AND 
								o.created_at >= CURRENT_DATE - INTERVAL '30 days' 
				) as orders_30,
				(
						SELECT COUNT (*)
						FROM deals as d
						RIGHT JOIN orders as o ON o.id = d.order_id
						WHERE
								d.status = ${DealsStatus.CONFIRMED} AND
								o.company_id = ${user.companyId}
				) as completed_deals_30, 
				(
						SELECT AVG(d.pay_sent_minute) AS pay_sent_minute
						FROM deals as d
						RIGHT JOIN orders as o ON o.id = d.order_id
						WHERE
								d.status = ${DealsStatus.CONFIRMED} AND
								(
									(d.company_id = ${user.companyId} AND d.payed_by = ${OrderPayedBy.SELLER}) OR
									(o.company_id = ${user.companyId} AND d.payed_by = ${OrderPayedBy.BUYER})
					      )
				) as pay_sent_minute, 
				(
						SELECT AVG(d.pay_received_minute) AS pay_received_minute
						FROM deals as d
						RIGHT JOIN orders as o ON o.id = d.order_id
						WHERE
								d.status = ${DealsStatus.CONFIRMED} AND
                (
									(d.company_id = ${user.companyId} AND d.payed_by = ${OrderPayedBy.BUYER}) OR
									(o.company_id = ${user.companyId} AND d.payed_by = ${OrderPayedBy.SELLER})
								)
				) as pay_received_minute, 
				(
					SELECT COUNT (*)
					FROM reviews as r
					WHERE
							r.company_id = ${user.companyId} AND
							r.status = ${ReviewsStatus.CONFIRMED} AND
							r.type = ${ReviewsType.POSITIVE}
				) as feedback_positive, 
				(
					SELECT COUNT (*)
					FROM reviews as r
					WHERE
							r.company_id = ${user.companyId} AND
							r.status = ${ReviewsStatus.CONFIRMED} AND
							r.type = ${ReviewsType.NEGATIVE}
				) as feedback_negative
        FROM companies as c
        LEFT JOIN regions as r ON c.country_id = r.id
        WHERE c.id = ${user.companyId}
		`;
		const result: IAnyObject = await this.prisma.$queryRaw(sql);

		/*const test = await this.prisma.deals.findMany({
			select: {
				id: true,
				companyId: true,
				payedBy: true,
				paySentMinute: true,
			},
			where: {
				status: DealsStatus.CONFIRMED,
				AND: {
					OR: [
						{
							companyId: user.companyId,
							payedBy: OrderPayedBy.SELLER,
						},
						{
							order: {
								companyId: user.companyId,
							},
							payedBy: OrderPayedBy.BUYER,
						},
					],
				},
			},
		});

		console.log(test);*/

		const sumRates = await this.prisma.companyRate.aggregate({
			where: {
				companyId: user.companyId,
				status: DefaultStatus.ACTIVE,
			},
			_sum: {
				baseRate1: true,
				baseRate2: true,
				baseRate3: true,
				executedRate1: true,
				executedRate2: true,
				executedRate3: true,
			},
		});

		const transferTime = new BigNumber(Number(result[0].pay_received_minute));
		const sendPayTime = new BigNumber(Number(result[0].pay_sent_minute));
		return appGenerateResponse({
			company: {
				...result[0],
				rates: sumRates._sum,
				deals_buy: Number(result[0].deals_buy),
				deals_sell: Number(result[0].deals_sell),
				orders_30: Number(result[0].orders_30),
				completed_deals_30: Number(result[0].completed_deals_30),
				transfer_minute: `${transferTime.div(60).integerValue(BigNumber.ROUND_FLOOR)}.${transferTime
					.mod(60)
					.toFixed(0)}`,
				pay_minute: `${sendPayTime.div(60).integerValue(BigNumber.ROUND_FLOOR)}.${sendPayTime
					.mod(60)
					.toFixed(0)}`,
				feedback_positive: Number(result[0].feedback_positive),
				feedback_negative: Number(result[0].feedback_negative),
			},
			user: {
				username: user.username,
				photo: user.photo,
			},
		});
	}

	async setCompany(data: CompaniesCreateDto) {
		data.isPrivate = true;
		const clientUser = await this.userService.getClientById(this.request.user.id);
		if (!!clientUser.companyId) {
			data.status = DefaultStatus.INACTIVE;
			const res = await this.update(clientUser.companyId, data);
			return appGenerateResponse({
				company: res.data,
				user: clientUser,
			});
		} else {
			data.status = DefaultStatus.INACTIVE;
			const res = await this.create(data);
			await this.userService.setClientCompany(res.data.id, clientUser.id);
			return appGenerateResponse({
				company: res.data,
				user: clientUser,
			});
		}
	}

	async getCompany() {
		const {companyId} = await this.userService.getClientById(this.request.user.id);
		if (!!companyId) {
			const company = await this.model.findUnique({
				select: {
					id: true,
					status: true,
					directorName: true,
					businessForm: true,
					country: {
						select: {
							codeIso: true,
							titleRu: true,
						},
					},
					bank: {
						select: {
							title: true,
						},
					},
					tin: true,
					bankBranch: true,
					title: true,
					oked: true,
					bankAccount: true,
					address: true,
					bankCode: true,
					documents: true,
				},
				where: {
					id: companyId,
					status: {notIn: [DefaultStatus.DELETED]},
				},
			});
			if (!company) {
				return appGenerateResponse();
			}
			return appGenerateResponse({
				...company,
				documents:
					Array.isArray(company.documents) && company.documents.length > 0
						? await this.fileService.getFilesByIds(company.documents as number[])
						: [],
			});
		}
		const inactiveCompany = await this.prisma.users.findUnique({
			select: {
				company: {
					select: {
						id: true,
						status: true,
						directorName: true,
						businessForm: true,
						country: {
							select: {
								codeIso: true,
								titleRu: true,
							},
						},
						bank: {
							select: {
								title: true,
							},
						},
						tin: true,
						bankBranch: true,
						title: true,
						oked: true,
						bankAccount: true,
						address: true,
						bankCode: true,
						documents: true,
					},
					where: {status: DefaultStatus.INACTIVE},
				},
			},
			where: {id: this.request.user.id},
		});
		if (!!inactiveCompany && !!inactiveCompany.company) {
			return appGenerateResponse({
				...inactiveCompany.company,
				documents:
					Array.isArray(inactiveCompany.company.documents) &&
					inactiveCompany.company.documents.length > 0
						? await this.fileService.getFilesByIds(inactiveCompany.company.documents as number[])
						: [],
			});
		}
		return appGenerateResponse();
	}

	async deleteCompany() {
		const {companyId} = await this.userService.getClientById(this.request.user.id);
		if (!!companyId) {
			await this.model.update({
				data: {status: DefaultStatus.DELETED},
				where: {id: companyId},
			});
		}
		return appGenerateResponse();
	}

	async webGetCompanyPartners(query: CompaniesListQueryDto) {
		const {companyId} = await this.userService.getClientById(this.request.user.id);
		if (!!companyId) {
			query.parentId = companyId;
			query.status = DefaultStatus.ACTIVE;
			return this.getListByPagination(query);
		}
		return appGenerateResponse(
			appGenerateCrudListResponse([], appGenerationPaginate(0, query.page, query.limit)),
		);
	}

	async webGetCompanyPartnerById(id: number) {
		const {companyId} = await this.userService.getClientById(this.request.user.id);
		if (!!companyId) {
			const company = await this.model.findUnique({
				select: {
					id: true,
					status: true,
					directorName: true,
					businessForm: true,
					countryId: true,
					country: {
						select: {
							codeIso: true,
							titleRu: true,
						},
					},
					bank: {
						select: {
							title: true,
						},
					},
					tin: true,
					bankBranch: true,
					title: true,
					oked: true,
					bankAccount: true,
					address: true,
					bankCode: true,
				},
				where: {
					id,
					parentId: companyId,
					status: {notIn: [DefaultStatus.DELETED]},
				},
			});
			if (!company) {
				return appGenerateResponse();
			}
			return appGenerateResponse(company);
		}
		return appGenerateResponse();
	}

	async webSetCompanyPartner(data: CompaniesCreateDto, id: number | null = null) {
		data.isPrivate = true;
		const clientUser = await this.userService.getClientById(this.request.user.id);
		if (!!clientUser.companyId) {
			data.status = DefaultStatus.ACTIVE;
			data.parentId = clientUser.companyId;
			if (!!id) {
				const res = await this.update(id, data);
				return appGenerateResponse({
					company: res.data,
					user: clientUser,
				});
			} else {
				const res = await this.create(data);
				return appGenerateResponse({
					company: res.data,
					user: clientUser,
				});
			}
		}
		return appGenerateResponse();
	}

	async webDeleteCompanyPartnerById(id: number) {
		const {companyId} = await this.userService.getClientById(this.request.user.id);
		if (!!companyId) {
			await this.model.update({
				data: {status: DefaultStatus.DELETED},
				where: {id, parentId: companyId},
			});
		}
		return appGenerateResponse();
	}

	async changeCompanyPrivateOption() {
		const clientUser = await this.userService.getClientById(this.request.user.id);
		if (!clientUser.companyId) {
			throw new HttpException(
				appGenerateResponse(null, ["User company not found."], HttpStatus.BAD_REQUEST),
				HttpStatus.BAD_REQUEST,
			);
		}
		const company = await this.model.findUnique({
			select: {isPrivate: true},
			where: {id: clientUser.companyId},
		});
		if (!!company) {
			await this.update(clientUser.companyId, {isPrivate: !company.isPrivate});
			return appGenerateResponse();
		} else {
			throw new HttpException(
				appGenerateResponse(null, ["User company not found."], HttpStatus.BAD_REQUEST),
				HttpStatus.BAD_REQUEST,
			);
		}
	}

	async webGetVerifyData() {
		const clientUser = await this.userService.getClientById(this.request.user.id);
		const verifyData = {
			hasCompany: false,
			hasAccount: false,
			hasOrder: false,
		};
		if (!clientUser.companyId) {
			return appGenerateResponse(verifyData);
		}
		const company = await this.model.findUnique({
			select: {
				accounts: {
					select: {id: true},
					where: {status: DefaultStatus.ACTIVE},
					take: 1,
				},
				orders: {
					select: {id: true},
					take: 1,
				},
			},
			where: {id: clientUser.companyId, status: DefaultStatus.ACTIVE},
		});
		if (!!company) {
			verifyData.hasCompany = true;
			verifyData.hasAccount = company.accounts.length > 0;
			verifyData.hasOrder = company.orders.length > 0;
			return appGenerateResponse(verifyData);
		} else {
			return appGenerateResponse(verifyData);
		}
	}

	async getListByPagination(
		query: CompaniesListQueryDto,
		deleted = false,
	): Promise<IServiceResponse<ICrudListResponse<IAnyObject>>> {
		const filter: Prisma.CompaniesWhereInput = this.generateFilterByQuery(query, deleted);
		const totalCount = await this.model.count({
			where: filter,
		});

		const result = await this.model.findMany({
			where: filter,
			include: {
				users: {
					select: {
						firstName: true,
						lastName: true,
					},
					take: 1,
					orderBy: {id: Prisma.SortOrder.asc},
				},
			},
			orderBy: {id: Prisma.SortOrder.desc},
			skip: query.all ? undefined : (query.page - 1) * query.limit,
			take: query.all ? undefined : query.limit,
		});

		return appGenerateResponse(
			appGenerateCrudListResponse(
				result.map((x) => ({
					...x,
					users: getFieldByKey(x.users, 0),
				})),
				appGenerationPaginate(totalCount, query.page, query.limit),
			),
		);
	}

	generateFilterByQuery(query: CompaniesListQueryDto, deleted = false): Prisma.CompaniesWhereInput {
		let where: Prisma.CompaniesWhereInput = {};
		where = generateDefaultQueryFilters<any, Prisma.CompaniesWhereInput>(
			query,
			where,
			["type", "status", "parentId"],
			["title", "phone", "email"],
			{
				// status: deleted ? DefaultStatus.DELETED : {notIn: [DefaultStatus.DELETED]},
			},
		);
		return where;
	}

	async create(data: CompaniesCreateDto): Promise<IServiceResponse> {
		try {
			const result = await this.model.create({data});

			return appGenerateResponse({id: result.id});
		} catch (e) {
			appCheckDbError(e, data);
			throw e;
		}
	}

	async getById(id: number, deleted = false): Promise<IServiceResponse> {
		const result = await this.model.findUnique({
			include: {
				users: {
					select: {
						firstName: true,
						lastName: true,
					},
					take: 1,
					orderBy: {id: Prisma.SortOrder.asc},
				},
				accounts: {
					select: {
						id: true,
						bank: {select: {title: true, country: {select: {titleRu: true}}}},
						currency: {select: {code: true}},
						account: true,
						title: true,
					},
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
		const sumRates = await this.prisma.companyRate.aggregate({
			where: {
				companyId: id,
				status: DefaultStatus.ACTIVE,
			},
			_sum: {
				baseRate1: true,
				baseRate2: true,
				baseRate3: true,
				executedRate1: true,
				executedRate2: true,
				executedRate3: true,
			},
		});

		result["rates"] = sumRates._sum;

		return appGenerateResponse({
			...result,
			users: getFieldByKey(result.users, 0),
			balance: await this.companyBalanceService.getAvailableBalance(id),
		});
	}

	async update(
		id: number,
		data: CompaniesUpdateDto,
		deleted = false,
	): Promise<IServiceResponse<IAnyObject>> {
		const company = await this.getById(id, deleted);
		try {
			const result = await this.model.update({
				where: {id},
				data,
			});

			// SEND TO MAIL
			if (company.data.status === DefaultStatus.INACTIVE && data.status === DefaultStatus.ACTIVE) {
				await this.notificationService.sendNotificationByCompanyId(
					NotificationType.COMPANY_ACTIVATE,
					id,
					{title: result.title},
					true,
					true,
				);
			}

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
			await this.prisma.orders.updateMany({
				where: {companyId: id},
				data: {status: OrderStatus.INACTIVE},
			});
			return appGenerateResponse({id});
		}
	}

	async restore(id: number): Promise<IServiceResponse<any>> {
		await this.update(id, {status: DefaultStatus.ACTIVE}, true);
		return appGenerateResponse({id});
	}
}
