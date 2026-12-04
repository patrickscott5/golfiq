// app/layout.js
import { Amplify } from "aws-amplify";
import { amplifyConfig } from "@/lib/cognito";
import { AuthProvider } from "@/context/AuthContext";
import "./globals.css";

Amplify.configure(amplifyConfig);

export const metadata = {
  title: "GolfIQ",
  description: "Your AI-powered golf improvement planner",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
