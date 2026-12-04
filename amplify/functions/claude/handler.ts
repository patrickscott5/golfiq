import { CognitoJwtVerifier } from 'aws-jwt-verify';
import type { LambdaFunctionURLEvent, LambdaFunctionURLResult } from 'aws-lambda';

/**
 * Calls Claude on behalf of a signed-in GolfIQ golfer.
 *
 * Security:
 *  - The caller must send a valid sign-in token from GolfIQ's user pool, or the request is refused.
 *  - The model is fixed here and the request size is capped, so a signed-in user can only make
 *    GolfIQ-shaped requests with this key, not use it for anything they like.
 *  - Only token counts are logged (for cost tracking), never what golfers wrote.
 */

// Change the model here only. Models are retired over time:
// https://platform.claude.com/docs/en/about-claude/model-deprecations
const MODEL = 'claude-sonnet-5-5';
const MAX_OUTPUT_TOKENS = 16384;   // a full plan needs the most
const MAX_MESSAGES = 60;           // a long coach conversation
const MAX_INPUT_CHARS = 200_000;   // all text sent in one request, combined

const verifier = CognitoJwtVerifier.create({
  userPoolId: process.env.USER_POOL_ID!,
  clientId: process.env.USER_POOL_CLIENT_ID!,
  tokenUse: 'id',
});

const reply = (statusCode: number, body: unknown): LambdaFunctionURLResult => ({
  statusCode,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

type Message = { role: 'user' | 'assistant'; content: string };

export const handler = async (event: LambdaFunctionURLEvent): Promise<LambdaFunctionURLResult> => {
  // 1. Who is asking?
  const header = event.headers?.authorization || event.headers?.Authorization || '';
  const token = header.replace(/^Bearer\s+/i, '');
  let golferId: string;
  try {
    golferId = (await verifier.verify(token)).sub;
  } catch {
    return reply(401, { error: 'Please sign in again.' });
  }

  // 2. Is the request GolfIQ-shaped?
  let body: { system?: unknown; messages?: unknown; max_tokens?: unknown };
  try {
    const raw = event.isBase64Encoded ? Buffer.from(event.body || '', 'base64').toString('utf8') : event.body || '{}';
    body = JSON.parse(raw);
  } catch {
    return reply(400, { error: 'Invalid request.' });
  }
  const { system, messages } = body;
  const valid =
    (system === undefined || typeof system === 'string') &&
    Array.isArray(messages) &&
    messages.length > 0 &&
    messages.length <= MAX_MESSAGES &&
    messages.every(
      (m: any) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.length > 0,
    );
  if (!valid) return reply(400, { error: 'Invalid request.' });
  const inputChars = (typeof system === 'string' ? system.length : 0) + (messages as Message[]).reduce((n, m) => n + m.content.length, 0);
  if (inputChars > MAX_INPUT_CHARS) return reply(413, { error: 'That request is too long.' });
  const maxTokens = Math.min(Math.max(Math.floor(Number(body.max_tokens)) || 1024, 1), MAX_OUTPUT_TOKENS);

  // 3. Ask Claude.
  let res: Response;
  try {
    res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY!,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: maxTokens,
        ...(typeof system === 'string' ? { system } : {}),
        messages: (messages as Message[]).map(({ role, content }) => ({ role, content })),
      }),
    });
  } catch {
    return reply(502, { error: "Couldn't reach the AI service. Please try again." });
  }
  const data: any = await res.json().catch(() => ({}));
  if (!res.ok) {
    console.error(JSON.stringify({ msg: 'anthropic_error', status: res.status, type: data?.error?.type }));
    return reply(502, { error: data?.error?.message || 'The AI service returned an error.' });
  }

  console.log(JSON.stringify({ msg: 'usage', golfer: golferId, input_tokens: data.usage?.input_tokens, output_tokens: data.usage?.output_tokens }));
  return reply(200, { content: data.content, stop_reason: data.stop_reason, usage: data.usage });
};
