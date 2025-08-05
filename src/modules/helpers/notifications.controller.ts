import {
	Controller,
	Get,
	Post,
	Body,
	Param,
	Delete,
	HttpCode,
	HttpStatus,
	Query,
	ParseIntPipe,
	UseGuards,
	Put, Inject,
} from "@nestjs/common";
import {NotificationsService} from "./notifications.service";
import {ApiBearerAuth, ApiBody, ApiParam, ApiTags} from "@nestjs/swagger";
import {AuthGuard} from "@/guard/auth.guard";
import {
	NotificationsCreateDto,
	NotificationsListQueryDto,
	NotificationsUpdateDto,
} from "@/types/notifications";
import {CustomRequest, IAnyObject, ICrudListResponse, IServiceResponse} from "@/types/global";
import {REQUEST} from "@nestjs/core";
import {NotificationEventListener} from "@/modules/helpers/notification-event-listener";

@ApiBearerAuth()
@UseGuards(AuthGuard)
@ApiTags("notifications")
@Controller("notifications")
export class NotificationsController {
	constructor(
		private readonly notificationsService: NotificationsService,
		@Inject(REQUEST) private request: CustomRequest,
	) {}

	@HttpCode(HttpStatus.OK)
	@Get()
	async getListByPagination(
		@Query() query: NotificationsListQueryDto,
	): Promise<IServiceResponse<ICrudListResponse<IAnyObject>>> {
		return await this.notificationsService.getListByPagination(query);
	}

	@ApiParam({name: "id"})
	@HttpCode(HttpStatus.OK)
	@Get(":id")
	async getById(@Param("id", ParseIntPipe) id: number): Promise<IServiceResponse<IAnyObject>> {
		return await this.notificationsService.getById(id);
	}

	@ApiBody({type: NotificationsCreateDto})
	@HttpCode(HttpStatus.CREATED)
	@Post()
	async create(@Body() data: NotificationsCreateDto): Promise<IServiceResponse> {
		data.userId = this.request.user.id;
		return this.notificationsService.create(data);
	}

	@ApiBody({type: NotificationsUpdateDto})
	@HttpCode(HttpStatus.OK)
	@Put(":id")
	async update(
		@Param("id", ParseIntPipe) id: number,
		@Body() data: NotificationsUpdateDto,
	): Promise<IServiceResponse> {
		return await this.notificationsService.update(id, data);
	}

	@HttpCode(HttpStatus.OK)
	@Delete(":id")
	async delete(@Param("id", ParseIntPipe) id: number): Promise<IServiceResponse<any>> {
		return this.notificationsService.delete(id);
	}
}
