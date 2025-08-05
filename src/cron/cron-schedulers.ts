import * as cron from 'node-cron';
import { storeDynamicDataJob } from './metricsJob/updateMetricsJob';
import { updateVectorDb } from '../ai/pinecone/pinecone';
// import { storyHistoryInfo } from './metricsJob/storyHistoryInfo';

export const scheduleCrons = () => {
	cron.schedule(
		'*/5 * * * * *',
		async () => {
			try {
				await storeDynamicDataJob();
				console.log('storeDynamicDataJob executed successfully');
			} catch (error) {
				console.error('Error executing storeDynamicDataJob:', error);
			}
		},
		{ runOnInit: true },
	);

	cron.schedule(
		'*/5 * * * * *',
		async () => {
			try {
				await updateVectorDb();
				console.log('Update executed successfully');
			} catch (error) {
				console.error('Error executing updateVectorDb:', error);
			}
		},
		{ runOnInit: true },
	);

	cron.schedule(
		'*/60 * * * * *',
		async () => {
			try {
				// await storyHistoryInfo('month1');
				console.log('Update executed successfully');
			} catch (error) {
				console.error('Error executing storyHistoryInfo for month1:', error);
			}
		},
		{ runOnInit: true },
	);

	cron.schedule(
		'*/60 * * * * *',
		async () => {
			try {
				// await storyHistoryInfo('days2');
				console.log('Update executed successfully');
			} catch (error) {
				console.error('Error executing storyHistoryInfo for days2:', error);
			}
		},
		{ runOnInit: true },
	);
};
