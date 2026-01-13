'use client';

import { useState, useTransition } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { register } from '@/actions/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';

const RegisterSchema = z.object({
    email: z.string().email(),
    password: z.string().min(6, "Password must be at least 6 characters"),
});

export function RegisterForm() {
    const [error, setError] = useState<string | undefined>('');
    const [success, setSuccess] = useState<string | undefined>('');
    const [isPending, startTransition] = useTransition();
    const router = useRouter();

    const form = useForm<z.infer<typeof RegisterSchema>>({
        resolver: zodResolver(RegisterSchema),
        defaultValues: {
            email: '',
            password: '',
        },
    });

    const onSubmit = (values: z.infer<typeof RegisterSchema>) => {
        setError('');
        setSuccess('');

        startTransition(() => {
            register(values).then((data) => {
                if (data.error) {
                    setError(data.error);
                } else {
                    setSuccess(data.success);
                    // Redirect to login after short delay?
                    setTimeout(() => {
                        router.push('/login');
                    }, 1000);
                }
            });
        });
    };

    return (
        <Card className="w-[350px] shadow-lg">
            <CardHeader>
                <CardTitle>新規登録</CardTitle>
                <CardDescription>アカウントを作成して文字起こしを始めましょう。</CardDescription>
                <div className="bg-yellow-50 text-yellow-800 text-xs p-2 rounded border border-yellow-200 mt-2">
                    ※Stand.fmのアカウントとは異なります。このアプリ専用のアカウントを作成してください。
                </div>
            </CardHeader>
            <CardContent>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="email">メールアドレス</Label>
                        <Input
                            {...form.register("email")}
                            id="email"
                            placeholder="m@example.com"
                            disabled={isPending}
                        />
                        {form.formState.errors.email && (
                            <p className="text-sm text-red-500">{form.formState.errors.email.message}</p>
                        )}
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="password">パスワード</Label>
                        <Input
                            {...form.register("password")}
                            id="password"
                            type="password"
                            disabled={isPending}
                        />
                        {form.formState.errors.password && (
                            <p className="text-sm text-red-500">{form.formState.errors.password.message}</p>
                        )}
                    </div>
                    {error && (
                        <div className="p-3 bg-red-100 border border-red-400 text-red-700 rounded text-sm">
                            {error}
                        </div>
                    )}
                    {success && (
                        <div className="p-3 bg-green-100 border border-green-400 text-green-700 rounded text-sm">
                            {success}
                        </div>
                    )}
                    <Button type="submit" className="w-full" disabled={isPending}>
                        {isPending ? "アカウント作成中..." : "登録"}
                    </Button>
                </form>
            </CardContent>
            <CardFooter className="flex justify-center">
                <Button variant="link" asChild>
                    <Link href="/login">すでにアカウントをお持ちですか？ ログイン</Link>
                </Button>
            </CardFooter>
        </Card>
    );
}
