// src/app/account/profile/page.tsx
"use client";

import { useState, useEffect, useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  FaUser,
  FaEnvelope,
  FaLock,
  FaEye,
  FaEyeSlash,
  FaCamera,
} from "react-icons/fa";
import { useAppDispatch, useAppSelector } from "@/lib/store";
import {
  updateProfile,
  deletePhoto,
  changePassword,
} from "@/features/auth/authSlice";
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
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Label } from "@/components/ui/label";

const profileSchema = z.object({
  name: z.string().min(2, "Имя должно содержать не менее 2 символов"),
  surname: z.string().optional(),
  email: z.string().email("Неверный формат email"),
});

const passwordSchema = z
  .object({
    old_password: z.string().min(6, "Пароль должен быть не менее 6 символов"),
    new_password: z.string().min(6, "Пароль должен быть не менее 6 символов"),
    new_password_confirmation: z
      .string()
      .min(6, "Пароль должен быть не менее 6 символов"),
  })
  .refine((data) => data.new_password === data.new_password_confirmation, {
    message: "Пароли не совпадают",
    path: ["new_password_confirmation"],
  });

type ProfileFormData = z.infer<typeof profileSchema>;
type PasswordFormData = z.infer<typeof passwordSchema>;

export default function ProfilePage() {
  const { user } = useAppSelector((state) => state.auth);
  const dispatch = useAppDispatch();

  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [loadingPassword, setLoadingPassword] = useState(false);
  const [loadingPhoto, setLoadingPhoto] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [selectedPhoto, setSelectedPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [formChanged, setFormChanged] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const profileForm = useForm<ProfileFormData>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: user?.name || "",
      surname: user?.surname || "",
      email: user?.email || "",
    },
  });

  const passwordForm = useForm<PasswordFormData>({
    resolver: zodResolver(passwordSchema),
    defaultValues: {
      old_password: "",
      new_password: "",
      new_password_confirmation: "",
    },
  });

  useEffect(() => {
    if (user) {
      profileForm.reset({
        name: user.name,
        surname: user.surname || "",
        email: user.email,
      });
    }
  }, [user, profileForm]);

  // Watch for form changes
  useEffect(() => {
    const subscription = profileForm.watch((value, { type }) => {
      if (type === "change") {
        const formValues = profileForm.getValues();
        if (
          formValues.name !== user?.name ||
          formValues.surname !== (user?.surname || "") ||
          formValues.email !== user?.email
        ) {
          setFormChanged(true);
        } else {
          setFormChanged(false);
        }
      }
    });

    return () => subscription.unsubscribe();
  }, [profileForm, user]);

  const onProfileSubmit = async (data: ProfileFormData) => {
    setLoadingProfile(true);
    setError(null);
    setSuccess(null);

    try {
      await dispatch(
        updateProfile({
          name: data.name,
          surname: data.surname,
          email: data.email,
        })
      ).unwrap();

      setSuccess("Профиль успешно обновлен");
      setFormChanged(false);
    } catch (error: unknown) {
      setError(
        typeof error === "string" ? error : "Ошибка при обновлении профиля"
      );
    } finally {
      setLoadingProfile(false);
    }
  };

  const onPasswordSubmit = async (data: PasswordFormData) => {
    setLoadingPassword(true);
    setError(null);
    setSuccess(null);

    try {
      await dispatch(
        changePassword({
          old_password: data.old_password,
          new_password: data.new_password,
          new_password_confirmation: data.new_password_confirmation,
        })
      ).unwrap();

      passwordForm.reset({
        old_password: "",
        new_password: "",
        new_password_confirmation: "",
      });

      setSuccess("Пароль успешно изменен");
    } catch (error: unknown) {
      setError(
        typeof error === "string" ? error : "Ошибка при изменении пароля"
      );
    } finally {
      setLoadingPassword(false);
    }
  };

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedPhoto(file);

      // Create a preview URL
      const objectUrl = URL.createObjectURL(file);
      setPhotoPreview(objectUrl);

      // Don't automatically upload - user will click the Upload button
    }
  };

  const handlePhotoUpload = async () => {
    if (!selectedPhoto) return;

    setLoadingPhoto(true);
    setError(null);
    setSuccess(null);

    try {
      await dispatch(
        updateProfile({
          photo: selectedPhoto,
        })
      ).unwrap();

      setSuccess("Фотография успешно обновлена");
      setSelectedPhoto(null);
    } catch (error: unknown) {
      setError(
        typeof error === "string" ? error : "Ошибка при загрузке фотографии"
      );
    } finally {
      setLoadingPhoto(false);
    }
  };

  const handlePhotoDelete = async () => {
    if (!user?.photo_url) return;

    setLoadingPhoto(true);
    setError(null);
    setSuccess(null);

    try {
      await dispatch(deletePhoto()).unwrap();
      setSuccess("Фотография успешно удалена");
      setPhotoPreview(null);
    } catch (error: unknown) {
      setError(
        typeof error === "string" ? error : "Ошибка при удалении фотографии"
      );
    } finally {
      setLoadingPhoto(false);
    }
  };

  return (
    <div className="bg-gray-50 py-6">
      <div className="container max-w-[1200px] px-[15px] mx-auto space-y-6">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-gray-900">
            Профиль
          </h1>
          <p className="text-gray-500">
            Управляйте своими персональными данными и безопасностью
          </p>
        </div>

        <div className="space-y-6">
          <Card className="border border-gray-200 rounded-lg bg-white shadow-sm overflow-hidden">
            <CardHeader className="p-4 sm:p-6 bg-gradient-to-r from-blue-50 to-white">
              <CardTitle className="text-xl sm:text-2xl font-semibold text-gray-900">
                Аватар
              </CardTitle>
              <CardDescription className="text-sm text-gray-500">
                Изображение, которое будет отображаться в вашем профиле
              </CardDescription>
            </CardHeader>
            <CardContent className="p-4 sm:p-6 pt-0">
              <div className="flex flex-col sm:flex-row items-center gap-6 mt-4">
                <Avatar className="h-20 w-20 relative rounded-full overflow-hidden border-4 border-blue-100">
                  {photoPreview ? (
                    <AvatarImage src={photoPreview} alt={user?.name} />
                  ) : user?.photo_url ? (
                    <AvatarImage src={user.photo_url} alt={user?.name} />
                  ) : (
                    <AvatarFallback className="bg-blue-500 text-white text-2xl flex items-center justify-center">
                      {user?.name?.charAt(0)?.toUpperCase()}
                    </AvatarFallback>
                  )}
                </Avatar>
                <div>
                  <div className="mb-4">
                    <Label
                      htmlFor="avatar"
                      className="block text-sm font-medium mb-2"
                    >
                      {photoPreview ? "Фото выбрано" : "Выберите новый аватар"}
                    </Label>
                    <div className="flex flex-col xs:flex-row items-center gap-2">
                      <input
                        ref={fileInputRef}
                        id="avatar"
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handlePhotoSelect}
                      />
                      <Button
                        className="w-full xs:w-auto bg-blue-500 text-white hover:bg-blue-600 flex items-center h-10 px-4 py-2 rounded-md"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={loadingPhoto}
                      >
                        <FaCamera className="mr-2" />
                        Выбрать файл
                      </Button>
                      {photoPreview && (
                        <Button
                          className="w-full xs:w-auto bg-green-600 hover:bg-green-700 text-white h-10 px-4 py-2 rounded-md"
                          onClick={handlePhotoUpload}
                          disabled={loadingPhoto || !selectedPhoto}
                        >
                          {loadingPhoto ? "Загрузка..." : "Загрузить"}
                        </Button>
                      )}
                      <Button
                        className="w-full xs:w-auto text-white bg-red-500 hover:bg-red-600 h-10 px-4 py-2 rounded-md"
                        onClick={handlePhotoDelete}
                        disabled={
                          loadingPhoto || (!user?.photo_url && !photoPreview)
                        }
                      >
                        Удалить
                      </Button>
                    </div>
                  </div>
                  <p className="text-xs text-gray-500">
                    Рекомендуемый размер: 256x256 пикселей. Формат: JPG или PNG.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Tabs defaultValue="profile" className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-4 h-10 items-center justify-center rounded-md bg-gray-100 p-1 text-gray-500">
              <TabsTrigger
                value="profile"
                className="inline-flex items-center justify-center whitespace-nowrap rounded-sm px-3 py-1.5 text-sm font-medium data-[state=active]:bg-white data-[state=active]:text-blue-500 data-[state=active]:shadow-sm"
              >
                Профиль
              </TabsTrigger>
              <TabsTrigger
                value="password"
                className="inline-flex items-center justify-center whitespace-nowrap rounded-sm px-3 py-1.5 text-sm font-medium data-[state=active]:bg-white data-[state=active]:text-blue-500 data-[state=active]:shadow-sm"
              >
                Безопасность
              </TabsTrigger>
            </TabsList>
            <TabsContent value="profile" className="space-y-4">
              <Card className="border border-gray-200 rounded-lg bg-white shadow-sm overflow-hidden">
                <CardHeader className="p-4 sm:p-6 bg-gradient-to-r from-blue-50 to-white">
                  <CardTitle className="text-xl sm:text-2xl font-semibold text-gray-900">
                    Личная информация
                  </CardTitle>
                  <CardDescription className="text-sm text-gray-500">
                    Обновите свои личные данные
                  </CardDescription>
                </CardHeader>
                <CardContent className="p-4 sm:p-6 pt-0">
                  <Form {...profileForm}>
                    <form
                      onSubmit={profileForm.handleSubmit(onProfileSubmit)}
                      className="space-y-4 mt-4"
                    >
                      <FormField
                        control={profileForm.control}
                        name="name"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-sm font-medium">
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
                              <FaUser className="absolute left-3 top-3 h-4 w-4 text-blue-400" />
                            </div>
                            <FormMessage className="text-sm font-medium text-red-500" />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={profileForm.control}
                        name="surname"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-sm font-medium">
                              Фамилия
                            </FormLabel>
                            <div className="relative">
                              <FormControl>
                                <Input
                                  placeholder="Иванов"
                                  {...field}
                                  className="!pl-10 h-10 w-full rounded-md border border-gray-200 bg-white px-3 py-2 text-sm"
                                />
                              </FormControl>
                              <FaUser className="absolute left-3 top-3 h-4 w-4 text-blue-400" />
                            </div>
                            <FormMessage className="text-sm font-medium text-red-500" />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={profileForm.control}
                        name="email"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-sm font-medium">
                              Email
                            </FormLabel>
                            <div className="relative">
                              <FormControl>
                                <Input
                                  placeholder="email@example.com"
                                  {...field}
                                  disabled={true}
                                  className="!pl-10 h-10 w-full rounded-md border border-gray-200 bg-white px-3 py-2 text-sm"
                                />
                              </FormControl>
                              <FaEnvelope className="absolute left-3 top-3 h-4 w-4 text-blue-400" />
                            </div>
                            <FormMessage className="text-sm font-medium text-red-500" />
                          </FormItem>
                        )}
                      />
                      {error && (
                        <div className="p-3 bg-red-50 text-sm font-medium text-red-500 rounded-md">
                          {error}
                        </div>
                      )}
                      {success && (
                        <div className="p-3 bg-green-50 text-sm font-medium text-green-600 rounded-md">
                          {success}
                        </div>
                      )}
                      <Button
                        type="submit"
                        disabled={loadingProfile || !formChanged}
                        className="bg-blue-500 text-white hover:bg-blue-600 h-10 px-4 py-2 rounded-md"
                      >
                        {loadingProfile
                          ? "Сохранение..."
                          : "Сохранить изменения"}
                      </Button>
                    </form>
                  </Form>
                </CardContent>
              </Card>
            </TabsContent>
            <TabsContent value="password" className="space-y-4">
              <Card className="border border-gray-200 rounded-lg bg-white shadow-sm overflow-hidden">
                <CardHeader className="p-4 sm:p-6 bg-gradient-to-r from-blue-50 to-white">
                  <CardTitle className="text-xl sm:text-2xl font-semibold text-gray-900">
                    Изменение пароля
                  </CardTitle>
                  <CardDescription className="text-sm text-gray-500">
                    Обновите свой пароль для повышения безопасности
                  </CardDescription>
                </CardHeader>
                <CardContent className="p-4 sm:p-6 pt-0">
                  <Form {...passwordForm}>
                    <form
                      onSubmit={passwordForm.handleSubmit(onPasswordSubmit)}
                      className="space-y-4 mt-4"
                    >
                      <FormField
                        control={passwordForm.control}
                        name="old_password"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-sm font-medium">
                              Текущий пароль
                            </FormLabel>
                            <div className="relative">
                              <FormControl>
                                <Input
                                  placeholder="******"
                                  type={
                                    showCurrentPassword ? "text" : "password"
                                  }
                                  {...field}
                                  className="!pl-10 h-10 w-full rounded-md border border-gray-200 bg-white px-3 py-2 text-sm"
                                />
                              </FormControl>
                              <FaLock className="absolute left-3 top-3 h-4 w-4 text-blue-400" />
                              <Button
                                type="button"
                                variant="ghost"
                                className="absolute right-0 top-0 h-10 w-10 rounded-md hover:bg-gray-100 p-0"
                                onClick={() =>
                                  setShowCurrentPassword(!showCurrentPassword)
                                }
                              >
                                {showCurrentPassword ? (
                                  <FaEyeSlash className="h-4 w-4 text-gray-500" />
                                ) : (
                                  <FaEye className="h-4 w-4 text-gray-500" />
                                )}
                              </Button>
                            </div>
                            <FormMessage className="text-sm font-medium text-red-500" />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={passwordForm.control}
                        name="new_password"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-sm font-medium">
                              Новый пароль
                            </FormLabel>
                            <div className="relative">
                              <FormControl>
                                <Input
                                  placeholder="******"
                                  type={showNewPassword ? "text" : "password"}
                                  {...field}
                                  className="!pl-10 h-10 w-full rounded-md border border-gray-200 bg-white px-3 py-2 text-sm"
                                />
                              </FormControl>
                              <FaLock className="absolute left-3 top-3 h-4 w-4 text-blue-400" />
                              <Button
                                type="button"
                                variant="ghost"
                                className="absolute right-0 top-0 h-10 w-10 rounded-md hover:bg-gray-100 p-0"
                                onClick={() =>
                                  setShowNewPassword(!showNewPassword)
                                }
                              >
                                {showNewPassword ? (
                                  <FaEyeSlash className="h-4 w-4 text-gray-500" />
                                ) : (
                                  <FaEye className="h-4 w-4 text-gray-500" />
                                )}
                              </Button>
                            </div>
                            <FormMessage className="text-sm font-medium text-red-500" />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={passwordForm.control}
                        name="new_password_confirmation"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-sm font-medium">
                              Подтверждение пароля
                            </FormLabel>
                            <div className="relative">
                              <FormControl>
                                <Input
                                  placeholder="******"
                                  type={
                                    showConfirmPassword ? "text" : "password"
                                  }
                                  {...field}
                                  className="!pl-10 h-10 w-full rounded-md border border-gray-200 bg-white px-3 py-2 text-sm"
                                />
                              </FormControl>
                              <FaLock className="absolute left-3 top-3 h-4 w-4 text-blue-400" />
                              <Button
                                type="button"
                                variant="ghost"
                                className="absolute right-0 top-0 h-10 w-10 rounded-md hover:bg-gray-100 p-0"
                                onClick={() =>
                                  setShowConfirmPassword(!showConfirmPassword)
                                }
                              >
                                {showConfirmPassword ? (
                                  <FaEyeSlash className="h-4 w-4 text-gray-500" />
                                ) : (
                                  <FaEye className="h-4 w-4 text-gray-500" />
                                )}
                              </Button>
                            </div>
                            <FormMessage className="text-sm font-medium text-red-500" />
                          </FormItem>
                        )}
                      />
                      {error && (
                        <div className="p-3 bg-red-50 text-sm font-medium text-red-500 rounded-md">
                          {error}
                        </div>
                      )}
                      {success && (
                        <div className="p-3 bg-green-50 text-sm font-medium text-green-600 rounded-md">
                          {success}
                        </div>
                      )}
                      <Button
                        type="submit"
                        disabled={loadingPassword}
                        className="bg-blue-500 text-white hover:bg-blue-600 h-10 px-4 py-2 rounded-md"
                      >
                        {loadingPassword ? "Изменение..." : "Изменить пароль"}
                      </Button>
                    </form>
                  </Form>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}
