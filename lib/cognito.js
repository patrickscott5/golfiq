// lib/cognito.js
// Amplify Auth configuration for GolfIQ

export const amplifyConfig = {
  Auth: {
    Cognito: {
      userPoolId: "us-east-2_UL3jMOnOZ",
      userPoolClientId: "1uau78l2qtdf8poj1nc9uvniif",
      loginWith: {
        email: true,
      },
    },
  },
};
