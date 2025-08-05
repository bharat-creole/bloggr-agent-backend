import type { NextFunction, Request, Response } from 'express';
import { prisma } from '../../prisma';
import PineconeService from '../pinecone/services/pineconeService';
import OpenAIService from '../llm/openai/service/openaiService';
const pineconeService = new PineconeService();
const openaiService = new OpenAIService();
const https = require('https');
import axios from 'axios';
import { link } from 'node:fs';
const fs = require('fs');
const path = require('path');

const FormData = require('form-data');
const token =
	'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiI0YjE2ZGVmMC04NzMzLTQyMmQtOTYzNS1jZmEwYTVmZjBmYWUiLCJlbWFpbCI6Imp1emFyLmFudHJpQGNyZW9sZXN0dWRpb3MuY29tIiwiaWF0IjoxNzUzNDMyNzU2fQ.B61S53ZTmTuo3qcx56XSh2EVdyxP91LFZHAjPzFt-sk';

const filePath = path.join(__dirname, '../../blog-draft.json');

/**
 * Loads the JSON file and returns the array, or an empty array if not found/invalid.
 */
const loadFileData = (): any[] => {
	if (!fs.existsSync(filePath)) return [];
	const rawData = fs.readFileSync(filePath, 'utf-8');
	if (!rawData.trim()) return [];
	try {
		const parsed = JSON.parse(rawData);
		return Array.isArray(parsed) ? parsed : [];
	} catch {
		return [];
	}
};

/**
 * Ensures an object with the given threadId exists in the file.
 * If not, creates a new object with only thread_id.
 * Returns the object (new or existing).
 */
const ensureThreadObject = (threadId: string): any => {
	const fileData = loadFileData();
	let obj = fileData.find((item: any) => item.thread_id === threadId);
	if (!obj) {
		obj = { thread_id: threadId };
		fileData.push(obj);
		fs.writeFileSync(
			filePath,
			JSON.stringify(fileData, null, 2),
			'utf-8'
		);
	}
	return obj;
};

/**
 * Updates the object with the given threadId by adding/updating all key-value pairs from data.
 * If the object does not exist, it is created.
 * Returns the updated object.
 */
const updateThreadObject = (
	threadId: string,
	data: Record<string, any>
): any => {
	const fileData = loadFileData();
	let obj = fileData.find((item: any) => item.thread_id === threadId);
	if (!obj) {
		obj = { thread_id: threadId };
		fileData.push(obj);
	}
	// Add/overwrite all key-value pairs from data
	for (const [key, value] of Object.entries(data)) {
		obj[key] = value;
	}
	fs.writeFileSync(filePath, JSON.stringify(fileData, null, 2), 'utf-8');
	return obj;
};

export const extractJsonArray = (input: string) => {
	try {
		// Match the first valid JSON array in the input string
		const match = input.match(
			/\[\s*(?:(?:"(?:\\.|[^"\\])*")\s*,?\s*)+\]/
		);

		if (!match) {
			throw new Error('No valid JSON array found in input.');
		}

		const jsonArrayStr = match[0];
		const parsed = JSON.parse(jsonArrayStr);

		if (!Array.isArray(parsed)) {
			throw new Error('Parsed content is not an array.');
		}

		return parsed;
	} catch (err: any) {
		console.error('Error parsing array:', err.message);
		return null;
	}
};

export const chatbotService = (
	req: Request,
	res: Response
	// next: NextFunction
): any => {
	console.log('Chatbot service called');
	console.log(req.body);

	return 'Hello! How can I help you today???';
};

export const getStaticServerDatas = (req: Request, res: Response): any => {
	const { userId, serverId } = req.body;
	console.log('userId:', userId, 'serverId:', serverId);

	const serverData = prisma.serverStaticMetric.findFirst({
		where: {
			userId: userId,
			serverId: serverId,
		},
		select: {
			staticInfo: true,
		},
	});

	// console.log('Server Data:', serverData);
	return serverData;
};

export const getDynamicServerDatas = async (
	req: Request,
	res: Response
): Promise<any> => {
	console.log(req.body);

	const {
		userId,
		serverId,
		userQuery,
		contentType,
		timeAskInQuery,
		currentTime,
	} = req.body;
	const Queryembedding = await openaiService.createEmbedding(userQuery);
	const namespace = `${userId}-${serverId}`;
	const topK = 25;

	const getQueryVectors = await Promise.all(
		contentType.map((type: string) => {
			const filter = {
				contentType: type,
				metricDateEpoch: {
					$gte: new Date(timeAskInQuery).getTime(),
					$lte: new Date(currentTime).getTime(),
				},
			};
			return pineconeService.queryVector(
				namespace,
				Queryembedding,
				topK,
				filter
			);
		})
	);
	console.log('getQueryVectors:', getQueryVectors);

	const result: { [key: string]: any[] } = {};

	contentType.forEach((type: string, index: number) => {
		result[type] = getQueryVectors[index];
	});
	return result;
};

export const getUsageData = async (
	req: Request,
	res: Response
): Promise<any> => {
	console.log(req.body);

	const { userId, serverId, contentType } = req.body;

	const usageData = await Promise.all(
		contentType.map((type: string) => {
			return prisma.serverMetricHistory.findMany({
				where: {
					userId: userId,
					serverId: serverId,
					type: type,
				},
			});
		})
	);

	const result: { [key: string]: any[] } = {};

	contentType.forEach((type: string, index: number) => {
		result[type] = usageData[index];
	});

	console.log('Usage Data:', result);

	return result;
};

export const getPrimaryKeywordData = async (
	keyword: string,
	country: string
): Promise<any> => {
	console.log(keyword, country, 'keyword, country');

	try {
		// Get the Rank data from Google Search
		const API_KEY =
			'ed42265bbb019066092bc32e9b5e604f0ed93b2303470978a6d8b355166a37c5';
		const query = keyword;

		const getSerpApiUrl = `https://serpapi.com/search.json?q=${encodeURIComponent(
			query
		)}&hl=en&gl=us&api_key=${API_KEY}`;

		const googleSearchResponse = await axios.get(getSerpApiUrl);

		// console.log(googleSearchResponse.data, 'googleSearchResponse');
		const googleSearchData = [keyword];

		googleSearchResponse.data.organic_results.map((item: any) => {
			if (item.title) {
				googleSearchData.push(item.title);
			}
		});

		console.log(
			googleSearchData.length,
			googleSearchData,
			'googleSearchData'
		);
		// return googleSearchData;

		// Get Keywords from titles from LLms

		const keywordsFromTitles =
			await openaiService.getKeywordsFromTitles(googleSearchData);

		const keywordsFromTitlesArray = extractJsonArray(
			keywordsFromTitles || ''
		);

		console.log(
			keywordsFromTitlesArray?.length,
			keywordsFromTitlesArray,
			'keywordsFromTitlesArray'
		);

		// return keywordsFromTitlesArray;

		const finalKeywordsArray: any[] = [];

		for (const userKeyword of keywordsFromTitlesArray || []) {
			const apiUrl = 'https://bloggr.ai:3011/getKeywords';

			const httpsAgent = new https.Agent({
				rejectUnauthorized: false,
			});

			try {
				const response = await axios.post(
					apiUrl,
					{
						keyword: userKeyword,
						country,
					},
					{
						headers: {
							'Content-Type': 'application/json',
							Authorization: `Bearer ${token}`,
						},
						httpsAgent,
					}
				);

				console.log(response.data.text.length, 'response.data');

				const keywordTexts = response.data.text
					.slice(0, 3)
					.map((item: any) => {
						// console.log(item, 'item');
						return {
							keyword: item.text,
							volume: item.keywordIdeaMetrics
								.avgMonthlySearches,
							competition:
								item.keywordIdeaMetrics
									.competitionIndex,
						};
					});

				finalKeywordsArray.push(...keywordTexts);
			} catch (error) {
				console.error(
					`Error fetching for keyword "${userKeyword}":`,
					error
				);
			}
		}

		console.log(finalKeywordsArray.length, 'finalKeywordsArray');
		return finalKeywordsArray;

		// __________________________________________________________
		// const apiUrl = 'https://bloggr.ai:3011/getKeywords';

		// const httpsAgent = new https.Agent({
		// 	rejectUnauthorized: false,
		// });

		// const response = await axios.post(
		// 	apiUrl,
		// 	{
		// 		keyword,
		// 		country,
		// 	},
		// 	{
		// 		headers: {
		// 			'Content-Type': 'application/json',
		// 			Authorization: `Bearer ${token}`,
		// 		},
		// 		httpsAgent,
		// 	}
		// );

		// if (response.status !== 200) {
		// 	throw new Error(
		// 		`Failed to fetch primary keyword: ${response.statusText}`
		// 	);
		// }
		// const keywordTexts = response.data.text.map(
		// 	(item: any) => item.text
		// );

		// console.log(keywordTexts, 'keywordTexts');
		// return keywordTexts.slice(0, 5);
	} catch (error: any) {
		console.error('ERROR:', error);
	}
};

export const setPrimarySecondaryKeywordData = async (
	primaryKeyword: string,
	secondaryKeyword: string
): Promise<any> => {
	console.log(
		primaryKeyword,
		secondaryKeyword,
		'primaryKeyword>>>>>>>>>>>>>>>>>>, secondaryKeyword>>>>>>>>>>>>>>>>>>>>>>>>>>>'
	);
};

export const getTitleData = async (
	topic: string,
	primaryKeyword: string
): Promise<any> => {
	console.log(topic, primaryKeyword, 'topic, primaryKeyword');

	const apiUrl = 'https://bloggr.ai:3011/generatetitle';

	const httpsAgent = new https.Agent({
		rejectUnauthorized: false,
	});

	const response = await axios.post(
		apiUrl,
		{
			topic,
			primaryKeyword,
		},
		{
			headers: {
				'Content-Type': 'application/json',
				Authorization: `Bearer ${token}`,
			},
			httpsAgent,
		}
	);

	if (response.status !== 200) {
		throw new Error(`Failed to fetch title: ${response.statusText}`);
	}

	const title = response.data.title;
	console.log(title, 'title');
	return title;
};

export const getReferenceOutlineData = async (
	title: string,
	primaryKeyword: string,
	threadId: string
): Promise<any> => {
	console.log(
		title,
		primaryKeyword,
		threadId,
		'topic, primaryKeyword, threadId'
	);

	const API_KEY =
		'ed42265bbb019066092bc32e9b5e604f0ed93b2303470978a6d8b355166a37c5';
	const query = title;

	const url = `https://serpapi.com/search.json?q=${encodeURIComponent(
		query
	)}&hl=en&gl=us&api_key=${API_KEY}`;

	try {
		const response = await axios.get(url);

		const links = response.data.organic_results.map(
			(item: any) => item.link
		);
		// return links.slice(0, 5);
		// const httpsAgentData = new https.Agent({
		// 	rejectUnauthorized: false,
		// });
		const crawlResults = Promise.all(
			links.slice(0, 5).map(async (link: string) => {
				console.log(link, 'link');
				const crawlApiUrl = 'https://bloggr.ai:3013/crawl';

				const httpsAgentData = new https.Agent({
					rejectUnauthorized: false,
				});

				const form = new FormData();
				form.append('user_id', threadId);
				form.append('urls', link);

				const crawlResponse = await axios.post(
					crawlApiUrl,
					form,
					{
						headers: {
							'Content-Type': 'multipart/form-data',
							Authorization: `Bearer ${token}`,
						},
						httpsAgent: httpsAgentData,
					}
				);

				if (crawlResponse.status !== 200) {
					throw new Error(
						`Failed to fetch title: ${crawlResponse.statusText}`
					);
				}

				return crawlResponse.data;
			})
		);

		const generateOutlineApiUrl = 'https://bloggr.ai:3013/process';
		const httpsAgentData = new https.Agent({
			rejectUnauthorized: false,
		});

		// Wait for all crawlResults to complete before hitting the generate outline API
		await crawlResults;

		const formProcess = new FormData();
		formProcess.append('user_id', threadId);
		formProcess.append('language', 'English');
		formProcess.append('primary_keyword', primaryKeyword);
		formProcess.append('title', title);
		formProcess.append('include_crawled', 'true');
		formProcess.append('secondary_keywords', '');

		const generateOutlineResponse = await axios.post(
			generateOutlineApiUrl,
			formProcess,
			{
				headers: {
					...formProcess.getHeaders(),
					Authorization: `Bearer ${token}`,
				},
				httpsAgent: httpsAgentData,
			}
		);

		updateThreadObject(threadId, {
			outline: generateOutlineResponse.data.outline_generation
				.outline_data.parsed_outline,
			title: title,
			primary_keywords: primaryKeyword,
		});
		return generateOutlineResponse.data;
	} catch (error: any) {
		console.error('ERROR:', error);
	}
};

export const addInterlinkingData = async (
	title: string,
	threadId: string
): Promise<any> => {
	try {
		console.log(title, threadId, 'title, threadId');
		const dummyLink =
			'https://www.drupal.org/project/dummy_link/git-instructions';

		updateThreadObject(threadId, {
			links: [
				{
					keyword: title,
					link: dummyLink,
				},
			],
			secondary_keywords: '',
			brandVoice:
				'- To proceed with the analysis in the requested format, please provide key details or a summary about the brand. This may include:\r\n- Mission and vision of the brand\r\n- Description of products or services\r\n- Target market or audience\r\n- Tone and style of communication\r\n- Distinguishing features or traits\r\n- With this information, I can then craft a comprehensive brand voice description for you.',
			aiPersona:
				'H1: Best AI Tools for Writing SEO-Rich Blog Content\n\nH2: TL;DR\n\nH2: Introduction\n\nH2: Why Use AI Tools for SEO Blog Writing?\n\nH2: Key Features to Look for in AI SEO Blog Tools\n(Add 5-6 Key Features)\n\nH2: 5 Best AI Tools for Writing SEO-Rich Blog Content in 2025\nH3s:\nBloggr.AI\nJasper AI\nWritesonic\nCopy.ai\nNeuralText\n\nH3: Conclusion',
			model: 'GPT-o1-mini',
			language: 'English',
			user_id: threadId,
		});
		return 'success';
	} catch (error: any) {
		console.error('ERROR:', error);
	}
};

export const createBlogData = async (threadId: string): Promise<any> => {
	console.log(threadId, 'threadId');
	const generateBlogApiUrl = 'https://bloggr.ai:3013/generate_blog';
	const httpsAgentData = new https.Agent({
		rejectUnauthorized: false,
	});

	const fileData = loadFileData();
	const blogDraftObj = fileData.find(
		(item: any) => item.thread_id === threadId
	);

	if (!blogDraftObj) {
		console.error(`No blog draft found for thread_id: ${threadId}`);
		return { error: 'No blog draft found for the provided threadId.' };
	}
	// console.log(blogDraftObj, 'blogDraftObj');

	try {
		const response = await axios.post(
			generateBlogApiUrl,
			blogDraftObj,
			{
				httpsAgent: httpsAgentData,
				headers: {
					'Content-Type': 'application/json',
					Authorization: `Bearer ${token}`,
				},
			}
		);

		updateThreadObject(threadId, { blog: response.data });

		return response.data.blog_content;
	} catch (error: any) {
		console.error('Error generating blog:', error.message);
		return { message: 'failed' };
	}
};

export const getBlogData = async (threadId: string): Promise<any> => {
	console.log(threadId, 'threadId');
	const fileData = loadFileData();
	const blogDraftObj = fileData.find(
		(item: any) => item.thread_id === threadId
	);
	return blogDraftObj.blog.blog_content;
};
