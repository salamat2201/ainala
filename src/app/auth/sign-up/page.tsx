// src/app/auth/sign-up/page.tsx
"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { FaEnvelope, FaLock, FaEye, FaEyeSlash, FaUser } from "react-icons/fa";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface ApiError {
  errors?: Record<string, string[]>;
  message?: string;
}

const formSchema = z
  .object({
    name: z
      .string()
      .min(2, "Имя должно содержать не менее 2 символов")
      .max(50, "Имя не должно превышать 50 символов")
      .regex(/^[а-яА-Яa-zA-Z]+$/, "Имя должно содержать только буквы без пробелов"),
    email: z
      .string()
      .email("Неверный формат email")
      .regex(
        /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
        "Введите действительный адрес электронной почты"
      ),
    password: z
      .string()
      .min(6, "Пароль должен быть не менее 6 символов")
      .max(72, "Пароль не должен превышать 72 символа")
      .regex(/[A-Z]/, "Пароль должен содержать хотя бы одну заглавную букву")
      .regex(/[a-z]/, "Пароль должен содержать хотя бы одну строчную букву")
      .regex(/[0-9]/, "Пароль должен содержать хотя бы одну цифру"),
    password_confirmation: z
      .string()
      .min(6, "Пароль должен быть не менее 6 символов"),
  })
  .refine((data) => data.password === data.password_confirmation, {
    message: "Пароли не совпадают",
    path: ["password_confirmation"],
  });

type FormData = z.infer<typeof formSchema>;

export default function SignUpPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const { register, isLoading, error } = useAuth();

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      password_confirmation: "",
    },
    mode: "onChange",
  });

  useEffect(() => {
    if (error) {
      try {
        if (typeof error === "object" && error !== null) {
          const errorObj = error as ApiError;
          
          if (errorObj.errors && typeof errorObj.errors === "object") {
            const newErrors: Record<string, string> = {};
            
            Object.entries(errorObj.errors).forEach(([key, messages]) => {
              if (Array.isArray(messages) && messages.length > 0) {
                newErrors[key] = messages[0];
                // Fix for the first ESLint error - use a type assertion with a more specific type
                const fieldKey = key as string;
                // Only set error if the key is a valid form field
                if (Object.keys(form.getValues()).includes(fieldKey)) {
                  form.setError(fieldKey as keyof FormData, { 
                    type: "manual", 
                    message: messages[0] 
                  });
                }
              }
            });
            
            setFormErrors(newErrors);
          } else if (errorObj.message) {
            setFormErrors({ general: errorObj.message });
          }
        } else if (typeof error === "string") {
          setFormErrors({ general: error });
        }
      } catch {
        // Fix for the second ESLint error - specify a more concrete type for the caught error
        const errorMessage = "Не удалось зарегистрироваться. Пожалуйста, проверьте введенные данные.";
        setFormErrors({
          general: errorMessage
        });
      }
    }
  }, [error, form]);

  const onSubmit = async (data: FormData) => {
    setFormErrors({});
    try {
      await register(data);
    } catch (error) {
      console.error("Registration error:", error);
    }
  };

  return (
    <div className="flex items-center justify-center p-4 pt-[50px] mb-[20px]">
      <div className="w-full max-w-md px-4">
        <Card className="mx-auto w-full border border-gray-200 rounded-lg bg-white shadow-sm">
          <CardHeader className="p-6 space-y-1">
            <CardTitle className="text-2xl font-bold text-gray-900">
              Регистрация
            </CardTitle>
            <CardDescription className="text-sm text-gray-500">
              Создайте аккаунт для репортинга городских проблем
            </CardDescription>
          </CardHeader>
          <CardContent className="p-6">
            <Form {...form}>
              <form
                onSubmit={form.handleSubmit(onSubmit)}
                className="space-y-4"
              >
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-medium text-gray-900">
                        Имя
                      </FormLabel>
                      <div className="relative">
                        <FormControl>
                          <Input
                            placeholder="Иван"
                            {...field}
                            className="!pl-10 h-10 w-full rounded-md border border-gray-200 bg-white px-3 py-2 text-sm"
                          />
                        </FormControl>
                        <FaUser className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                      </div>
                      <FormMessage className="text-sm font-medium text-red-500" />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-medium text-gray-900">
                        Email
                      </FormLabel>
                      <div className="relative">
                        <FormControl>
                          <Input
                            placeholder="email@example.com"
                            type="email"
                            autoComplete="email"
                            {...field}
                            className="!pl-10 h-10 w-full rounded-md border border-gray-200 bg-white px-3 py-2 text-sm"
                          />
                        </FormControl>
                        <FaEnvelope className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                      </div>
                      <FormMessage className="text-sm font-medium text-red-500" />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-medium text-gray-900">
                        Пароль
                      </FormLabel>
                      <div className="relative">
                        <FormControl>
                          <Input
                            placeholder="******"
                            type={showPassword ? "text" : "password"}
                            autoComplete="new-password"
                            {...field}
                            className="!pl-10 h-10 w-full rounded-md border border-gray-200 bg-white px-3 py-2 text-sm"
                          />
                        </FormControl>
                        <FaLock className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                        <Button
                          type="button"
                          variant="ghost"
                          className="absolute right-0 top-0 h-10 w-10 rounded-md hover:bg-gray-100 p-0"
                          onClick={() => setShowPassword(!showPassword)}
                        >
                          {showPassword ? (
                            <FaEyeSlash className="h-4 w-4" />
                          ) : (
                            <FaEye className="h-4 w-4" />
                          )}
                        </Button>
                      </div>
                      <FormMessage className="text-sm font-medium text-red-500" />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="password_confirmation"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-medium text-gray-900">
                        Подтвердите пароль
                      </FormLabel>
                      <div className="relative">
                        <FormControl>
                          <Input
                            placeholder="******"
                            type={showConfirmPassword ? "text" : "password"}
                            autoComplete="new-password"
                            {...field}
                            className="!pl-10 h-10 w-full rounded-md border border-gray-200 bg-white px-3 py-2 text-sm"
                          />
                        </FormControl>
                        <FaLock className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                        <Button
                          type="button"
                          variant="ghost"
                          className="absolute right-0 top-0 h-10 w-10 rounded-md hover:bg-gray-100 p-0"
                          onClick={() =>
                            setShowConfirmPassword(!showConfirmPassword)
                          }
                        >
                          {showConfirmPassword ? (
                            <FaEyeSlash className="h-4 w-4" />
                          ) : (
                            <FaEye className="h-4 w-4" />
                          )}
                        </Button>
                      </div>
                      <FormMessage className="text-sm font-medium text-red-500" />
                    </FormItem>
                  )}
                />
                {(formErrors.general || formErrors.email) && (
                  <div className="text-sm font-medium text-red-500 p-2 bg-red-50 rounded">
                    {formErrors.email || formErrors.general}
                  </div>
                )}
                <div className="text-xs text-gray-500 space-y-1 mt-2">
                  <p>Пароль должен содержать:</p>
                  <ul className="list-disc pl-5">
                    <li>Не менее 6 символов</li>
                    <li>Хотя бы одну заглавную букву</li>
                    <li>Хотя бы одну строчную букву</li>
                    <li>Хотя бы одну цифру</li>
                  </ul>
                </div>
                <Button
                  type="submit"
                  className="w-full bg-blue-500 text-white hover:bg-blue-600 h-10 px-4 py-2 rounded-md"
                  disabled={isLoading || !form.formState.isValid}
                >
                  {isLoading ? "Регистрация..." : "Зарегистрироваться"}
                </Button>
              </form>
            </Form>
          </CardContent>
          <CardFooter className="flex flex-col space-y-4 p-6 pt-0">
            <div className="text-sm text-center text-gray-500">
              Уже есть аккаунт?{" "}
              <Link href="/auth/login" className="underline text-blue-500">
                Войти
              </Link>
            </div>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}