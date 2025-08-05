import {Module} from "@nestjs/common";
import {ConsoleModule} from "nestjs-console";
import {DataService} from "@/modules/commander/data.service";
import {PrismaModule} from "@/modules/prisma/prisma.module";
import {HttpModule} from "@nestjs/axios";
import {ResetService} from "@/modules/commander/reset.service";

@Module({
	imports: [ConsoleModule, PrismaModule, HttpModule],
	providers: [DataService, ResetService],
})
export class CommanderModule {}
