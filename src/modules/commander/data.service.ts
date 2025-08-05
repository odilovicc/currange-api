import {Command, Console} from "nestjs-console";
import * as REGIONS from "@/data/regions.json";
import {DefaultStatus, getField, IAnyObject, RegionsType} from "@/types/global";
import {PrismaService} from "@/modules/prisma/prisma.service";
import {CommissionType} from "@/types/commission";
import {CompanyBalanceStatus, CompanyBalanceType} from "@/types/companies";
import {OrderPayedBy, OrderStatus, OrderType} from "@/types/orders";
import BigNumber from "bignumber.js";

@Console({
	command: "data",
	description: "Data service for update DB",
})
export class DataService {
	constructor(private readonly prisma: PrismaService) {}

	@Command({
		command: "regions",
		description: "Add regions from JSON file",
	})
	async setRegionsFromFile() {
		const jsonData: IAnyObject[] = getField(REGIONS, "default", []);
		if (jsonData.length > 0) {
			const deleted = await this.prisma.regions.deleteMany();
			console.log("DELETE BEFORE SET: ", deleted);
			for (const i in jsonData) {
				const c = jsonData[i];
				const country = await this.prisma.regions.create({
					data: {
						type: RegionsType.COUNTRY,
						status: c.codeIso === "UZ" ? DefaultStatus.ACTIVE : DefaultStatus.INACTIVE,
						title: c.title,
						titleRu: c.titleRu,
						titleEn: c.titleEn,
						codeIso: c.codeIso,
						codeIso3: c.codeIso3,
						codePhone: c.codePhone,
					},
				});
				console.log("COUNTRY: ", c.codeIso, c.titleRu);
				/*if (Array.isArray(c.childs) && c.childs.length > 0) {
					console.log("HAS REGIONS: ", c.childs.length);
					for (const x in c.childs) {
						const r = c.childs[x];
						await this.prisma.regions.create({
							data: {
								parentId: country.id,
								type: RegionsType.REGION,
								status: DefaultStatus.ACTIVE,
								title: r.title,
								titleRu: r.titleRu,
								titleEn: r.titleEn,
								childs:
									r.childs.length > 0
										? {
												createMany: {
													data: r.childs.map((s) => ({
														type: RegionsType.STREET,
														status: DefaultStatus.ACTIVE,
														title: s.title,
														titleRu: s.titleRu,
														titleEn: s.titleEn,
													})),
												},
										  }
										: undefined,
							},
						});
					}
				}*/
			}
		} else {
			console.log("IMPORT JSON DATA ERROR");
		}
	}

	@Command({
		command: "regions-activate",
		description: "Activate all country",
	})
	async activateAllCountries() {
		const result = await this.prisma.regions.updateMany({
			where: {
				status: DefaultStatus.INACTIVE,
				type: RegionsType.COUNTRY,
			},
			data: {
				status: DefaultStatus.ACTIVE,
			},
		});
		console.log("UPDATED: ", result);
	}

	@Command({
		command: "fake-orders",
		description: "Add fake orders",
	})
	async addFakeOrders() {
		const companies = await this.prisma.companies.findMany({
			select: {
				id: true,
				title: true,
				users: {
					select: {id: true},
					where: {status: DefaultStatus.ACTIVE},
					take: 1,
				},
				commissions: {
					select: {id: true, commissionFrom: true, commissionTo: true},
					where: {
						status: DefaultStatus.ACTIVE,
						type: CommissionType.DEAL,
					},
				},
			},
			where: {
				status: DefaultStatus.ACTIVE,
			},
		});
		const currencies = await this.prisma.currencies.findMany({
			select: {id: true, code: true, isMain: true},
			where: {status: DefaultStatus.ACTIVE},
		});
		const mainCurrencies = currencies.filter((x) => x.isMain);
		const rates = [10, 20, 30, 40, 50];
		const amounts = [1000, 2000, 3000, 4000, 5000];

		console.log(currencies);

		for (const company of companies) {
			const userId = company.users[0].id;
			const commission = company.commissions[0]
				? company.commissions[0]
				: await this.prisma.commission.findFirst({
						select: {id: true, commissionFrom: true, commissionTo: true},
						where: {
							status: DefaultStatus.ACTIVE,
							type: CommissionType.DEAL,
						},
				  });
			console.log(`${company.title}: ${company.id}, ${userId}`);

			for (const currency of currencies) {
				const isBuy: boolean = Math.random() < 0.5;
				const filteredArray = currencies.filter((item) => item.id !== currency.id);
				const currency2 = filteredArray[Math.floor(Math.random() * filteredArray.length)];
				if (currency.isMain) {
					await this.prisma.companyBalance.create({
						data: {
							type: CompanyBalanceType.DEPOSIT,
							status: CompanyBalanceStatus.CONFIRMED,
							companyId: company.id,
							userId,
							currencyId: currency.id,
							amount: 10000000,
						},
					});
				}
				let currencyFrom = currency.isMain ? currency : currency2;
				let currencyTo = currency.isMain ? currency2 : currency;
				if (!currencyFrom.isMain && !currencyTo.isMain) {
					const mainCurrency = mainCurrencies[Math.floor(Math.random() * mainCurrencies.length)];
					if (isBuy) {
						currencyFrom = mainCurrency;
					} else {
						currencyTo = mainCurrency;
					}
				}

				console.log(`${currencyFrom.code} - ${currencyTo.code}`);
				const amount = amounts[Math.floor(Math.random() * amounts.length)];
				const rate = rates[Math.floor(Math.random() * rates.length)];
				const amountFrom = isBuy ? new BigNumber(amount).multipliedBy(rate).toNumber() : amount;
				const amountTo = isBuy ? amount : new BigNumber(amount).dividedBy(rate).toNumber();
				const commissionAmount = new BigNumber(amountFrom)
					.dividedBy(Number(commission.commissionFrom))
					.multipliedBy(100)
					.minus(amount)
					.toNumber();
				const order = await this.prisma.orders.create({
					data: {
						type: isBuy ? OrderType.BUY : OrderType.SALE,
						status: OrderStatus.CONFIRMED,
						payedBy: isBuy ? OrderPayedBy.BUYER : OrderPayedBy.SELLER,
						companyId: company.id,
						userId,
						currencyFromId: currencyFrom.id,
						currencyToId: currencyTo.id,
						rate: rate,
						amountFrom,
						amountTo,
						amountMax: amountFrom,
						amountMin: 1,
						commissionId: commission.id,
						commissionAmount,
						dealTermsText: "FAKE ORDER",
						expireMinute: 10080,
					},
				});
				if (!!order && !isBuy) {
					await this.prisma.companyBalance.create({
						data: {
							orderId: order.id,
							type: CompanyBalanceType.CREDIT,
							status: CompanyBalanceStatus.FROZEN,
							companyId: company.id,
							userId,
							currencyId: currencyFrom.id,
							amount: amountFrom + commissionAmount,
						},
					});
				}
			}

			console.log(`---------------------------------`);
		}
	}
}
