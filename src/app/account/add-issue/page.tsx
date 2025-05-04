"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import {
  FaHeading,
  FaList,
  FaFileUpload,
  FaMapMarkerAlt,
  FaCity,
  FaAddressCard,
} from "react-icons/fa";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useAppDispatch, useAppSelector } from "@/lib/store";
import {
  createIssue,
  fetchProblemResources,
  resetIssueState,
  getIssueById,
  updateIssue,
} from "@/features/issues/issuesSlice";

export default function AddIssuePage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const issueId = searchParams.get("id");
  const dispatch = useAppDispatch();
  const {
    resources,
    isLoadingResources,
    successMessage,
    isSubmitting,
    currentIssue,
    isLoadingIssue,
  } = useAppSelector((state) => state.issues);

  const isEditMode = !!issueId;

  useEffect(() => {
    if (!resources && !isLoadingResources) {
      dispatch(fetchProblemResources());
    }
  }, [dispatch, resources, isLoadingResources]);

  useEffect(() => {
    if (issueId) {
      dispatch(getIssueById(issueId));
    }
  }, [issueId, dispatch]);

  useEffect(() => {
    if (successMessage && !isSubmitting) {
      console.log("Redirecting to issues page...");
      setTimeout(() => {
        router.push("/account/issues");
        dispatch(resetIssueState());
      }, 500);
    }
  }, [successMessage, isSubmitting, router, dispatch]);

  if (isLoadingResources || (isEditMode && isLoadingIssue)) {
    return <IssueFormSkeleton />;
  }

  return (
    <div className="bg-gray-50 py-6">
      <div className="container max-w-[1200px] px-[15px] mx-auto space-y-6">
        <IssueForm isEditMode={isEditMode} issueId={issueId} />
      </div>
    </div>
  );
}

function IssueFormSkeleton() {
  return (
    <div className="space-y-6">
      <div>
        <div className="h-8 w-48 bg-gray-200 rounded animate-pulse"></div>
        <div className="h-5 w-96 bg-gray-200 rounded animate-pulse mt-2"></div>
      </div>
      <div className="border border-gray-200 rounded-lg bg-white shadow-sm overflow-hidden">
        <div className="p-4 sm:p-6 bg-gradient-to-r from-blue-50 to-white">
          <div className="h-7 w-64 bg-gray-200 rounded animate-pulse"></div>
          <div className="h-5 w-80 bg-gray-200 rounded animate-pulse mt-2"></div>
        </div>
        <div className="p-4 sm:p-6 pt-0">
          <div className="space-y-6 mt-4">
            {[...Array(5)].map((_, i) => (
              <div
                key={i}
                className="h-10 bg-gray-200 rounded animate-pulse"
              ></div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

const issueSchema = z.object({
  title: z.string().min(5, "Заголовок должен содержать не менее 5 символов"),
  category_id: z.string().min(1, "Выберите категорию"),
  description: z
    .string()
    .min(20, "Описание должно содержать не менее 20 символов"),
  city_id: z.string().min(1, "Выберите город"),
  district_id: z.string().min(1, "Выберите район"),
  address: z.string().min(5, "Укажите адрес проблемы"),
});

type FormData = z.infer<typeof issueSchema>;

function IssueForm({
  isEditMode,
  issueId,
}: {
  isEditMode: boolean;
  issueId: string | null;
}) {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { resources, isSubmitting, error, successMessage, currentIssue } =
    useAppSelector((state) => state.issues);
  const [photos, setPhotos] = useState<File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);

  const form = useForm<FormData>({
    resolver: zodResolver(issueSchema),
    defaultValues: {
      title: "",
      category_id: "",
      description: "",
      city_id: "",
      district_id: "",
      address: "",
    },
  });

  // Populate form with issue data when in edit mode
  useEffect(() => {
    if (isEditMode && currentIssue && currentIssue.problem) {
      form.reset({
        title: currentIssue.problem.title || "",
        category_id: currentIssue.problem.category_id?.toString() || "",
        description: currentIssue.problem.description || "",
        city_id: currentIssue.problem.city_id?.toString() || "",
        district_id: currentIssue.problem.district_id?.toString() || "",
        address: currentIssue.problem.address || "",
      });

      // Set photo previews if they exist
      if (currentIssue.photos && currentIssue.photos.length > 0) {
        setPreviewUrls(currentIssue.photos);
      }
    }
  }, [currentIssue, form, isEditMode]);

  const selectedCity = form.watch("city_id");

  const availableDistricts = useMemo(() => {
    if (!selectedCity || !resources) return [];

    const city = resources.cities.find(
      (city) => city.id.toString() === selectedCity
    );
    return city ? city.districts : [];
  }, [selectedCity, resources]);

  useEffect(() => {
    if (selectedCity) {
      form.setValue("district_id", "");
    }
  }, [selectedCity, form]);

  useEffect(() => {
    if (successMessage) {
      console.log("Success message detected in form:", successMessage);
    }
  }, [successMessage, router]);

  const onSubmit = async (data: FormData) => {
    if (photos.length === 0 && !isEditMode) {
      form.setError("root", {
        message: "Пожалуйста, загрузите хотя бы одну фотографию проблемы",
      });
      return;
    }

    const submissionData = {
      title: data.title,
      description: data.description,
      category_id: parseInt(data.category_id),
      city_id: parseInt(data.city_id),
      district_id: parseInt(data.district_id),
      address: data.address,
      photos: photos,
    };

    try {
      if (isEditMode && issueId) {
        await dispatch(
          updateIssue({ id: issueId, data: submissionData })
        ).unwrap();
      } else {
        await dispatch(createIssue(submissionData)).unwrap();
      }
      console.log("Issue operation successful, navigating...");
      router.push("/account/issues");
    } catch (err: unknown) {
      console.error("Error with issue operation:", err);

      // Type assertion to avoid TypeScript errors
      const errorObj = err as { message?: string };
      form.setError("root", {
        message:
          errorObj && errorObj.message
            ? String(errorObj.message)
            : "Error performing operation. Please try again.",
      });
    }
  };

  const handleFileChange = (files: FileList | null) => {
    if (files) {
      const fileArray = Array.from(files);
      setPhotos((prev) => [...prev, ...fileArray]);

      const newPreviewUrls = fileArray.map((file) => URL.createObjectURL(file));
      setPreviewUrls((prev) => [...prev, ...newPreviewUrls]);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (e.dataTransfer.files) {
      handleFileChange(e.dataTransfer.files);
    }
  };

  // Safely convert error to string using type assertion
  const errorMessage =
    typeof error === "string"
      ? error
      : error && typeof error === "object"
      ? String((error as { message?: string }).message || "")
      : "";

  return (
    <>
      <div>
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-gray-900">
          {isEditMode ? "Редактирование проблемы" : "Добавление проблемы"}
        </h1>
        <p className="text-gray-500">
          {isEditMode
            ? "Обновите информацию о проблеме"
            : "Заполните форму, чтобы сообщить о городской проблеме"}
        </p>
      </div>

      <Card className="border border-gray-200 rounded-lg bg-white shadow-sm overflow-hidden">
        <CardHeader className="p-4 sm:p-6 bg-gradient-to-r from-blue-50 to-white">
          <CardTitle className="text-xl sm:text-2xl font-semibold text-gray-900">
            Информация о проблеме
          </CardTitle>
          <CardDescription className="text-sm text-gray-500">
            Подробно опишите проблему, выберите категорию и укажите
            местоположение
          </CardDescription>
        </CardHeader>
        <CardContent className="p-4 sm:p-6 pt-0">
          <Form {...form}>
            <form
              onSubmit={form.handleSubmit(onSubmit)}
              className="space-y-6 mt-4"
            >
              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-sm font-medium">
                      Заголовок
                    </FormLabel>
                    <div className="relative">
                      <FormControl>
                        <Input
                          placeholder="Например: Неработающий фонарь на улице Ленина"
                          {...field}
                          className="!pl-10 h-10 w-full rounded-md border border-gray-200 bg-white px-3 py-2 text-sm focus:border-blue-500"
                        />
                      </FormControl>
                      <FaHeading className="absolute left-3 top-3 h-4 w-4 text-blue-400" />
                    </div>
                    <FormMessage className="text-sm font-medium text-red-500" />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="category_id"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-medium">
                        Категория
                      </FormLabel>
                      <div className="relative">
                        <FormControl>
                          <Select
                            onValueChange={field.onChange}
                            value={field.value}
                          >
                            <SelectTrigger className="w-full !pl-10 h-10 rounded-md border border-gray-200 bg-white px-3 py-2 text-sm">
                              <SelectValue placeholder="Выберите категорию" />
                            </SelectTrigger>
                            <SelectContent className="z-50 min-w-[8rem] overflow-hidden rounded-md border border-gray-200 bg-white p-1 text-gray-900 shadow-md">
                              {resources?.categories
                                .filter((category) => category.id !== null)
                                .map((category) => (
                                  <SelectItem
                                    key={category.id}
                                    value={category.id.toString()}
                                  >
                                    {category.name}
                                  </SelectItem>
                                ))}
                            </SelectContent>
                          </Select>
                        </FormControl>
                        <FaList className="absolute left-3 top-3 h-4 w-4 text-blue-400 z-10" />
                      </div>
                      <FormMessage className="text-sm font-medium text-red-500" />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="city_id"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-medium">
                        Город
                      </FormLabel>
                      <div className="relative">
                        <FormControl>
                          <Select
                            onValueChange={field.onChange}
                            value={field.value}
                          >
                            <SelectTrigger className="w-full !pl-10 h-10 rounded-md border border-gray-200 bg-white px-3 py-2 text-sm">
                              <SelectValue placeholder="Выберите город" />
                            </SelectTrigger>
                            <SelectContent className="z-50 min-w-[8rem] overflow-hidden rounded-md border border-gray-200 bg-white p-1 text-gray-900 shadow-md">
                              {resources?.cities.map((city) => (
                                <SelectItem
                                  key={city.id}
                                  value={city.id.toString()}
                                >
                                  {city.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </FormControl>
                        <FaCity className="absolute left-3 top-3 h-4 w-4 text-blue-400 z-10" />
                      </div>
                      <FormMessage className="text-sm font-medium text-red-500" />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="district_id"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-medium">
                        Район
                      </FormLabel>
                      <div className="relative">
                        <FormControl>
                          <Select
                            onValueChange={field.onChange}
                            value={field.value}
                            disabled={!selectedCity}
                          >
                            <SelectTrigger className="w-full !pl-10 h-10 rounded-md border border-gray-200 bg-white px-3 py-2 text-sm">
                              <SelectValue
                                placeholder={
                                  selectedCity
                                    ? "Выберите район"
                                    : "Сначала выберите город"
                                }
                              />
                            </SelectTrigger>
                            <SelectContent className="z-50 min-w-[8rem] overflow-hidden rounded-md border border-gray-200 bg-white p-1 text-gray-900 shadow-md">
                              {availableDistricts.map((district) => (
                                <SelectItem
                                  key={district.id}
                                  value={district.id.toString()}
                                >
                                  {district.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </FormControl>
                        <FaMapMarkerAlt className="absolute left-3 top-3 h-4 w-4 text-blue-400 z-10" />
                      </div>
                      <FormMessage className="text-sm font-medium text-red-500" />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="address"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-sm font-medium">
                        Адрес
                      </FormLabel>
                      <div className="relative">
                        <FormControl>
                          <Input
                            placeholder="Например: ул. Ленина, 15"
                            {...field}
                            className="!pl-10 h-10 w-full rounded-md border border-gray-200 bg-white px-3 py-2 text-sm focus:border-blue-500"
                          />
                        </FormControl>
                        <FaAddressCard className="absolute left-3 top-3 h-4 w-4 text-blue-400" />
                      </div>
                      <FormMessage className="text-sm font-medium text-red-500" />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-sm font-medium">
                      Описание
                    </FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Подробно опишите проблему, укажите адрес и другие важные детали"
                        {...field}
                        rows={6}
                        className="flex min-h-[80px] w-full rounded-md border border-gray-200 bg-white px-3 py-2 text-sm focus:border-blue-500"
                      />
                    </FormControl>
                    <FormMessage className="text-sm font-medium text-red-500" />
                  </FormItem>
                )}
              />

              <div className="space-y-2">
                <FormLabel className="text-sm font-medium">
                  Фотографии
                </FormLabel>
                <div
                  className="border border-dashed border-gray-300 bg-gray-50 rounded-md p-6 flex flex-col items-center justify-center cursor-pointer hover:bg-gray-100 transition-colors"
                  onDragOver={handleDragOver}
                  onDrop={handleDrop}
                  onClick={() => document.getElementById("photos")?.click()}
                >
                  <FaFileUpload className="h-8 w-8 text-blue-400 mb-2" />
                  <div className="text-sm text-center space-y-2">
                    <p>Перетащите файлы сюда или нажмите для выбора</p>
                    <p className="text-xs text-gray-500">
                      JPG, PNG или GIF. Максимум 5 файлов.
                    </p>
                  </div>
                  <Input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    multiple
                    onChange={(e) => handleFileChange(e.target.files)}
                    id="photos"
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-4 border border-gray-200 bg-white hover:bg-gray-100"
                    type="button"
                  >
                    Выбрать файлы
                  </Button>
                </div>

                {previewUrls.length > 0 && (
                  <div className="mt-4">
                    <p className="text-sm font-medium mb-2">
                      Выбрано файлов: {previewUrls.length}
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                      {previewUrls.map((url, index) => (
                        <div
                          key={index}
                          className="relative aspect-square rounded-md overflow-hidden border border-gray-200"
                        >
                          <Image
                            src={url}
                            alt={`Превью ${index + 1}`}
                            className="w-full h-full object-cover"
                            width={200}
                            height={200}
                          />
                          <Button
                            variant="destructive"
                            size="icon"
                            className="absolute top-1 right-1 h-6 w-6 rounded-full bg-red-500 text-white hover:bg-red-600"
                            onClick={(e) => {
                              e.stopPropagation();
                              setPreviewUrls((prev) =>
                                prev.filter((_, i) => i !== index)
                              );
                              setPhotos((prev) =>
                                prev.filter((_, i) => i !== index)
                              );
                            }}
                          >
                            ×
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <FormDescription className="text-sm text-gray-500">
                  Рекомендуется приложить фотографии проблемы для лучшего
                  понимания ситуации.
                </FormDescription>
              </div>

              {(errorMessage || form.formState.errors.root) && (
                <div className="p-3 bg-red-50 text-sm font-medium text-red-500 rounded-md">
                  {errorMessage || form.formState.errors.root?.message}
                </div>
              )}

              {successMessage && (
                <div className="p-3 bg-green-50 text-sm font-medium text-green-600 rounded-md">
                  {successMessage}
                </div>
              )}

              <div className="flex flex-col sm:flex-row justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  className="border border-gray-200 bg-white hover:bg-gray-100"
                  onClick={() => router.back()}
                  disabled={isSubmitting}
                >
                  Отмена
                </Button>
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="bg-blue-500 text-white hover:bg-blue-600 flex items-center gap-2"
                >
                  {isSubmitting && (
                    <svg
                      className="animate-spin -ml-1 mr-2 h-4 w-4 text-white"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      ></circle>
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      ></path>
                    </svg>
                  )}
                  {isSubmitting
                    ? isEditMode
                      ? "Сохранение..."
                      : "Добавление..."
                    : isEditMode
                    ? "Сохранить изменения"
                    : "Добавить проблему"}
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </>
  );
}
