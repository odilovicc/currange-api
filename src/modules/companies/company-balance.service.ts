import {forwardRef, HttpException, HttpStatus, Inject, Injectable} from "@nestjs/common";
import {
	appCheckDbError,
	appGenerateCrudListResponse,
	appGenerateResponse,
	appGenerationPaginate,
	CustomRequest,
	generateDefaultQueryFilters,
	IAnyObject,
	ICrudListResponse,
	IServiceResponse,
} from "@/types/global";
import {CompanyBalance, Prisma} from "@prisma/client";
import {
	CompanyBalanceCreateDto,
	CompanyBalanceListQueryDto,
	CompanyBalanceStatus,
	CompanyBalanceType,
	CompanyBalanceUpdateDto,
	WebCompanyBalanceWithdrawDto,
} from "@/types/companies";
import {PrismaService} from "@/modules/prisma/prisma.service";
import {REQUEST} from "@nestjs/core";
import {UsersService} from "@/modules/users/users.service";
import BigNumber from "bignumber.js";
import {CompanyAccountsService} from "@/modules/companies/company-accounts.service";
import {OrderPayedBy} from "@/types/orders";
import {NotificationsService} from "@/modules/helpers/notifications.service";
import {NotificationType} from "@/types/notifications";

@Injectable()
export class CompanyBalanceService {
	private model: Prisma.CompanyBalanceDelegate<any>;

	constructor(
		private readonly prisma: PrismaService,
		private readonly notificationService: NotificationsService,
		@Inject(forwardRef(() => UsersService))
		private readonly userService: UsersService,
		@Inject(forwardRef(() => CompanyAccountsService))
		private readonly companyAccountsService: CompanyAccountsService,
		@Inject(REQUEST) private request: CustomRequest,
	) {
		this.model = this.prisma.companyBalance;
	}

	async webGetBalance() {
		const user = await this.userService.getClientById(this.request.user.id);
		if (!user.companyId) {
			return appGenerateResponse([]);
		}

		const result = await this.getAvailableBalance(user.companyId);
		return appGenerateResponse(result);
	}

	async webSetBalance(data: CompanyBalanceCreateDto) {
		const user = await this.userService.getClientById(this.request.user.id);
		if (!user.companyId) {
			throw new HttpException(
				appGenerateResponse(null, ["Company not found."], HttpStatus.BAD_REQUEST),
				HttpStatus.BAD_REQUEST,
			);
		}
		return this.create({
			userId: user.id,
			companyId: user.companyId,
			currencyId: data.currencyId,
			amount: data.amount,
			status: CompanyBalanceStatus.IN_MODERATION,
			type: CompanyBalanceType.DEPOSIT,
			documentUrl: data.documentUrl,
		});
	}

	async webWithdrawalBalance(data: WebCompanyBalanceWithdrawDto) {
		const user = await this.userService.getClientById(this.request.user.id);
		if (!user.companyId) {
			throw new HttpException(
				appGenerateResponse(null, ["Company not found."], HttpStatus.BAD_REQUEST),
				HttpStatus.BAD_REQUEST,
			);
		}
		const amount = new BigNumber(0).minus(data.amount).toNumber();
		const balance = await this.getAvailableBalanceByCurrency(user.companyId, data.currencyId);
		if (new BigNumber(data.amount).lte(balance.available_balance)) {
			const checkAccount = await this.companyAccountsService.checkCompanyAccountById(
				user.companyId,
				data.accountId,
				data.currencyId,
			);
			if (checkAccount) {
				return this.create({
					userId: user.id,
					companyId: user.companyId,
					accountId: data.accountId,
					currencyId: data.currencyId,
					amount: amount,
					status: CompanyBalanceStatus.IN_MODERATION,
					type: CompanyBalanceType.CREDIT,
					documentUrl: null,
				});
			}
			throw new HttpException(
				appGenerateResponse(null, ["Банковский счёт не найден."], HttpStatus.BAD_REQUEST),
				HttpStatus.BAD_REQUEST,
			);
		} else {
			throw new HttpException(
				appGenerateResponse(null, ["На балансе недостаточно средств."], HttpStatus.BAD_REQUEST),
				HttpStatus.BAD_REQUEST,
			);
		}
	}

	async getAvailableBalance(companyId: number) {
		const totalSumSql = Prisma.sql`
			SELECT 
				c.id AS currency_id,
				c.code AS currency_code,
				SUM(amount) as balance
			FROM company_balance AS cb
			RIGHT JOIN currencies AS c ON cb.currency_id = c.id
			WHERE 
				c.is_main = true AND
				cb.company_id = ${companyId} AND
				cb.status = ${CompanyBalanceStatus.CONFIRMED} AND 
				cb.type IN (${CompanyBalanceType.DEPOSIT}, ${CompanyBalanceType.CREDIT})
			GROUP BY 
				c.id,
				c.code
		`;
		const totalSum: IAnyObject[] = await this.prisma.$queryRaw(totalSumSql);
		const frozenSumSql = Prisma.sql`
			SELECT 
				c.id AS currency_id,
				c.code AS currency_code,
				SUM(amount) as balance
			FROM company_balance AS cb
			RIGHT JOIN currencies AS c ON cb.currency_id = c.id 
			WHERE 
				c.is_main = true AND
				cb.company_id = ${companyId} AND
				(
					(
						cb.status = ${CompanyBalanceStatus.FROZEN} AND 
				    cb.type IN (${CompanyBalanceType.DEPOSIT}, ${CompanyBalanceType.CREDIT})	
					)	OR
					(
						cb.account_id IS NOT NULL AND
						cb.status = ${CompanyBalanceStatus.IN_MODERATION} AND 
				    cb.type = ${CompanyBalanceType.CREDIT}
					)
				)
			GROUP BY 
				c.id,
				c.code
		`;
		const frozenSum: IAnyObject[] = await this.prisma.$queryRaw(frozenSumSql);

		// console.log(totalSum);
		// console.log(frozenSum);

		return totalSum.map((x) => {
			const frozenAmount = frozenSum.find((a) => a.currency_id === x.currency_id);
			const frozen_balance = !!frozenAmount
				? new BigNumber(frozenAmount.balance).abs().toNumber()
				: 0;
			return {
				currency_id: x.currency_id,
				currency_code: x.currency_code,
				balance: Number(x.balance),
				frozen_balance,
				available_balance: new BigNumber(x.balance).minus(frozen_balance).toNumber(),
			};
		});
	}

	async getAvailableBalanceByCurrency(companyId: number, currencyId: number) {
		const totalSumSql = Prisma.sql`
			SELECT 
				c.id AS currency_id,
				c.code AS currency_code,
				SUM(amount) as balance
			FROM company_balance AS cb
			RIGHT JOIN currencies AS c ON cb.currency_id = c.id
			WHERE 
				cb.company_id = ${companyId} AND
				cb.currency_id = ${currencyId} AND
				cb.status = ${CompanyBalanceStatus.CONFIRMED} AND 
				cb.type IN (${CompanyBalanceType.DEPOSIT}, ${CompanyBalanceType.CREDIT})
			GROUP BY 
				c.id,
				c.code
		`;
		const totalSum: IAnyObject[] = await this.prisma.$queryRaw(totalSumSql);
		const frozenSumSql = Prisma.sql`
			SELECT 
				c.id AS currency_id,
				c.code AS currency_code,
				SUM(amount) as balance
			FROM company_balance AS cb
			RIGHT JOIN currencies AS c ON cb.currency_id = c.id
			WHERE 
				cb.company_id = ${companyId} AND
				cb.currency_id = ${currencyId} AND
				cb.status = ${CompanyBalanceStatus.FROZEN} AND 
				cb.type IN (${CompanyBalanceType.DEPOSIT}, ${CompanyBalanceType.CREDIT})
			GROUP BY 
				c.id,
				c.code
		`;
		const frozenSum: IAnyObject[] = await this.prisma.$queryRaw(frozenSumSql);

		return totalSum
			.map((x) => {
				const frozenAmount = frozenSum.find((a) => a.currency_id === x.currency_id);
				const frozen_balance = !!frozenAmount
					? new BigNumber(0).minus(frozenAmount.balance).toNumber()
					: 0;
				return {
					currency_id: x.currency_id,
					currency_code: x.currency_code,
					balance: Number(x.balance),
					frozen_balance,
					available_balance: new BigNumber(x.balance).minus(frozen_balance).toNumber(),
				};
			})
			.find((x) => x.currency_id === currencyId);
	}

	/* BALANCE METHODS */
	async creditAndDepositBuyerBalanceFromDeal(
		dealId: number,
		orderId: number,
		companyId: number,
		depositAmount: number,
		depositCurrencyId: number,
		depositCurrencyIsMain: boolean,
		creditAmount: number,
		creditCurrencyId: number,
		creditCurrencyIsMain: boolean,
		creditCommissionAmount: number,
		creditCommissionCurrencyId: number,
	) {
		// console.log("creditAndDepositBuyerBalanceFromDeal: ");
		// console.log("dealId: ", dealId);
		// console.log("orderId: ", orderId);
		// console.log("companyId: ", companyId);
		// console.log("rate: ", rate);
		// console.log("payedBy: ", payedBy);
		// console.log("depositAmount: ", depositAmount);
		// console.log("depositCurrencyId: ", depositCurrencyId);
		// console.log("depositCurrencyIsMain: ", depositCurrencyIsMain);
		// console.log("creditAmount: ", creditAmount);
		// console.log("creditCurrencyId: ", creditCurrencyId);
		// console.log("creditCurrencyIsMain: ", creditCurrencyIsMain);
		// console.log("creditCommissionAmount: ", creditCommissionAmount);
		// console.log("creditCommissionCurrencyId: ", creditCommissionCurrencyId);
		// return;

		// UNFROZEN BALANCES
		await this.model.updateMany({
			where: {dealId, orderId, companyId},
			data: {status: CompanyBalanceStatus.DELETED},
		});

		if (depositCurrencyIsMain && creditCurrencyIsMain) {
			if (depositCurrencyId === creditCommissionCurrencyId) {
				// DEPOSIT
				await this.create({
					dealId,
					orderId,
					companyId,
					moderatorId: this.request.user.id,
					currencyId: depositCurrencyId,
					amount: depositAmount,
					status: CompanyBalanceStatus.CONFIRMED,
					type: CompanyBalanceType.DEPOSIT,
				});
			} else if (creditCurrencyId === creditCommissionCurrencyId) {
				// CREDIT
				await this.create({
					dealId,
					orderId,
					companyId,
					moderatorId: this.request.user.id,
					currencyId: creditCurrencyId,
					amount: new BigNumber(0).minus(creditAmount).toNumber(),
					status: CompanyBalanceStatus.CONFIRMED,
					type: CompanyBalanceType.CREDIT,
				})
			}
		} else {
			// DEPOSIT
			if (depositCurrencyIsMain) {
				await this.create({
					dealId,
					orderId,
					companyId,
					moderatorId: this.request.user.id,
					currencyId: depositCurrencyId,
					amount: depositAmount,
					status: CompanyBalanceStatus.CONFIRMED,
					type: CompanyBalanceType.DEPOSIT,
				});
			}

			// CREDIT
			if (creditCurrencyIsMain) {
				await this.create({
					dealId,
					orderId,
					companyId,
					moderatorId: this.request.user.id,
					currencyId: creditCurrencyId,
					amount: new BigNumber(0).minus(creditAmount).toNumber(),
					status: CompanyBalanceStatus.CONFIRMED,
					type: CompanyBalanceType.CREDIT,
				});
			}
		}

		// CREDIT COMMISSION
		await this.create({
			isCommission: true,
			dealId,
			orderId,
			companyId,
			moderatorId: this.request.user.id,
			currencyId: creditCommissionCurrencyId,
			amount: new BigNumber(0).minus(creditCommissionAmount).toNumber(),
			status: CompanyBalanceStatus.CONFIRMED,
			type: CompanyBalanceType.CREDIT,
		});
	}

	async creditAndDepositSellerBalanceFromDeal(
		dealId: number,
		orderId: number,
		companyId: number,
		depositAmount: number,
		depositCurrencyId: number,
		depositCurrencyIsMain: boolean,
		creditAmount: number,
		creditCurrencyId: number,
		creditCurrencyIsMain: boolean,
		creditCommissionAmount: number,
		creditCommissionCurrencyId: number,
	) {
		// console.log("creditAndDepositSellerBalanceFromDeal: ");
		// console.log("dealId: ", dealId);
		// console.log("orderId: ", orderId);
		// console.log("companyId: ", companyId);
		// console.log("rate: ", rate);
		// console.log("payedBy: ", payedBy);
		// console.log("depositAmount: ", depositAmount);
		// console.log("depositCurrencyId: ", depositCurrencyId);
		// console.log("depositCurrencyIsMain: ", depositCurrencyIsMain);
		// console.log("creditAmount: ", creditAmount);
		// console.log("creditCurrencyId: ", creditCurrencyId);
		// console.log("creditCurrencyIsMain: ", creditCurrencyIsMain);
		// console.log("creditCommissionAmount: ", creditCommissionAmount);
		// console.log("creditCommissionCurrencyId: ", creditCommissionCurrencyId);
		// return;

		// UNFROZEN BALANCES
		const frozenBalance = await this.model.findFirst({
			select: {id: true, amount: true},
			where: {orderId, companyId, currencyId: creditCurrencyId},
		});

		if (!!frozenBalance) {
			const newAmount = new BigNumber(Number(frozenBalance.amount))
				.plus(creditAmount)
				.plus(creditCommissionAmount)
				.toNumber();
			await this.model.update({
				where: {id: frozenBalance.id},
				data: {amount: newAmount},
			});
		}

		if (depositCurrencyIsMain && creditCurrencyIsMain) {
			if (depositCurrencyId === creditCommissionCurrencyId) {
				// DEPOSIT
				await this.create({
					dealId,
					orderId,
					companyId,
					moderatorId: this.request.user.id,
					currencyId: depositCurrencyId,
					amount: depositAmount,
					status: CompanyBalanceStatus.CONFIRMED,
					type: CompanyBalanceType.DEPOSIT,
				});
			} else if (creditCurrencyId === creditCommissionCurrencyId) {
				// CREDIT
				await this.create({
					dealId,
					orderId,
					companyId,
					moderatorId: this.request.user.id,
					currencyId: creditCurrencyId,
					amount: new BigNumber(0).minus(creditAmount).toNumber(),
					status: CompanyBalanceStatus.CONFIRMED,
					type: CompanyBalanceType.CREDIT,
				});
			}
		} else {
			// DEPOSIT
			if (depositCurrencyIsMain) {
				await this.create({
					dealId,
					orderId,
					companyId,
					moderatorId: this.request.user.id,
					currencyId: depositCurrencyId,
					amount: depositAmount,
					status: CompanyBalanceStatus.CONFIRMED,
					type: CompanyBalanceType.DEPOSIT,
				});
			}

			// CREDIT
			if (creditCurrencyIsMain) {
				await this.create({
					dealId,
					orderId,
					companyId,
					moderatorId: this.request.user.id,
					currencyId: creditCurrencyId,
					amount: new BigNumber(0).minus(creditAmount).toNumber(),
					status: CompanyBalanceStatus.CONFIRMED,
					type: CompanyBalanceType.CREDIT,
				});
			}
		}

		// CREDIT COMMISSION
		await this.create({
			isCommission: true,
			dealId,
			orderId,
			companyId,
			moderatorId: this.request.user.id,
			currencyId: creditCommissionCurrencyId,
			amount: new BigNumber(0).minus(creditCommissionAmount).toNumber(),
			status: CompanyBalanceStatus.CONFIRMED,
			type: CompanyBalanceType.CREDIT,
		});
	}

	async frozenBalanceFromOrder(
		orderId: number,
		companyId: number,
		userId: number,
		amount: number,
		currencyId: number,
		active: boolean = true,
	) {
		const balance = await this.create({
			orderId,
			companyId,
			userId,
			currencyId,
			amount: new BigNumber(0).minus(amount).toNumber(),
			status: active ? CompanyBalanceStatus.FROZEN : CompanyBalanceStatus.DRAFT,
			type: CompanyBalanceType.CREDIT,
		});
		return balance.data;
	}

	async unfrozenBalanceByOrderId(orderId: number){
		await this.model.updateMany({
			data: {status: CompanyBalanceStatus.UNFROZEN},
			where: {orderId, dealId: null, status: CompanyBalanceStatus.FROZEN},
		});
	}

	async frozenBalanceFromOrderAfterConfirm(orderId: number, companyId: number, userId: number) {
		const draftBalance = await this.model.findFirst({
			select: {id: true},
			where: {
				userId,
				orderId,
				companyId,
				status: CompanyBalanceStatus.DRAFT,
			},
			orderBy: {id: Prisma.SortOrder.desc},
		});
		if (!!draftBalance) {
			const balance = await this.update(draftBalance.id, {
				status: CompanyBalanceStatus.FROZEN,
			});
			return balance.data;
		} else {
			throw new HttpException(
				appGenerateResponse(null, ["Frozen balance not found!"], HttpStatus.NOT_FOUND),
				HttpStatus.NOT_FOUND,
			);
		}
	}

	async updateBalanceStatusByOrderId(
		orderId: number,
		userId: number,
		companyId: number,
		active: boolean,
	) {
		return this.model.updateMany({
			where: {orderId, userId, companyId},
			data: {status: active ? CompanyBalanceStatus.FROZEN : CompanyBalanceStatus.UNFROZEN},
		});
	}

	async frozenBalanceFromDeal(
		dealId: number,
		orderId: number,
		companyId: number,
		amount: number,
		currencyId: number,
		isCommission: boolean = false,
	) {
		await this.create({
			orderId,
			dealId,
			companyId,
			currencyId,
			isCommission,
			amount: new BigNumber(0).minus(amount).toNumber(),
			status: CompanyBalanceStatus.FROZEN,
			type: CompanyBalanceType.CREDIT,
		});
		return true;
	}

	async clearBalanceFromDealId(dealId: number) {
		return await this.model.updateMany({
			where: {dealId},
			data: {status: CompanyBalanceStatus.DELETED},
		});
	}

	async getListByPagination(
		query: CompanyBalanceListQueryDto,
		deleted = false,
	): Promise<IServiceResponse<ICrudListResponse<IAnyObject>>> {
		const filter: Prisma.CompanyBalanceWhereInput = this.generateFilterByQuery(query, deleted);
		const totalCount = await this.model.count({
			where: filter,
		});

		const result = await this.model.findMany({
			include: {
				company: {select: {title: true}},
				currency: {select: {code: true}},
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
		query: CompanyBalanceListQueryDto,
		deleted = false,
	): Prisma.CompanyBalanceWhereInput {
		let where: Prisma.CompanyBalanceWhereInput = {};
		where = generateDefaultQueryFilters<any, Prisma.CompanyBalanceWhereInput>(
			query,
			where,
			["status", "type", "companyId", "currencyId"],
			[],
			{
				status: deleted ? CompanyBalanceStatus.DELETED : {notIn: [CompanyBalanceStatus.DELETED]},
			},
		);
		return where;
	}

	async create(data: CompanyBalanceCreateDto): Promise<IServiceResponse> {
		try {
			const result = await this.model.create({data});

			return appGenerateResponse({id: result.id});
		} catch (e) {
			appCheckDbError(e, data);
			throw e;
		}
	}

	async getById(id: number, deleted = false): Promise<IServiceResponse<CompanyBalance>> {
		const result = await this.model.findUnique({
			include: {
				company: {
					select: {
						id: true,
						title: true,
					},
				},
				currency: {
					select: {
						code: true,
					},
				},
			},
			where: {
				id,
				status: deleted ? CompanyBalanceStatus.DELETED : {notIn: [CompanyBalanceStatus.DELETED]},
			},
		});

		if (!result) {
			throw new HttpException(
				appGenerateResponse(null, ["Content does not found!"], HttpStatus.NOT_FOUND),
				HttpStatus.NOT_FOUND,
			);
		}

		return appGenerateResponse<CompanyBalance>(result);
	}

	async update(
		id: number,
		data: CompanyBalanceUpdateDto,
		deleted = false,
	): Promise<IServiceResponse> {
		const balance = await this.getById(id, deleted);
		try {
			if (
				!balance.data.moderatorId &&
				balance.data.status !== CompanyBalanceStatus.CONFIRMED &&
				data.status !== CompanyBalanceStatus.CONFIRMED &&
				!!this.request.user.id
			) {
				data.moderatorId = this.request.user.id;
			}

			const result = await this.model.update({
				where: {id},
				data,
			});

			if (
				balance.data.status === CompanyBalanceStatus.IN_MODERATION &&
				(data.status === CompanyBalanceStatus.CONFIRMED ||
					data.status === CompanyBalanceStatus.CANCELED)
			) {
				await this.notificationService.sendNotificationByCompanyId(
					data.status === CompanyBalanceStatus.CONFIRMED
						? NotificationType.COMPANY_ACTIVE_CONFIRM
						: NotificationType.COMPANY_ACTIVE_CANCEL,
					result.companyId,
					{
						amount: result.amount,
						currency: balance.data.currency.code,
					},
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

	async delete(id: number, confirm = false): Promise<IServiceResponse> {
		if (confirm) {
			await this.getById(id);
			const result = await this.model.delete({where: {id}});
			return appGenerateResponse({id: result.id});
		} else {
			await this.update(id, {status: CompanyBalanceStatus.DELETED});
			return appGenerateResponse({id});
		}
	}

	async restore(id: number): Promise<IServiceResponse<any>> {
		await this.update(id, {status: CompanyBalanceStatus.IN_MODERATION}, true);
		return appGenerateResponse({id});
	}
}
