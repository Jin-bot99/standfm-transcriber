'use server';

import { z } from 'zod';
import bcrypt from 'bcryptjs';
import db from '@/lib/db';
import { signIn } from '@/lib/auth';
import { AuthError } from 'next-auth';

const RegisterSchema = z.object({
    email: z.string().email({
        message: "有効なメールアドレスを入力してください",
    }),
    password: z.string().min(6, {
        message: "パスワードは6文字以上で入力してください",
    }),
});

export async function register(values: z.infer<typeof RegisterSchema>) {
    const validatedFields = RegisterSchema.safeParse(values);

    if (!validatedFields.success) {
        return { error: "入力内容が無効です！" };
    }

    const { email, password } = validatedFields.data;
    const hashedPassword = await bcrypt.hash(password, 10);

    try {
        const existingUser = await db.user.findUnique({
            where: { email },
        });

        if (existingUser) {
            return { error: "このメールアドレスは既に使用されています！" };
        }

        await db.user.create({
            data: {
                email,
                password: hashedPassword,
            },
        });

        return { success: "アカウントを作成しました！" };
    } catch (error) {
        console.error("Registration error:", error);
        return { error: "アカウント作成中にエラーが発生しました。" };
    }
}

export async function login(values: z.infer<typeof RegisterSchema>) {
    const validatedFields = RegisterSchema.safeParse(values);
    if (!validatedFields.success) {
        return { error: "入力内容が無効です！" };
    }
    const { email, password } = validatedFields.data;

    try {
        await signIn("credentials", {
            email,
            password,
            redirectTo: "/dashboard",
        });
    } catch (error) {
        if (error instanceof AuthError) {
            switch (error.type) {
                case "CredentialsSignin":
                    return { error: "メールアドレスまたはパスワードが間違っています！" };
                default:
                    return { error: "エラーが発生しました！" };
            }
        }
        throw error;
    }
}
