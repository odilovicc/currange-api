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
import {Prisma} from "@prisma/client";
import {
	ReviewsCreateDto,
	ReviewsListQueryDto,
	ReviewsStatus,
	ReviewsType,
	ReviewsUpdateDto,
} from "@/types/reviews";
import {PrismaService} from "@/modules/prisma/prisma.service";
import {REQUEST} from "@nestjs/core";
import {UsersService} from "@/modules/users/users.service";
import {DealsService} from "@/modules/deals/deals.service";

@Injectable()
export class ReviewsService {
	private model: Prisma.ReviewsDelegate<any>;

	constructor(
		private readonly prisma: PrismaService,
		@Inject(forwardRef(() => UsersService))
		private readonly userService: UsersService,
		@Inject(forwardRef(() => DealsService))
		private readonly dealsService: DealsService,
		@Inject(REQUEST) private request: CustomRequest,
	) {
		this.model = this.prisma.reviews;
	}

	async webGetCompanyReviewsByUserId(query: ReviewsListQueryDto, userId: number) {
		const user = await this.userService.getClientById(userId);
		if (!user || !user.companyId) {
			throw new HttpException(
				appGenerateResponse(null, ["Company not found."], HttpStatus.NOT_FOUND),
				HttpStatus.BAD_REQUEST,
			);
		}
		query.companyId = user.companyId;
		query.status = ReviewsStatus.CONFIRMED;
		query.authorId = undefined;
		query.moderatorId = undefined;
		return this.getListByPagination(query);
	}

	async webAddReview(data: ReviewsCreateDto) {
		const author = await this.userService.getClientById(this.request.user.id);
		const confirmedDealsCount = await this.dealsService.getConfirmedDealsCount(
			author.id,
			author.companyId,
			data.companyId,
		);
		const confirmedReviewCount = await this.prisma.reviews.count({
			where: {
				authorId: this.request.user.id,
				companyId: data.companyId,
				status: {
					in: [ReviewsStatus.CONFIRMED, ReviewsStatus.IN_MODERATION],
				},
			},
		});
		if (confirmedDealsCount <= confirmedReviewCount) {
			throw new HttpException(
				appGenerateResponse(
					null,
					[
						"Вы не можете оставить отзыв об этой компании, так как у вас нет завершённых сделок с ней.",
					],
					HttpStatus.NOT_FOUND,
				),
				HttpStatus.NOT_FOUND,
			);
		}
		try {
			const result = await this.prisma.reviews.create({
				data: {
					authorId: this.request.user.id,
					moderatorId: null,
					companyId: data.companyId,
					status: ReviewsStatus.IN_MODERATION,
					type: data.type,
					text: data.text,
				},
			});

			return appGenerateResponse({id: result.id});
		} catch (e) {
			appCheckDbError(e, data);
			throw e;
		}
	}

	async getReviewsStatisticByCompanyIds(companyIds: number[]) {
		const reviews = await this.model.groupBy({
			by: ["companyId", "type"],
			_count: {
				type: true,
			},
			where: {
				companyId: {
					in: companyIds,
				},
				status: ReviewsStatus.CONFIRMED,
			},
		});
		return companyIds.map((companyId) => {
			const positive = reviews
				.filter((r) => r.companyId === companyId && r.type === ReviewsType.POSITIVE)
				.reduce((sum, r) => sum + r._count.type, 0);

			const negative = reviews
				.filter((r) => r.companyId === companyId && r.type === ReviewsType.NEGATIVE)
				.reduce((sum, r) => sum + r._count.type, 0);

			return {
				companyId,
				positive,
				negative,
			};
		});
	}

	async getListByPagination(
		query: ReviewsListQueryDto,
		deleted = false,
	): Promise<IServiceResponse<ICrudListResponse<IAnyObject>>> {
		const filter: Prisma.ReviewsWhereInput = this.generateFilterByQuery(query, deleted);
		const totalCount = await this.model.count({where: filter});

		const result = await this.model.findMany({
			where: filter,
			include: {
				company: {select: {title: true}},
				author: {
					select: {
						id: true,
						firstName: true,
						lastName: true,
						username: true,
						photo: true,
						company: {
							select: {
								title: true,
							},
						},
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

	generateFilterByQuery(query: ReviewsListQueryDto, deleted = false): Prisma.ReviewsWhereInput {
		let where: Prisma.ReviewsWhereInput = {};
		where = generateDefaultQueryFilters<any, Prisma.ReviewsWhereInput>(
			query,
			where,
			["status", "type", "authorId", "companyId", "moderatorId"],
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
				author: {
					select: {
						id: true,
						firstName: true,
						lastName: true,
						username: true,
						company: {
							select: {
								title: true,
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

	async update(id: number, data: ReviewsUpdateDto): Promise<IServiceResponse> {
		data.moderatorId = this.request.user.id;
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
			await this.update(id, {status: ReviewsStatus.DELETED});
			return appGenerateResponse({id});
		}
	}

	async restore(id: number): Promise<IServiceResponse<any>> {
		await this.update(id, {status: ReviewsStatus.IN_MODERATION});
		return appGenerateResponse({id});
	}
}
