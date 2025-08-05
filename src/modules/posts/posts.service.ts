import {HttpException, HttpStatus, Injectable} from "@nestjs/common";
import {PrismaService} from "../prisma/prisma.service";
import {
	appCheckDbError,
	appGenerateCrudListResponse,
	appGenerateResponse,
	appGenerateUrlByString,
	appGenerationPaginate,
	DefaultStatus,
	IAnyObject,
	ICrudListResponse,
	IServiceResponse,
	PostType,
} from "@/types/global";
import {Prisma} from "@prisma/client";
import {generateDefaultQueryFilters} from "@/types/global/db.helpers";
import {PostsCreateDto, PostsListQueryDto, PostsUpdateDto} from "@/types/posts";

@Injectable()
export class PostsService {
	private model: Prisma.PostsDelegate<any>;

	constructor(private readonly prisma: PrismaService) {
		this.model = this.prisma.posts;
	}

	async webGetPageByUrl(url) {
		const result = await this.model.findFirst({
			select: {
				url: true,
				title: true,
				image: true,
				text: true,
				language: true,
			},
			where: {
				status: DefaultStatus.ACTIVE,
				type: PostType.PAGE,
				url,
			},
		});
		if (!!result) {
			return appGenerateResponse(result);
		} else {
			throw new HttpException(
				appGenerateResponse(null, ["Content does not found!"], HttpStatus.NOT_FOUND),
				HttpStatus.NOT_FOUND,
			);
		}
	}

	async webGetFaqs() {
		const result = await this.model.findMany({
			select: {
				title: true,
				group: true,
				text: true,
				language: true,
			},
			where: {
				status: DefaultStatus.ACTIVE,
				type: PostType.FAQ,
			},
			orderBy: {id: Prisma.SortOrder.asc},
		});
		return appGenerateResponse(result);
	}

	async getListByPagination(
		query: PostsListQueryDto,
		deleted = false,
	): Promise<IServiceResponse<ICrudListResponse<IAnyObject>>> {
		const filter: Prisma.PostsWhereInput = this.generateFilterByQuery(query, deleted);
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

	generateFilterByQuery(query: PostsListQueryDto, deleted = false): Prisma.PostsWhereInput {
		let where: Prisma.PostsWhereInput = {};
		where = generateDefaultQueryFilters<any, Prisma.PostsWhereInput>(
			query,
			where,
			["status", "type"],
			["title"],
			{
				status: deleted ? DefaultStatus.DELETED : {notIn: [DefaultStatus.DELETED]},
			},
		);
		return where;
	}

	async create(data: PostsCreateDto): Promise<IServiceResponse<IAnyObject>> {
		try {
			const result = await this.model.create({
				data: {
					...data,
					orderNumber: !!data.orderNumber ? data.orderNumber : null,
					url: !!data.url ? data.url : appGenerateUrlByString(data.title),
				},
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
		data: PostsUpdateDto,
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
