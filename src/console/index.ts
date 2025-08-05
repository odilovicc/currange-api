import {BootstrapConsole} from "nestjs-console";
import {CommanderModule} from "@/modules/commander/commander.module";

const bootstrap = new BootstrapConsole({
	module: CommanderModule,
	useDecorators: true,
});
bootstrap.init().then(async (app) => {
	try {
		await app.init().then(() => {
			console.log(`RUN CONSOLE ------------------------`);
		});
		await bootstrap.boot();
		await app.close().then(() => {
			console.log(`CLOSE CONSOLE ----------------------`);
		});
	} catch (e) {
		console.error(e);
		await app.close();
		process.exit(1);
	}
});
