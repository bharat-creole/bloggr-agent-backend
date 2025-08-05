import {
	checkServerExists,
	saveStaticServerMetrics,
} from '../../controllers/server/static-metrics.controller';
import express from 'express';

const staticMetricsRouter = express.Router();

staticMetricsRouter.post('/static-metrics', saveStaticServerMetrics);
staticMetricsRouter.post('/server-check', checkServerExists);

export default staticMetricsRouter;
