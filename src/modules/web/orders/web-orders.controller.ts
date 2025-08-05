import {
	Body,
	Controller,
	Delete,
	Get,
	HttpCode,
	HttpStatus,
	Param,
	ParseIntPipe,
	Post,
	Query,
	UseGuards,
} from "@nestjs/common";
import {ApiBearerAuth, ApiBody, ApiTags} from "@nestjs/swagger";
import {CLIENT_APP_ENDPOINT_PREFIX} from "@/config/configuration";
import {OrdersCreateDto, OrderStatus, WebOrdersQueryDto} from "@/types/orders";
import {WebAuthGuard} from "@/guard/web-auth.guard";
import {OrdersService} from "@/modules/orders/orders.service";
import {WebNewOrderConfirmDto} from "@/types/orders/dto/web-new-order-confirm.dto";
import {WebAuthCheckGuard} from "@/guard/web-auth-check.guard";

@ApiTags(`${CLIENT_APP_ENDPOINT_PREFIX}/orders`)
@Controller("orders")
export class WebOrdersController {
	constructor(private readonly ordersService: OrdersService) {}

	@ApiBearerAuth()
	@UseGuards(WebAuthCheckGuard)
	@HttpCode(HttpStatus.OK)
	@Get()
	async getOrders(@Query() query: WebOrdersQueryDto) {
		query.status = OrderStatus.CONFIRMED;
		return this.ordersService.webGetOrdersByFilter(query);
	}

	@ApiBearerAuth()
	@UseGuards(WebAuthGuard)
	@HttpCode(HttpStatus.OK)
	@Get("my-orders")
	async getCompanyOrders(@Query() query: WebOrdersQueryDto) {
		return this.ordersService.webGetOrdersByFilter(query, true);
	}

	@HttpCode(HttpStatus.OK)
	@Get(":id")
	async getOrderById(@Param("id", ParseIntPipe) id: number) {
		return this.ordersService.webGetOrderById(id);
	}

	@HttpCode(HttpStatus.OK)
	@Post(":id/inactive")
	async inactiveOrderById(@Param("id", ParseIntPipe) id: number) {
		return this.ordersService.webInactiveOrderById(id);
	}

	@HttpCode(HttpStatus.OK)
	@Post(":id/active")
	async activeOrderById(@Param("id", ParseIntPipe) id: number) {
		return this.ordersService.webActiveOrderById(id);
	}

	@HttpCode(HttpStatus.OK)
	@Delete(":id")
	async deleteOrderById(@Param("id", ParseIntPipe) id: number) {
		return this.ordersService.webDeleteOrderById(id);
	}

	@ApiBearerAuth()
	@UseGuards(WebAuthGuard)
	@ApiBody({type: OrdersCreateDto})
	@HttpCode(HttpStatus.CREATED)
	@Post("new-order")
	async newOrder(@Body() data: OrdersCreateDto) {
		return this.ordersService.webCreateNewOrder(data);
	}

	@ApiBearerAuth()
	@UseGuards(WebAuthGuard)
	@ApiBody({type: WebNewOrderConfirmDto})
	@HttpCode(HttpStatus.OK)
	@Post("new-order/confirm")
	async newOrderConfirm(@Body() data: WebNewOrderConfirmDto) {
		return this.ordersService.webCreateNewOrderConfirm(data);
	}
}
