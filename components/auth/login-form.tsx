'use client';

import { useState, useTransition } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import Link from 'next/link';

import { login } from '@/actions/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label'; // Sometimes used directly

// Simple schema just for the form
const LoginSchema = z.object({
    email: z.string().email(),
    password: z.string().min(1, "Password is required"),
});

export function LoginForm() {
    const [error, setError] = useState<string | undefined>('');
    const [success, setSuccess] = useState<string | undefined>('');
    const [isPending, startTransition] = useTransition();

    const form = useForm<z.infer<typeof LoginSchema>>({
        resolver: zodResolver(LoginSchema),
        defaultValues: {
            email: '',
            password: '',
        },
    });

    const onSubmit = (values: z.infer<typeof LoginSchema>) => {
        setError('');
        setSuccess('');

        startTransition(() => {
            login(values).then((data) => {
                if (data?.error) {
                    setError(data.error);
                }
                // If success, logic in action handles redirect or we can do it here.
                // Action was doing signIn which redirects.
            });
        });
    };

    return (
        <Card className="w-[350px] shadow-lg">
            <CardHeader>
                <CardTitle>ログイン</CardTitle>
                <CardDescription>メールアドレスを入力してログインしてください。</CardDescription>
                <div className="bg-yellow-50 text-yellow-800 text-xs p-2 rounded border border-yellow-200 mt-2">
                    ※Stand.fmのアカウントとは異なります。このアプリ専用のアカウントでログインしてください。
                </div>
            </CardHeader>
            <CardContent>
                {/* We need Form wrapper if we use Shadcn Form. 
            However, I installed `input`, `label`, `button`. 
            I did NOT install `form`. I should check or use simple HTML form with state.
            Shadcn `form` component is complex (react-hook-form wrapper).
            For speed, I will use standard form elements with react-hook-form manually or just state.
            Let's use Shadcn `Input` and `Label`. */}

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
                    <Button type="submit" className="w-full" disabled={isPending}>
                        {isPending ? "ログイン中..." : "ログイン"}
                    </Button>
                </form>
            </CardContent>
            <CardFooter className="flex justify-center">
                <Button variant="link" asChild>
                    <Link href="/register">アカウントをお持ちでないですか？ 登録する</Link>
                </Button>
            </CardFooter>
        </Card>
    );
}
