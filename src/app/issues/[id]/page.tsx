// app/issues/[id]/page.tsx
"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import {
  FaArrowLeft,
  FaCalendarAlt,
  FaMapMarkerAlt,
  FaThumbsUp,
  FaComment,
  FaUser,
  FaCheck,
  FaClock,
} from "react-icons/fa";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAppDispatch, useAppSelector } from "@/lib/store";
import { fetchPublicIssueById, likeIssue } from "@/features/issues/issuesSlice";
import { formatDate, getStatusName, getCategoryName } from "@/lib/utils";
import CommentList from "@/components/comments/CommentList";
import CommentForm from "@/components/comments/CommentForm";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import { Skeleton } from "@/components/ui/skeleton";
import { use } from "react";
import { fetchComments } from "@/features/comments/commentsSlice";
import { useToast } from "@/components/ui/use-toast";

mapboxgl.accessToken =
  "pk.eyJ1IjoibWVpcm1hbi1pcy1yZWF0b3IiLCJhIjoiY2x5NjVnajRtMDc0ZjJsc2F3N2Q0NDRzbSJ9.13Tc_KoZqw1j0Fo79Eo1iw";

export default function IssuePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const issueId = id;
  const dispatch = useAppDispatch();
  const router = useRouter();
  const { toast } = useToast();
  const { currentIssue, isLoadingIssue, error } = useAppSelector(
    (state) => state.issues
  );
  const { isAuthenticated } = useAppSelector((state) => state.auth);
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const marker = useRef<mapboxgl.Marker | null>(null);
  const commentsRef = useRef<HTMLDivElement>(null);

  const [isLiked, setIsLiked] = useState(false);
  const [likesCount, setLikesCount] = useState(0);
  const [commentAdded, setCommentAdded] = useState(false);
  const [isLikeLoading, setIsLikeLoading] = useState(false);

  useEffect(() => {
    if (issueId) {
      dispatch(fetchPublicIssueById(issueId));
      dispatch(fetchComments(issueId));
    }
  }, [dispatch, issueId]);

  useEffect(() => {
    if (commentAdded) {
      setTimeout(() => {
        dispatch(fetchComments(issueId));
        setCommentAdded(false);
      }, 500);
    }
  }, [commentAdded, dispatch, issueId]);

  useEffect(() => {
    if (currentIssue) {
      const issue =
        currentIssue.data ||
        ("problem" in currentIssue ? currentIssue.problem : currentIssue);

      setIsLiked(issue.likes?.liked_by_user || false);
      setLikesCount(issue.likes?.count || 0);
    }
  }, [currentIssue]);

  useEffect(() => {
    if (currentIssue && mapContainer.current) {
      const issue =
        currentIssue.data ||
        ("problem" in currentIssue ? currentIssue.problem : currentIssue);

      if (
        issue.location?.coordinates?.lat &&
        issue.location?.coordinates?.lng
      ) {
        const lat = parseFloat(issue.location.coordinates.lat);
        const lng = parseFloat(issue.location.coordinates.lng);

        if (!map.current) {
          map.current = new mapboxgl.Map({
            container: mapContainer.current,
            style: "mapbox://styles/mapbox/streets-v11",
            center: [lng, lat],
            zoom: 14,
          });

          map.current.addControl(new mapboxgl.NavigationControl(), "top-right");

          marker.current = new mapboxgl.Marker({ color: "#3b82f6" })
            .setLngLat([lng, lat])
            .addTo(map.current);

          const popup = new mapboxgl.Popup({ offset: 25 })
            .setLngLat([lng, lat])
            .setHTML(
              `<p>${issue.location.address || "Местоположение проблемы"}</p>`
            )
            .addTo(map.current);

          marker.current.setPopup(popup);
        } else {
          map.current.setCenter([lng, lat]);
          if (marker.current) {
            marker.current.setLngLat([lng, lat]);
          }
        }
      }
    }

    return () => {
      if (map.current) {
        map.current.remove();
        map.current = null;
      }
    };
  }, [currentIssue]);

  const handleLike = async () => {
    if (!isAuthenticated) {
      router.push("/auth/login");
      return;
    }

    if (isLikeLoading || !issueId) return;

    try {
      setIsLikeLoading(true);

      const resultAction = await dispatch(likeIssue(issueId)).unwrap();

      if (resultAction && resultAction.likes) {
        setIsLiked(resultAction.likes.liked_by_user || false);
        setLikesCount(resultAction.likes.count || 0);
      } else {
        setIsLiked(!isLiked);
        setLikesCount(isLiked ? likesCount - 1 : likesCount + 1);
      }
    } catch{
      toast({
        title: "Ошибка",
        description: "Не удалось обновить статус лайка. Попробуйте позже.",
        variant: "destructive",
      });

      dispatch(fetchPublicIssueById(issueId));
    } finally {
      setIsLikeLoading(false);
    }
  };

  const scrollToComments = () => {
    if (commentsRef.current) {
      commentsRef.current.scrollIntoView({ behavior: "smooth" });
    }
  };

  const handleCommentSubmit = () => {
    if (issueId) {
      setCommentAdded(true);

      setTimeout(() => {
        scrollToComments();
      }, 800);
    }
  };

  if (isLoadingIssue) {
    return (
      <div className="container max-w-[1200px] px-[15px] mx-auto py-8">
        <div className="mb-6">
          <Skeleton className="h-10 w-32 mb-4" />
          <Skeleton className="h-10 w-full max-w-xl mb-2" />
          <div className="flex flex-wrap gap-2 mt-3">
            <Skeleton className="h-6 w-24 rounded-full" />
            <Skeleton className="h-6 w-20 rounded-full" />
            <Skeleton className="h-6 w-32 rounded-full" />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <Card className="border border-gray-200 rounded-lg bg-white shadow-sm overflow-hidden mb-6">
              <CardHeader className="p-6">
                <Skeleton className="h-7 w-48 mb-2" />
              </CardHeader>
              <CardContent className="p-6">
                <Skeleton className="h-4 w-full mb-3" />
                <Skeleton className="h-4 w-full mb-3" />
                <Skeleton className="h-4 w-3/4 mb-6" />

                <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <Skeleton className="h-4 w-20 mb-2" />
                    <Skeleton className="h-5 w-32" />
                  </div>
                  <div>
                    <Skeleton className="h-4 w-20 mb-2" />
                    <Skeleton className="h-5 w-48" />
                  </div>
                  <div>
                    <Skeleton className="h-4 w-20 mb-2" />
                    <Skeleton className="h-5 w-36" />
                  </div>
                  <div>
                    <Skeleton className="h-4 w-20 mb-2" />
                    <Skeleton className="h-5 w-28" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border border-gray-200 rounded-lg bg-white shadow-sm overflow-hidden mb-6">
              <CardHeader className="p-4">
                <Skeleton className="h-6 w-32 mb-1" />
              </CardHeader>
              <CardContent className="p-4">
                <Skeleton className="h-[300px] w-full rounded-md mb-3" />
                <Skeleton className="h-5 w-2/3 mt-3" />
              </CardContent>
            </Card>

            <div className="w-full mb-6">
              <Skeleton className="h-10 w-full mb-4 rounded-md" />
              <Card className="border border-gray-200 rounded-lg bg-white shadow-sm overflow-hidden">
                <CardHeader className="p-4">
                  <Skeleton className="h-6 w-48 mb-1" />
                </CardHeader>
                <CardContent className="p-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Skeleton className="aspect-video rounded-md" />
                    <Skeleton className="aspect-video rounded-md" />
                  </div>
                </CardContent>
              </Card>
            </div>

            <Card className="border border-gray-200 rounded-lg bg-white shadow-sm overflow-hidden mb-6">
              <CardHeader className="p-4">
                <Skeleton className="h-6 w-32 mb-1" />
              </CardHeader>
              <CardContent className="p-4">
                <Skeleton className="h-24 w-full rounded-lg mb-6" />
                <Separator className="my-4" />
                <div className="space-y-4">
                  <div className="flex items-start space-x-4">
                    <Skeleton className="h-10 w-10 rounded-full" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-5 w-32" />
                      <Skeleton className="h-4 w-full" />
                      <Skeleton className="h-4 w-3/4" />
                    </div>
                  </div>
                  <div className="flex items-start space-x-4">
                    <Skeleton className="h-10 w-10 rounded-full" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-5 w-40" />
                      <Skeleton className="h-4 w-full" />
                      <Skeleton className="h-4 w-1/2" />
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <div>
            <Card className="border border-gray-200 rounded-lg bg-white shadow-sm overflow-hidden sticky top-20">
              <CardHeader className="p-4">
                <Skeleton className="h-6 w-24 mb-1" />
              </CardHeader>
              <CardContent className="p-4">
                <div className="space-y-4">
                  <div>
                    <Skeleton className="h-4 w-40 mb-2" />
                    <Skeleton className="h-10 w-full rounded-md" />
                  </div>
                  <div>
                    <Skeleton className="h-4 w-48 mb-2" />
                    <Skeleton className="h-10 w-full rounded-md" />
                  </div>
                  <div>
                    <Skeleton className="h-4 w-56 mb-2" />
                    <Skeleton className="h-10 w-full rounded-md" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container max-w-[1200px] px-[15px] mx-auto py-8">
        <div className="text-center py-12">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">
            Ошибка при загрузке данных
          </h2>
          <p className="text-gray-500 mb-6">
            Не удалось загрузить информацию о проблеме.
          </p>
          <Link href="/issues">
            <Button className="bg-blue-500 hover:bg-blue-600 text-white">
              <FaArrowLeft className="mr-2" /> Вернуться к списку проблем
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  if (!currentIssue) {
    return (
      <div className="container max-w-[1200px] px-[15px] mx-auto py-8">
        <div className="text-center py-12">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">
            Проблема не найдена
          </h2>
          <p className="text-gray-500 mb-6">
            Запрашиваемая проблема не существует или была удалена.
          </p>
          <Link href="/issues">
            <Button className="bg-blue-500 hover:bg-blue-600 text-white">
              <FaArrowLeft className="mr-2" /> Вернуться к списку проблем
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const issue =
    currentIssue.data ||
    ("problem" in currentIssue ? currentIssue.problem : currentIssue);

  const hasSolution = issue.status === "done" && issue.report;

  const hasLocationData =
    issue.location?.coordinates?.lat && issue.location?.coordinates?.lng;

  return (
    <div className="container max-w-[1200px] px-[15px] mx-auto py-8">
      <div className="mb-6">
        <Link href="/issues">
          <Button
            variant="outline"
            className="mb-4 border border-gray-200 bg-white"
          >
            <FaArrowLeft className="mr-2" /> Назад к списку
          </Button>
        </Link>
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">
          {issue.title}
        </h1>
        <div className="flex flex-wrap gap-2 mt-3">
          <Badge
            variant="outline"
            className="border rounded-full px-2.5 py-0.5 text-xs font-semibold"
          >
            {getCategoryName(issue.category?.id?.toString() || "")}
          </Badge>
          <Badge
            className={`${
              issue.status === "done"
                ? "bg-green-100 text-green-800"
                : issue.status === "in_progress"
                ? "bg-yellow-100 text-yellow-800"
                : issue.status === "in_review"
                ? "bg-blue-100 text-blue-800"
                : issue.status === "declined"
                ? "bg-red-100 text-red-800"
                : "bg-gray-100 text-gray-800"
            } rounded-full px-2.5 py-0.5 text-xs font-semibold`}
          >
            {getStatusName(
              issue.status === "pending"
                ? "to do"
                : issue.status === "in_progress"
                ? "progress"
                : issue.status === "in_review"
                ? "review"
                : issue.status === "done"
                ? "done"
                : issue.status === "declined"
                ? "reject"
                : "to do"
            )}
          </Badge>
          {issue.location?.city && (
            <Badge className="bg-purple-100 text-purple-800 hover:bg-purple-100 rounded-full px-2.5 py-0.5 text-xs font-semibold">
              <FaMapMarkerAlt className="mr-1 h-3 w-3 inline" />
              {issue.location.city.name}
              {issue.location.district && `, ${issue.location.district.name}`}
            </Badge>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <Card className="border border-gray-200 rounded-lg bg-white shadow-sm overflow-hidden mb-6">
            <CardHeader className="p-6 bg-gradient-to-r from-blue-50 to-white">
              <CardTitle className="text-xl font-bold text-gray-900">
                Описание проблемы
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <p className="text-gray-700 whitespace-pre-line">
                {issue.description}
              </p>

              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-gray-500">Создано:</p>
                  <p className="font-medium flex items-center">
                    <FaCalendarAlt className="text-blue-500 mr-2" />
                    {formatDate(issue.created_at)}
                  </p>
                </div>
                {issue.location?.address && (
                  <div>
                    <p className="text-gray-500">Адрес:</p>
                    <p className="font-medium flex items-center">
                      <FaMapMarkerAlt className="text-blue-500 mr-2" />
                      {issue.location.address}
                    </p>
                  </div>
                )}
                <div>
                  <p className="text-gray-500">Автор:</p>
                  <p className="font-medium flex items-center">
                    <FaUser className="text-blue-500 mr-2" />
                    {issue.user && (
                      <>
                        {issue.user.name} {issue.user.surname || ""}
                      </>
                    )}
                  </p>
                </div>
                {issue.status !== "pending" && issue.status !== "declined" && (
                  <div>
                    <p className="text-gray-500">Статус обработки:</p>
                    <p className="font-medium flex items-center">
                      {issue.status === "done" ? (
                        <FaCheck className="text-green-500 mr-2" />
                      ) : (
                        <FaClock className="text-yellow-500 mr-2" />
                      )}
                      {issue.status === "in_progress"
                        ? "В работе"
                        : issue.status === "in_review"
                        ? "На проверке"
                        : issue.status === "done"
                        ? "Выполнено"
                        : ""}
                    </p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {hasLocationData && (
            <Card className="border border-gray-200 rounded-lg bg-white shadow-sm overflow-hidden mb-6">
              <CardHeader className="p-4 bg-gradient-to-r from-blue-50 to-white">
                <CardTitle className="text-lg font-semibold text-gray-900">
                  Расположение проблемы
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4">
                <div
                  ref={mapContainer}
                  className="h-[300px] w-full rounded-md"
                ></div>
                {issue.location?.address && (
                  <p className="mt-3 text-sm text-gray-600">
                    <FaMapMarkerAlt className="inline mr-2 text-blue-500" />
                    {issue.location.address}
                  </p>
                )}
              </CardContent>
            </Card>
          )}

          <Tabs defaultValue="photos" className="w-full mb-6">
            <TabsList className="grid w-full grid-cols-2 h-10 items-center justify-center rounded-md bg-gray-100 p-1 text-gray-500">
              <TabsTrigger
                value="photos"
                className="inline-flex items-center justify-center whitespace-nowrap rounded-sm px-3 py-1.5 text-sm font-medium data-[state=active]:bg-white data-[state=active]:text-blue-600 data-[state=active]:shadow-sm"
              >
                Фотографии проблемы
              </TabsTrigger>
              <TabsTrigger
                value="solution"
                className="inline-flex items-center justify-center whitespace-nowrap rounded-sm px-3 py-1.5 text-sm font-medium data-[state=active]:bg-white data-[state=active]:text-blue-600 data-[state=active]:shadow-sm"
                disabled={!hasSolution}
              >
                Результат решения
              </TabsTrigger>
            </TabsList>
            <TabsContent value="photos">
              <Card className="border border-gray-200 rounded-lg bg-white shadow-sm overflow-hidden">
                <CardHeader className="p-4 bg-gradient-to-r from-blue-50 to-white">
                  <CardTitle className="text-lg font-semibold text-gray-900">
                    Фотографии проблемы
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-4">
                  {issue.photos && issue.photos.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {issue.photos.map((photo: string, index: number) => (
                        <div
                          key={index}
                          className="relative aspect-video rounded-md overflow-hidden border border-gray-200 shadow-sm"
                        >
                          <Image
                            src={photo}
                            alt={`Фото проблемы ${index + 1}`}
                            fill
                            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                            className="object-cover"
                          />
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-8 bg-gray-50 rounded-lg">
                      <p className="text-gray-500">
                        Для данной проблемы не загружены фотографии
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
            <TabsContent value="solution">
              {hasSolution && (
                <Card className="border border-gray-200 rounded-lg bg-white shadow-sm overflow-hidden">
                  <CardHeader className="p-4 bg-gradient-to-r from-green-50 to-white">
                    <CardTitle className="text-lg font-semibold text-gray-900">
                      Результат решения
                    </CardTitle>
                    {issue.report?.confirmed_at && (
                      <CardDescription className="text-sm text-gray-500">
                        Выполнено: {formatDate(issue.report.confirmed_at)}
                      </CardDescription>
                    )}
                  </CardHeader>
                  <CardContent className="p-4">
                    {issue.report?.description && (
                      <div className="mb-4 p-4 bg-gray-50 rounded-lg">
                        <h4 className="text-sm font-medium text-gray-900 mb-2">
                          Комментарий к решению:
                        </h4>
                        <p className="text-gray-700">
                          {issue.report.description}
                        </p>
                      </div>
                    )}

                    {issue.report?.moderator && (
                      <div className="mb-4 flex items-center gap-3">
                        <div className="h-10 w-10 rounded-full overflow-hidden">
                          {issue.report.moderator.avatar ? (
                            <Image
                              src={issue.report.moderator.avatar}
                              alt="Ответственный"
                              width={40}
                              height={40}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="h-full w-full bg-blue-500 flex items-center justify-center text-white">
                              {issue.report.moderator.name.charAt(0)}
                            </div>
                          )}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-900">
                            {issue.report.moderator.name}{" "}
                            {issue.report.moderator.surname || ""}
                          </p>
                          <p className="text-xs text-gray-500">
                            Ответственный за решение
                          </p>
                        </div>
                      </div>
                    )}

                    {issue.report?.photos && issue.report.photos.length > 0 ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {issue.report.photos.map(
                          (photo: string, index: number) => (
                            <div
                              key={index}
                              className="relative aspect-video rounded-md overflow-hidden border border-gray-200 shadow-sm"
                            >
                              <Image
                                src={photo}
                                alt={`Фото решения ${index + 1}`}
                                fill
                                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                                className="object-cover"
                              />
                            </div>
                          )
                        )}
                      </div>
                    ) : (
                      <div className="text-center py-8 bg-gray-50 rounded-lg">
                        <p className="text-gray-500">
                          Нет фотографий решения проблемы
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}
            </TabsContent>
          </Tabs>

          <Card
            className="border border-gray-200 rounded-lg bg-white shadow-sm overflow-hidden mb-6"
            ref={commentsRef}
            data-section="comments"
            id="comments-section"
          >
            <CardHeader className="p-4 bg-gradient-to-r from-blue-50 to-white">
              <CardTitle className="text-lg font-semibold text-gray-900">
                Комментарии{" "}
                {issue.comments_count > 0 ? `(${issue.comments_count})` : ""}
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4">
              {isAuthenticated ? (
                <div className="mb-6">
                  <CommentForm
                    problemId={issueId}
                    onSubmit={handleCommentSubmit}
                  />
                </div>
              ) : (
                <div className="mb-6 p-4 bg-gray-50 rounded-lg text-center">
                  <p className="text-gray-700 mb-3">
                    Войдите в аккаунт, чтобы оставить комментарий
                  </p>
                  <Link href="/auth/login">
                    <Button className="bg-blue-500 text-white hover:bg-blue-600">
                      Войти
                    </Button>
                  </Link>
                </div>
              )}

              <Separator className="my-4" />

              <CommentList problemId={issueId} />
            </CardContent>
          </Card>
        </div>

        <div>
          <Card className="border border-gray-200 rounded-lg bg-white shadow-sm overflow-hidden sticky top-20">
            <CardHeader className="p-4 bg-gradient-to-r from-blue-50 to-white">
              <CardTitle className="text-lg font-semibold text-gray-900">
                Действия
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4">
              <div className="space-y-4">
                <div>
                  <p className="text-gray-500 text-sm mb-2">
                    Поддержите проблему:
                  </p>
                  <Button
                    onClick={handleLike}
                    variant="outline"
                    disabled={isLikeLoading}
                    className={`w-auto px-4 flex items-center justify-between border border-gray-200 transition-all duration-300 ${
                      isLiked
                        ? "hover:bg-blue-500 hover:text-white bg-blue-500 text-white"
                        : "hover:bg-white hover:text-gray-900 bg-white text-gray-900"
                    }`}
                  >
                    <span className="flex items-center">
                      <FaThumbsUp
                        className={`mr-2 transition-colors duration-300 ${
                          isLiked ? "text-white" : "text-gray-500"
                        }`}
                      />
                      {isLiked ? "Лайк" : "Поддержать"}
                    </span>
                    <Badge
                      variant="secondary"
                      className={`ml-2 transition-colors duration-300 ${
                        isLiked
                          ? "bg-gray-100 !bg-blue-400 text-white"
                          : "bg-gray-100 !bg-gray-600"
                      }`}
                    >
                      {likesCount}
                    </Badge>
                  </Button>
                </div>

                <div>
                  <p className="text-gray-500 text-sm mb-2">Комментарии:</p>
                  <Button
                    variant="outline"
                    className="w-auto px-4 justify-between border border-gray-200 bg-white text-gray-900 hover:bg-gray-50"
                    onClick={scrollToComments}
                  >
                    <span className="flex items-center">
                      <FaComment className="mr-2 text-gray-500" />
                      Комментарии
                    </span>
                    <Badge
                      variant="secondary"
                      className="ml-2 bg-gray-100 hover:bg-gray-100 !bg-gray-500"
                    >
                      {issue.comments_count || 0}
                    </Badge>
                  </Button>
                </div>

                {!isAuthenticated && (
                  <div>
                    <p className="text-gray-500 text-sm mb-2">
                      Хотите добавить проблему?
                    </p>
                    <Link href="/auth/login">
                      <Button className="w-full bg-blue-500 text-white hover:bg-blue-600">
                        Войти в систему
                      </Button>
                    </Link>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
