import {Injectable} from "@nestjs/common";
import * as nodemailer from "nodemailer";
import {ConfigService} from "@nestjs/config";
import {getDateByFormat, isDev} from "@/types/global";

@Injectable()
export class MailService {
	private transporter: nodemailer.Transporter;

	constructor(private configService: ConfigService) {
		this.transporter = nodemailer.createTransport({
			host: this.configService.get<string>("SMTP_HOST"),
			port: Number(this.configService.get<number>("SMTP_PORT")),
			secure: this.configService.get<string>("SMTP_SECURE") === "true", // true для 465, false для других портов
			auth: {
				user: this.configService.get<string>("SMTP_USER"),
				pass: this.configService.get<string>("SMTP_PASS"),
			},
		});
	}

	async sendMail(to: string, subject: string, html: string) {
		const mailOptions = {
			from: this.configService.get<string>("SMTP_USER"),
			to,
			subject,
			html,
		};

		try {
			await this.transporter.sendMail(mailOptions);
			console.log(`Email sent: ${to} - ${subject} - ${getDateByFormat(new Date())}`);
		} catch (error) {
			console.error("Error sending email: ", error);
		}
	}

	async sendConfirmLinkForRegistration(to: string, token: string) {
		// console.log("SENDING TO MAIL: ", to, token);
		const html = `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
        <h2>Здравствуйте,</h2>
        <p>Благодарим вас за регистрацию на нашем сайте!</p>
        <p>Пожалуйста, подтвердите ваш адрес электронной почты, нажав на кнопку ниже:</p>
        <p style="text-align: center;">
          <a href="${this.configService.get<string>(
						"SIGN_UP_CONFIRM_URL",
					)}?token=${token}" style="display: inline-block; padding: 10px 20px; font-size: 16px; color: #fff; background-color: #28a745; text-decoration: none; border-radius: 5px;">Подтвердить Email</a>
        </p>
        <p>Если вы не регистрировались на нашем сайте, просто проигнорируйте это письмо.</p>
        <br>
        <p>С уважением,<br>Команда CURRANGE</p>
      </div>
    `;
		await this.sendMail(to, "Завершите регистрацию - CURRANGE", html);
	}

	async sendConfirmLinkForRecoverPassword(to: string, token: string) {
		// console.log("SENDING TO MAIL: ", to, token);
		const html = `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
        <h2>Здравствуйте,</h2>
        <p>Восстановление доступа!</p>
        <p>В целях безопасности, вывод средств, P2P-переводы и платежи будут недоступны в течение 24 часов после смены пароля.</p>
        <p style="text-align: center;">
          <a href="${this.configService.get<string>(
						"RECOVER_PASSWORD_CONFIRM_URL",
					)}/${token}" style="display: inline-block; padding: 10px 20px; font-size: 16px; color: #fff; background-color: #28a745; text-decoration: none; border-radius: 5px;">
						Сброс пароля
					</a>
        </p>
        <br>
        <p>С уважением,<br>Команда CURRANGE</p>
      </div>
    `;
		await this.sendMail(to, "Восстановление доступа - CURRANGE", html);
	}

	async sendConfirmCodeForDeal(to: string, code: string) {
		if (isDev()) {
			console.log("IS DEV. MAIL NO SENDING");
		} else {
			console.log("SENDING CODE TO MAIL: ", to, code);
			const html = `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
        <h2>Здравствуйте,</h2>
        <p>Код подтверждения</p>
        <p style="text-align: center;">
          <b 
          	style="display: inline-block; padding: 10px 20px; font-size: 16px; color: #fff; background-color: #28a745; text-decoration: none; border-radius: 5px;"
          >${code}</b>
        </p>
        <br>
        <p>С уважением,<br>Команда CURRANGE</p>
      </div>
    `;
			await this.sendMail(to, "Подтвердите сделку - CURRANGE", html);
		}
	}
}
