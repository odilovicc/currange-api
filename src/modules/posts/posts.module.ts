import {Module, forwardRef} from "@nestjs/common";
import {PostsService} from "./posts.service";
import {PostsController} from "./posts.controller";
import {AuthModule} from "../auth/auth.module";
import {PagesController} from "@/modules/posts/pages.controller";
import {FaqController} from "@/modules/posts/faq.controller";

@Module({
	imports: [forwardRef(() => AuthModule)],
	controllers: [PostsController, PagesController, FaqController],
	providers: [PostsService],
	exports: [PostsService],
})
export class PostsModule {}
