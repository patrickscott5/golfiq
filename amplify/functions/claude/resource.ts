import { defineFunction, secret } from '@aws-amplify/backend';

/**
 * The only part of GolfIQ that holds the Anthropic API key.
 * The key is an Amplify secret (set with `npx ampx sandbox secret set ANTHROPIC_API_KEY`),
 * stored encrypted in AWS and read when the function starts. It never reaches the browser.
 */
export const claude = defineFunction({
  name: 'claude',
  entry: './handler.ts',
  runtime: 22,
  // A full plan can take a minute or more to write; allow up to 5 minutes.
  timeoutSeconds: 300,
  memoryMB: 512,
  environment: {
    ANTHROPIC_API_KEY: secret('ANTHROPIC_API_KEY'),
  },
});
