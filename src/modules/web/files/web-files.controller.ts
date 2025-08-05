import {
	Controller,
	HttpStatus,
	ParseFilePipeBuilder,
	Post,
	UploadedFiles,
	UseGuards,
	UseInterceptors,
} from "@nestjs/common";
import {FilesInterceptor} from "@nestjs/platform-express";
import {FilesService} from "@/modules/files/files.service";
import {FileTypes} from "@/types/file";
import {ApiBearerAuth} from "@nestjs/swagger";
import {WebAuthGuard} from "@/guard/web-auth.guard";

@ApiBearerAuth()
@UseGuards(WebAuthGuard)
@Controller("files")
export class WebFilesController {
	constructor(private readonly fileService: FilesService) {}

	@Post("upload")
	@UseInterceptors(FilesInterceptor("files"))
	async uploadFiles(
		@UploadedFiles(
			new ParseFilePipeBuilder()
				.addFileTypeValidator({fileType: FileTypes.DOCUMENTS})
				.addMaxSizeValidator({maxSize: 1024 * 1024 * 10})
				.build({errorHttpStatusCode: HttpStatus.UNPROCESSABLE_ENTITY}),
		)
		files: Express.Multer.File[],
	) {
		return this.fileService.saveFiles(files);
	}
}
