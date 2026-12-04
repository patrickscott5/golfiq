import { defineAuth } from '@aws-amplify/backend';

/**
 * GolfIQ sign-in: email + password, with a verification code emailed at signup.
 * The signup page saves the golfer's first name as both `given_name` and `name`,
 * and Profile lets them change `given_name`, so both are declared here.
 * @see https://docs.amplify.aws/gen2/build-a-backend/auth
 */
export const auth = defineAuth({
  loginWith: {
    email: true,
  },
  userAttributes: {
    givenName: { required: false, mutable: true },
    fullname: { required: false, mutable: true },
  },
});
