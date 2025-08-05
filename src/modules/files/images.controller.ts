import {
	Controller,
	HttpStatus,
	ParseFilePipeBuilder,
	Post,
	UploadedFile,
	UseInterceptors,
} from "@nestjs/common";
import {FilesService} from "@/modules/files/files.service";
import {FileInterceptor} from "@nestjs/platform-express";
import {FileTypes} from "@/types/file";

@Controller("images")
export class ImagesController {
	constructor(private readonly fileService: FilesService) {}

	@Post("upload")
	@UseInterceptors(FileInterceptor("file"))
	async uploadProductImage(
		@UploadedFile(
			new ParseFilePipeBuilder()
				.addFileTypeValidator({fileType: FileTypes.IMAGE})
				.addMaxSizeValidator({maxSize: 1024 * 1024 * 5})
				.build({errorHttpStatusCode: HttpStatus.UNPROCESSABLE_ENTITY}),
		)
		file: Express.Multer.File,
	) {
		return this.fileService.saveFiles([file]);
	}
}
