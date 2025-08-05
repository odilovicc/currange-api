import {Inject, Injectable} from "@nestjs/common";
import {Prisma} from "@prisma/client";
import {PrismaService} from "@/modules/prisma/prisma.service";
import {join} from "path";
import {writeFileSync, mkdirSync, existsSync} from "fs";
import {v4 as uuidv4} from "uuid";
import * as crypto from "crypto";
import {
	appGenerateResponse,
	CustomRequest,
	DefaultStatus,
	getFieldByKey,
	IAnyObject,
	IServiceResponse,
} from "@/types/global";
import {REQUEST} from "@nestjs/core";

@Injectable()
export class FilesService {
	private model: Prisma.FilesDelegate<any>;
	constructor(
		private readonly prisma: PrismaService,
		@Inject(REQUEST) private request: CustomRequest,
	) {
		this.model = prisma.files;
	}

	async getFilesByIds(ids: number[]) {
		return this.model.findMany({
			select: {
				id: true,
				extension: true,
				size: true,
				title: true,
				path: true,
			},
			where: {id: {in: ids}},
		});
	}

	async saveFiles(files: Express.Multer.File[]): Promise<IServiceResponse<IAnyObject[]>> {
		const fileIds: IAnyObject[] = [];

		for (const file of files) {
			const fileExtension = file.originalname.split(".").pop();
			const uniqueString = crypto.randomBytes(32).toString("hex");
			const decodedOriginalName: string = Buffer.from(file.originalname, "latin1").toString("utf8");
			const uuid = uuidv4();
			const now = new Date();
			const year = now.getFullYear();
			const month = String(now.getMonth() + 1).padStart(2, "0"); // месяц в формате 01, 02, ...

			// Генерация пути с учетом года и месяца
			const folderPath = join(process.cwd(), "uploads", year.toString(), month);

			// Создаем директорию, если она не существует
			if (!existsSync(folderPath)) {
				mkdirSync(folderPath, {recursive: true});
			}

			const fileName = `${uuid}-${uniqueString}.${fileExtension}`;
			const filePath = join(folderPath, fileName);

			// Сохранение файла на диск
			writeFileSync(filePath, file.buffer);

			// Сохранение относительного пути в базу данных
			const dbPath = `/uploads/${year}/${month}/${fileName}`;
			const createdFile = await this.model.create({
				data: {
					userId: getFieldByKey(this.request.user, "id", null),
					status: DefaultStatus.ACTIVE,
					extension: fileExtension,
					title: decodedOriginalName,
					path: dbPath,
					size: file.size,
				},
			});

			fileIds.push({
				id: createdFile.id,
				title: createdFile.title,
				path: createdFile.path,
			});
		}

		return appGenerateResponse(fileIds);
	}
}
