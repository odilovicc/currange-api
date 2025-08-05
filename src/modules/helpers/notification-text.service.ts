import {Injectable} from "@nestjs/common";
import {NotificationType} from "@/types/notifications";
import {IAnyObject} from "@/types/global";
import {ConfigService} from "@nestjs/config";

@Injectable()
export class NotificationTextService {
	constructor(private configService: ConfigService) {}

	generateWebUrl(path: string = "") {
		return `${this.configService.get<string>("WEBSITE_URL")}${path}`;
	}

	generateWebDealUrlById(id: number | string) {
		return `<a href="${this.generateWebUrl(`/deal/${id}`)}">№${id}</a>`;
	}

	generateTextByType(
		type: NotificationType,
		user: IAnyObject,
		params: IAnyObject = {},
	): {subject: string; text: string} {
		const result = {
			subject: "",
			text: "",
		};
		switch (type) {
			case NotificationType.COMPANY_ACTIVATE:
				result.subject = "Ваша компания успешно прошла модерацию";
				result.text = `<p>Поздравляем! Ваша компания "${params.title}" успешно прошла модерацию.</p>`;
				break;
			case NotificationType.COMPANY_ACTIVE_CONFIRM:
				result.subject = "Ваш баланс успешно подтвержден модератором";
				result.text = `<p>Ваш баланс ${params.amount} ${params.currency} успешно подтвержден модератором.</p>`;
				break;
			case NotificationType.COMPANY_ACTIVE_CANCEL:
				result.subject = "Ваш баланс отклонен модератором";
				result.text = `<p>Ваш баланс ${params.amount} ${params.currency} отклонен модератором.</p>`;
				break;
			case NotificationType.CREATE_ORDER:
				result.subject = "Ваш ордер успешно создан";
				result.text = this.__generateTextForCreateOrder();
				break;
			case NotificationType.CREATE_DEAL:
				result.subject = "Ваша сделка успешно создана";
				result.text = this.__generateTextForCreateDeal(params);
				break;
			case NotificationType.CREATE_DEAL_FOR_SELLER:
				result.subject = "Новая сделка";
				result.text = this.__generateTextForSellerCreateDeal(params);
				break;
			case NotificationType.REQUEST_PRIVATE_FROM_BUYER:
				result.subject = "Запрос на предоставление информации";
				result.text = this.__generateTextPrivateRequestFromBuyer(params);
				break;
			case NotificationType.REQUEST_PRIVATE_FROM_SELLER:
				result.subject = "Запрос на предоставление информации";
				result.text = this.__generateTextPrivateRequestFromSeller(params);
				break;
			case NotificationType.REQUEST_PRIVATE_CONFIRM:
				result.subject = "Запрос на предоставление информации потвердено";
				result.text = this.__generateTextPrivateRequestConfirm(params);
				break;
			case NotificationType.DEAL_CANCELED:
				result.subject = "Сделка отменена";
				result.text = this.__generateTextCanceledDeal(params);
				break;
			case NotificationType.DEAL_CANCELED_BY_BUYER:
				result.subject = "Сделка отменена";
				result.text = this.__generateTextCanceledDealByBuyer(params);
				break;
			case NotificationType.DEAL_CANCELED_BY_SELLER:
				result.subject = "Сделка отменена";
				result.text = this.__generateTextCanceledDealBySeller(params);
				break;
			case NotificationType.DEAL_PAY_SEND_BUYER:
				result.subject = "Тейкер отправил платёж";
				result.text = `
					<p>Тейкер отправил платёж.</p>
					<p>Сделка ${this.generateWebDealUrlById(params.id)}</p>
				`;
				break;
			case NotificationType.DEAL_PAY_GET_BUYER:
				result.subject = "Тейкер получил платёж";
				result.text = `
					<p>Тейкер получил платёж.</p>
					<p>Сделка ${this.generateWebDealUrlById(params.id)}</p>
				`;
				break;
			case NotificationType.DEAL_PAY_SEND_SELLER:
				result.subject = "Мейкер отправил платёж";
				result.text = `
					<p>Мейкер отправил платёж.</p>
					<p>Сделка ${this.generateWebDealUrlById(params.id)}</p>
				`;
				break;
			case NotificationType.DEAL_PAY_GET_SELLER:
				result.subject = "Мейкер получил платёж";
				result.text = `
					<p>Мейкер получил платёж.</p>
					<p>Сделка ${this.generateWebDealUrlById(params.id)}</p>
				`;
				break;
			case NotificationType.DEAL_CONFIRMED_BY_MODERATION:
				result.subject = "Сделка успешно завершена";
				result.text = this.__generateTextDealConfirmedByModeration(params);
				break;
			case NotificationType.DEAL_CANCELED_BY_MODERATION:
				result.subject = "Сделка отменено модератором";
				result.text = this.__generateTextDealCanceledByModeration(params);
				break;
		}
		result.subject = `${result.subject} - CURRANGE`;
		result.text = this.generateDefaultTemplate(user, result.text);
		return result;
	}

	generateDefaultTemplate(user: IAnyObject, text: string): string {
		return `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
        <h2>Здравствуйте, ${user.firstName} ${user.lastName}!</h2>
        <br>
        ${text}
        <br>
        <p>С уважением,<br>Команда CURRANGE!</p>
      </div>
    `;
	}

	__generateTextForCreateOrder(): string {
		return `
			<p>Ваш ордер на продажу валюты успешно создан!</p>
		`;
	}

	__generateTextForCreateDeal(params: IAnyObject): string {
		return `
			<p>Ваша сделка на покупку валюты успешно создана!</p>
			<p>Сделка ${this.generateWebDealUrlById(params.id)}</p>
		`;
	}

	__generateTextForSellerCreateDeal(params: IAnyObject): string {
		return `
			<p>К вашему ордеру добавлена новая сделка от покупателя.</p>
			<p>Сделка ${this.generateWebDealUrlById(params.id)}</p>
		`;
	}

	__generateTextPrivateRequestFromBuyer(params: IAnyObject): string {
		return `
			<p>Вы получили запрос на предоставление информации о компании от покупателя.</p>
			<p>Сделка ${this.generateWebDealUrlById(params.id)}</p>
		`;
	}

	__generateTextPrivateRequestFromSeller(params: IAnyObject): string {
		return `
			<p>Вы получили запрос на предоставление информации о компании от продавца.</p>
			<p>Сделка ${this.generateWebDealUrlById(params.id)}</p>
		`;
	}

	__generateTextPrivateRequestConfirm(params: IAnyObject): string {
		return `
			<p>Запрос на предоставление информации о компании представлено.</p>
			<p>Сделка ${this.generateWebDealUrlById(params.id)}</p>
		`;
	}

	__generateTextCanceledDeal(params: IAnyObject): string {
		return `
			<p>Вы отменили сделку.</p>
			<p>Сделка ${this.generateWebDealUrlById(params.id)}</p>
		`;
	}

	__generateTextCanceledDealByBuyer(params: IAnyObject): string {
		return `
			<p>Сделка отменена покупателем тейкером.</p>
			<p>Сделка ${this.generateWebDealUrlById(params.id)}</p>
		`;
	}

	__generateTextCanceledDealBySeller(params: IAnyObject): string {
		return `
			<p>Сделка отменена продавцом мейкером.</p>
			<p>Сделка ${this.generateWebDealUrlById(params.id)}</p>
		`;
	}

	__generateTextDealConfirmedByModeration(params: IAnyObject): string {
		return `
			<p>Модерация подтвердила сделку. Сделка закрыта, и все условия выполнены.</p>
			<p>Сделка ${this.generateWebDealUrlById(params.id)}</p>
		`;
	}

	__generateTextDealCanceledByModeration(params: IAnyObject): string {
		return `
			<p>Модерация отклонил сделку.</p>
			<p>Сделка ${this.generateWebDealUrlById(params.id)}</p>
		`;
	}
}
