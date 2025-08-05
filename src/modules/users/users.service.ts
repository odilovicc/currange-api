import {HttpException, HttpStatus, Injectable} from "@nestjs/common";
import {
	appCheckDbError,
	appGenerateCrudListResponse,
	appGenerateResponse,
	appGenerationPaginate,
	DefaultStatus,
	generateDefaultQueryFilters,
	generateRandomString,
	IAnyObject,
	ICrudListResponse,
	IServiceResponse,
} from "@/types/global";
import {Prisma} from "@prisma/client";
import {UserRolesEnum, UsersCreateDto, UsersListQueryDto, UsersUpdateDto} from "@/types/users";
import {PrismaService} from "@/modules/prisma/prisma.service";
import {compare, genSalt, hash} from "bcrypt";
import {OrderStatus} from "@/types/orders";

@Injectable()
export class UsersService {
	private model: Prisma.UsersDelegate<any>;

	constructor(private readonly prisma: PrismaService) {
		this.model = this.prisma.users;
	}

	async getUserByEmail(email: string) {
		return this.model.findUnique({
			where: {email},
		});
	}

	async getClientByEmail(email: string) {
		return this.model.findFirst({
			where: {
				email,
				roleId: {in: [UserRolesEnum.CLIENT_ADMIN, UserRolesEnum.CLIENT_USER]},
			},
		});
	}

	async checkClientByUsername(username: string) {
		return this.model.findUnique({
			select: {id: true, roleId: true},
			where: {username},
		});
	}

	async getClientById(id: number) {
		const result = await this.model.findFirst({
			select: {
				id: true,
				roleId: true,
				companyId: true,
				status: true,
				firstName: true,
				lastName: true,
				middleName: true,
				username: true,
				phone: true,
				photo: true,
				email: true,
				company: {
					select: {
						id: true,
						status: true,
						title: true,
						isPrivate: true,
					},
					where: {
						status: DefaultStatus.ACTIVE,
					},
				},
			},
			where: {
				id,
				roleId: {in: [UserRolesEnum.CLIENT_ADMIN, UserRolesEnum.CLIENT_USER]},
			},
		});
		if (!result) {
			return null;
		}
		if (!result.company) {
			result.companyId = null;
		}
		return result;
	}

	async getClientsByCompanyId(companyId: number) {
		return this.model.findMany({
			select: {
				id: true,
				roleId: true,
				companyId: true,
				status: true,
				firstName: true,
				lastName: true,
				middleName: true,
				username: true,
				phone: true,
				photo: true,
				email: true,
				company: {
					select: {
						id: true,
						status: true,
						title: true,
						isPrivate: true,
					},
				},
			},
			where: {
				companyId,
				roleId: {in: [UserRolesEnum.CLIENT_ADMIN, UserRolesEnum.CLIENT_USER]},
			},
		});
	}

	async checkClientOldPassword(id: number, password: string) {
		const user = await this.model.findFirst({
			select: {
				password: true,
			},
			where: {
				id,
				roleId: {in: [UserRolesEnum.CLIENT_ADMIN, UserRolesEnum.CLIENT_USER]},
			},
		});
		return await compare(password, user.password);
	}

	async setClientCompany(companyId: number, userId: number) {
		return this.update(userId, {
			companyId,
		});
	}

	async getClientByToken(checkToken: string) {
		return this.model.findFirst({
			where: {
				checkToken,
				status: DefaultStatus.ACTIVE,
				roleId: {in: [UserRolesEnum.CLIENT_ADMIN, UserRolesEnum.CLIENT_USER]},
			},
		});
	}

	async signUpUserByEmail(email: string, password: string) {
		try {
			const checkToken = generateRandomString(128);
			const result = await this.prisma.users.create({
				data: {
					roleId: UserRolesEnum.CLIENT_USER,
					status: DefaultStatus.INACTIVE,
					email,
					firstName: "USER",
					password: await this.generatePassword(password),
					checkToken,
				},
			});
			await this.update(result.id, {
				lastName: `${result.id}`,
				username: `user_${result.id}`,
			});

			return result.checkToken;
		} catch (e) {
			appCheckDbError(e, {email});
			throw e;
		}
	}

	async createTokenForRecoverPassword(email: string) {
		try {
			const checkToken = generateRandomString(128);
			const result = await this.prisma.users.update({
				where: {email},
				data: {checkToken},
			});
			return result.checkToken;
		} catch (e) {
			appCheckDbError(e, {email});
			throw e;
		}
	}

	async updateUserPassword(id: number, password: string) {
		try {
			return await this.prisma.users.update({
				where: {id},
				data: {password: await this.generatePassword(password)},
			});
		} catch (e) {
			appCheckDbError(e, {id, password});
			throw e;
		}
	}

	async checkUserToken(checkToken: string, activate: boolean = false) {
		const result = await this.model.findFirst({
			where: {checkToken, status: DefaultStatus.INACTIVE},
		});

		if (!!result && activate) {
			await this.update(result.id, {status: DefaultStatus.ACTIVE});
		}

		return !!result;
	}

	async getListByPagination(
		query: UsersListQueryDto,
		deleted = false,
	): Promise<IServiceResponse<ICrudListResponse<IAnyObject>>> {
		const filter: Prisma.UsersWhereInput = this.generateFilterByQuery(query, deleted);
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
				result.map((user) => {
					delete user.password;
					return user;
				}),
				appGenerationPaginate(totalCount, query.page, query.limit),
			),
		);
	}

	generateFilterByQuery(query: UsersListQueryDto, deleted = false): Prisma.UsersWhereInput {
		let where: Prisma.UsersWhereInput = {};
		where = generateDefaultQueryFilters<any, Prisma.UsersWhereInput>(
			query,
			where,
			["roleId", "status"],
			["firstName", "lastName", "phone", "email", "username"],
			{
				// status: deleted ? DefaultStatus.DELETED : {notIn: [DefaultStatus.DELETED]},
			},
		);
		return where;
	}

	async create(data: UsersCreateDto): Promise<IServiceResponse<IAnyObject>> {
		try {
			if (!!data.password) {
				data.password = await this.generatePassword(data.password);
			}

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

		delete result.password;

		return appGenerateResponse(result);
	}

	async update(
		id: number,
		data: UsersUpdateDto,
		deleted = false,
	): Promise<IServiceResponse<IAnyObject>> {
		await this.getById(id, deleted);
		data.password = !!data.password ? await this.generatePassword(data.password) : undefined;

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
			const {data: user} = await this.getById(id);
			await this.update(id, {
				username: `del_${user.id}_${user.username}`,
				email: `del_${user.id}_${user.email}`,
				phone: !!user.phone ? `del_${user.id}_${user.phone}` : null,
				status: DefaultStatus.DELETED,
			});
			if (!!user.companyId) {
				await this.prisma.orders.updateMany({
					where: {
						userId: user.id,
						companyId: user.companyId,
					},
					data: {status: OrderStatus.INACTIVE},
				});
			}
			return appGenerateResponse({id});
		}
	}

	async restore(id: number): Promise<IServiceResponse<any>> {
		await this.update(id, {status: DefaultStatus.ACTIVE}, true);
		return appGenerateResponse({id});
	}

	async generatePassword(password: string): Promise<string> {
		const salt = await genSalt(12);
		return hash(password, salt);
	}
}
