"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useAuth } from "@/hooks/useAuth";
import { FaEnvelope } from "react-icons/fa";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
  InputOTPSeparator,
} from "@/components/ui/input-otp";

export default function VerifyEmailPage() {
  const [code, setCode] = useState("");
  const [email, setEmail] = useState("");
  const [resending, setResending] = useState(false);
  const { verify, isLoading, error } = useAuth();

  useEffect(() => {
    const storedEmail = sessionStorage.getItem("email");
    if (storedEmail) {
      setEmail(storedEmail);
    }
  }, []);

  const handleComplete = async (value: string) => {
    if (value.length === 6 && email) {
      await verify({ email, verification_code: parseInt(value) });
    }
  };

  const handleResendCode = async () => {
    setResending(true);
    try {
      // In a real application, you would call an API to resend the code
      await new Promise((resolve) => setTimeout(resolve, 1000));
    } catch (error) {
      console.error("Failed to resend code:", error);
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="container flex items-center justify-center min-h-[calc(100vh-64px)]">
      <Card className="mx-auto max-w-md w-full border border-gray-200 rounded-lg bg-white shadow-sm">
        <CardHeader className="space-y-1 p-6">
          <CardTitle className="text-2xl font-bold text-gray-900">
            Подтверждение email
          </CardTitle>
          <CardDescription className="text-sm text-gray-500">
            Мы отправили 6-значный код подтверждения на {email || "ваш email"}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 p-6">
          <div className="flex justify-center py-4">
            <FaEnvelope className="h-12 w-12 text-blue-500" />
          </div>
          <div className="flex justify-center">
            <InputOTP
              maxLength={6}
              value={code}
              onChange={setCode}
              onComplete={handleComplete}
              disabled={isLoading}
              render={({ slots }) => (
                <div className="flex gap-2">
                  <InputOTPGroup>
                    {slots.slice(0, 3).map((slot, index) => (
                      <InputOTPSlot
                        key={index}
                        {...slot}
                        className="h-10 w-10 text-center relative flex items-center justify-center rounded-md border border-gray-200 bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
                      />
                    ))}
                  </InputOTPGroup>
                  <InputOTPSeparator />
                  <InputOTPGroup>
                    {slots.slice(3, 6).map((slot, index) => (
                      <InputOTPSlot
                        key={index + 3}
                        {...slot}
                        className="h-10 w-10 text-center relative flex items-center justify-center rounded-md border border-gray-200 bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500"
                      />
                    ))}
                  </InputOTPGroup>
                </div>
              )}
            />
          </div>
          {error && (
            <div className="text-sm font-medium text-red-500 text-center p-2 bg-red-50 rounded">
              {typeof error === "string" ? error : "Неверный код подтверждения"}
            </div>
          )}
          <div className="text-sm text-center text-gray-500">
            Не получили код?{" "}
            <Button
              variant="link"
              className="p-0 h-auto text-blue-500 underline"
              onClick={handleResendCode}
              disabled={resending}
            >
              {resending ? "Отправка..." : "Отправить снова"}
            </Button>
          </div>
        </CardContent>
        <CardFooter className="flex flex-col space-y-4 p-6 pt-0">
          <Link href="/auth/login" className="w-full">
            <Button
              variant="outline"
              className="w-full border border-gray-200 bg-white text-gray-900 hover:bg-gray-100 h-10 px-4 py-2 rounded-md"
            >
              Вернуться к входу
            </Button>
          </Link>
        </CardFooter>
      </Card>
    </div>
  );
}
