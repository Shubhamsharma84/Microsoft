import { app, HttpRequest, HttpResponseInit, InvocationContext } from '@azure/functions';
import { getChatCompletion, isConfigured } from '../azureOpenAI';
import { buildPrompt, SYSTEM_INSTRUCTION } from '../prompts';
import type { GenerateInsightsRequest } from '../types';
import { TestAspect } from '../types';

const CORS_HEADERS = { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' };

async function handleGenerateInsights(request: HttpRequest, context: InvocationContext): Promise<HttpResponseInit> {
  if (request.method === 'OPTIONS') {
    return { status: 204, headers: CORS_HEADERS };
  }
  context.log('Generate insights request received.');

  if (!isConfigured()) {
    return {
      status: 503,
      jsonBody: { error: 'Azure OpenAI is not configured. Set AZURE_OPENAI_ENDPOINT and AZURE_OPENAI_API_KEY.' },
      headers: CORS_HEADERS,
    };
  }

  let body: GenerateInsightsRequest;
  try {
    body = (await request.json()) as GenerateInsightsRequest;
  } catch {
    return {
      status: 400,
      jsonBody: { error: 'Invalid JSON body.' },
      headers: CORS_HEADERS,
    };
  }

  const { mainInput, aspect, url, automationTool, automationLanguage, isPlaywrightMCP } = body;
  if (!mainInput || !aspect) {
    return {
      status: 400,
      jsonBody: { error: 'mainInput and aspect are required.' },
      headers: CORS_HEADERS,
    };
  }

  if (aspect === TestAspect.MANUAL_EXECUTION) {
    return {
      status: 200,
      jsonBody: { text: 'Manual execution stage has no AI response.' },
      headers: CORS_HEADERS,
    };
  }

  try {
    const userPrompt = buildPrompt(aspect, mainInput, {
      url,
      automationTool,
      automationLanguage,
      isPlaywrightMCP,
    });
    const text = await getChatCompletion(SYSTEM_INSTRUCTION, userPrompt);
    return {
      status: 200,
      jsonBody: { text },
      headers: CORS_HEADERS,
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    context.log('Azure OpenAI error:', String(err));
    return {
      status: 500,
      jsonBody: { error: message, text: '' },
      headers: CORS_HEADERS,
    };
  }
}

app.http('generateInsights', {
  methods: ['POST', 'OPTIONS'],
  route: 'generate-insights',
  authLevel: 'anonymous',
  handler: handleGenerateInsights,
});
