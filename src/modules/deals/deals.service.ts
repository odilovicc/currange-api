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
	getFieldByKey,
	getSecondByDate,
	IAnyObject,
	ICrudListResponse,
	isDev,
	IServiceResponse,
	maskEmail,
	RMQ_EMITS,
} from "@/types/global";
import {Prisma} from "@prisma/client";
import {
	DealAppealStatus,
	DealLogsType,
	DealsAppealItemDto,
	DealsChatItemDto,
	DealsConfirmStatus,
	DealsCreateDto,
	DealsListQueryDto,
	DealsPrivateStatus,
	DealsRequestPrivateDto,
	DealsStatus,
	DealsUpdateDto,
} from "@/types/deals";
import {PrismaService} from "@/modules/prisma/prisma.service";
import {REQUEST} from "@nestjs/core";
import {UsersService} from "@/modules/users/users.service";
import {OrdersService} from "@/modules/orders/orders.service";
import BigNumber from "bignumber.js";
import {CommissionService} from "@/modules/commission/commission.service";
import {CompanyBalanceService} from "@/modules/companies/company-balance.service";
import {MailService} from "@/modules/helpers/mail.service";
import {OrderPayedBy, OrderStatus, OrderType} from "@/types/orders";
import {CompanyAccountsService} from "@/modules/companies/company-accounts.service";
import {NotificationsService} from "@/modules/helpers/notifications.service";
import {NotificationType} from "@/types/notifications";
import {RABBITMQ_SERVICE_LOG, RABBITMQ_SERVICE_MAIL} from "@/config/configuration";
import {RabbitMQService} from "@/modules/rabbit-mq/rabbit-mq.service";
import {CompaniesService} from "@/modules/companies/companies.service";
import {CompanyRateType} from "@/types/companies";

@Injectable()
export class DealsService {
	private model: Prisma.DealsDelegate<any>;
	private modelChat: Prisma.DealsChatDelegate<any>;
	private modelLogs: Prisma.DealsLogsDelegate<any>;
	private modelAppeals: Prisma.DealsAppealsDelegate<any>;

	constructor(
		private readonly prisma: PrismaService,
		private readonly rmqService: RabbitMQService,
		private readonly mailService: MailService,
		private readonly notificationService: NotificationsService,
		@Inject(forwardRef(() => UsersService))
		private readonly userService: UsersService,
		@Inject(forwardRef(() => OrdersService))
		private readonly orderService: OrdersService,
		private readonly commissionService: CommissionService,
		@Inject(forwardRef(() => CompanyBalanceService))
		private readonly companyBalanceService: CompanyBalanceService,
		@Inject(forwardRef(() => CompaniesService))
		private readonly companyService: CompaniesService,
		@Inject(forwardRef(() => CompanyAccountsService))
		private readonly companyAccountService: CompanyAccountsService,
		@Inject(REQUEST) private request: CustomRequest,
	) {
		this.model = this.prisma.deals;
		this.modelChat = this.prisma.dealsChat;
		this.modelLogs = this.prisma.dealsLogs;
		this.modelAppeals = this.prisma.dealsAppeals;
	}

	async addDealLog(data: IAnyObject) {
		return await this.modelLogs.create({data});
	}

	async getDealsStatisticByCompanyIds(companyIds: number[]) {
		return this.prisma.$queryRaw<
			{company_id: number; successful_deals: number; failed_deals: number}[]
		>(
			Prisma.sql`
          SELECT c.company_id,
                 SUM(CASE
                         WHEN d.status = ${DealsStatus.CONFIRMED} THEN 1
                         ELSE 0
                     END) AS successful_deals,
                 SUM(CASE
                         WHEN d.status IN (${DealsStatus.CANCELED_BY_SELLER}, ${
														DealsStatus.CANCELED_BY_BUYER
													}, ${DealsStatus.CANCELED_BY_MODERATION}) THEN 1
                         ELSE 0
                     END) AS failed_deals
          FROM (SELECT d.id, d.company_id
                FROM deals d
                WHERE d.company_id IN (${Prisma.join(companyIds)})
                  AND d.status IN (${DealsStatus.CONFIRMED}, ${DealsStatus.CANCELED_BY_SELLER}, ${
										DealsStatus.CANCELED_BY_BUYER
									}, ${DealsStatus.CANCELED_BY_MODERATION})
                UNION ALL
                SELECT d.id, o.company_id
                FROM orders o
                         RIGHT JOIN deals d ON d.order_id = o.id
                WHERE o.company_id IN (${Prisma.join(companyIds)})
                  AND o.status = ${OrderStatus.CONFIRMED}
                  AND d.status IN (${DealsStatus.CONFIRMED}, ${DealsStatus.CANCELED_BY_SELLER}, ${
										DealsStatus.CANCELED_BY_BUYER
									}, ${DealsStatus.CANCELED_BY_MODERATION})) c
                   LEFT JOIN deals d ON d.id = c.id
          GROUP BY c.company_id
			`,
		);
	}

	async webGetDealsByFilter(query: DealsListQueryDto) {
		const filter: Prisma.DealsWhereInput = {
			status: {notIn: [DealsStatus.DELETED]},
		};
		const user = await this.userService.getClientById(this.request.user.id);
		if (query.isSale) {
			filter.order = {
				companyId: user.companyId,
			};
		} else {
			filter.companyId = user.companyId;
		}

		if (!!query.confirmStatus) {
			switch (query.confirmStatus) {
				case DealsConfirmStatus.IN_MODERATION:
					filter.confirmBuyer = true;
					filter.confirmSeller = true;
					filter.status = DealsStatus.ACTIVE;
					break;
				case DealsConfirmStatus.OPENED:
					filter.AND = {
						OR: [{confirmBuyer: false}, {confirmSeller: false}],
					};
					filter.status = DealsStatus.ACTIVE;
					break;
				case DealsConfirmStatus.CLOSED:
					filter.status = DealsStatus.CONFIRMED;
					break;
			}
			console.log(query.confirmStatus, filter);
		}

		const totalCount = await this.model.count({
			where: filter,
		});
		const result = await this.model.findMany({
			select: {
				id: true,
				status: true,
				orderId: true,
				amountFrom: true,
				amountTo: true,
				commissionFrom: true,
				commissionTo: true,
				rate: true,
				user: {
					select: {
						id: true,
						username: true,
					},
				},
				company: {
					select: {
						title: true,
					},
				},
				order: {
					select: {
						id: true,
						userId: true,
						company: {select: {title: true}},
						amountFrom: true,
						rate: true,
						currencyFrom: {
							select: {code: true},
						},
						currencyTo: {
							select: {code: true},
						},
					},
				},
				createdAt: true,
			},
			where: filter,
			orderBy: {id: Prisma.SortOrder.desc},
			skip: query.all ? undefined : (query.page - 1) * query.limit,
			take: query.all ? undefined : query.limit,
		});

		return appGenerateResponse(
			appGenerateCrudListResponse(
				result.map((x) => ({
					...x,
					confirmed: x.status === DealsStatus.CONFIRMED,
					amountFrom: Number(x.amountFrom),
					amountTo: Number(x.amountTo),
					commissionFrom: Number(x.commissionFrom),
					commissionTo: Number(x.commissionTo),
					rate: Number(x.rate),
				})),
				appGenerationPaginate(totalCount, query.page, query.limit),
			),
		);
	}

	async webGetDealById(id: number) {
		const result = await this.model.findUnique({
			select: {
				id: true,
				status: true,
				payedBy: true,
				confirmBuyer: true,
				confirmSeller: true,
				buyerPrivateStatus: true,
				sellerPrivateStatus: true,
				orderId: true,
				companyId: true,
				amountFrom: true,
				amountTo: true,
				currencyFrom: {select: {id: true, code: true, isMain: true}},
				currencyTo: {select: {id: true, code: true, isMain: true}},
				commissionFromAmount: true,
				commissionToAmount: true,
				commissionFromCurrency: {select: {id: true, code: true, isMain: true}},
				commissionToCurrency: {select: {id: true, code: true, isMain: true}},
				rate: true,
				payReceivedMinute: true,
				paySentMinute: true,
				createdAt: true,
				updatedAt: true,
				company: {
					select: {
						title: true,
						businessForm: true,
						country: {
							select: {
								title: true,
							},
						},
					},
				},
				user: {
					select: {
						id: true,
						firstName: true,
						lastName: true,
						username: true,
					},
				},
				order: {
					select: {
						id: true,
						payedBy: true,
						amountFrom: true,
						rate: true,
						companyId: true,
						expireMinute: true,
						company: {
							select: {
								title: true,
								businessForm: true,
								country: {
									select: {
										title: true,
									},
								},
							},
						},
						companyAccountId: true,
						user: {
							select: {
								id: true,
								firstName: true,
								lastName: true,
								username: true,
							},
						},
						currencyFrom: {
							select: {id: true, code: true, isMain: true},
						},
						currencyTo: {
							select: {id: true, code: true, isMain: true},
						},
					},
				},
				commissionFrom: {
					select: {
						id: true,
						companyId: true,
						commissionTo: true,
						commissionFrom: true,
					},
				},
				commissionTo: {
					select: {
						id: true,
						companyId: true,
						commissionTo: true,
						commissionFrom: true,
					},
				},
				appeals: {
					select: {id: true},
					where: {status: DealAppealStatus.NEW},
					take: 1,
				},
			},
			where: {
				id,
				status: {notIn: [DealsStatus.DELETED]},
				AND: {
					OR: [{userId: this.request.user.id}, {order: {userId: this.request.user.id}}],
				},
			},
		});

		if (!result) {
			throw new HttpException(
				appGenerateResponse(null, ["Content does not found!"], HttpStatus.NOT_FOUND),
				HttpStatus.NOT_FOUND,
			);
		}

		const user = await this.userService.getClientById(this.request.user.id);
		const hasAppeal = !!result.appeals && result.appeals.length > 0;

		const chat = await this.modelChat.findMany({
			select: {
				id: true,
				status: true,
				isTemplate: true,
				companyId: true,
				user: {
					select: {
						firstName: true,
						lastName: true,
					},
				},
				text: true,
				fileUrl: true,
				createdAt: true,
			},
			where: hasAppeal
				? {
						dealId: id,
						status: DefaultStatus.ACTIVE,
						appealId: getFieldByKey(result.appeals, 0).id,
						AND: {
							OR: [{userId: this.request.user.id}, {receiverId: this.request.user.id}],
						},
				  }
				: {dealId: id, status: DefaultStatus.ACTIVE},
		});

		let accountCurrencyId = result.order.currencyFrom.isMain
			? result.order.currencyTo.id
			: result.order.currencyFrom.id;

		if (result.order.currencyFrom.isMain && result.order.currencyTo.isMain) {
			accountCurrencyId =
				result.payedBy === OrderPayedBy.SELLER
					? result.order.currencyTo.id
					: result.order.currencyFrom.id;
		}

		const buyerAccount = await this.companyAccountService.getCompanyFirstAccountByCurrency(
			result.companyId,
			accountCurrencyId,
		);
		const sellerAccount = !!result.order.companyAccountId
			? await this.companyAccountService.getCompanyAccountById(
					result.order.companyId,
					result.order.companyAccountId,
			  )
			: await this.companyAccountService.getCompanyFirstAccountByCurrency(
					result.order.companyId,
					accountCurrencyId,
			  );

		return appGenerateResponse({
			...result,
			chat: chat.map((x) => ({
				...x,
				isMain: x.companyId === user.companyId,
			})),
			hasAppeal,
			isBuyer: user.companyId === result.companyId,
			confirmed: [
				DealsStatus.CONFIRMED,
				DealsStatus.CANCELED_BY_SELLER,
				DealsStatus.CANCELED_BY_BUYER,
			].includes(result.status),
			amountFrom: Number(result.amountFrom),
			amountTo: Number(result.amountTo),
			commissionFrom: Number(result.commissionFromAmount),
			commissionTo: Number(result.commissionToAmount),
			rate: Number(result.rate),
			buyerAccount:
				result.buyerPrivateStatus === DealsPrivateStatus.CONFIRMED ? buyerAccount : null,
			sellerAccount:
				result.sellerPrivateStatus === DealsPrivateStatus.CONFIRMED ? sellerAccount : null,
		});
	}

	async webGenerateConfirmCode(id: number) {
		const user = await this.userService.getClientById(this.request.user.id);
		const deal = await this.model.findUnique({
			select: {
				companyId: true,
				confirmBuyerCode: true,
				confirmSellerCode: true,
			},
			where: {
				id,
				status: DealsStatus.ACTIVE,
				AND: {
					OR: [{userId: this.request.user.id}, {order: {userId: this.request.user.id}}],
				},
			},
		});
		const confirmCode: string = isDev() ? "111111" : generateConfirmationCode(6);
		const email: string = maskEmail(user.email);

		if (!!deal) {
			await this.mailService.sendConfirmCodeForDeal(user.email, confirmCode);
			if (deal.companyId === user.companyId) {
				// BUYER
				await this.update(id, {
					confirmBuyerCode: confirmCode,
				});
			} else {
				// SELLER
				await this.update(id, {
					confirmSellerCode: confirmCode,
				});
			}
			return appGenerateResponse({email});
		} else {
			throw new HttpException(
				appGenerateResponse(null, ["Deal does not found!"], HttpStatus.NOT_FOUND),
				HttpStatus.NOT_FOUND,
			);
		}
	}

	async webConfirmDeal(id: number, confirmCode: string) {
		const user = await this.userService.getClientById(this.request.user.id);
		const deal = await this.model.findUnique({
			select: {
				payedBy: true,
				orderId: true,
				companyId: true,
				userId: true,
				order: {
					select: {companyId: true, userId: true},
				},
				confirmBuyerCode: true,
				confirmSellerCode: true,
				createdAt: true,
			},
			where: {
				id,
				status: DealsStatus.ACTIVE,
				AND: {
					OR: [{userId: this.request.user.id}, {order: {userId: this.request.user.id}}],
				},
			},
		});
		const sellerUser = await this.userService.getClientById(deal.order.userId);
		const buyerUser = await this.userService.getClientById(deal.userId);

		if (!!deal) {
			if (deal.companyId === user.companyId) {
				// BUYER
				if (confirmCode !== deal.confirmBuyerCode) {
					throw new HttpException(
						appGenerateResponse(null, ["Incorrect confirm code!"], HttpStatus.BAD_REQUEST),
						HttpStatus.BAD_REQUEST,
					);
				}
				const result = await this.update(id, {
					confirmBuyer: true,
				});

				// TO SELLER
				await this.rmqService.sendMessage(RABBITMQ_SERVICE_MAIL, RMQ_EMITS.SEND_MAIL, {
					type:
						deal.payedBy === OrderPayedBy.BUYER
							? NotificationType.DEAL_PAY_SEND_BUYER
							: NotificationType.DEAL_PAY_GET_BUYER,
					user: sellerUser,
					params: {
						id: result.data.id,
					},
				});

				await this.rmqService.sendMessage(RABBITMQ_SERVICE_LOG, RMQ_EMITS.ADD_DEAL_LOG, {
					type: DealLogsType.WARNING,
					dealId: result.data.id,
					userId: user.id,
					companyId: user.companyId,
					text: deal.payedBy === OrderPayedBy.BUYER ? "Платеж получен" : "Платеж отправлен",
				});
				if (deal.payedBy === OrderPayedBy.BUYER) {
					await this.companyService.setCompanyRate({
						type: CompanyRateType.SELLER,
						companyId: deal.order.companyId,
						orderId: deal.orderId,
						dealId: id,
						baseRate3: 1,
						executedRate3: 1,
					});
					await this.companyService.setCompanyRate({
						type: CompanyRateType.BUYER,
						companyId: deal.companyId,
						orderId: deal.orderId,
						dealId: id,
						baseRate3: 1,
						executedRate3: 1,
					});
				}

				return result;
			} else if (deal.order.companyId === user.companyId) {
				// SELLER
				if (confirmCode !== deal.confirmSellerCode) {
					throw new HttpException(
						appGenerateResponse(null, ["Incorrect confirm code!"], HttpStatus.BAD_REQUEST),
						HttpStatus.BAD_REQUEST,
					);
				}
				const result = await this.update(id, {
					confirmSeller: true,
				});

				// TO BUYER
				await this.rmqService.sendMessage(RABBITMQ_SERVICE_MAIL, RMQ_EMITS.SEND_MAIL, {
					type:
						deal.payedBy === OrderPayedBy.BUYER
							? NotificationType.DEAL_PAY_GET_SELLER
							: NotificationType.DEAL_PAY_SEND_SELLER,
					user: buyerUser,
					params: {
						id: result.data.id,
					},
				});

				await this.rmqService.sendMessage(RABBITMQ_SERVICE_LOG, RMQ_EMITS.ADD_DEAL_LOG, {
					type: DealLogsType.WARNING,
					dealId: result.data.id,
					userId: user.id,
					companyId: user.companyId,
					text: deal.payedBy === OrderPayedBy.BUYER ? "Платеж отправлен" : "Платеж получен",
				});

				if (deal.payedBy === OrderPayedBy.SELLER) {
					await this.companyService.setCompanyRate({
						type: CompanyRateType.SELLER,
						companyId: deal.order.companyId,
						orderId: deal.orderId,
						dealId: id,
						baseRate3: 1,
						executedRate3: 1,
					});
					await this.companyService.setCompanyRate({
						type: CompanyRateType.BUYER,
						companyId: deal.companyId,
						orderId: deal.orderId,
						dealId: id,
						baseRate3: 1,
						executedRate3: 1,
					});
				}

				return result;
			} else {
				throw new HttpException(
					appGenerateResponse(null, ["Deal does not found!"], HttpStatus.NOT_FOUND),
					HttpStatus.NOT_FOUND,
				);
			}
		} else {
			throw new HttpException(
				appGenerateResponse(null, ["Deal does not found!"], HttpStatus.NOT_FOUND),
				HttpStatus.NOT_FOUND,
			);
		}
	}

	async webRejectDeal(id: number) {
		const user = await this.userService.getClientById(this.request.user.id);
		const deal = await this.model.findUnique({
			select: {
				status: true,
				orderId: true,
				companyId: true,
				userId: true,
				order: {
					select: {companyId: true, userId: true},
				},
				buyerPrivateStatus: true,
				sellerPrivateStatus: true,
			},
			where: {
				id,
				status: {
					in: [
						DealsStatus.WAITING,
						DealsStatus.ACTIVE,
						DealsStatus.REQUEST_TO_CANCEL_BY_BUYER,
						DealsStatus.REQUEST_TO_CANCEL_BY_SELLER,
					],
				},
				AND: {
					OR: [{userId: this.request.user.id}, {order: {userId: this.request.user.id}}],
				},
			},
		});

		if (!!deal) {
			if (deal.companyId === user.companyId) {
				// BUYER
				if ([DealsStatus.ACTIVE, DealsStatus.WAITING].includes(deal.status)) {
					const result = await this.update(id, {
						status:
							deal.status === DealsStatus.WAITING
								? DealsStatus.CANCELED_BY_BUYER
								: DealsStatus.REQUEST_TO_CANCEL_BY_BUYER,
					});

					await this.modelChat.create({
						data: {
							status: DefaultStatus.ACTIVE,
							dealId: id,
							userId: user.id,
							companyId: user.companyId,
							text: `Пользователь ${user.username} запросил отмену сделки`,
						},
					});

					if (deal.status === DealsStatus.WAITING) {
						if (
							deal.buyerPrivateStatus === DealsPrivateStatus.CONFIRMED &&
							deal.sellerPrivateStatus === DealsPrivateStatus.CONFIRMED
						) {
							await this.companyService.setCompanyRate({
								type: CompanyRateType.BUYER,
								companyId: user.companyId,
								orderId: deal.orderId,
								dealId: id,
								baseRate2: 1,
							});
						} else {
							await this.companyService.setCompanyRate({
								type: CompanyRateType.BUYER,
								companyId: user.companyId,
								orderId: deal.orderId,
								dealId: id,
								baseRate1: 1,
							});
						}
					}

					await this.rmqService.sendMessage(RABBITMQ_SERVICE_LOG, RMQ_EMITS.ADD_DEAL_LOG, {
						type: DealLogsType.DANGER,
						dealId: result.data.id,
						userId: user.id,
						companyId: user.companyId,
						text: "Запрос на отмену сделки от Тейкера",
					});
					return result;
				} else if (deal.status === DealsStatus.REQUEST_TO_CANCEL_BY_SELLER) {
					const result = await this.update(id, {
						status: DealsStatus.CANCELED_BY_SELLER,
					});

					await this.companyService.setCompanyRate({
						type: CompanyRateType.BUYER,
						companyId: user.companyId,
						orderId: deal.orderId,
						dealId: id,
						baseRate1: 1,
					});

					await this.companyService.setCompanyRate({
						type: CompanyRateType.SELLER,
						companyId: deal.order.companyId,
						orderId: deal.orderId,
						dealId: id,
						baseRate3: 1,
					});

					await this.rmqService.sendMessage(RABBITMQ_SERVICE_LOG, RMQ_EMITS.ADD_DEAL_LOG, {
						type: DealLogsType.DANGER,
						dealId: result.data.id,
						userId: user.id,
						companyId: user.companyId,
						text: "Запрос на отмену сделки от Мейкера принят Тейкером",
					});
					return result;
				}
				return appGenerateResponse({
					id,
					wsIds: [deal.userId, deal.order.userId],
				});
			} else if (deal.order.companyId === user.companyId) {
				// SELLER
				if ([DealsStatus.ACTIVE, DealsStatus.WAITING].includes(deal.status)) {
					const result = await this.update(id, {
						status:
							deal.status === DealsStatus.WAITING
								? DealsStatus.CANCELED_BY_SELLER
								: DealsStatus.REQUEST_TO_CANCEL_BY_SELLER,
					});

					await this.modelChat.create({
						data: {
							status: DefaultStatus.ACTIVE,
							dealId: id,
							userId: user.id,
							companyId: user.companyId,
							text: `Пользователь ${user.username} запросил отмену сделки`,
						},
					});

					if (deal.status === DealsStatus.WAITING) {
						if (
							deal.buyerPrivateStatus === DealsPrivateStatus.CONFIRMED &&
							deal.sellerPrivateStatus === DealsPrivateStatus.CONFIRMED
						) {
							await this.companyService.setCompanyRate({
								type: CompanyRateType.SELLER,
								companyId: user.companyId,
								orderId: deal.orderId,
								dealId: id,
								baseRate2: 1,
							});
						} else {
							await this.companyService.setCompanyRate({
								type: CompanyRateType.SELLER,
								companyId: user.companyId,
								orderId: deal.orderId,
								dealId: id,
								baseRate1: 1,
							});
						}
					}

					await this.rmqService.sendMessage(RABBITMQ_SERVICE_LOG, RMQ_EMITS.ADD_DEAL_LOG, {
						type: DealLogsType.DANGER,
						dealId: result.data.id,
						userId: user.id,
						companyId: user.companyId,
						text: "Запрос на отмену сделки от Мейкера",
					});

					return result;
				} else if (deal.status === DealsStatus.REQUEST_TO_CANCEL_BY_BUYER) {
					const result = await this.update(id, {
						status: DealsStatus.CANCELED_BY_BUYER,
					});

					await this.rmqService.sendMessage(RABBITMQ_SERVICE_LOG, RMQ_EMITS.ADD_DEAL_LOG, {
						type: DealLogsType.DANGER,
						dealId: result.data.id,
						userId: user.id,
						companyId: user.companyId,
						text: "Запрос на отмену сделки от Тейкера принят Мейкером",
					});

					await this.companyService.setCompanyRate({
						type: CompanyRateType.SELLER,
						companyId: user.companyId,
						orderId: deal.orderId,
						dealId: id,
						baseRate1: 1,
					});

					await this.companyService.setCompanyRate({
						type: CompanyRateType.BUYER,
						companyId: deal.companyId,
						orderId: deal.orderId,
						dealId: id,
						baseRate3: 1,
					});

					return result;
				}
				return appGenerateResponse({
					id,
					wsIds: [deal.userId, deal.order.userId],
				});
			} else {
				throw new HttpException(
					appGenerateResponse(null, ["Deal does not found!"], HttpStatus.NOT_FOUND),
					HttpStatus.NOT_FOUND,
				);
			}
		} else {
			throw new HttpException(
				appGenerateResponse(null, ["Deal does not found!"], HttpStatus.NOT_FOUND),
				HttpStatus.NOT_FOUND,
			);
		}
	}

	async privateRequest(id: number) {
		const user = await this.userService.getClientById(this.request.user.id);
		const deal = await this.model.findUnique({
			select: {
				userId: true,
				orderId: true,
				companyId: true,
				order: {
					select: {companyId: true, userId: true},
				},
				buyerPrivateStatus: true,
				sellerPrivateStatus: true,
			},
			where: {
				id,
				status: DealsStatus.WAITING,
				AND: {
					OR: [{userId: this.request.user.id}, {order: {userId: this.request.user.id}}],
				},
			},
		});

		if (!!deal) {
			if (deal.companyId === user.companyId) {
				// BUYER
				const result = await this.update(id, {
					sellerPrivateStatus: DealsPrivateStatus.REQUESTED,
				});

				await this.rmqService.sendMessage(RABBITMQ_SERVICE_LOG, RMQ_EMITS.ADD_DEAL_LOG, {
					type: DealLogsType.INFO,
					dealId: result.data.id,
					userId: user.id,
					companyId: user.companyId,
					text: "Запрос на предоставление информации",
				});

				// TO SELLER
				const userSeller = await this.userService.getClientById(deal.order.userId);
				await this.notificationService.sendNotification(
					NotificationType.REQUEST_PRIVATE_FROM_BUYER,
					userSeller,
					{
						id: result.data.id,
					},
				);
				return result;
			} else if (deal.order.companyId === user.companyId) {
				// SELLER
				const result = await this.update(id, {
					buyerPrivateStatus: DealsPrivateStatus.REQUESTED,
				});

				await this.rmqService.sendMessage(RABBITMQ_SERVICE_LOG, RMQ_EMITS.ADD_DEAL_LOG, {
					type: DealLogsType.INFO,
					dealId: result.data.id,
					userId: user.id,
					companyId: user.companyId,
					text: "Запрос на предоставление информации",
				});

				await this.companyService.setCompanyRate({
					type: CompanyRateType.SELLER,
					companyId: user.companyId,
					orderId: deal.orderId,
					dealId: id,
					baseRate1: 1,
					executedRate1: 1,
				});

				// TO BUYER
				const userBuyer = await this.userService.getClientById(deal.userId);
				await this.notificationService.sendNotification(
					NotificationType.REQUEST_PRIVATE_FROM_SELLER,
					userBuyer,
					{
						id: result.data.id,
					},
				);
				return result;
			} else {
				throw new HttpException(
					appGenerateResponse(null, ["Deal does not found!"], HttpStatus.NOT_FOUND),
					HttpStatus.NOT_FOUND,
				);
			}
		} else {
			throw new HttpException(
				appGenerateResponse(null, ["Deal does not found!"], HttpStatus.NOT_FOUND),
				HttpStatus.NOT_FOUND,
			);
		}
	}

	async activateFromBuyer(id: number) {
		const user = await this.userService.getClientById(this.request.user.id);
		const deal = await this.model.findUnique({
			select: {
				orderId: true,
				companyId: true,
				userId: true,
				order: {select: {userId: true, companyId: true}},
			},
			where: {
				id,
				status: DealsStatus.WAITING,
				AND: {
					OR: [{userId: this.request.user.id}, {order: {userId: this.request.user.id}}],
				},
			},
		});

		if (!!deal) {
			if (deal.companyId === user.companyId) {
				// BUYER
				await this.update(id, {
					status: DealsStatus.ACTIVE,
				});

				await this.companyService.setCompanyRate({
					type: CompanyRateType.BUYER,
					companyId: user.companyId,
					orderId: deal.orderId,
					dealId: id,
					baseRate2: 1,
					executedRate2: 1,
				});

				await this.companyService.setCompanyRate({
					type: CompanyRateType.SELLER,
					companyId: deal.order.companyId,
					orderId: deal.orderId,
					dealId: id,
					baseRate2: 1,
					executedRate2: 1,
				});
			}
			return appGenerateResponse({
				id,
				wsIds: [deal.userId, deal.order.userId],
			});
		} else {
			throw new HttpException(
				appGenerateResponse(null, ["Deal does not found!"], HttpStatus.NOT_FOUND),
				HttpStatus.NOT_FOUND,
			);
		}
	}

	async checkDealByUserId(userId: number, userCompanyId: number, companyId: number) {
		const result = await this.model.findFirst({
			select: {id: true},
			where: {
				OR: [
					{status: DealsStatus.CONFIRMED, userId, companyId: userCompanyId, order: {companyId}},
					{status: DealsStatus.CONFIRMED, companyId, order: {userId, companyId: userCompanyId}},
				],
			},
		});

		return !!result;
	}

	async getConfirmedDealsCount(userId: number, userCompanyId: number, companyId: number) {
		return await this.model.count({
			where: {
				OR: [
					{status: DealsStatus.CONFIRMED, userId, companyId: userCompanyId, order: {companyId}},
					{status: DealsStatus.CONFIRMED, companyId, order: {userId, companyId: userCompanyId}},
				],
			},
		});
	}

	async confirmRequest(id: number, data: DealsRequestPrivateDto) {
		const user = await this.userService.getClientById(this.request.user.id);
		const deal = await this.model.findUnique({
			select: {
				userId: true,
				orderId: true,
				companyId: true,
				order: {
					select: {companyId: true, userId: true},
				},
				buyerPrivateStatus: true,
				sellerPrivateStatus: true,
			},
			where: {
				id,
				status: DealsStatus.WAITING,
				AND: {
					OR: [{userId: this.request.user.id}, {order: {userId: this.request.user.id}}],
				},
			},
		});
		const sellerUser = await this.userService.getClientById(deal.order.userId);
		const buyerUser = await this.userService.getClientById(deal.userId);

		if (!!deal) {
			if (deal.companyId === user.companyId) {
				// BUYER
				if (data.status === DealsPrivateStatus.CONFIRMED) {
					const result = await this.update(id, {
						buyerPrivateStatus: DealsPrivateStatus.CONFIRMED,
						sellerPrivateStatus: DealsPrivateStatus.REQUESTED,
					});
					// TO SELLER
					await this.notificationService.sendNotification(
						NotificationType.REQUEST_PRIVATE_FROM_BUYER,
						sellerUser,
						{
							id: result.data.id,
						},
					);

					await this.companyService.setCompanyRate({
						type: CompanyRateType.BUYER,
						companyId: user.companyId,
						orderId: deal.orderId,
						dealId: id,
						baseRate1: 1,
						executedRate1: 1,
					});

					await this.rmqService.sendMessage(RABBITMQ_SERVICE_LOG, RMQ_EMITS.ADD_DEAL_LOG, {
						type: DealLogsType.WARNING,
						dealId: result.data.id,
						userId: user.id,
						companyId: user.companyId,
						text: "Тейкер открыл свои данные",
					});

					await this.rmqService.sendMessage(RABBITMQ_SERVICE_LOG, RMQ_EMITS.ADD_DEAL_LOG, {
						type: DealLogsType.INFO,
						dealId: result.data.id,
						userId: user.id,
						companyId: user.companyId,
						text: "Запрос на предоставление информации",
					});

					return result;
				} else {
					const result = await this.update(id, {
						status: DealsStatus.CANCELED_BY_BUYER,
						buyerPrivateStatus: DealsPrivateStatus.CANCELED,
					});
					// TO BUYER
					await this.notificationService.sendNotification(
						NotificationType.DEAL_CANCELED,
						buyerUser,
						{
							id: result.data.id,
						},
					);

					// TO SELLER
					await this.notificationService.sendNotification(
						NotificationType.DEAL_CANCELED_BY_BUYER,
						sellerUser,
						{
							id: result.data.id,
						},
					);

					await this.rmqService.sendMessage(RABBITMQ_SERVICE_LOG, RMQ_EMITS.ADD_DEAL_LOG, {
						type: DealLogsType.DANGER,
						dealId: result.data.id,
						userId: user.id,
						companyId: user.companyId,
						text: "Сделка отменена Тейкером",
					});

					return result;
				}
			} else if (deal.order.companyId === user.companyId) {
				// SELLER
				if (data.status !== DealsPrivateStatus.CONFIRMED) {
					const result = await this.update(id, {
						status: DealsStatus.CANCELED_BY_SELLER,
						sellerPrivateStatus: DealsPrivateStatus.CANCELED,
					});

					// TO BUYER
					await this.notificationService.sendNotification(
						NotificationType.DEAL_CANCELED_BY_SELLER,
						buyerUser,
						{
							id: result.data.id,
						},
					);

					// TO SELLER
					await this.notificationService.sendNotification(
						NotificationType.DEAL_CANCELED,
						sellerUser,
						{
							id: result.data.id,
						},
					);

					await this.rmqService.sendMessage(RABBITMQ_SERVICE_LOG, RMQ_EMITS.ADD_DEAL_LOG, {
						type: DealLogsType.DANGER,
						dealId: result.data.id,
						userId: user.id,
						companyId: user.companyId,
						text: "Сделка отменена Мейкером",
					});

					return result;
				} else {
					const result = await this.update(id, {
						sellerPrivateStatus: DealsPrivateStatus.CONFIRMED,
					});
					// TO BUYER
					await this.notificationService.sendNotification(
						NotificationType.REQUEST_PRIVATE_CONFIRM,
						buyerUser,
						{
							id: result.data.id,
						},
					);

					await this.rmqService.sendMessage(RABBITMQ_SERVICE_LOG, RMQ_EMITS.ADD_DEAL_LOG, {
						type: DealLogsType.WARNING,
						dealId: result.data.id,
						userId: user.id,
						companyId: user.companyId,
						text: "Мейкер открыл свои данные",
					});

					return result;
				}
			} else {
				throw new HttpException(
					appGenerateResponse(null, ["Deal does not found!"], HttpStatus.NOT_FOUND),
					HttpStatus.NOT_FOUND,
				);
			}
		} else {
			throw new HttpException(
				appGenerateResponse(null, ["Deal does not found!"], HttpStatus.NOT_FOUND),
				HttpStatus.NOT_FOUND,
			);
		}
	}

	async webCreateNewDeal(deal: DealsCreateDto) {
		const {data: order} = await this.orderService.webGetOrderById(deal.orderId);
		const user = await this.userService.getClientById(this.request.user.id);
		if (!user.company) {
			throw new HttpException(
				appGenerateResponse(null, ["Company not found!"], HttpStatus.BAD_REQUEST),
				HttpStatus.BAD_REQUEST,
			);
		}
		const sellerUser = await this.userService.getClientById(order.userId);
		const balance = await this.companyBalanceService.getAvailableBalance(user.companyId);
		const curBalance = balance.find((x) => x.currency_id === order.currencyToId);
		const isPrivate = order.company.isPrivate || user.company.isPrivate;
		deal.userId = user.id;
		deal.companyId = user.companyId;
		deal.confirmBuyer = false;
		deal.confirmSeller = false;
		deal.status = DealsStatus.WAITING;
		deal.rate = Number(order.rate);
		deal.amountTo = new BigNumber(deal.amountFrom).multipliedBy(deal.rate).toNumber();
		deal.currencyToId = order.currencyFromId;
		deal.buyerPrivateStatus = isPrivate ? DealsPrivateStatus.DEFAULT : DealsPrivateStatus.CONFIRMED;
		deal.sellerPrivateStatus = isPrivate
			? DealsPrivateStatus.DEFAULT
			: DealsPrivateStatus.CONFIRMED;
		deal.payedBy = order.payedBy;
		const curData = new Date();
		deal.expiredAt = new Date(curData.getTime() + order.expireMinute * 60000);
		const availableOrderAmount = new BigNumber(order.amountTo).minus(order.dealAmountTo).toNumber();
		const balanceCheck: boolean = !!curBalance
			? new BigNumber(deal.amountFrom).lte(curBalance.available_balance)
			: false;
		const balanceCheckFailText = `На вашем балансе недостаточно средств. Пожалуйста, пополните баланс в разделе 'Активы', чтобы продолжить выполнение операций.`;

		// console.log("REQ DATA", deal);
		// console.log("CURRENCY FROM", order.currencyFrom);
		// console.log("CURRENCY TO", order.currencyTo);
		// console.log("ORDER RATE", order.rate);
		// console.log("DEAL RATE", deal.rate);
		// console.log("ORDER ID", order.id);
		// console.log("ORDER TYPE", order.type);
		// console.log("DEAL AMOUNT FROM", deal.amountFrom);
		// console.log("DEAL AMOUNT TO", deal.amountTo);
		// console.log("AVAILABLE ORDER AMOUNT", availableOrderAmount);
		// console.log("BALANCE", curBalance);

		const checkSellerAccount = await this.companyAccountService.checkCompanyAccountByCurrency(
			order.currencyToId,
			order.companyId,
		);
		const checkBuyerAccount = await this.companyAccountService.checkCompanyAccountByCurrency(
			order.currencyFromId,
			user.companyId,
		);

		if (order.currencyFrom.isMain && order.currencyTo.isMain) {
			// DEPOSIT FROM SELLER, SELLER ACCOUNT NOT FOUND, NO DEPOSIT BUYER
			if (deal.payedBy === OrderPayedBy.SELLER) {
				if (!checkSellerAccount && !balanceCheck) {
					throw new HttpException(
						appGenerateResponse(null, [balanceCheckFailText], HttpStatus.BAD_REQUEST),
						HttpStatus.BAD_REQUEST,
					);
				} else if (checkSellerAccount && !balanceCheck && !checkBuyerAccount) {
					throw new HttpException(
						appGenerateResponse(null, [balanceCheckFailText], HttpStatus.BAD_REQUEST),
						HttpStatus.BAD_REQUEST,
					);
				}
			} else {
				if (/*!checkBuyerAccount && */ !balanceCheck) {
					throw new HttpException(
						appGenerateResponse(null, [balanceCheckFailText], HttpStatus.BAD_REQUEST),
						HttpStatus.BAD_REQUEST,
					);
				}
			}
		} else {
			if (order.payedBy === OrderPayedBy.BUYER && !balanceCheck) {
				// PAYED BY BUYER AND BALANCE NO CHECK
				throw new HttpException(
					appGenerateResponse(null, [balanceCheckFailText], HttpStatus.BAD_REQUEST),
					HttpStatus.BAD_REQUEST,
				);
			}
		}

		if (new BigNumber(deal.amountFrom).isGreaterThan(availableOrderAmount)) {
			throw new HttpException(
				appGenerateResponse(
					{availableOrderAmount, amount: deal.amountFrom},
					["Incorrect amount!"],
					HttpStatus.BAD_REQUEST,
				),
				HttpStatus.BAD_REQUEST,
			);
		}

		// console.log("LIMITS", order.amountMin, order.amountMax);

		if (
			(order.type === OrderType.BUY &&
				!(
					new BigNumber(deal.amountTo).gte(order.amountMin) &&
					new BigNumber(deal.amountTo).lte(order.amountMax)
				)) ||
			(order.type === OrderType.SALE &&
				!(
					new BigNumber(deal.amountFrom).gte(order.amountMin) &&
					new BigNumber(deal.amountFrom).lte(order.amountMax)
				))
		) {
			throw new HttpException(
				appGenerateResponse(
					{
						availableOrderAmount,
						amount: order.type === OrderType.BUY ? deal.amountTo : deal.amountFrom,
					},
					["Incorrect amount limit!"],
					HttpStatus.BAD_REQUEST,
				),
				HttpStatus.BAD_REQUEST,
			);
		}

		// console.log("payedBy", deal.payedBy);
		// console.log("curBalance", curBalance?.available_balance);
		// console.log("balanceCheck", balanceCheck);
		// console.log("availableOrderAmount", availableOrderAmount);
		// console.log("checkSellerAccount", checkSellerAccount);
		// console.log("checkBuyerAccount", checkBuyerAccount);
		// throw new HttpException(
		// 	appGenerateResponse(null, ["TEST"], HttpStatus.BAD_REQUEST),
		// 	HttpStatus.BAD_REQUEST,
		// );

		if (order.companyId === deal.companyId) {
			throw new HttpException(
				appGenerateResponse(null, ["This is your order!"], HttpStatus.BAD_REQUEST),
				HttpStatus.BAD_REQUEST,
			);
		} else {
			const result = await this.create(deal, curBalance);
			// TO BUYER
			await this.rmqService.sendMessage(RABBITMQ_SERVICE_MAIL, RMQ_EMITS.SEND_MAIL, {
				type: NotificationType.CREATE_DEAL,
				user,
				params: {id: result.data.id},
			});

			// TO SELLER
			await this.rmqService.sendMessage(RABBITMQ_SERVICE_MAIL, RMQ_EMITS.SEND_MAIL, {
				type: NotificationType.CREATE_DEAL_FOR_SELLER,
				user: sellerUser,
				params: {id: result.data.id},
			});

			// WRITE LOG
			await this.rmqService.sendMessage(RABBITMQ_SERVICE_LOG, RMQ_EMITS.ADD_DEAL_LOG, {
				type: DealLogsType.SUCCESS,
				dealId: result.data.id,
				userId: user.id,
				companyId: user.companyId,
				text: "Сделка создана",
			});

			return result;
		}
	}

	async setAutoMessageFromDeal(data: DealsChatItemDto) {
		return this.modelChat.create({
			data,
		});
	}

	async webSetChatToDeal(data: DealsChatItemDto) {
		const user = await this.userService.getClientById(this.request.user.id);
		const deal = await this.model.findUnique({
			select: {
				id: true,
				userId: true,
				order: {
					select: {
						userId: true,
					},
				},
				appeals: {
					select: {id: true},
					where: {status: DealAppealStatus.NEW},
					take: 1,
				},
				chat: {
					select: {
						userId: true,
					},
					distinct: ["userId"],
				},
			},
			where: {id: data.dealId, status: {in: [DealsStatus.WAITING, DealsStatus.ACTIVE]}},
		});
		if (!!deal) {
			const userIds: number[] = [];
			userIds.push(user.id);
			userIds.push(deal.userId);
			userIds.push(deal.order.userId);
			deal.chat.forEach((chat) => {
				userIds.push(chat.userId);
			});
			data.userId = user.id;
			data.companyId = user.companyId;
			if (!!deal.appeals && deal.appeals.length > 0) {
				data.appealId = getFieldByKey(getFieldByKey(deal.appeals, 0, {}), "id");
			}
			const result = await this.modelChat.create({data: {...data}});
			return {result, userIds};
		} else {
			throw new HttpException(
				appGenerateResponse(null, ["Deal does not found or inactive!"], HttpStatus.NOT_FOUND),
				HttpStatus.NOT_FOUND,
			);
		}
	}

	async webCreateAppeals(id: number, data: DealsAppealItemDto) {
		const user = await this.userService.getClientById(this.request.user.id);
		const deal = await this.model.findUnique({
			select: {
				id: true,
				userId: true,
				order: {
					select: {
						userId: true,
					},
				},
				appeals: {
					select: {id: true},
					where: {status: DealAppealStatus.NEW},
					take: 1,
				},
			},
			where: {
				id,
				status: DealsStatus.ACTIVE,
				AND: {
					OR: [{userId: this.request.user.id}, {order: {userId: this.request.user.id}}],
				},
			},
		});
		if (!!deal) {
			let appealId = null;
			if (deal.appeals.length > 0) {
				appealId = getFieldByKey(deal.appeals, 0, {}).id;
				/*throw new HttpException(
					appGenerateResponse(null, ["Deal appeals already exist!"], HttpStatus.BAD_REQUEST),
					HttpStatus.BAD_REQUEST,
				);*/
			} else {
				const result = await this.modelAppeals.create({
					data: {
						status: DealAppealStatus.NEW,
						dealId: id,
						userId: user.id,
						companyId: user.companyId,
						text: data.text,
					},
				});
				appealId = result.id;
			}
			await this.modelChat.create({
				data: {
					status: DefaultStatus.ACTIVE,
					dealId: id,
					userId: user.id,
					companyId: user.companyId,
					text: data.text,
					appealId,
				},
			});

			const userIds: number[] = [];
			userIds.push(user.id);
			userIds.push(deal.userId);
			userIds.push(deal.order.userId);

			return {id: appealId, userIds};
		} else {
			throw new HttpException(
				appGenerateResponse(null, ["Deal does not found or inactive!"], HttpStatus.NOT_FOUND),
				HttpStatus.NOT_FOUND,
			);
		}
	}

	async getListByPagination(
		query: DealsListQueryDto,
		deleted = false,
	): Promise<IServiceResponse<ICrudListResponse<IAnyObject>>> {
		const filter: Prisma.DealsWhereInput = this.generateFilterByQuery(query, deleted);
		const totalCount = await this.model.count({
			where: filter,
		});

		const result = await this.model.findMany({
			include: {
				company: {
					select: {
						title: true,
					},
				},
				order: {
					select: {
						company: {
							select: {
								title: true,
							},
						},
						currencyFrom: {
							select: {code: true, isMain: true},
						},
						currencyTo: {
							select: {code: true, isMain: true},
						},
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
				result.map((x) => ({
					...x,
					amountFrom: Number(x.amountFrom),
					amountTo: Number(x.amountTo),
					commissionFrom: Number(x.commissionFromAmount),
					commissionTo: Number(x.commissionToAmount),
				})),
				appGenerationPaginate(totalCount, query.page, query.limit),
			),
		);
	}

	generateFilterByQuery(query: DealsListQueryDto, deleted = false): Prisma.DealsWhereInput {
		let where: Prisma.DealsWhereInput = {};
		where = generateDefaultQueryFilters<any, Prisma.DealsWhereInput>(
			query,
			where,
			["status", "companyId", "userId"],
			[],
			{
				status: deleted ? DealsStatus.DELETED : {notIn: [DealsStatus.DELETED]},
			},
		);
		return where;
	}

	calculateDealAmountsNew(
		amountFrom: number,
		currencyFromId: number,
		currencyFromIsMain: boolean,
		amountTo: number,
		currencyToId: number,
		currencyToIsMain: boolean,
		commissionSeller: number,
		commissionBuyer: number,
		payedBy: OrderPayedBy,
	) {
		const result = {
			amountFrom: amountFrom,
			currencyFromId: currencyFromId,
			currencyFromIsMain: currencyFromIsMain,
			commissionFrom: commissionSeller,
			commissionFromCurrencyId: currencyFromId,
			amountTo: amountTo,
			currencyToId: currencyToId,
			currencyToIsMain: currencyToIsMain,
			commissionTo: commissionBuyer,
			commissionToCurrencyId: currencyToId,
		};

		// IF FROM CURRENCY IS NOT MAIN AND TO CURRENCY IS MAIN
		// IF FROM AND TO CURRENCY IS MAIN. COMMISSION BY BUYER
		if (payedBy === OrderPayedBy.BUYER) {
			result.commissionTo = new BigNumber(amountFrom)
				.dividedBy(100)
				.multipliedBy(commissionBuyer)
				.toNumber();
			result.commissionFrom = new BigNumber(amountFrom)
				.dividedBy(new BigNumber(100).plus(commissionSeller).toNumber())
				.multipliedBy(commissionSeller)
				.toNumber();
			result.commissionFromCurrencyId = currencyFromId;
			result.commissionToCurrencyId = currencyFromId;
		} else {
			result.commissionFrom = new BigNumber(amountTo)
				.dividedBy(100)
				.multipliedBy(new BigNumber(100).plus(commissionSeller).toNumber())
				.minus(amountTo)
				.toNumber();
			result.commissionTo = new BigNumber(amountTo)
				.dividedBy(new BigNumber(100).plus(commissionBuyer))
				.multipliedBy(100)
				.minus(amountTo)
				.abs()
				.toNumber();
			result.commissionFromCurrencyId = currencyToId;
			result.commissionToCurrencyId = currencyToId;
		}

		return result;
	}

	async create(
		data: DealsCreateDto,
		balance: {available_balance: number},
	): Promise<IServiceResponse> {
		try {
			const balanceCheckFailText = `На вашем балансе недостаточно средств. Пожалуйста, пополните баланс в разделе 'Активы', чтобы продолжить выполнение операций.`;
			const order = await this.orderService.getById(data.orderId);
			const commissionBuyer = await this.commissionService.getCurrentCommissionByCompanyId(
				data.companyId,
			);
			const commissionSeller = await this.commissionService.getCurrentCommissionByCompanyId(
				order.data.companyId,
			);
			const calc = this.calculateDealAmountsNew(
				data.amountFrom,
				data.currencyFromId,
				order.data.currencyTo.isMain,
				data.amountTo,
				data.currencyToId,
				order.data.currencyFrom.isMain,
				commissionSeller.data.commissionFrom,
				commissionBuyer.data.commissionTo,
				data.payedBy,
			);
			// console.log(data);
			// console.log(balance);
			console.log(calc);
			console.log("payedBy: ", data.payedBy);

			if (data.payedBy === OrderPayedBy.BUYER) {
				if (
					!new BigNumber(calc.amountFrom).plus(calc.commissionTo).lte(balance.available_balance)
				) {
					throw new HttpException(
						appGenerateResponse(null, [balanceCheckFailText], HttpStatus.BAD_REQUEST),
						HttpStatus.BAD_REQUEST,
					);
				}
			}

			// throw new HttpException(
			// 	appGenerateResponse(null, ["TEST IN DEAL CREATE"], HttpStatus.BAD_REQUEST),
			// 	HttpStatus.BAD_REQUEST,
			// );

			const result = await this.model.create({
				data: {
					payedBy: data.payedBy,
					status: data.status,
					orderId: data.orderId,
					userId: data.userId,
					companyId: data.companyId,
					expiredAt: data.expiredAt,
					confirmBuyer: false,
					confirmSeller: false,
					buyerPrivateStatus: data.buyerPrivateStatus,
					sellerPrivateStatus: data.sellerPrivateStatus,
					rate: data.rate,
					amountFrom: calc.amountFrom,
					currencyFromId: data.currencyFromId,
					amountTo: calc.amountTo,
					currencyToId: data.currencyToId,
					commissionFromId: commissionSeller.data.id,
					commissionFromAmount: calc.commissionFrom,
					commissionFromCurrencyId: calc.commissionFromCurrencyId,
					commissionToId: commissionBuyer.data.id,
					commissionToAmount: calc.commissionTo,
					commissionToCurrencyId: calc.commissionToCurrencyId,
				},
			});

			if (!!order.data.autoReplyText) {
				await this.setAutoMessageFromDeal({
					status: DefaultStatus.ACTIVE,
					dealId: result.id,
					companyId: order.data.companyId as number,
					userId: order.data.userId as number,
					text: order.data.autoReplyText as string,
				});
			}

			if (data.payedBy === OrderPayedBy.BUYER) {
				await this.companyBalanceService.frozenBalanceFromDeal(
					result.id,
					data.orderId,
					data.companyId,
					calc.amountFrom,
					calc.currencyFromId,
				);
				await this.companyBalanceService.frozenBalanceFromDeal(
					result.id,
					data.orderId,
					data.companyId,
					calc.commissionTo,
					calc.currencyToId,
				);
			}

			return appGenerateResponse({id: result.id});
		} catch (e) {
			appCheckDbError(e, data);
			throw e;
		}
	}

	async getById(id: number, deleted = false): Promise<IServiceResponse> {
		const result = await this.model.findUnique({
			include: {
				commissionFrom: {select: {commissionFrom: true, commissionTo: true}},
				commissionTo: {select: {commissionFrom: true, commissionTo: true}},
				currencyFrom: {select: {id: true, code: true, isMain: true}},
				currencyTo: {select: {id: true, code: true, isMain: true}},
				commissionFromCurrency: {select: {id: true, code: true, isMain: true}},
				commissionToCurrency: {select: {id: true, code: true, isMain: true}},
				company: {
					select: {
						title: true,
					},
				},
				user: {
					select: {
						firstName: true,
						lastName: true,
					},
				},
				order: {
					select: {
						id: true,
						amountFrom: true,
						payedBy: true,
						rate: true,
						userId: true,
						companyId: true,
						company: {
							select: {
								title: true,
							},
						},
						user: {
							select: {
								firstName: true,
								lastName: true,
							},
						},
						currencyFrom: {select: {id: true, code: true, isMain: true}},
						currencyFromId: true,
						currencyTo: {select: {id: true, code: true, isMain: true}},
						currencyToId: true,
					},
				},
				chat: {
					select: {
						id: true,
						companyId: true,
						user: {
							select: {
								firstName: true,
								lastName: true,
							},
						},
						text: true,
						fileUrl: true,
						createdAt: true,
					},
				},
				logs: {
					select: {
						id: true,
						type: true,
						company: {
							select: {
								title: true,
							},
						},
						user: {
							select: {
								username: true,
								firstName: true,
								lastName: true,
							},
						},
						text: true,
						createdAt: true,
					},
					orderBy: {createdAt: Prisma.SortOrder.asc},
				},
			},
			where: {id, status: deleted ? DealsStatus.DELETED : {notIn: [DealsStatus.DELETED]}},
		});

		if (!result) {
			throw new HttpException(
				appGenerateResponse(null, ["Content does not found!"], HttpStatus.NOT_FOUND),
				HttpStatus.NOT_FOUND,
			);
		}

		return appGenerateResponse(result);
	}

	async update(id: number, data: DealsUpdateDto, deleted = false): Promise<IServiceResponse> {
		const deal = await this.getById(id, deleted);
		try {
			if (
				[
					DealsStatus.DELETED,
					DealsStatus.CANCELED_BY_SELLER,
					DealsStatus.CANCELED_BY_BUYER,
				].includes(data.status)
			) {
				await this.companyBalanceService.clearBalanceFromDealId(id);
			}
			if (
				deal.data.confirmBuyer &&
				deal.data.confirmSeller &&
				deal.data.status === DealsStatus.ACTIVE &&
				!!data.status
			) {
				const buyerUser = await this.userService.getClientById(deal.data.userId);
				const sellerUser = await this.userService.getClientById(deal.data.order.userId);

				// console.log(deal.data);

				if (data.status === DealsStatus.CONFIRMED) {
					// buyer balance update
					await this.companyBalanceService.creditAndDepositBuyerBalanceFromDeal(
						id,
						deal.data.orderId,
						deal.data.companyId,
						Number(deal.data.amountTo),
						deal.data.currencyTo.id,
						deal.data.currencyTo.isMain,
						Number(deal.data.amountFrom),
						deal.data.currencyFrom.id,
						deal.data.currencyFrom.isMain,
						Number(deal.data.commissionToAmount),
						deal.data.commissionToCurrencyId,
					);

					// seller balance update
					await this.companyBalanceService.creditAndDepositSellerBalanceFromDeal(
						id,
						deal.data.orderId,
						deal.data.order.companyId,
						Number(deal.data.amountFrom),
						deal.data.currencyFrom.id,
						deal.data.currencyFrom.isMain,
						Number(deal.data.amountTo),
						deal.data.currencyTo.id,
						deal.data.currencyTo.isMain,
						Number(deal.data.commissionFromAmount),
						deal.data.commissionFromCurrencyId,
					);

					// throw new HttpException(
					// 	appGenerateResponse(null, ["TEST"], HttpStatus.BAD_REQUEST),
					// 	HttpStatus.BAD_REQUEST,
					// );

					await this.orderService.checkOrderAvailableAmountById(deal.data.orderId);

					await this.notificationService.sendNotification(
						NotificationType.DEAL_CONFIRMED_BY_MODERATION,
						buyerUser,
						{id},
					);

					await this.notificationService.sendNotification(
						NotificationType.DEAL_CONFIRMED_BY_MODERATION,
						sellerUser,
						{id},
					);

					await this.rmqService.sendMessage(RABBITMQ_SERVICE_LOG, RMQ_EMITS.ADD_DEAL_LOG, {
						type: DealLogsType.SUCCESS,
						dealId: id,
						userId: this.request.user.id,
						companyId: null,
						text: "Сделка успешно завершена",
					});
				} else {
					await this.notificationService.sendNotification(
						NotificationType.DEAL_CANCELED_BY_MODERATION,
						buyerUser,
						{id},
					);

					await this.notificationService.sendNotification(
						NotificationType.DEAL_CANCELED_BY_MODERATION,
						sellerUser,
						{id},
					);

					await this.rmqService.sendMessage(RABBITMQ_SERVICE_LOG, RMQ_EMITS.ADD_DEAL_LOG, {
						type: DealLogsType.DANGER,
						dealId: id,
						userId: this.request.user.id,
						companyId: null,
						text: "Сделка отменено модератором",
					});
				}

				// throw new HttpException(
				// 	appGenerateResponse(null, ["TEST"], HttpStatus.BAD_REQUEST),
				// 	HttpStatus.BAD_REQUEST,
				// );
			}

			if (deal.data.status === DealsStatus.ACTIVE) {
				if (data.confirmBuyer) {
					if (deal.data.confirmSeller) {
						data.payReceivedMinute = getSecondByDate(deal.data.createdAt);
					} else {
						data.paySentMinute = getSecondByDate(deal.data.createdAt);
					}
				} else if (data.confirmSeller) {
					if (deal.data.confirmBuyer) {
						data.payReceivedMinute = getSecondByDate(deal.data.createdAt);
					} else {
						data.paySentMinute = getSecondByDate(deal.data.createdAt);
					}
				}
			}

			const result = await this.model.update({
				where: {id},
				data,
			});

			return appGenerateResponse({
				id: result.id,
				wsIds: [deal.data.userId, deal.data.order.userId],
			});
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
			await this.update(id, {status: DealsStatus.DELETED});
			return appGenerateResponse({id});
		}
	}

	async restore(id: number): Promise<IServiceResponse<any>> {
		await this.update(id, {status: DealsStatus.ACTIVE}, true);
		return appGenerateResponse({id});
	}
}
