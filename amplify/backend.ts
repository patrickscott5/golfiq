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
// Which website may call it from a browser:
//  - deployed by Amplify Hosting (AWS_APP_ID and AWS_BRANCH are set during the build): that branch's site
//  - your sandbox (npx ampx sandbox): the local dev server
const { AWS_APP_ID, AWS_BRANCH } = process.env;
const allowedOrigins =
  AWS_APP_ID && AWS_BRANCH
    ? [`https://${AWS_BRANCH.replace(/[^a-zA-Z0-9-]/g, '-')}.${AWS_APP_ID}.amplifyapp.com`]
    : ['http://localhost:3000'];

const claudeUrl = backend.claude.resources.lambda.addFunctionUrl({
  authType: FunctionUrlAuthType.NONE,
  cors: {
    allowedOrigins,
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
