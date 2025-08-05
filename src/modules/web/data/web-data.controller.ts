import {Body, Controller, Get, HttpCode, HttpStatus, Param, Post, UseGuards} from "@nestjs/common";
import {ApiTags} from "@nestjs/swagger";
import {IServiceResponse} from "@/types/global/general";
import {CLIENT_APP_ENDPOINT_PREFIX} from "@/config/configuration";
import {RegionsService} from "@/modules/regions/regions.service";
import {BanksService} from "@/modules/banks/banks.service";
import {CurrencyService} from "@/modules/currency/currency.service";
import {PostsService} from "@/modules/posts/posts.service";
import {FeedbackCreateDto} from "@/types/feedback";
import {FeedbackService} from "@/modules/feedback/feedback.service";
import {Throttle} from "@nestjs/throttler";
import {AppThrottlerGuard} from "@/guard/app-throttler.guard";

@ApiTags(`${CLIENT_APP_ENDPOINT_PREFIX}/data`)
@Controller("data")
export class WebDataController {
	constructor(
		private readonly regionsService: RegionsService,
		private readonly banksService: BanksService,
		private readonly currenciesService: CurrencyService,
		private readonly postService: PostsService,
		private readonly feedbackService: FeedbackService,
	) {
	}

	@HttpCode(HttpStatus.OK)
	@Get("countries")
	async getCountryList(): Promise<IServiceResponse> {
		return await this.regionsService.getListByPagination({
			onlyCountry: true,
			all: true,
		});
	}

	@HttpCode(HttpStatus.OK)
	@Get("currencies")
	async getCurrencyList(): Promise<IServiceResponse> {
		return await this.currenciesService.getListByPagination({
			all: true,
		});
	}

	@HttpCode(HttpStatus.OK)
	@Get("banks")
	async getBanksList(): Promise<IServiceResponse> {
		return await this.banksService.getListByPagination({
			all: true,
		});
	}

	@HttpCode(HttpStatus.OK)
	@Get("page/:url")
	async getPageByUrl(@Param("url") url: string): Promise<any> {
		return await this.postService.webGetPageByUrl(url);
	}

	@HttpCode(HttpStatus.OK)
	@Get("faq")
	async getFaqs(): Promise<any> {
		return await this.postService.webGetFaqs();
	}

	@Throttle({default: {limit: 1, ttl: 60000}})
	@UseGuards(AppThrottlerGuard)
	@HttpCode(HttpStatus.OK)
	@Post("feedback")
	async setFeedback(@Body() data: FeedbackCreateDto): Promise<any> {
		return await this.feedbackService.webSetFeedback(data);
	}
}
