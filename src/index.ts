import { ENVConfig } from './config/env.config';
ENVConfig.validateConfig();
import { httpResponse } from './utils/httpResponse';
import bodyParser from 'body-parser';
import express, {
	type NextFunction,
	type Request,
	type Response,
} from 'express';
import { httpError } from './utils/httpError';
import { defaultErrorHandler } from './middlewares';
import { WebSocketServer } from './websocket/WebSocketServer';
import { createServer } from 'http';
import serverMetricsRouter from './routes/v1/server-metrics.route';
import aiChatbotRouter from './routes/v1/ai-chatbot.route';

import { storeDynamicDataJob } from './cron/metricsJob/updateMetricsJob';
import * as cron from 'node-cron';
import { updateVectorDb } from './ai/pinecone/pinecone';
import cors from 'cors';
import { scheduleCrons } from './cron/cron-schedulers';
// import { storyHistoryInfo } from './cron/metricsJob/updateMetricsJob';

const app = express();
const PORT = ENVConfig.PORT;
app.disable('x-powered-by');
app.use(cors());

app.use(bodyParser.json());
app.use(
	bodyParser.urlencoded({
		extended: true,
	}),
);

app.get(
	'/server-status',
	async (req: Request, res: Response, next: NextFunction) => {
		try {
			httpResponse(req, res, 200, 'Server is up running!', {
				status: 'running',
			});
		} catch (err) {
			console.error(
				`error while getting server status: ${JSON.stringify(err)}`,
			);
			httpError(next, err, req, 500);
		}
	},
);
app.use('/api/v1/servers', serverMetricsRouter);
app.use('/api/v1/chatbot', aiChatbotRouter);
app.use(defaultErrorHandler);

// scheduleCrons();
const httpServer = createServer(app);
const wsServer = new WebSocketServer(httpServer);
wsServer.initialize();

httpServer.listen(PORT, () => {
	console.log(`express server is running on port ${PORT}`);
	console.log(`http://localhost:${PORT}`);
	console.log(`http://localhost:${PORT}/server-status`);
	console.log(`WebSocket server is running on ws://localhost:${PORT}`);
});
