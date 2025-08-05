import {
	Body,
	Controller,
	Delete,
	Get,
	HttpCode,
	HttpStatus,
	Inject,
	Param,
	ParseIntPipe,
	Post,
	Query,
	UseGuards,
} from "@nestjs/common";
import {ApiBearerAuth, ApiTags} from "@nestjs/swagger";
import {CLIENT_APP_ENDPOINT_PREFIX} from "@/config/configuration";
import {CompaniesService} from "@/modules/companies/companies.service";
import {
	CompaniesCreateDto,
	CompaniesListQueryDto,
	CompanyAccountsCreateDto,
	CompanyBalanceCreateDto,
	WebCompanyBalanceWithdrawDto,
} from "@/types/companies";
import {WebAuthGuard} from "@/guard/web-auth.guard";
import {CompanyBalanceService} from "@/modules/companies/company-balance.service";
import {CompanyAccountsService} from "@/modules/companies/company-accounts.service";
import {CommissionService} from "@/modules/commission/commission.service";
import {RecoverPasswordDto} from "@/types/auth/dto/recover-password.dto";
import {WebAuthService} from "@/modules/web/auth/web-auth.service";
import {ChangeUsernameDto, ChangeEmailDto, ChangeClientDataDto} from "@/types/auth";
import {NotificationsService} from "@/modules/helpers/notifications.service";
import {NotificationsListQueryDto} from "@/types/notifications";
import {REQUEST} from "@nestjs/core";
import {CustomRequest} from "@/types/global";

@ApiBearerAuth()
@UseGuards(WebAuthGuard)
@ApiTags(`${CLIENT_APP_ENDPOINT_PREFIX}/cabinet`)
@Controller("cabinet")
export class WebCabinetController {
	constructor(
		private readonly authService: WebAuthService,
		private readonly companyService: CompaniesService,
		private readonly companyBalanceService: CompanyBalanceService,
		private readonly companyAccountService: CompanyAccountsService,
		private readonly commissionService: CommissionService,
		private readonly notificationsService: NotificationsService,
		@Inject(REQUEST) private request: CustomRequest,
	) {}

	@HttpCode(HttpStatus.OK)
	@Get("check-verify")
	async checkVerification() {
		return this.companyService.webGetVerifyData();
	}

	@HttpCode(HttpStatus.OK)
	@Post("change-password")
	async changePassword(@Body() data: RecoverPasswordDto) {
		return this.authService.changeUserPassword(data);
	}

	@HttpCode(HttpStatus.OK)
	@Post("change-profile")
	async changeProfile(@Body() data: ChangeClientDataDto) {
		return this.authService.changeUserData(data);
	}

	@HttpCode(HttpStatus.OK)
	@Post("change-email")
	async changeEmail(@Body() data: ChangeEmailDto) {
		return this.authService.changeEmail(data);
	}

	@HttpCode(HttpStatus.OK)
	@Post("change-username")
	async changeUsername(@Body() data: ChangeUsernameDto) {
		return this.authService.changeUsername(data);
	}

	@HttpCode(HttpStatus.OK)
	@Post("change-private")
	async changePrivate() {
		return this.companyService.changeCompanyPrivateOption();
	}

	@HttpCode(HttpStatus.OK)
	@Get("commission")
	async getCommission() {
		return this.commissionService.webGetCurrentCommission();
	}

	@HttpCode(HttpStatus.OK)
	@Get("notifications")
	async getNotifications(@Query() query: NotificationsListQueryDto) {
		return this.notificationsService.getClientNotifications(query, this.request.user.id);
	}

	@HttpCode(HttpStatus.OK)
	@Post("notifications/read/all")
	async readNotificationsAll() {
		return this.notificationsService.readClientNotificationsAll(this.request.user.id);
	}

	@HttpCode(HttpStatus.OK)
	@Post("notifications/read/:id")
	async readNotificationById(@Param("id", ParseIntPipe) id: number) {
		return this.notificationsService.readClientNotificationById(id, this.request.user.id);
	}

	@HttpCode(HttpStatus.OK)
	@Get("company")
	async getCompany() {
		return await this.companyService.getCompany();
	}

	@HttpCode(HttpStatus.OK)
	@Delete("company")
	async deleteCompany() {
		return await this.companyService.deleteCompany();
	}

	@HttpCode(HttpStatus.CREATED)
	@Post("company")
	async setCompany(@Body() data: CompaniesCreateDto) {
		return await this.companyService.setCompany(data);
	}

	@HttpCode(HttpStatus.OK)
	@Get("active-accounts")
	async getActiveAllBankAccounts() {
		return await this.companyAccountService.webGetActiveAccounts();
	}

	// BANK ACCOUNTS
	@HttpCode(HttpStatus.OK)
	@Get("bank-account")
	async getBankAccounts() {
		return await this.companyAccountService.webGetAccounts();
	}

	@HttpCode(HttpStatus.OK)
	@Get("bank-account/:id")
	async getBankAccountById(@Param("id", ParseIntPipe) id: number) {
		return await this.companyAccountService.webGetAccountById(id);
	}

	@HttpCode(HttpStatus.OK)
	@Delete("bank-account/:id")
	async deleteBankAccountById(@Param("id", ParseIntPipe) id: number) {
		return await this.companyAccountService.webDeleteAccountById(id);
	}

	@HttpCode(HttpStatus.CREATED)
	@Post("bank-account")
	async setBankAccount(@Body() data: CompanyAccountsCreateDto) {
		return await this.companyAccountService.webSetAccount(data);
	}

	@HttpCode(HttpStatus.CREATED)
	@Post("bank-account/:id")
	async setBankAccountById(
		@Body() data: CompanyAccountsCreateDto,
		@Param("id", ParseIntPipe) id: number,
	) {
		return await this.companyAccountService.webSetAccount(data, id);
	}

	// COMPANY PARTNERS
	@HttpCode(HttpStatus.OK)
	@Get("partners")
	async getCompanyPartners(@Query() query: CompaniesListQueryDto) {
		return await this.companyService.webGetCompanyPartners(query);
	}

	@HttpCode(HttpStatus.OK)
	@Get("partners/:id")
	async getPartnerById(@Param("id", ParseIntPipe) id: number) {
		return await this.companyService.webGetCompanyPartnerById(id);
	}

	@HttpCode(HttpStatus.OK)
	@Delete("partners/:id")
	async deletePartnerById(@Param("id", ParseIntPipe) id: number) {
		return await this.companyService.webDeleteCompanyPartnerById(id);
	}

	@HttpCode(HttpStatus.CREATED)
	@Post("partners")
	async setParners(@Body() data: CompaniesCreateDto) {
		return await this.companyService.webSetCompanyPartner(data);
	}

	@HttpCode(HttpStatus.CREATED)
	@Post("partners/:id")
	async setPartnersById(@Body() data: CompaniesCreateDto, @Param("id", ParseIntPipe) id: number) {
		return await this.companyService.webSetCompanyPartner(data, id);
	}

	// PARTNER BANK ACCOUNTS
	@HttpCode(HttpStatus.OK)
	@Get("partner/:partner_id/bank-account")
	async getPartnerBankAccounts(@Param("partner_id", ParseIntPipe) partnerId: number) {
		return await this.companyAccountService.webGetAccounts(partnerId);
	}

	@HttpCode(HttpStatus.OK)
	@Get("partner/:partner_id/bank-account/:id")
	async getPartnerBankAccountById(
		@Param("partner_id", ParseIntPipe) partnerId: number,
		@Param("id", ParseIntPipe) id: number,
	) {
		return await this.companyAccountService.webGetAccountById(id, partnerId);
	}

	@HttpCode(HttpStatus.OK)
	@Delete("partner/:partner_id/bank-account/:id")
	async deletePartnerBankAccountById(
		@Param("partner_id", ParseIntPipe) partnerId: number,
		@Param("id", ParseIntPipe) id: number,
	) {
		return await this.companyAccountService.webDeleteAccountById(id, partnerId);
	}

	@HttpCode(HttpStatus.CREATED)
	@Post("partner/:partner_id/bank-account")
	async setPartnerBankAccount(
		@Body() data: CompanyAccountsCreateDto,
		@Param("partner_id", ParseIntPipe) partnerId: number,
	) {
		return await this.companyAccountService.webSetAccount(data, null, partnerId);
	}

	@HttpCode(HttpStatus.CREATED)
	@Post("partner/:partner_id/bank-account/:id")
	async setPartnerBankAccountById(
		@Body() data: CompanyAccountsCreateDto,
		@Param("partner_id", ParseIntPipe) partnerId: number,
		@Param("id", ParseIntPipe) id: number,
	) {
		return await this.companyAccountService.webSetAccount(data, id, partnerId);
	}

	// BALANCE
	@HttpCode(HttpStatus.OK)
	@Get("get-balance")
	async getBalance() {
		return await this.companyBalanceService.webGetBalance();
	}

	@HttpCode(HttpStatus.CREATED)
	@Post("set-balance")
	async setBalance(@Body() data: CompanyBalanceCreateDto) {
		return await this.companyBalanceService.webSetBalance(data);
	}

	@HttpCode(HttpStatus.CREATED)
	@Post("withdrawal")
	async withdrawalBalance(@Body() data: WebCompanyBalanceWithdrawDto) {
		return await this.companyBalanceService.webWithdrawalBalance(data);
	}
}
