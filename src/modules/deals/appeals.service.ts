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
	ListQueryDto,
} from "@/types/global";
import {Prisma} from "@prisma/client";
import {ReviewsListQueryDto, ReviewsStatus} from "@/types/reviews";
import {PrismaService} from "@/modules/prisma/prisma.service";
import {DealAppealStatus, DealsAppealItemDto} from "@/types/deals";
import {REQUEST} from "@nestjs/core";

@Injectable()
export class AppealsService {
	private model: Prisma.DealsAppealsDelegate<any>;
	private modelChat: Prisma.DealsChatDelegate<any>;

	constructor(
		private readonly prisma: PrismaService,
		@Inject(REQUEST) private request: CustomRequest,
	) {
		this.model = this.prisma.dealsAppeals;
		this.modelChat = this.prisma.dealsChat;
	}

	async setChat(appealId: number, data: DealsAppealItemDto) {
		const appeal = await this.model.findUnique({
			select: {id: true, dealId: true},
			where: {id: appealId},
		});
		const chatUserIds = await this.modelChat.groupBy({
			by: ["userId"],
			where: {
				dealId: data.dealId,
				status: DefaultStatus.ACTIVE,
			},
		});
		const userIds = chatUserIds.map((x) => x.userId);
		userIds.push(this.request.user.id);

		const result = await this.modelChat.create({
			data: {
				status: DefaultStatus.ACTIVE,
				appealId,
				dealId: appeal.dealId,
				userId: this.request.user.id as number,
				receiverId: data.receiverId,
				text: data.text,
			},
		});

		return {userIds, result};
	}

	async getListByPagination(
		query: ListQueryDto,
		deleted = false,
	): Promise<IServiceResponse<ICrudListResponse<IAnyObject>>> {
		const filter: Prisma.DealsAppealsWhereInput = this.generateFilterByQuery(query, deleted);
		const totalCount = await this.model.count({where: filter});

		const result = await this.model.findMany({
			where: filter,
			include: {
				company: {select: {title: true}},
				user: {
					select: {
						id: true,
						firstName: true,
						lastName: true,
						username: true,
					},
				},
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
		query: ReviewsListQueryDto,
		deleted = false,
	): Prisma.DealsAppealsWhereInput {
		let where: Prisma.DealsAppealsWhereInput = {};
		where = generateDefaultQueryFilters<any, Prisma.DealsAppealsWhereInput>(
			query,
			where,
			["status", "userId", "companyId", "dealId"],
			[],
			{
				status: deleted ? ReviewsStatus.DELETED : {notIn: [ReviewsStatus.DELETED]},
			},
		);
		return where;
	}

	async getById(id: number, deleted = false): Promise<IServiceResponse> {
		const result = await this.model.findUnique({
			include: {
				company: {select: {title: true}},
				user: {
					select: {
						id: true,
						firstName: true,
						lastName: true,
						username: true,
					},
				},
				deal: {
					select: {
						chat: {
							select: {
								id: true,
								companyId: true,
								appealId: true,
								receiverId: true,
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
							where: {status: DefaultStatus.ACTIVE},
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
								user: {
									select: {
										id: true,
										firstName: true,
										lastName: true,
										username: true,
									},
								},
							},
						},
					},
				},
			},
			where: {id, status: deleted ? ReviewsStatus.DELETED : {notIn: [ReviewsStatus.DELETED]}},
		});

		if (!result) {
			throw new HttpException(
				appGenerateResponse(null, ["Content does not found!"], HttpStatus.NOT_FOUND),
				HttpStatus.NOT_FOUND,
			);
		}

		return appGenerateResponse(result);
	}

	async update(id: number, data: IAnyObject): Promise<IServiceResponse> {
		try {
			await this.model.update({
				where: {id},
				data,
			});
			return appGenerateResponse({id});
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
			await this.update(id, {status: DealAppealStatus.DELETED});
			return appGenerateResponse({id});
		}
	}

	async restore(id: number): Promise<IServiceResponse<any>> {
		await this.update(id, {status: DealAppealStatus.NEW});
		return appGenerateResponse({id});
	}
}
