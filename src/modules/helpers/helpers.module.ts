import {forwardRef, Module} from "@nestjs/common";
import {MailService} from "@/modules/helpers/mail.service";
import {NotificationsService} from "@/modules/helpers/notifications.service";
import {NotificationTextService} from "@/modules/helpers/notification-text.service";
import {NotificationsController} from "@/modules/helpers/notifications.controller";
import {AuthModule} from "@/modules/auth/auth.module";
import {UsersModule} from "@/modules/users/users.module";
import {CompaniesModule} from "@/modules/companies/companies.module";
import {RmqConsumerController} from "@/modules/helpers/rmq.consumer.controller";

@Module({
	imports: [AuthModule, UsersModule, forwardRef(() => CompaniesModule)],
	controllers: [NotificationsController, RmqConsumerController],
	providers: [MailService, NotificationsService, NotificationTextService],
	exports: [MailService, NotificationsService, NotificationTextService],
})
export class HelpersModule {}
