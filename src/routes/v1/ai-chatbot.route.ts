import { get } from 'http';
import {
	chatAIChatbot,
	createAssistants,
	createAssistantThread,
	getAssistantActions,
	getAssistantMessages,
	getDynamicServerData,
	getPrimaryKeyword,
	getTitle,
	getStaticServerData,
	getUsageFromDBData,
	getReferenceOutline,
	addInterlinking,
	createBlog,
	getBlog,
	setPrimarySecondaryKeyword,
} from '../../controllers/chatbot/ai-chabot.controller';

import express from 'express';

const staticChatbotRouter = express.Router();

staticChatbotRouter.post('/chat', chatAIChatbot);

// create assistants
staticChatbotRouter.post('/assistants', createAssistants);

// create threads
staticChatbotRouter.post('/assistants/threads', createAssistantThread);

// messages
staticChatbotRouter.post(
	'/assistants/threads/:threadId/messages',
	getAssistantMessages
);

// actions
staticChatbotRouter.post(
	'/assistants/threads/:threadId/actions',
	getAssistantActions
);

// *********** function Calling Api ***********

// static function call
staticChatbotRouter.post('/assistants/actions/callstatic', getStaticServerData);

// dynamic function call
staticChatbotRouter.post(
	'/assistants/actions/calldynamic',
	getDynamicServerData
);

// usage function call
staticChatbotRouter.post('/assistants/actions/callusage', getUsageFromDBData);

// get primary keyword
staticChatbotRouter.post(
	'/assistants/actions/get_primary_keyword',
	getPrimaryKeyword
);

// set primary secondary keyword
staticChatbotRouter.post(
	'/assistants/actions/set_primary_secondary_keyword',
	setPrimarySecondaryKeyword
);

// get title
staticChatbotRouter.post('/assistants/actions/get_title', getTitle);

// get reference outline
staticChatbotRouter.post(
	'/assistants/actions/get_reference_outline',
	getReferenceOutline
);

// add interlinking
staticChatbotRouter.post(
	'/assistants/actions/add_interlinking',
	addInterlinking
);

// create blog
staticChatbotRouter.post('/assistants/actions/create_blog', createBlog);

// get blog
staticChatbotRouter.post('/assistants/actions/get_blog', getBlog);

export default staticChatbotRouter;
