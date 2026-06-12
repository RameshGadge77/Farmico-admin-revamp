"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { LogIn } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { useAuth } from "@/features/auth/AuthProvider";
import {
  loginAdmin,
  loginInputSchema,
  type LoginInput,
} from "@/lib/api/endpoints/auth";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function LoginPage() {
  const { signIn } = useAuth();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginInputSchema),
    defaultValues: { email: "", password: "" },
  });

  async function onSubmit(values: LoginInput) {
    try {
      const response = await loginAdmin(values);
      if (!response.token) {
        throw new Error("Login response did not include a token.");
      }
      signIn(response.token, response.user);
      toast.success("Signed in.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Sign in failed.");
    }
  }

  return (
    <Card className="bg-surface">
      <CardHeader>
        <CardTitle>Admin sign in</CardTitle>
        <CardDescription>Use your Farmico admin credentials.</CardDescription>
      </CardHeader>
      <CardContent>
        <form className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" autoComplete="email" {...register("email")} />
            {errors.email ? (
              <p className="text-sm text-danger">{errors.email.message}</p>
            ) : null}
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              autoComplete="current-password"
              {...register("password")}
            />
            {errors.password ? (
              <p className="text-sm text-danger">{errors.password.message}</p>
            ) : null}
          </div>
          <Button className="w-full" disabled={isSubmitting} type="submit">
            <LogIn aria-hidden="true" />
            {isSubmitting ? "Signing in" : "Sign in"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
