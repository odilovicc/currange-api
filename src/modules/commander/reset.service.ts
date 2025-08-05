import {Command, Console} from "nestjs-console";
import * as REGIONS from "@/data/regions.json";
import {DefaultStatus, getField, IAnyObject, RegionsType} from "@/types/global";
import {PrismaService} from "@/modules/prisma/prisma.service";

@Console({
	command: "reset",
	description: "Reset service for clear DB",
})
export class ResetService {
	constructor(private readonly prisma: PrismaService) {}

	@Command({
		command: "company-data",
		description: "Удалить все данные компании кроме самой компании",
	})
	async resetCompanyData() {
		const companyAccounts = await this.prisma.companyAccounts.deleteMany();
		const companyBalances = await this.prisma.companyBalance.deleteMany();

		console.log("companyAccounts: ", companyAccounts.count);
		console.log("companyBalances: ", companyBalances.count);
	}

	@Command({
		command: "actives",
		description: "Удалить все балансы",
	})
	async resetActives() {
		const actives = await this.prisma.companyBalance.deleteMany();
		console.log("actives: ", actives.count);
	}

	@Command({
		command: "orders",
		description: "Удалить все оредера",
	})
	async resetOrders() {
		const dealsChat = await this.prisma.dealsChat.deleteMany();
		const dealsAppeals = await this.prisma.dealsAppeals.deleteMany();
		const dealsLogs = await this.prisma.dealsLogs.deleteMany();
		const deals = await this.prisma.deals.deleteMany();
		const ordersPayMethods = await this.prisma.ordersPayMethods.deleteMany();
		const orders = await this.prisma.orders.deleteMany();
		const reviews = await this.prisma.reviews.deleteMany();
		const companyRate = await this.prisma.companyRate.deleteMany();
		const companyBalance = await this.prisma.companyBalance.deleteMany({
			where: {
				OR: [{orderId: {not: null}}, {dealId: {not: null}}],
			},
		});
		console.log("orders: ", orders.count);
		console.log("ordersPayMethods: ", ordersPayMethods.count);
		console.log("deals: ", deals.count);
		console.log("dealsChat: ", dealsChat.count);
		console.log("dealsAppeals: ", dealsAppeals.count);
		console.log("dealsLogs: ", dealsLogs.count);
		console.log("reviews: ", reviews.count);
		console.log("companyRate: ", companyRate.count);
		console.log("companyBalance: ", companyBalance.count);
	}

	@Command({
		command: "deals",
		description: "Удалить все сдеоки",
	})
	async resetDeals() {
		const dealsChat = await this.prisma.dealsChat.deleteMany();
		const dealsAppeals = await this.prisma.dealsAppeals.deleteMany();
		const dealsLogs = await this.prisma.dealsLogs.deleteMany();
		const deals = await this.prisma.deals.deleteMany();
		console.log("deals: ", deals.count);
		console.log("dealsChat: ", dealsChat.count);
		console.log("dealsAppeals: ", dealsAppeals.count);
		console.log("dealsLogs: ", dealsLogs.count);
	}

	@Command({
		command: "posts",
		description: "Удалить все посты",
	})
	async resetPosts() {
		const posts = await this.prisma.posts.deleteMany();
		console.log("posts: ", posts.count);
	}

	@Command({
		command: "regions",
		description: "Удалить все регионы кроме стран",
	})
	async resetRegions() {
		const regions = await this.prisma.regions.deleteMany({
			where: {
				parentId: {not: null},
				type: {not: RegionsType.COUNTRY},
			},
		});
		console.log("regions: ", regions.count);
	}
}
