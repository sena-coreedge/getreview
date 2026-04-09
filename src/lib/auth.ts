import { NextAuthOptions } from "next-auth";
import GitHubProvider from "next-auth/providers/github";
import { prisma } from "./prisma";

export const authOptions: NextAuthOptions = {
  providers: [
    GitHubProvider({
      clientId: process.env.GITHUB_CLIENT_ID!,
      clientSecret: process.env.GITHUB_CLIENT_SECRET!,
      authorization: {
        params: { scope: "read:user repo" },
      },
    }),
  ],
  session: {
    strategy: "jwt",
    maxAge: 24 * 60 * 60,
  },
  callbacks: {
    async jwt({ token, account, profile }) {
      if (account && profile) {
        token.accessToken = account.access_token;
        const githubProfile = profile as {
          id: number;
          login: string;
          name?: string;
          email?: string;
          avatar_url?: string;
        };
        token.githubId = String(githubProfile.id);
        token.login = githubProfile.login;

        await prisma.user.upsert({
          where: { githubId: String(githubProfile.id) },
          update: {
            login: githubProfile.login,
            name: githubProfile.name ?? null,
            email: githubProfile.email ?? null,
            avatarUrl: githubProfile.avatar_url ?? null,
          },
          create: {
            githubId: String(githubProfile.id),
            login: githubProfile.login,
            name: githubProfile.name ?? null,
            email: githubProfile.email ?? null,
            avatarUrl: githubProfile.avatar_url ?? null,
          },
        });
      }
      return token;
    },
    async session({ session, token }) {
      session.accessToken = token.accessToken as string;
      if (token.githubId) {
        const user = await prisma.user.findUnique({
          where: { githubId: token.githubId },
        });
        if (user) {
          session.user.id = user.id;
          session.user.login = user.login;
        }
      }
      return session;
    },
  },
  pages: {
    signIn: "/",
    error: "/",
  },
};
