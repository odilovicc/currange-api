import {
	Body,
	Controller,
	Get,
	HttpCode,
	HttpStatus,
	Param,
	ParseIntPipe,
	Post,
	Query,
	UseGuards,
} from "@nestjs/common";
import {ApiBearerAuth, ApiTags} from "@nestjs/swagger";
import {CLIENT_APP_ENDPOINT_PREFIX} from "@/config/configuration";
import {CompaniesService} from "@/modules/companies/companies.service";
import {ReviewsCreateDto, ReviewsListQueryDto} from "@/types/reviews";
import {ReviewsService} from "@/modules/reviews/reviews.service";
import {WebAuthGuard} from "@/guard/web-auth.guard";

@ApiTags(`${CLIENT_APP_ENDPOINT_PREFIX}/company`)
@Controller("company")
export class WebCompanyController {
	constructor(
		private readonly companiesService: CompaniesService,
		private readonly reviewsService: ReviewsService,
	) {}

	@HttpCode(HttpStatus.OK)
	@Get("get-by-user/:id")
	async getCompanyByUserById(@Param("id", ParseIntPipe) id: number) {
		return this.companiesService.webGetCompanyStatisticByUserId(id);
	}

	@HttpCode(HttpStatus.OK)
	@Get("get-by-user/:id/reviews")
	async getCompanyReviewsByUserById(
		@Param("id", ParseIntPipe) id: number,
		@Query() query: ReviewsListQueryDto,
	) {
		return this.reviewsService.webGetCompanyReviewsByUserId(query, id);
	}

	@ApiBearerAuth()
	@UseGuards(WebAuthGuard)
	@HttpCode(HttpStatus.OK)
	@Post(":id/leave-review")
	async addReview(@Body() data: ReviewsCreateDto, @Param("id", ParseIntPipe) companyId: number) {
		data.companyId = companyId;
		return this.reviewsService.webAddReview(data);
	}
}
