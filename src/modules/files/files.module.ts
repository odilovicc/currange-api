import {forwardRef, Module} from "@nestjs/common";
import {ImagesController} from "./images.controller";
import {FilesService} from "./files.service";
import {AuthModule} from "@/modules/auth/auth.module";

@Module({
	imports: [forwardRef(() => AuthModule)],
	controllers: [ImagesController],
	providers: [FilesService],
	exports: [FilesService],
})
export class FilesModule {}
