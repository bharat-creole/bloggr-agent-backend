import assistantService from '../../ai/llm/openai/assistants/assistantService';
import {
	addInterlinkingData,
	chatbotService,
	createBlogData,
	getBlogData,
	getDynamicServerDatas,
	getPrimaryKeywordData,
	getReferenceOutlineData,
	getStaticServerDatas,
	getTitleData,
	getUsageData,
	setPrimarySecondaryKeywordData,
} from '../../ai/chatbot/chatbotService';
import type { NextFunction, Request, Response } from 'express';
const assistantservice = new assistantService();

export const chatAIChatbot = async (
	req: Request,
	res: Response,
	next: NextFunction
): Promise<any> => {
	try {
		const chatbotResponse = chatbotService(req, res);

		return res.status(200).json({
			message: 'Chatbot response received',
			gptresponse: chatbotResponse,
		});
	} catch (err) {
		console.error('Error while saving static server metrics:', err);
		next(err);
	}
};

export const createAssistants = async (
	req: Request,
	res: Response,
	next: NextFunction
): Promise<any> => {
	try {
		const createAssistant = assistantservice.createAssistants();
		return res.status(200).json({
			message: 'success',
			data: createAssistant,
		});
	} catch (err) {
		console.error('Error while saving static server metrics:', err);
		next(err);
	}
};

export const createAssistantThread = async (
	req: Request,
	res: Response,
	next: NextFunction
): Promise<any> => {
	try {
		const createThread = await assistantservice.createAssistantThread();
		console.log('createAssistant:', createThread);
		return res.status(200).json({
			message: 'success',
			data: createThread,
		});
	} catch (err) {
		console.error('Error', err);
		next(err);
	}
};

export const getAssistantMessages = async (
	req: Request,
	res: Response,
	next: NextFunction
): Promise<any> => {
	try {
		// return req.params;

		await assistantservice.getAssistantMessages(req, res);

		// return res.status(200).json({
		// 	message: 'success',
		// 	data: assistantMsg,
		// });
	} catch (err) {
		console.error('Error :', err);
		next(err);
	}
};

export const getAssistantActions = async (
	req: Request,
	res: Response,
	next: NextFunction
): Promise<any> => {
	try {
		await assistantservice.getAssistantActions(req, res);
	} catch (err) {
		console.error('Error ', err);
		next(err);
	}
};

export const getStaticServerData = async (
	req: Request,
	res: Response,
	next: NextFunction
): Promise<any> => {
	try {
		const staticServerData = await getStaticServerDatas(req, res);
		return res.status(200).json({
			message: 'success',
			data: staticServerData,
		});
	} catch (err) {
		console.error('Error ', err);
		next(err);
	}
};
export const getDynamicServerData = async (
	req: Request,
	res: Response,
	next: NextFunction
): Promise<any> => {
	try {
		const dynamicServerData = await getDynamicServerDatas(req, res);

		return res.status(200).json({
			message: 'successs',
			data: dynamicServerData,
		});
	} catch (err) {
		console.error('Error ', err);
		next(err);
	}
};
export const getUsageFromDBData = async (
	req: Request,
	res: Response,
	next: NextFunction
): Promise<any> => {
	try {
		const usageFromDBData = await getUsageData(req, res);
		return res.status(200).json({
			message: 'successs',
			data: usageFromDBData,
		});
	} catch (err) {
		console.error('Error ', err);
		next(err);
	}
};

export const getPrimaryKeyword = async (
	req: Request,
	res: Response,
	next: NextFunction
): Promise<any> => {
	try {
		const { keyword, country } = req.body;
		const primaryKeyword = await getPrimaryKeywordData(
			keyword,
			'United States'
		);
		return res.status(200).json({
			message: 'success',
			data: primaryKeyword,
		});
	} catch (err: any) {
		console.error('Error ', err.message);
		next(err);
	}
};

export const setPrimarySecondaryKeyword = async (
	req: Request,
	res: Response,
	next: NextFunction
): Promise<any> => {
	try {
		const { primaryKeyword, secondaryKeyword } = req.body;
		const setPrimarySecondaryKeyword =
			await setPrimarySecondaryKeywordData(
				primaryKeyword,
				secondaryKeyword
			);
		return res.status(200).json({
			message: 'success',
			data: setPrimarySecondaryKeyword,
		});
	} catch (err) {
		console.error('Error ', err);
		next(err);
	}
};

export const getTitle = async (
	req: Request,
	res: Response,
	next: NextFunction
): Promise<any> => {
	try {
		const { topic, primaryKeyword } = req.body;
		const title = await getTitleData(topic, primaryKeyword);
		return res.status(200).json({
			message: 'success',
			data: title,
		});
	} catch (err) {
		console.error('Error ', err);
		next(err);
	}
};

export const getReferenceOutline = async (
	req: Request,
	res: Response,
	next: NextFunction
): Promise<any> => {
	try {
		const { title, primaryKeyword, threadId } = req.body;
		const referenceOutline = await getReferenceOutlineData(
			title,
			primaryKeyword,
			threadId
		);
		return res.status(200).json({
			message: 'success',
			data: referenceOutline,
		});
	} catch (err) {
		console.error('Error ', err);
		next(err);
	}
};

export const addInterlinking = async (
	req: Request,
	res: Response,
	next: NextFunction
): Promise<any> => {
	try {
		const { title, threadId } = req.body;
		const interlinking = await addInterlinkingData(title, threadId);
		return res.status(200).json({
			message: 'success',
			data: interlinking,
		});
	} catch (err) {
		console.error('Error ', err);
		next(err);
	}
};

export const createBlog = async (
	req: Request,
	res: Response,
	next: NextFunction
): Promise<any> => {
	try {
		const { threadId } = req.body;
		const blog = await createBlogData(threadId);
		if (blog.message === 'failed') {
			return res.status(400).json({
				message: 'failed',
				data: blog,
			});
		}
		return res.status(200).json({
			message: 'success',
			data: blog,
		});
	} catch (err) {
		console.error('Error ', err);
		next(err);
	}
};

export const getBlog = async (
	req: Request,
	res: Response,
	next: NextFunction
): Promise<any> => {
	try {
		const { threadId } = req.body;
		const blog = await getBlogData(threadId);

		return res.status(200).json({
			message: 'success',
			data: blog,
		});
	} catch (err) {
		console.error('Error ', err);
		next(err);
	}
};
