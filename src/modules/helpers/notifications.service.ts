import {forwardRef, HttpStatus, Inject, Injectable} from "@nestjs/common";
import {Prisma} from "@prisma/client";
import {PrismaService} from "@/modules/prisma/prisma.service";
import {
	appCheckDbError,
	appGenerateCrudListResponse,
	appGenerateResponse,
	appGenerationPaginate,
	generateDefaultQueryFilters,
	IAnyObject,
	ICrudListResponse,
	IServiceResponse,
} from "@/types/global";
import {RpcException} from "@nestjs/microservices";
import {
	NotificationsCreateDto,
	NotificationsListQueryDto,
	NotificationsUpdateDto,
	NotificationType,
} from "@/types/notifications";
import {NotificationTextService} from "@/modules/helpers/notification-text.service";
import {MailService} from "@/modules/helpers/mail.service";
import {CompaniesService} from "@/modules/companies/companies.service";
import {UsersService} from "@/modules/users/users.service";

@Injectable()
export class NotificationsService {
	private model: Prisma.NotificationsDelegate<any>;
	private modelRead: Prisma.NotificationsReadDelegate<any>;

	constructor(
		private readonly prisma: PrismaService,
		private readonly mailService: MailService,
		private readonly notificationTextService: NotificationTextService,
		private readonly userService: UsersService,
		@Inject(forwardRef(() => CompaniesService))
		private readonly companyService: CompaniesService,
	) {
		this.model = this.prisma.notifications;
		this.modelRead = this.prisma.notificationsRead;
	}

	async getClientNotifications(query: NotificationsListQueryDto, userId: number) {
		const clientUser = await this.userService.getClientById(userId);
		const filter: Prisma.NotificationsWhereInput = this.generateFilterByQuery(query);

		filter.AND = [];
		if (!!clientUser.companyId) {
			filter.AND.push({
				OR: [{companyId: clientUser.companyId}, {companyId: null}],
			});
		} else {
			filter.AND.push({companyId: null});
		}
		if (query.unRead) {
			filter.AND.push({
				read: {none: {}},
			});
		}

		const totalCount = await this.model.count({
			where: filter,
		});

		const totalUnReadCount = await this.model.count({
			where: {
				...filter,
				read: {none: {}},
			},
		});

		const result = await this.model.findMany({
			select: {
				id: true,
				sendToMail: true,
				title: true,
				text: true,
				imageUrl: true,
				read: !!clientUser.companyId
					? {
							select: {companyId: true},
							where: {companyId: clientUser.companyId},
							take: 1,
					  }
					: false,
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
					isRead: !!x.read && x.read.length > 0,
					read: undefined,
				})),
				appGenerationPaginate(totalCount, query.page, query.limit),
				{
					unread_count: totalUnReadCount,
				},
			),
		);
	}

	async readClientNotificationById(id: number, userId: number) {
		const clientUser = await this.userService.getClientById(userId);
		const result = await this.model.findUnique({
			select: {
				companyId: true,
				read: {
					select: {companyId: true},
					where: {companyId: clientUser.companyId},
					take: 1,
				},
			},
			where: {id},
		});
		if (
			!!result &&
			result.read.length === 0 &&
			(!result.companyId || result.companyId === clientUser.companyId)
		) {
			await this.modelRead.create({
				data: {notificationId: id, companyId: clientUser.companyId},
			});
		}
		return appGenerateResponse();
	}

	async readClientNotificationsAll(userId: number) {
		const clientUser = await this.userService.getClientById(userId);
		const filter = {
			AND: [],
		};
		if (!!clientUser.companyId) {
			filter.AND.push({
				OR: [{companyId: clientUser.companyId}, {companyId: null}],
			});
		} else {
			filter.AND.push({companyId: null});
		}
		const result = await this.model.findMany({
			select: {
				id: true,
				title: true,
			},
			where: {
				...filter,
				read: {none: {}},
			},
		});
		if (result.length > 0) {
			await this.modelRead.createMany({
				data: result.map((x) => ({
					notificationId: x.id,
					companyId: clientUser.companyId,
				})),
			});
		}
		return appGenerateResponse();
	}

	async sendNotification(
		type: NotificationType,
		user: IAnyObject,
		params: IAnyObject = {},
		sendMail: boolean = true,
		saveDb: boolean = true,
	): Promise<void> {
		// console.log("sendNotification - NotificationTextService:", this.notificationTextService);
		const notification = await this.notificationTextService.generateTextByType(type, user, params);
		if (!!notification) {
			if (sendMail) {
				console.log(`${user.email}: ${type}`, sendMail, saveDb);
				await this.mailService.sendMail(user.email, notification.subject, notification.text);
			}

			if (saveDb) {
				await this.model.create({
					data: {
						title: notification.subject,
						userId: user.id,
						companyId: user.companyId,
						sendToMail: true,
						text: notification.text,
					},
				});
			}
		}
	}

	async sendNotificationByCompanyId(
		type: NotificationType,
		companyId: number,
		params: IAnyObject = {},
		sendMail: boolean = true,
		saveDb: boolean = true,
	): Promise<void> {
		const clientUser = await this.userService.getClientsByCompanyId(companyId);
		for (const user of clientUser) {
			await this.sendNotification(type, user, params, sendMail, saveDb);
		}
	}

	async sendNotificationsByEmails(users: IAnyObject[], title: string, text: string) {
		for (const user of users) {
			await this.mailService.sendMail(
				user.email,
				title,
				this.notificationTextService.generateDefaultTemplate(user, `<p>${text}</p>`),
			);
		}
	}

	async getListByPagination(
		query: NotificationsListQueryDto,
	): Promise<IServiceResponse<ICrudListResponse<IAnyObject>>> {
		const filter: Prisma.NotificationsWhereInput = this.generateFilterByQuery(query);
		const totalCount = await this.model.count({
			where: filter,
		});

		const result = await this.model.findMany({
			select: {
				id: true,
				sendToMail: true,
				user: {
					select: {
						firstName: true,
						lastName: true,
					},
				},
				company: {
					select: {
						title: true,
					},
				},
				title: true,
				text: true,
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

	generateFilterByQuery(query: NotificationsListQueryDto): Prisma.NotificationsWhereInput {
		let where: Prisma.NotificationsWhereInput = {};
		where = generateDefaultQueryFilters<any, Prisma.NotificationsWhereInput>(
			query,
			where,
			["companyId", "userId", "sendToMail"],
			["title"],
		);
		return where;
	}

	async create(data: NotificationsCreateDto): Promise<IServiceResponse> {
		try {
			const companyUsers = !!data.companyId
				? await this.companyService.getCompanyUsersByCompanyId(data.companyId)
				: [];
			if (companyUsers.length === 0) {
				data.companyId = undefined;
				data.sendToMail = false;
			} else {
				data.sendToMail = true;
			}
			const result = await this.model.create({
				data,
			});

			if (companyUsers.length > 0 && data.sendToMail) {
				await this.sendNotificationsByEmails(companyUsers, data.title, data.text);
			}

			return appGenerateResponse({id: result.id});
		} catch (e) {
			appCheckDbError(e, data);
			throw e;
		}
	}

	async getById(id: number): Promise<IServiceResponse> {
		const result = await this.model.findUnique({
			include: {
				user: {
					select: {
						firstName: true,
						lastName: true,
					},
				},
				company: {
					select: {
						title: true,
					},
				},
			},
			where: {id},
		});

		if (!result) {
			throw new RpcException(
				appGenerateResponse(null, ["Content does not found!"], HttpStatus.NOT_FOUND),
			);
		}

		return appGenerateResponse(result);
	}

	async update(id: number, data: NotificationsUpdateDto): Promise<IServiceResponse> {
		await this.getById(id);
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

	async delete(id: number): Promise<IServiceResponse> {
		await this.model.delete({where: {id}});
		return appGenerateResponse({id});
	}
}
