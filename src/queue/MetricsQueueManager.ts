import { DYNAMIC_METRICS_DATA, redisConfigForQueue } from '../constants';
import { type ConnectionOptions, Queue } from 'bullmq';
import logger from '../utils/logger';

export class MetricsQueueManager {
	private static instance: MetricsQueueManager;
	private queues: Map<string, Queue>;
	private redisConfig: ConnectionOptions;
	constructor() {
		this.queues = new Map();
		this.redisConfig = redisConfigForQueue;
	}

	public static getInstance(): MetricsQueueManager {
		if (!MetricsQueueManager.instance) {
			MetricsQueueManager.instance = new MetricsQueueManager();
		}
		return MetricsQueueManager.instance;
	}

	/**
	 * Initialize a new queue with given name
	 * @param {string} queueName
	 * @returns {Queue}
	 */
	initDynamicMetricsQueue(queueName: string): Queue {
		if (this.queues.has(queueName)) {
			return this.queues.get(queueName) as Queue;
		}

		const queue = new Queue(queueName, {
			connection: this.redisConfig,
			defaultJobOptions: {
				attempts: 3,
			},
		});

		this.queues.set(queueName, queue);
		return queue;
	}

	async addToQueue(queueName: string, data: unknown): Promise<unknown> {
		const queue = this.getOrCreateQueue(queueName);
		if (!this.queues.has(queueName)) {
			logger.error(`Failed to initialize queue: ${queueName}`);
			return;
		}
		return await queue.add(DYNAMIC_METRICS_DATA, data);
	}

	/**
	 * Add multiple items to queue in batch
	 */
	async addBatchToQueue(
		queueName: string,
		dataArray: Array<unknown>,
	): Promise<unknown> {
		const queue = this.getOrCreateQueue(queueName);
		const jobs = dataArray.map((data) => ({
			name: DYNAMIC_METRICS_DATA,
			data,
			opts: { attempts: 3 },
		}));
		return await queue.addBulk(jobs);
	}
	/**
	 * Get items in batches from queue
	 * @param {string} queueName
	 * @param {number} batchSize
	 * @returns {Promise}
	 */
	async getBatchFromQueue(
		queueName: string,
		batchSize = 100,
	): Promise<unknown> {
		const queue = this.getOrCreateQueue(queueName);
		const jobs = await queue.getWaiting(0, batchSize);

		// await queue.remove(['s', 's']);

		return jobs;
	}

	/**
	 * Get items in batches from queue
	 * @param {string} queueName
	 * @param {number} batchSize
	 * @returns {Promise}
	 */

	async batchRemoveJobs(queueName: string, jobIds: any) {
		for (const jobId of jobIds) {
			const queue = this.getOrCreateQueue(queueName);
			const job = await queue.getJob(jobId);
			if (job) {
				await job.remove();
				console.log(`Removed job ${jobId}`);
			}
		}
	}

	/**
	 * Get queue length
	 */
	async getQueueLength(queueName: string): Promise<number> {
		const queue = this.getOrCreateQueue(queueName);
		return await queue.count();
	}

	/**
	 * Clear specific queue completed jobs
	 */
	async clearQueue(queueName: string): Promise<unknown> {
		const queue = this.getOrCreateQueue(queueName);
		return await queue.clean(0, Number.POSITIVE_INFINITY, 'completed');
	}

	/**
	 * Get queue metrics
	 */
	async getQueueMetrics(queueName: string): Promise<object> {
		const queue = this.getOrCreateQueue(queueName);
		const [waiting, active, completed, failed] = await Promise.all([
			queue.getWaitingCount(),
			queue.getActiveCount(),
			queue.getCompletedCount(),
			queue.getFailedCount(),
		]);

		return {
			waiting,
			active,
			completed,
			failed,
			total: waiting + active + completed + failed,
		};
	}

	/**
	 * Helper to get existing queue or create new one
	 */
	getOrCreateQueue(queueName: string): Queue {
		if (!this.queues.has(queueName)) {
			return this.initDynamicMetricsQueue(queueName);
		}
		return this.queues.get(queueName) as Queue;
	}

	/**
	 * Remove a queue and its data
	 */
	async removeQueue(queueName: string) {
		const queue = this.queues.get(queueName);
		if (queue) {
			await queue.obliterate();
			this.queues.delete(queueName);
		}
	}

	/**
	 * Cleanup all resources
	 */
	async cleanup() {
		for (const [name, queue] of this.queues) {
			await queue.close();
		}
	}
}

export const metricsQueueManager = MetricsQueueManager.getInstance();
