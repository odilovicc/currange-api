import {forwardRef, HttpException, HttpStatus, Inject, Injectable} from "@nestjs/common";
import {
	appCheckDbError,
	appGenerateCrudListResponse,
	appGenerateResponse,
	appGenerationPaginate,
	CustomRequest,
	DefaultStatus,
	generateConfirmationCode,
	generateDefaultQueryFilters,
	generateRandomString,
	getField,
	IAnyObject,
	ICrudListResponse,
	isDev,
	IServiceResponse,
	maskEmail,
} from "@/types/global";
import {Prisma} from "@prisma/client";
import {
	OrderPayedBy,
	OrdersCreateDto,
	OrdersListQueryDto,
	OrderStatus,
	OrdersUpdateDto,
	OrderType,
	WebOrdersQueryDto,
} from "@/types/orders";
import {PrismaService} from "@/modules/prisma/prisma.service";
import {REQUEST} from "@nestjs/core";
import {UsersService} from "@/modules/users/users.service";
import {DealsStatus} from "@/types/deals";
import BigNumber from "bignumber.js";
import {CompanyBalanceService} from "@/modules/companies/company-balance.service";
import {CommissionService} from "@/modules/commission/commission.service";
import {MailService} from "@/modules/helpers/mail.service";
import {WebNewOrderConfirmDto} from "@/types/orders/dto/web-new-order-confirm.dto";
import {BanksService} from "@/modules/banks/banks.service";
import {CurrencyService} from "@/modules/currency/currency.service";
import {NotificationsService} from "@/modules/helpers/notifications.service";
import {NotificationType} from "@/types/notifications";
import {RabbitMQService} from "@/modules/rabbit-mq/rabbit-mq.service";
import {ReviewsService} from "@/modules/reviews/reviews.service";
import {DealsService} from "@/modules/deals/deals.service";
import {CompanyAccountsService} from "@/modules/companies/company-accounts.service";

@Injectable()
export class OrdersService {
	private model: Prisma.OrdersDelegate<any>;
	private modelPayMethods: Prisma.OrdersPayMethodsDelegate<any>;

	constructor(
		private readonly prisma: PrismaService,
		private readonly rmqService: RabbitMQService,
		private readonly mailService: MailService,
		private readonly notificationService: NotificationsService,
		@Inject(forwardRef(() => UsersService))
		private readonly userService: UsersService,
		@Inject(forwardRef(() => CompanyBalanceService))
		private readonly companyBalanceService: CompanyBalanceService,
		@Inject(forwardRef(() => CompanyAccountsService))
		private readonly companyAccountsService: CompanyAccountsService,
		@Inject(forwardRef(() => CommissionService))
		private readonly commissionService: CommissionService,
		@Inject(forwardRef(() => CurrencyService))
		private readonly currencyService: CurrencyService,
		@Inject(forwardRef(() => ReviewsService))
		private readonly reviewsService: ReviewsService,
		@Inject(forwardRef(() => DealsService))
		private readonly dealsService: DealsService,
		private readonly banksService: BanksService,
		@Inject(REQUEST) private request: CustomRequest,
	) {
		this.model = this.prisma.orders;
		this.modelPayMethods = this.prisma.ordersPayMethods;
	}

	async webGetOrdersByFilter(query: WebOrdersQueryDto, isCompany: boolean = false) {
		const filter: Prisma.OrdersWhereInput = this.generateFilterByQuery(query);
		const orderBy: Prisma.OrdersOrderByWithRelationInput[] = [{id: Prisma.SortOrder.desc}];
		delete filter.type;
		filter.AND = [];

		if (isCompany) {
			const user = await this.userService.getClientById(this.request.user.id);
			filter.companyId = user.companyId;
			if (!query.status) {
				filter.status = OrderStatus.CONFIRMED;
			}
		} else {
			if (!!this.request.user) {
				/*const user = await this.userService.getClientById(this.request.user.id);
				const countryIds = await this.companyAccountsService.getCountryIdsCompanyAccounts(
					user.companyId,
				);*/
				// console.log("countryIds", countryIds);
				/*if (countryIds.length > 0) {
					countryIds.push(0);
					filter.AND.push({
						OR: [{countryId: null}, {countryId: {in: countryIds}}],
					});
				} else {
					filter.countryId = null;
				}*/
			}
		}

		if (!!query.countryId) {
			filter.payMethods = {
				some: {
					countryId: query.countryId,
				},
			};
		}

		if (!!query.companyId) {
			filter.companyId = query.companyId;
		}

		if (!!query.bankId) {
			filter.payMethods = !!filter.payMethods
				? {
						some: {
							...filter.payMethods.some,
							bankId: query.bankId,
						},
				  }
				: {
						some: {
							bankId: query.bankId,
						},
				  };
		}

		if (!!query.limitAmount) {
			filter.amountMin = {
				lte: query.limitAmount, // amountMin <= amount
			};
			filter.amountMax = {
				gte: query.limitAmount, // amountMax >= amount
			};
		}

		if (!!query.expireMinute) {
			filter.expireMinute = {
				in: query.expireMinute, // amountMin <= amount
			};
		}

		if (!!query.sortBy) {
			orderBy.unshift({
				rate: query.sortBy === "priceAsc" ? Prisma.SortOrder.asc : Prisma.SortOrder.desc,
			});
		}

		if (!!query.type) {
			if (query.type === OrderType.SALE) {
				filter.currencyFromId = !!query.currencyToId ? query.currencyToId : undefined;
				filter.currencyToId = !!query.currencyFromId ? query.currencyFromId : undefined;
			} else {
				filter.currencyToId = !!query.currencyToId ? query.currencyToId : undefined;
				filter.currencyFromId = !!query.currencyFromId ? query.currencyFromId : undefined;
			}
		}

		// console.log(query);
		// console.log(filter);
		// console.log(orderBy);

		const totalCount = await this.model.count({
			where: filter,
		});

		const result = await this.model.findMany({
			select: {
				id: true,
				type: true,
				status: true,
				rate: true,
				amountFrom: true,
				amountTo: true,
				amountMin: true,
				amountMax: true,
				commissionAmount: true,
				companyId: true,
				createdAt: true,
				user: {
					select: {
						id: true,
						username: true,
					},
				},
				company: {
					select: {
						id: true,
						_count: {
							select: {
								orders: {
									where: {
										status: OrderStatus.CONFIRMED,
									},
								},
							},
						},
					},
				},
				currencyTo: {
					select: {
						id: true,
						code: true,
					},
				},
				currencyFrom: {
					select: {
						id: true,
						code: true,
					},
				},
				deals: {
					select: {
						payedBy: true,
						amountTo: true,
						amountFrom: true,
						commissionToAmount: true,
						commissionFromAmount: true,
					},
					where: {
						status: {in: [DealsStatus.ACTIVE, DealsStatus.CONFIRMED]},
					},
				},
				payMethods: {
					select: {
						bank: {
							select: {
								title: true,
							},
						},
					},
				},
				countryId: true,
				expireMinute: true,
			},
			where: filter,
			orderBy,
			skip: query.all ? undefined : (query.page - 1) * query.limit,
			take: query.all ? undefined : query.limit,
		});

		const companyIds =
			result.length > 0 ? [...new Set(result.map((order) => order.companyId))] : [];
		const reviews =
			companyIds.length > 0
				? await this.reviewsService.getReviewsStatisticByCompanyIds(companyIds)
				: [];
		const dealsStatic =
			companyIds.length > 0
				? await this.dealsService.getDealsStatisticByCompanyIds(companyIds)
				: [];

		return appGenerateResponse(
			appGenerateCrudListResponse(
				result.map((x) => {
					const review = reviews.find((r) => r.companyId === x.companyId);
					const dealsState = dealsStatic.find((r) => r.company_id === x.companyId);
					const dealAmountFrom = x.deals.reduce((sum, item) => {
						return new BigNumber(sum).plus(Number(item.amountFrom)).toNumber();
					}, 0);
					const dealAmountTo = x.deals.reduce((sum, item) => {
						return new BigNumber(sum).plus(Number(item.amountTo)).toNumber();
					}, 0);

					const failedDeals = !!dealsState ? Number(dealsState.failed_deals) : 0;
					const successfulDeals = !!dealsState ? Number(dealsState.successful_deals) : 0;
					const totalDeals = successfulDeals + failedDeals;
					// const rate =
					// 	x.type === OrderType.SALE
					// 		? new BigNumber(1).dividedBy(Number(x.rate)).toNumber()
					// 		: x.rate;

					const rate =
						query.type === OrderType.SALE && query.currencyToId === x.currencyFrom.id
							? new BigNumber(1).dividedBy(Number(x.rate)).toNumber()
							: x.rate;
					const availableAmount =
						x.type === OrderType.BUY
							? Number(x.amountTo) - dealAmountFrom
							: Number(x.amountFrom) - dealAmountTo;
					const availableAmount2 =
						x.type === OrderType.BUY
							? Number(x.amountFrom) - dealAmountTo
							: Number(x.amountTo) - dealAmountFrom;

					// console.log("COUNTR: ", x.id, x.countryId);
					// this.checkOrderAvailableAmountById(x.id);
					// console.log(dealAmountFrom);
					// console.log(dealAmountTo);
					// console.log('-----------');
					return {
						id: x.id,
						type: x.type,
						currentType: query.type,
						status: x.status,
						createdAt: x.createdAt,
						expireMinute: x.expireMinute,
						maker: getField(x.user, "username", "N.O"),
						makerId: getField(x.user, "id", null),
						makerCompanyId: getField(x.company, "id", null),
						ordersCount: getField(x.company._count, "orders", 0),
						rate,
						amountFrom: x.amountFrom,
						currencyFromId: x.currencyFrom.id,
						amountTo: x.amountTo,
						currencyToId: x.currencyTo.id,
						availableAmount:
							x.type === OrderType.BUY && query.currencyToId === x.currencyFrom.id
								? new BigNumber(availableAmount).multipliedBy(Number(x.rate)).toNumber()
								: x.type === OrderType.SALE && query.type === OrderType.BUY
								  ? new BigNumber(availableAmount).dividedBy(Number(x.rate)).toNumber()
								  : availableAmount,
						availableAmount2,
						amountMin:
							x.type === OrderType.BUY && query.currencyToId === x.currencyFrom.id
								? new BigNumber(Number(x.amountMin)).dividedBy(Number(x.rate)).toNumber()
								: x.type === OrderType.SALE && query.type === OrderType.BUY
								  ? new BigNumber(Number(x.amountMin)).multipliedBy(Number(x.rate)).toNumber()
								  : x.amountMin,
						amountMax:
							x.type === OrderType.BUY && query.currencyToId === x.currencyFrom.id
								? new BigNumber(Number(x.amountMax)).dividedBy(Number(x.rate)).toNumber()
								: x.type === OrderType.SALE && query.type === OrderType.BUY
								  ? new BigNumber(Number(x.amountMax)).multipliedBy(Number(x.rate)).toNumber()
								  : x.amountMax,
						mainCurrency:
							query.type === OrderType.SALE && query.currencyToId === x.currencyFrom.id
								? x.currencyFrom.code
								: x.currencyTo.code,
						secondaryCurrency:
							query.type === OrderType.SALE && query.currencyToId === x.currencyFrom.id
								? x.currencyTo.code
								: x.currencyFrom.code,
						payments: !!x.payMethods ? x.payMethods.map((b) => b.bank.title) : [],
						feedbackPositive: !!review ? review.positive : 0,
						feedbackNegative: !!review ? review.negative : 0,
						successfulDeals,
						failedDeals,
						successRate:
							totalDeals > 0 ? ((successfulDeals / totalDeals) * 100).toFixed(2) : "0.00",
					};
				}),
				appGenerationPaginate(totalCount, query.page, query.limit),
			),
		);
	}

	async webGetOrderById(id: number) {
		const result = await this.model.findUnique({
			select: {
				id: true,
				type: true,
				payedBy: true,
				amountTo: true,
				amountFrom: true,
				amountMin: true,
				amountMax: true,
				rate: true,
				user: {
					select: {
						id: true,
						username: true,
					},
				},
				userId: true,
				company: {
					select: {
						id: true,
						isPrivate: true,
						_count: {
							select: {
								orders: true,
							},
						},
					},
				},
				companyId: true,
				currencyFrom: {
					select: {
						id: true,
						code: true,
						isMain: true,
					},
				},
				currencyFromId: true,
				currencyTo: {
					select: {
						id: true,
						code: true,
						isMain: true,
					},
				},
				currencyToId: true,
				dealTermsText: true,
				expireMinute: true,
				deals: {
					select: {
						payedBy: true,
						amountTo: true,
						amountFrom: true,
						commissionToAmount: true,
						commissionFromAmount: true,
					},
					where: {
						status: {in: [DealsStatus.ACTIVE, DealsStatus.CONFIRMED]},
					},
				},
				payMethods: {
					select: {
						bank: {
							select: {
								title: true,
							},
						},
					},
				},
			},
			where: {id, status: OrderStatus.CONFIRMED},
		});

		if (!result) {
			throw new HttpException(
				appGenerateResponse(null, ["Content does not found!"], HttpStatus.NOT_FOUND),
				HttpStatus.NOT_FOUND,
			);
		}

		/*await this.rmqService.sendMessage(RABBITMQ_SERVICE_MAIL, RMQ_EMITS.SEND_MAIL, {
			type: NotificationType.CREATE_DEAL_FOR_SELLER,
			user: {mail: "dev@dilikpulatov.com"},
			params: {id: 1},
		});*/

		const dealAmountFrom = result.deals.reduce((sum, item) => {
			return new BigNumber(sum).plus(Number(item.amountFrom)).toNumber();
		}, 0);
		const dealAmountTo = result.deals.reduce((sum, item) => {
			return new BigNumber(sum).plus(Number(item.amountTo)).toNumber();
		}, 0);

		const commissionSeller = await this.commissionService.getCurrentCommissionByCompanyId(
			result.companyId,
		);

		return appGenerateResponse({
			...result,
			amountTo: Number(result.amountTo),
			amountFrom: Number(result.amountFrom),
			amountMin: Number(result.amountMin),
			amountMax: Number(result.amountMax),
			dealAmountFrom: dealAmountFrom,
			dealAmountTo: dealAmountTo,
			rate: Number(result.rate),
			commission: commissionSeller.data,
		});
	}

	async webDeleteOrderById(id: number) {
		await this.update(id, {status: OrderStatus.DELETED});
		return appGenerateResponse();
	}

	async webInactiveOrderById(id: number) {
		await this.model.update({
			data: {status: OrderStatus.INACTIVE},
			where: {id, status: OrderStatus.CONFIRMED},
		});
		return appGenerateResponse();
	}

	async webActiveOrderById(id: number) {
		await this.model.update({
			data: {status: OrderStatus.CONFIRMED},
			where: {id, status: OrderStatus.INACTIVE},
		});
		return appGenerateResponse();
	}

	async webCreateNewOrder(data: OrdersCreateDto) {
		const user = await this.userService.getClientById(this.request.user.id);
		const confirmCode: string = isDev() ? "111111" : generateConfirmationCode(6);
		const email: string = maskEmail(user.email);
		const commissionSeller = await this.commissionService.getCurrentCommissionByCompanyId(
			user.companyId,
		);
		data.status = OrderStatus.CREATED;
		data.confirmCode = confirmCode;
		data.confirmHash = generateRandomString(64);
		data.userId = user.id;
		data.companyId = user.companyId;
		if (data.type === OrderType.BUY) {
			data.amountTo = data.amountFrom;
			data.amountFrom = new BigNumber(data.amountFrom).multipliedBy(data.rate).toNumber();
		} else {
			data.amountTo = new BigNumber(data.amountFrom).dividedBy(data.rate).toNumber();
		}
		const balance = await this.companyBalanceService.getAvailableBalance(user.companyId);
		const curBalance = balance.find((x) => x.currency_id === data.currencyFromId);
		const isMainCurrency = await this.currencyService.checkIsMainCurrency(data.currencyFromId);
		const isMainCurrency2 = await this.currencyService.checkIsMainCurrency(data.currencyToId);
		const commissionMaker = new BigNumber(data.amountFrom)
			.dividedBy(new BigNumber(100).minus(commissionSeller.data.commissionFrom).toNumber())
			.multipliedBy(100)
			.minus(data.amountFrom)
			.toNumber();
		const balanceCheck: boolean = !!curBalance
			? new BigNumber(data.amountFrom).plus(commissionMaker).lte(curBalance.available_balance)
			: false;

		if (!isMainCurrency && !isMainCurrency2) {
			throw new HttpException(
				appGenerateResponse(null, ["Операция невозможно"], HttpStatus.BAD_REQUEST),
				HttpStatus.BAD_REQUEST,
			);
		}

		if (isMainCurrency && isMainCurrency2) {
			if (!balanceCheck) {
				const checkAcoount = await this.companyAccountsService.checkCompanyAccountByCurrency(
					data.currencyFromId,
					user.companyId,
				);
				if (!checkAcoount) {
					throw new HttpException(
						appGenerateResponse(
							null,
							[`Счет в выбранной валюте не найден. Добавьте его для продолжения.`],
							HttpStatus.BAD_REQUEST,
						),
						HttpStatus.BAD_REQUEST,
					);
				}
			}
			data.payedBy = !!curBalance ? OrderPayedBy.SELLER : OrderPayedBy.BUYER;
		} else {
			data.payedBy = !!isMainCurrency ? OrderPayedBy.SELLER : OrderPayedBy.BUYER;
		}

		/*console.log(data);
		console.log(data.amountFrom);
		console.log(commissionMaker);
		console.log("curBalance: ", curBalance);
		console.log("isMainCurrency: ", isMainCurrency);
		console.log("isMainCurrency2: ", isMainCurrency2);
		console.log("payedBy: ", data.payedBy);*/
		// throw new HttpException(
		// 	appGenerateResponse(null, ["test"], HttpStatus.BAD_REQUEST),
		// 	HttpStatus.BAD_REQUEST,
		// );

		// IS BUY
		if (data.payedBy === OrderPayedBy.SELLER && !balanceCheck) {
			throw new HttpException(
				appGenerateResponse(
					null,
					[
						`На вашем балансе недостаточно средств. Пожалуйста, пополните баланс в разделе 'Активы', чтобы продолжить выполнение операций.`,
					],
					HttpStatus.BAD_REQUEST,
				),
				HttpStatus.BAD_REQUEST,
			);
		}

		const result = await this.create(data);

		if (result.statusCode === HttpStatus.CREATED) {
			await this.mailService.sendConfirmCodeForDeal(user.email, confirmCode);
		}

		result.data = {
			email,
			token: data.confirmHash,
		};

		return result;
	}

	async webCreateNewOrderConfirm(data: WebNewOrderConfirmDto) {
		const user = await this.userService.getClientById(this.request.user.id);
		const order = await this.model.findFirst({
			select: {
				id: true,
				payedBy: true,
				currencyFrom: {
					select: {
						isMain: true,
					},
				},
			},
			where: {
				confirmCode: data.confirmCode,
				confirmHash: data.confirmHash,
				userId: user.id,
				companyId: user.companyId,
				status: OrderStatus.CREATED,
			},
		});
		if (!!order) {
			if (order.payedBy === OrderPayedBy.SELLER) {
				await this.companyBalanceService.frozenBalanceFromOrderAfterConfirm(
					order.id,
					user.companyId,
					user.id,
				);
			}
			await this.update(order.id, {
				status: OrderStatus.CONFIRMED,
			});
			await this.notificationService.sendNotification(NotificationType.CREATE_ORDER, user);
			return appGenerateResponse({id: order.id});
		} else {
			throw new HttpException(
				appGenerateResponse(null, ["Incorrect confirm code!"], HttpStatus.BAD_REQUEST),
				HttpStatus.BAD_REQUEST,
			);
		}
	}

	async checkOrderAvailableAmountById(id: number) {
		const result = await this.model.findUnique({
			select: {
				status: true,
				amountFrom: true,
				amountMin: true,
				deals: {
					select: {
						payedBy: true,
						amountFrom: true,
						commissionFromAmount: true,
						commissionToAmount: true,
					},
					where: {status: DealsStatus.CONFIRMED},
				},
			},
			where: {id, status: OrderStatus.CONFIRMED},
		});

		if (!!result.deals) {
			const dealAmount = result.deals.reduce((sum, item) => {
				// console.log(item);
				// if (OrderPayedBy.SELLER) {
				// 	return (
				// 		sum +
				// 		Number(item.amountFrom) +
				// 		Number(item.commissionFromAmount) +
				// 		Number(item.commissionToAmount)
				// 	);
				// }
				return sum + Number(item.amountFrom);
			}, 0);
			const availableAmount = new BigNumber(Number(result.amountFrom)).minus(dealAmount).toNumber();

			if (
				new BigNumber(Number(result.amountFrom)).eq(dealAmount) ||
				new BigNumber(Number(result.amountMin)).isGreaterThan(availableAmount)
			) {
				await this.model.update({
					data: {status: OrderStatus.CLOSED},
					where: {id},
				});
				await this.companyBalanceService.unfrozenBalanceByOrderId(id);
			}
		}
	}

	async getActiveOrdersSum(companyId: number) {
		const sql = Prisma.sql`
        SELECT o.id,
               o.type,
               o.currency_from_id,
               cf.code                          AS currency_from,
               o.currency_to_id,
               ct.code                          AS currency_to,
               SUM(o.amount_real)               as amount,
               SUM(o.commission_amount)         as commission_amount,
               COALESCE(SUM(d1.amount_real), 0) AS frozen_amount,
               COALESCE(SUM(d2.amount_real), 0) AS frozen_amount_confirmed
        FROM orders AS o
                 RIGHT JOIN currencies AS cf ON o.currency_from_id = cf.id
                 RIGHT JOIN currencies AS ct ON o.currency_to_id = ct.id
                 LEFT JOIN deals AS d1 ON d1.order_id = o.id AND d1.status = ${DealsStatus.ACTIVE}
                 LEFT JOIN deals AS d2 ON d2.order_id = o.id AND d2.status = ${DealsStatus.CONFIRMED}
        WHERE o.company_id = ${companyId}
          AND o.status = ${DefaultStatus.ACTIVE}
        GROUP BY o.id,
                 o.type,
                 o.currency_from_id,
                 cf.code,
                 o.currency_to_id,
                 ct.code
		`;
		const result: IAnyObject[] = await this.prisma.$queryRaw(sql);

		// console.log(result);

		return result.map((x) => {
			x.amount = Number(x.amount);
			x["frozen_amount"] = !!x.frozen_amount ? Number(x.frozen_amount) : 0;
			x["available_amount"] = new BigNumber(x.amount)
				.plus(x.commission_amount)
				.minus(x.frozen_amount_confirmed)
				.toNumber();
			return x;
		});
	}

	async getListByPagination(
		query: OrdersListQueryDto,
		deleted = false,
	): Promise<IServiceResponse<ICrudListResponse<IAnyObject>>> {
		const filter: Prisma.OrdersWhereInput = this.generateFilterByQuery(query, deleted);
		const totalCount = await this.model.count({
			where: filter,
		});

		const result = await this.model.findMany({
			include: {
				company: {
					select: {
						id: true,
						title: true,
					},
				},
				currencyTo: {
					select: {
						id: true,
						code: true,
						isMain: true,
					},
				},
				currencyFrom: {
					select: {
						id: true,
						code: true,
						isMain: true,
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

	generateFilterByQuery(query: OrdersListQueryDto, deleted = false): Prisma.OrdersWhereInput {
		let where: Prisma.OrdersWhereInput = {};
		where = generateDefaultQueryFilters<any, Prisma.OrdersWhereInput>(
			query,
			where,
			["status", "type", "companyId", "userId", "currencyFromId", "currencyToId"],
			[],
			{
				status: deleted ? OrderStatus.DELETED : {notIn: [OrderStatus.DELETED]},
			},
		);
		return where;
	}

	async create(data: OrdersCreateDto): Promise<IServiceResponse> {
		try {
			const commission = await this.commissionService.getCurrentCommissionByCompanyId(
				data.companyId,
			);
			const commissionPercent = new BigNumber(100).minus(commission.data.commissionFrom).toNumber();

			data.commissionId = commission.data.id;
			data.commissionAmount = new BigNumber(data.amountFrom)
				.dividedBy(commissionPercent)
				.multipliedBy(100)
				.minus(data.amountFrom)
				.toNumber();
			const frozenAmount = data.amountFrom + data.commissionAmount;
			// data.amountFrom = new BigNumber(data.amountFrom).minus(data.commissionAmount).toNumber();

			/*console.log(data, frozenAmount);
			console.log("data ", data);
			console.log(frozenAmount, data.currencyFromId,data.payedBy === OrderPayedBy.SELLER);
			throw new HttpException(
				appGenerateResponse(null, ["test"], HttpStatus.BAD_REQUEST),
				HttpStatus.BAD_REQUEST,
			);*/

			const result = await this.model.create({
				data: {
					...data,
					payMethods: undefined,
				},
			});

			if (!!data.payMethods) {
				await this.updatePayMethods(result.id, data.payMethods);
			}

			// ADD FROZEN BALANCE
			if (data.status === OrderStatus.CREATED && data.payedBy === OrderPayedBy.SELLER) {
				await this.companyBalanceService.frozenBalanceFromOrder(
					result.id,
					data.companyId,
					data.userId,
					frozenAmount,
					data.currencyFromId,
					false,
				);
			}

			return appGenerateResponse({id: result.id}, [], HttpStatus.CREATED);
		} catch (e) {
			appCheckDbError(e, data);
			throw e;
		}
	}

	async getById(id: number, deleted = false): Promise<IServiceResponse<IAnyObject>> {
		const result = await this.model.findUnique({
			include: {
				company: {select: {title: true}},
				user: {select: {username: true, firstName: true, lastName: true}},
				currencyFrom: {
					select: {isMain: true, code: true},
				},
				currencyTo: {
					select: {isMain: true, code: true},
				},
				deals: {
					select: {
						payedBy: true,
						amountTo: true,
						amountFrom: true,
						commissionToAmount: true,
						commissionFromAmount: true,
					},
					where: {
						status: {in: [DealsStatus.ACTIVE, DealsStatus.CONFIRMED]},
					},
				},
			},
			where: {id, status: deleted ? OrderStatus.DELETED : {notIn: [OrderStatus.DELETED]}},
		});

		if (!result) {
			throw new HttpException(
				appGenerateResponse(null, ["Content does not found!"], HttpStatus.NOT_FOUND),
				HttpStatus.NOT_FOUND,
			);
		}
		const dealAmountFrom = result.deals.reduce((sum, item) => {
			const commissionAmount =
				item.payedBy === OrderPayedBy.SELLER
					? Number(item.commissionFromAmount) + Number(item.commissionToAmount)
					: 0;
			return new BigNumber(sum)
				.plus(Number(item.amountFrom))
				.plus(Number(commissionAmount))
				.toNumber();
		}, 0);
		const dealAmountTo = result.deals.reduce((sum, item) => {
			const commissionAmount =
				item.payedBy === OrderPayedBy.SELLER
					? new BigNumber(Number(item.commissionToAmount))
							.plus(Number(item.commissionFromAmount))
							.dividedBy(Number(result.rate))
							.toNumber()
					: 0;
			return new BigNumber(sum).plus(Number(item.amountTo)).plus(commissionAmount).toNumber();
		}, 0);

		return appGenerateResponse({
			...result,
			availableAmount: Number(result.amountFrom) - dealAmountFrom,
			availableAmount2: Number(result.amountTo) - dealAmountTo,
		});
	}

	async update(id: number, data: OrdersUpdateDto, deleted = false): Promise<IServiceResponse> {
		await this.getById(id, deleted);
		try {
			const result = await this.model.update({
				where: {id},
				data: {
					...data,
					payMethods: undefined,
				},
			});

			if (!!data.payMethods) {
				await this.updatePayMethods(result.id, data.payMethods);
			}

			await this.companyBalanceService.updateBalanceStatusByOrderId(
				id,
				result.userId,
				result.companyId,
				data.status === OrderStatus.CONFIRMED,
			);

			return appGenerateResponse({id: result.id});
		} catch (e) {
			appCheckDbError(e, data);
			throw e;
		}
	}

	async updatePayMethods(ordersId: number, bankIds: number[]) {
		await this.modelPayMethods.deleteMany({where: {ordersId}});
		if (bankIds.length > 0) {
			const banks = await this.banksService.getBanksByIds(bankIds);
			await this.modelPayMethods.createMany({
				data: banks.map((x) => ({
					bankId: x.id,
					ordersId,
					countryId: x.countryId,
				})),
			});
		}
	}

	async delete(id: number, confirm = false): Promise<IServiceResponse<IAnyObject>> {
		if (confirm) {
			await this.getById(id);
			const result = await this.model.delete({where: {id}});
			return appGenerateResponse({id: result.id});
		} else {
			await this.update(id, {status: OrderStatus.DELETED});
			return appGenerateResponse({id});
		}
	}

	async restore(id: number): Promise<IServiceResponse<any>> {
		await this.update(id, {status: OrderStatus.IN_MODERATION}, true);
		return appGenerateResponse({id});
	}
}
