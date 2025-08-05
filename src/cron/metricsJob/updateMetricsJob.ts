import { metricsQueueManager } from '../../queue';
import { prisma } from '../../prisma';
import { redisClient } from '../../redis/client';
import { log } from 'console';

export const storeDynamicDataJob = async () => {
	try {
		const batchSize = 5;

		const queueData: any = await metricsQueueManager.getBatchFromQueue(
			'dynamic-metrics-queue',
			batchSize,
		);

		const dynamicMetricData = queueData.map((job: any) => ({
			id: job.id,
			data: job.data,
		}));

		const jobIds = dynamicMetricData.map((job: any) => job.id);

		// console.log(
		// 	'<<<<<<<<<',
		// 	JSON.parse(dynamicMetricData[0].data).headers
		// );

		if (dynamicMetricData.length > 0) {
			const filteredDataToStore: any = [];

			for (const job of dynamicMetricData) {
				const headers = JSON.parse(job.data).headers;
				const userId = headers['x-user-id'];
				const serverId = headers['x-server-name'];
				// console.log('userId:', userId);
				// console.log('serverId:', serverId);

				const userServer: any = await redisClient.get(userId);
				// console.log('userServer:', userServer);

				if (userId && serverId && userServer && userServer.includes(serverId)) {
					// console.log('userServer:-', userServer);
					// console.log(
					// 	JSON.parse(job.data).data.dynamicData
					// );
					console.log('TTTTY:', job.id);

					filteredDataToStore.push({
						serverId,
						userId,
						dynamicInfo: JSON.parse(job.data).data.dynamicData,
						createdAt: new Date(),
						updatedAt: new Date(),
						deletedAt: new Date(),
					});
				}
			}

			await metricsQueueManager.batchRemoveJobs(
				'dynamic-metrics-queue',
				jobIds,
			);

			await prisma.serverDynamicMetric.createMany({
				data: filteredDataToStore,
			});
		}
	} catch (error) {
		console.error('Error storing dynamic data:', error);
	}
};

// export const storyHistoryInfo = async (timeRange: string) => {
// 	try {
// 		const dateRange = new Date();
// 		switch (timeRange) {
// 			case 'day1':
// 				dateRange.setDate(dateRange.getDate() - 1);
// 				break;
// 			case 'days2':
// 				dateRange.setDate(dateRange.getDate() - 2);
// 				break;
// 			case 'week1':
// 				dateRange.setDate(dateRange.getDate() - 7);
// 				break;
// 			case 'days15':
// 				dateRange.setDate(dateRange.getDate() - 15);
// 				break;
// 			case 'month1':
// 				dateRange.setDate(dateRange.getDate() - 30);
// 				break;
// 			case 'months2':
// 				dateRange.setDate(dateRange.getDate() - 60);
// 				break;
// 		}
// 		console.log('Two days ago:', dateRange);

// 		const users = await prisma.user.findMany();
// 		for (const user of users) {
// 			const serverIds = await prisma.server.findMany({
// 				where: { userId: user.id },
// 				select: { id: true },
// 			});
// 			for (const server of serverIds) {
// 				// const serverMetrics = await prisma.serverDynamicMetric.findMany({
// 				// 	where: { serverId: server.id },
// 				// });
// 				console.log('Server:', server.id, 'User:', user.id);

// 				// const dateRange = new Date();
// 				// dateRange.setDate(dateRange.getDate() - 60);
// 				// console.log('Two days ago:', dateRange);

// 				const historyData =
// 					await prisma.serverDynamicMetric.findMany({
// 						where: {
// 							userId: user.id,
// 							serverId: server.id,
// 							createdAt: {
// 								gte: dateRange,
// 							},
// 						},
// 					});
// 				// console.log(
// 				// 	'History data for past 2 days:',
// 				// 	historyData
// 				// );
// 				if (historyData.length === 0) {
// 					continue;
// 				}
// 				// const cpuUsages = historyData.map(
// 				// 	(data: any) => data.dynamicInfo.cpu_usage
// 				// );
// 				const {
// 					memoryUsages,
// 					loadAverages,
// 					networkBandwidths,
// 					diskIOs,
// 					cpuUsages,
// 				} = historyData.reduce(
// 					(acc: any, data: any) => {
// 						acc.memoryUsages.push(
// 							data.dynamicInfo.memory_usage
// 						);
// 						acc.loadAverages.push(
// 							data.dynamicInfo.load_average
// 						);
// 						acc.networkBandwidths.push(
// 							data.dynamicInfo.network_bandwidth
// 						);
// 						acc.diskIOs.push(data.dynamicInfo.disk_io);
// 						acc.cpuUsages.push(
// 							data.dynamicInfo.cpu_usage
// 						);
// 						return acc;
// 					},
// 					{
// 						memoryUsages: [],
// 						loadAverages: [],
// 						networkBandwidths: [],
// 						diskIOs: [],
// 						cpuUsages: [],
// 					}
// 				);

// 				const recordType = [
// 					'cpu_usage',
// 					'memory_usage',
// 					'load_average',
// 					'network_bandwidth',
// 					'disk_io',
// 				];
// 				for (const recordtype of recordType) {
// 					const usageData = {
// 						cpu_usage: cpuUsages,
// 						memory_usage: memoryUsages,
// 						load_average: loadAverages,
// 						network_bandwidth: networkBandwidths,
// 						disk_io: diskIOs,
// 					}[recordtype];

// 					const dataAggregated = await aggregateStats(
// 						recordtype,
// 						usageData
// 					);

// 					const existingRecord =
// 						await prisma.serverMetricHistory.findFirst({
// 							where: {
// 								type: recordtype,
// 								serverId: server.id,
// 								userId: user.id,
// 							},
// 						});

// 					if (existingRecord) {
// 						await prisma.serverMetricHistory.update({
// 							where: {
// 								id: existingRecord.id,
// 							},
// 							data: {
// 								[timeRange]:
// 									JSON.stringify(
// 										dataAggregated
// 									),
// 							},
// 						});
// 					} else {
// 						await prisma.serverMetricHistory.create({
// 							data: {
// 								type: recordtype,
// 								userId: user.id,
// 								serverId: server.id,
// 								[timeRange]:
// 									JSON.stringify(
// 										dataAggregated
// 									),
// 								deletedAt: new Date(),
// 								createdAt: new Date(),
// 								updatedAt: new Date(),
// 							},
// 						});
// 					}
// 				}
// 			}
// 		}
// 	} catch (error) {
// 		console.error('Error storing dynamic data:', error);
// 	}
// };

// async function aggregateStats(type: string, statsArray: any) {
// 	if (type === 'cpu_usage') {
// 		const totalObjects = statsArray.length;
// 		let totalAvg = 0,
// 			totalMax = Number.NEGATIVE_INFINITY,
// 			totalMin = Number.POSITIVE_INFINITY;
// 		const totalCores = Array(statsArray[0].cores.length).fill(0);
// 		statsArray.forEach((stat: any) => {
// 			totalAvg += stat.avg;
// 			totalMax = Math.max(totalMax, stat.max);
// 			totalMin = Math.min(totalMin, stat.min);
// 			stat.cores.forEach((core: any, index: any) => {
// 				totalCores[index] += core;
// 			});
// 		});
// 		return {
// 			avg: totalAvg / totalObjects,
// 			max: totalMax,
// 			min: totalMin,
// 			cores: totalCores.map((coreSum) => coreSum / totalObjects),
// 		};
// 	}

// 	if (type === 'network_bandwidth') {
// 		// console.log('statsArray:', statsArray);

// 		const totalObjects = statsArray.length;

// 		let totalRxSec = 0,
// 			totalTxSec = 0;
// 		let totalRxBytes = 0,
// 			totalTxBytes = 0;
// 		let totalRxErrors = 0,
// 			totalTxErrors = 0;
// 		let totalRxDropped = 0,
// 			totalTxDropped = 0;

// 		statsArray.forEach((bandwidth: any) => {
// 			totalRxSec += bandwidth[0].rx_sec;
// 			totalTxSec += bandwidth[0].tx_sec;
// 			totalRxBytes += bandwidth[0].rx_bytes;
// 			totalTxBytes += bandwidth[0].tx_bytes;
// 			totalRxErrors += bandwidth[0].rx_errors;
// 			totalTxErrors += bandwidth[0].tx_errors;
// 			totalRxDropped += bandwidth[0].rx_dropped;
// 			totalTxDropped += bandwidth[0].tx_dropped;
// 		});

// 		return {
// 			rx_sec: totalRxSec / totalObjects,
// 			tx_sec: totalTxSec / totalObjects,
// 			rx_bytes: totalRxBytes / totalObjects,
// 			tx_bytes: totalTxBytes / totalObjects,
// 			rx_errors: totalRxErrors / totalObjects,
// 			tx_errors: totalTxErrors / totalObjects,
// 			rx_dropped: totalRxDropped / totalObjects,
// 			tx_dropped: totalTxDropped / totalObjects,
// 		};
// 	}

// 	if (type === 'memory_usage') {
// 		const totalObjects = statsArray.length;

// 		const aggregatedMemory: any = {
// 			free: 0,
// 			slab: 0,
// 			used: 0,
// 			dirty: 0,
// 			total: 0,
// 			active: 0,
// 			cached: 0,
// 			buffers: 0,
// 			swapfree: 0,
// 			swapused: 0,
// 			available: 0,
// 			buffcache: 0,
// 			swaptotal: 0,
// 			writeback: 0,
// 		};

// 		statsArray.forEach((memory: any) => {
// 			Object.keys(aggregatedMemory).forEach((key) => {
// 				aggregatedMemory[key] += memory[key];
// 			});
// 		});

// 		Object.keys(aggregatedMemory).forEach((key) => {
// 			aggregatedMemory[key] /= totalObjects;
// 		});

// 		return aggregatedMemory;
// 	}

// 	if (type == 'load_average') {
// 		let totalAvgLoad: any = 0,
// 			totalCurrentLoad: any = 0,
// 			totalCurrentLoadIdle: any = 0,
// 			totalCurrentLoadUser: any = 0,
// 			totalCurrentLoadSystem: any = 0;

// 		statsArray.forEach(
// 			({
// 				avgLoad,
// 				currentLoad,
// 				currentLoadIdle,
// 				currentLoadUser,
// 				currentLoadSystem,
// 			}: {
// 				avgLoad: number;
// 				currentLoad: number;
// 				currentLoadIdle: number;
// 				currentLoadUser: number;
// 				currentLoadSystem: number;
// 			}) => {
// 				totalAvgLoad += avgLoad;
// 				totalCurrentLoad += currentLoad;
// 				totalCurrentLoadIdle += currentLoadIdle;
// 				totalCurrentLoadUser += currentLoadUser;
// 				totalCurrentLoadSystem += currentLoadSystem;
// 			}
// 		);

// 		return {
// 			avgLoad: totalAvgLoad / statsArray.length,
// 			avgCurrentLoad: totalCurrentLoad / statsArray.length,
// 			avgCurrentLoadIdle: totalCurrentLoadIdle / statsArray.length,
// 			avgCurrentLoadUser: totalCurrentLoadUser / statsArray.length,
// 			avgCurrentLoadSystem:
// 				totalCurrentLoadSystem / statsArray.length,
// 		};
// 	}

// 	if (type == 'disk_io') {
// 		let totalMs = 0,
// 			totalRIO = 0,
// 			totalTIO = 0,
// 			totalWIO = 0;
// 		let totalRIOsec = 0,
// 			totalTIOsec = 0,
// 			totalWIOsec = 0;
// 		let totalRWaitTime = 0,
// 			totalTWaitTime = 0,
// 			totalWWaitTime = 0;
// 		let totalRWaitPercent = 0,
// 			totalTWaitPercent = 0,
// 			totalWWaitPercent = 0;

// 		statsArray.forEach(
// 			({
// 				ms,
// 				rIO,
// 				tIO,
// 				wIO,
// 				rIO_sec,
// 				tIO_sec,
// 				wIO_sec,
// 				rWaitTime,
// 				tWaitTime,
// 				wWaitTime,
// 				rWaitPercent,
// 				tWaitPercent,
// 				wWaitPercent,
// 			}: {
// 				ms: number;
// 				rIO: number;
// 				tIO: number;
// 				wIO: number;
// 				rIO_sec: number;
// 				tIO_sec: number;
// 				wIO_sec: number;
// 				rWaitTime: number;
// 				tWaitTime: number;
// 				wWaitTime: number;
// 				rWaitPercent: number;
// 				tWaitPercent: number;
// 				wWaitPercent: number;
// 			}) => {
// 				totalMs += ms;
// 				totalRIO += rIO;
// 				totalTIO += tIO;
// 				totalWIO += wIO;
// 				totalRIOsec += rIO_sec;
// 				totalTIOsec += tIO_sec;
// 				totalWIOsec += wIO_sec;
// 				totalRWaitTime += rWaitTime;
// 				totalTWaitTime += tWaitTime;
// 				totalWWaitTime += wWaitTime;
// 				totalRWaitPercent += rWaitPercent;
// 				totalTWaitPercent += tWaitPercent;
// 				totalWWaitPercent += wWaitPercent;
// 			}
// 		);

// 		return {
// 			avgMs: totalMs / statsArray.length,
// 			avgRIO: totalRIO / statsArray.length,
// 			avgTIO: totalTIO / statsArray.length,
// 			avgWIO: totalWIO / statsArray.length,
// 			avgRIOsec: totalRIOsec / statsArray.length,
// 			avgTIOsec: totalTIOsec / statsArray.length,
// 			avgWIOsec: totalWIOsec / statsArray.length,
// 			avgRWaitTime: totalRWaitTime / statsArray.length,
// 			avgTWaitTime: totalTWaitTime / statsArray.length,
// 			avgWWaitTime: totalWWaitTime / statsArray.length,
// 			avgRWaitPercent: totalRWaitPercent / statsArray.length,
// 			avgTWaitPercent: totalTWaitPercent / statsArray.length,
// 			avgWWaitPercent: totalWWaitPercent / statsArray.length,
// 		};
// 	}
// }
