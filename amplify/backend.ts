import { defineBackend } from '@aws-amplify/backend';
import { FunctionUrlAuthType, HttpMethod } from 'aws-cdk-lib/aws-lambda';
import { auth } from './auth/resource';
import { data } from './data/resource';
import { claude } from './functions/claude/resource';

/**
 * @see https://docs.amplify.aws/react/build-a-backend/ to add storage, functions, and more
 */
const backend = defineBackend({
  auth,
  data,
  claude,
});

// The Claude function checks each caller's sign-in token against this user pool.
backend.claude.addEnvironment('USER_POOL_ID', backend.auth.resources.userPool.userPoolId);
backend.claude.addEnvironment('USER_POOL_CLIENT_ID', backend.auth.resources.userPoolClient.userPoolClientId);

// A direct web address for the function. AWS's API service stops requests at 30 seconds, and a full
// plan can take longer, so the app calls the function directly. The URL itself is public; the function
// refuses any request without a valid GolfIQ sign-in token.
const claudeUrl = backend.claude.resources.lambda.addFunctionUrl({
  authType: FunctionUrlAuthType.NONE,
  cors: {
    // Only the GolfIQ app may call it from a browser. The hosted site's address is added at deploy time.
    allowedOrigins: ['http://localhost:3000'],
    allowedMethods: [HttpMethod.POST],
    allowedHeaders: ['authorization', 'content-type'],
  },
});

// Published in amplify_outputs.json so the app knows where to send requests.
backend.addOutput({
  custom: {
    claudeUrl: claudeUrl.url,
  },
});
