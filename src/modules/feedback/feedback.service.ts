import {HttpException, HttpStatus, Injectable} from "@nestjs/common";
import {PrismaService} from "../prisma/prisma.service";
import {
	appCheckDbError,
	appGenerateCrudListResponse,
	appGenerateResponse,
	appGenerationPaginate,
	DefaultStatus,
	IAnyObject,
	ICrudListResponse,
	IServiceResponse,
} from "@/types/global";
import {Prisma} from "@prisma/client";
import {generateDefaultQueryFilters} from "@/types/global/db.helpers";
import {FeedbackCreateDto, FeedbackListQueryDto, FeedbackUpdateDto} from "@/types/feedback";

@Injectable()
export class FeedbackService {
	private model: Prisma.FeedbackFormDelegate<any>;

	constructor(private readonly prisma: PrismaService) {
		this.model = this.prisma.feedbackForm;
	}

	async webSetFeedback(data: FeedbackCreateDto) {
		data.status = DefaultStatus.ACTIVE;
		return await this.create(data);
	}

	async getListByPagination(
		query: FeedbackListQueryDto,
		deleted = false,
	): Promise<IServiceResponse<ICrudListResponse<IAnyObject>>> {
		const filter: Prisma.FeedbackFormWhereInput = this.generateFilterByQuery(query, deleted);
		const totalCount = await this.model.count({
			where: filter,
		});

		const result = await this.model.findMany({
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
		query: FeedbackListQueryDto,
		deleted = false,
	): Prisma.FeedbackFormWhereInput {
		let where: Prisma.FeedbackFormWhereInput = {};
		where = generateDefaultQueryFilters<any, Prisma.FeedbackFormWhereInput>(
			query,
			where,
			["status"],
			["email"],
			{
				status: deleted ? DefaultStatus.DELETED : {notIn: [DefaultStatus.DELETED]},
			},
		);
		return where;
	}

	async create(data: FeedbackCreateDto): Promise<IServiceResponse> {
		try {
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
		data: FeedbackUpdateDto,
		deleted = false,
	): Promise<IServiceResponse<IAnyObject>> {
		await this.getById(id, deleted);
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
