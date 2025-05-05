// src/app/account/issues/page.tsx
"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  FaEdit,
  FaEye,
  FaTrash,
  FaSearch,
  FaUser,
  FaClock,
  FaExclamationTriangle,
  FaPlusCircle,
  FaPaperclip,
  FaCalendarAlt,
  FaMapMarkerAlt,
  FaChevronLeft,
  FaChevronRight,
  FaCheck,
} from "react-icons/fa";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useAppSelector, useAppDispatch } from "@/lib/store";
import { formatDate, getCategoryName, getStatusName } from "@/lib/utils";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { format } from "date-fns";
import { ru } from "date-fns/locale";
import {
  fetchUserIssues,
  deleteIssue,
  fetchProblemResources,
  getIssueById,
} from "@/features/issues/issuesSlice";
import { UserIssue, ProblemResponse } from "@/features/issues/types";
import { Skeleton } from "@/components/ui/skeleton";

interface IssueItem {
  id: string;
  title: string;
  description: string;
  status: string;
  category: string;
  createdAt: string;
  userName: string;
  userId?: string;
  deadline?: string;
  assignedTo?: string;
  importance?: string;
  adminComment?: string;
  city?: string;
  district?: string;
  photo?: string;
  likes?: number;
  comments?: number;
}

interface Moderator {
  name: string;
  surname: string | null;
  email: string;
  photo_url: string | null;
  status: string;
}

export default function IssuesPage() {
  const dispatch = useAppDispatch();
  const { user } = useAppSelector((state) => state.auth);
  const {
    userIssues,
    isLoadingIssues,
    isSubmitting,
    successMessage,
    resources,
    isLoadingResources,
    currentIssue,
    isLoadingIssue,
  } = useAppSelector((state) => state.issues);

  const isAdmin = user?.role === "admin";
  const isModerator = user?.role === "moderator";

  const [searchQuery, setSearchQuery] = useState("");
  const [isAcceptModalOpen, setIsAcceptModalOpen] = useState(false);
  const [isCompleteModalOpen, setIsCompleteModalOpen] = useState(false);
  const [selectedIssue, setSelectedIssue] = useState<IssueItem | null>(null);

  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [completeAdminModalOpen, setCompleteAdminModalOpen] = useState(false);
  const [issueToDelete, setIssueToDelete] = useState<IssueItem | null>(null);
  const [issueToReject, setIssueToReject] = useState<IssueItem | null>(null);
  const [issueToView, setIssueToView] = useState<IssueItem | null>(null);
  const [issueToComplete, setIssueToComplete] = useState<IssueItem | null>(
    null
  );

  const [responsiblePerson, setResponsiblePerson] = useState("");
  const [dueDate, setDueDate] = useState("Today");
  const [status, setStatus] = useState("In Progress");
  const [importance, setImportance] = useState("Medium");
  const [attachments, setAttachments] = useState<File[]>([]);

  const [completeComment, setCompleteComment] = useState("");
  const [resultPhotos, setResultPhotos] = useState<File[]>([]);
  const [resultPreviewUrls, setResultPreviewUrls] = useState<string[]>([]);

  const [adminComment, setAdminComment] = useState("");

  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined);
  const [dateFilter, setDateFilter] = useState<Date | undefined>(undefined);
  const [calendarDate, setCalendarDate] = useState<Date>(new Date());
  const [calendarOpen, setCalendarOpen] = useState(false);

  useEffect(() => {
    dispatch(fetchUserIssues());
    if (!resources && !isLoadingResources) {
      dispatch(fetchProblemResources());
    }
  }, [dispatch, resources, isLoadingResources]);

  useEffect(() => {
    if (successMessage && isSubmitting === false) {
      dispatch(fetchUserIssues());
    }
  }, [successMessage, isSubmitting, dispatch]);

  const getStatusesForRole = () => {
    if (isAdmin) {
      return [
        { value: "to do", label: "К выполнению" },
        { value: "progress", label: "В работе" },
        { value: "review", label: "На проверке" },
        { value: "done", label: "Выполнено" },
        { value: "reject", label: "Отклонено" },
      ];
    } else if (isModerator) {
      return [
        { value: "progress", label: "В работе" },
        { value: "review", label: "На проверке" },
        { value: "done", label: "Выполнено" },
        { value: "reject", label: "Отклонено" },
      ];
    } else {
      return [
        { value: "to do", label: "К выполнению" },
        { value: "progress", label: "В работе" },
        { value: "review", label: "На проверке" },
        { value: "done", label: "Выполнено" },
        { value: "reject", label: "Отклонено" },
      ];
    }
  };

  const statuses = getStatusesForRole();
  const defaultStatus = statuses[0].value;
  const [activeStatus, setActiveStatus] = useState(defaultStatus);
  useEffect(() => {
    setCurrentPage(1);
  }, [activeStatus, searchQuery, dateFilter]);

  const [issues] = useState([
    {
      id: "1",
      title: "Яма на дороге",
      description: "Большая яма на пересечении улиц Ленина и Пушкина",
      status: "done",
      category: "roads",
      createdAt: new Date(2023, 3, 15).toISOString(),
      userName: "Иван Иванов",
      userId: "123",
      deadline: new Date(2023, 4, 1).toISOString(),
      assignedTo: "Дорожная служба",
      importance: "high",
      adminComment: "Проблема решена, яма заделана",
      city: "almaty",
      district: "almaly",
      photo:
        "https://sun9-65.userapi.com/s/v1/if2/nttySWpyrJxho8BV4vOBi4Se_XTHEZJt2QTcTRXHiQH04jdoZBoopRNwDgKdgJ00SIpvAi93APbZZpIMZT8CKTI1.jpg?quality=96&as=32x32,48x48,72x72,108x108,160x160,240x240,360x360,442x442&from=bu&u=orFgsJiOsLFnnncES6c-NzoYx7DkF56--_Rg871rF3k&cs=442x442",
    },
  ]);

  const filteredIssues = (status: string) => {
    if (userIssues && userIssues.data && userIssues.data.length > 0) {
      const statusMap: Record<string, string> = {
        pending: "to do",
        in_progress: "progress",
        in_review: "review",
        done: "done",
        declined: "reject",
      };

      let result = userIssues.data.map((issue: UserIssue) => ({
        id: issue.problem_id.toString(),
        title: issue.title,
        description: issue.description,
        status: statusMap[issue.status] || issue.status,
        category: issue.category?.id?.toString() || "",
        createdAt: issue.created_at,
        userName: `${issue?.user?.name} ${issue?.user?.surname || ""}`.trim(),
        userId: issue.user_id.toString(),
        photo: issue.photos && issue.photos.length > 0 ? issue.photos[0] : "",
        city: issue.location?.city?.name || "",
        district: issue.location?.district?.name || "",
        likes: issue.likes?.count || 0,
        comments: issue.comments_count || 0,
        importance: "medium",
        assignedTo: issue.responsible,
        deadline: undefined,
        adminComment: undefined,
      }));

      result = result.filter((issue: IssueItem) => issue.status === status);

      if (searchQuery) {
        result = result.filter(
          (issue: IssueItem) =>
            issue.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
            issue.description.toLowerCase().includes(searchQuery.toLowerCase())
        );
      }

      if (dateFilter) {
        result = result.filter((issue: IssueItem) => {
          const issueDate = new Date(issue.createdAt);
          return (
            issueDate.getDate() === dateFilter.getDate() &&
            issueDate.getMonth() === dateFilter.getMonth() &&
            issueDate.getFullYear() === dateFilter.getFullYear()
          );
        });
      }

      return result;
    }

    return [];
  };

  const itemsPerPage = 5;
  const [currentPage, setCurrentPage] = useState(1);

  const paginatedIssues = (status: string) => {
    const filtered = filteredIssues(status);
    const startIndex = (currentPage - 1) * itemsPerPage;
    return filtered.slice(startIndex, startIndex + itemsPerPage);
  };

  const getTotalPages = (status: string) => {
    return Math.ceil(filteredIssues(status).length / itemsPerPage);
  };

  const handlePageChange = (newPage: number) => {
    setCurrentPage(newPage);
  };

  const handleAcceptIssue = (issue: IssueItem) => {
    setSelectedIssue(issue);
    setIsAcceptModalOpen(true);
    setResponsiblePerson("");
    setDueDate("Today");
    setStatus("In Progress");
    setImportance("Medium");
    setAttachments([]);
  };

  const handleViewIssueDetails = (issueId: string) => {
    dispatch(getIssueById(issueId));
    setViewModalOpen(true);
  };

  const handleCompleteIssue = (issue: IssueItem) => {
    setSelectedIssue(issue);
    setIsCompleteModalOpen(true);
    setCompleteComment("");
    setResultPhotos([]);
    setResultPreviewUrls([]);
  };

  const handleAdminCompleteIssue = (issue: IssueItem) => {
    setIssueToComplete(issue);
    setCompleteAdminModalOpen(true);
    setAdminComment("");
  };

  const handleAcceptSubmit = () => {
    console.log("Accepting issue:", {
      issueId: selectedIssue?.id,
      responsiblePerson,
      dueDate,
      status,
      importance,
      attachments,
    });
    setIsAcceptModalOpen(false);
  };

  const handleCompleteSubmit = () => {
    console.log("Completing issue:", {
      issueId: selectedIssue?.id,
      comment: completeComment,
      photos: resultPhotos,
    });
    setIsCompleteModalOpen(false);
  };

  const handleAdminCompleteSubmit = () => {
    console.log("Admin completing issue:", {
      issueId: issueToComplete?.id,
      comment: adminComment,
    });
    setCompleteAdminModalOpen(false);
  };

  const handleDeleteIssue = () => {
    if (issueToDelete) {
      dispatch(deleteIssue(issueToDelete.id));
      setDeleteModalOpen(false);
    }
  };

  const handleResultPhotoChange = (files: FileList | null) => {
    if (files) {
      const fileArray = Array.from(files);
      setResultPhotos(fileArray);

      const newPreviewUrls = fileArray.map((file) => URL.createObjectURL(file));
      setResultPreviewUrls(newPreviewUrls);
    }
  };

  const handleAttachmentChange = (files: FileList | null) => {
    if (files) {
      const fileArray = Array.from(files);
      setAttachments(fileArray);
    }
  };

  const getStatusBadgeClass = (status: string) => {
    const statusColors = {
      "to do": "bg-gray-100 text-gray-800 hover:bg-gray-100",
      progress: "bg-yellow-100 text-yellow-800 hover:bg-yellow-100",
      review: "bg-blue-100 text-blue-800 hover:bg-blue-100",
      done: "bg-green-100 text-green-800 hover:bg-green-100",
      reject: "bg-red-100 text-red-800 hover:bg-red-100",
    };

    return (
      statusColors[status as keyof typeof statusColors] || statusColors["to do"]
    );
  };

  const hasIssueOnDate = (day: Date) => {
    return issues.some((issue) => {
      const issueDate = new Date(issue.createdAt);
      return (
        day.getDate() === issueDate.getDate() &&
        day.getMonth() === issueDate.getMonth() &&
        day.getFullYear() === issueDate.getFullYear()
      );
    });
  };

  const renderCalendar = () => {
    const year = calendarDate.getFullYear();
    const month = calendarDate.getMonth();

    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);

    const firstDayIndex = firstDay.getDay();
    const daysInMonth = lastDay.getDate();

    const today = new Date();
    const days = [];

    for (let i = 0; i < firstDayIndex; i++) {
      days.push(<div key={`empty-${i}`} className="h-8 w-8 mx-auto"></div>);
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const dayDate = new Date(year, month, day);
      const hasIssue = hasIssueOnDate(dayDate);
      const isSelected =
        selectedDate &&
        selectedDate.getDate() === day &&
        selectedDate.getMonth() === month &&
        selectedDate.getFullYear() === year;
      const isToday =
        today.getDate() === day &&
        today.getMonth() === month &&
        today.getFullYear() === year;

      days.push(
        <button
          key={day}
          onClick={() => {
            const newDate = new Date(year, month, day);
            setSelectedDate(newDate);
            setDateFilter(newDate);
            setCalendarOpen(false);
          }}
          className={`h-8 w-8 mx-auto rounded-full flex items-center justify-center text-sm ${
            isToday
              ? "bg-blue-100 text-blue-600 font-bold"
              : isSelected
              ? "bg-blue-500 text-white"
              : hasIssue
              ? "bg-blue-50 text-blue-600 font-medium"
              : "text-gray-700 hover:bg-gray-100"
          }`}
        >
          {day}
        </button>
      );
    }

    return days;
  };

  const Pagination = ({
    totalPages,
    currentPage,
    onPageChange,
  }: {
    totalPages: number;
    currentPage: number;
    onPageChange: (page: number) => void;
  }) => {
    if (totalPages <= 1) return null;

    const generatePageNumbers = () => {
      const pages = [];
      const maxVisiblePages = 5;
      const halfVisible = Math.floor(maxVisiblePages / 2);

      let startPage = Math.max(1, currentPage - halfVisible);
      const endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);

      if (endPage - startPage + 1 < maxVisiblePages) {
        startPage = Math.max(1, endPage - maxVisiblePages + 1);
      }

      if (startPage > 1) {
        pages.push(1);
        if (startPage > 2) pages.push("...");
      }

      for (let i = startPage; i <= endPage; i++) {
        pages.push(i);
      }

      if (endPage < totalPages) {
        if (endPage < totalPages - 1) pages.push("...");
        pages.push(totalPages);
      }

      return pages;
    };

    return (
      <div className="flex items-center justify-center space-x-2 mt-6">
        <Button
          variant="outline"
          size="sm"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 1}
          className="h-8 w-8 p-0"
        >
          <FaChevronLeft className="h-3 w-3" />
        </Button>

        {generatePageNumbers().map((page, index) =>
          typeof page === "number" ? (
            <Button
              key={index}
              variant={currentPage === page ? "default" : "outline"}
              size="sm"
              onClick={() => onPageChange(page)}
              className={`h-8 w-8 p-0 ${
                currentPage === page ? "bg-blue-500 text-white" : ""
              }`}
            >
              {page}
            </Button>
          ) : (
            <span key={index} className="px-1">
              ...
            </span>
          )
        )}

        <Button
          variant="outline"
          size="sm"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage === totalPages}
          className="h-8 w-8 p-0"
        >
          <FaChevronRight className="h-3 w-3" />
        </Button>
      </div>
    );
  };

  const renderIssueDetailSkeleton = () => {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <div className="mb-4">
            <Skeleton className="h-7 w-36 mb-2" />
            <Skeleton className="h-4 w-full mb-1" />
            <Skeleton className="h-4 w-full mb-1" />
            <Skeleton className="h-4 w-3/4" />
          </div>

          <div className="grid grid-cols-2 gap-4 text-sm mb-4">
            {[...Array(6)].map((_, i) => (
              <div key={i}>
                <Skeleton className="h-3 w-24 mb-1" />
                <Skeleton className="h-5 w-32" />
              </div>
            ))}
          </div>

          <div className="mb-4">
            <Skeleton className="h-7 w-64 mb-2" />
            <Skeleton className="p-3 h-16 w-full rounded-md" />
          </div>
        </div>

        <div>
          <Skeleton className="h-7 w-32 mb-2" />
          <Skeleton className="aspect-video w-full rounded-md mb-4" />

          {issueToView?.status === "done" && (
            <>
              <Skeleton className="h-7 w-40 mb-2" />
              <Skeleton className="aspect-video w-full rounded-md" />
            </>
          )}
        </div>
      </div>
    );
  };

  const renderIssueDetailContent = () => {
    if (!currentIssue) return null;

    let problem: ProblemResponse;

    if ("problem" in currentIssue && currentIssue.problem) {
      problem = currentIssue.problem as unknown as ProblemResponse;
    } else if ("data" in currentIssue && currentIssue.data) {
      problem = currentIssue.data;
    } else {
      problem = currentIssue as ProblemResponse;
    }

    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <div className="mb-4">
            <h3 className="text-lg font-semibold mb-2">Описание</h3>
            <p className="text-gray-700">{problem.description}</p>
          </div>

          <div className="grid grid-cols-2 gap-4 text-sm mb-4">
            <div>
              <p className="text-gray-500">Создано:</p>
              <p className="font-medium flex items-center">
                <FaCalendarAlt className="text-blue-500 mr-2" />
                {formatDate(problem.created_at)}
              </p>
            </div>
            {problem.location?.address && (
              <div>
                <p className="text-gray-500">Адрес:</p>
                <p className="font-medium flex items-center">
                  <FaMapMarkerAlt className="text-blue-500 mr-2" />
                  {problem.location.address}
                </p>
              </div>
            )}
            <div>
              <p className="text-gray-500">Автор:</p>
              <p className="font-medium flex items-center">
                <FaUser className="text-blue-500 mr-2" />
                {problem.user && (
                  <>
                    {problem.user.name} {problem.user.surname || ""}
                  </>
                )}
              </p>
            </div>
            {problem.status !== "pending" && problem.status !== "declined" && (
              <div>
                <p className="text-gray-500">Статус обработки:</p>
                <p className="font-medium flex items-center">
                  {problem.status === "done" ? (
                    <FaCheck className="text-green-500 mr-2" />
                  ) : (
                    <FaClock className="text-yellow-500 mr-2" />
                  )}
                  {problem.status === "in_progress"
                    ? "В работе"
                    : problem.status === "in_review"
                    ? "На проверке"
                    : problem.status === "done"
                    ? "Выполнено"
                    : ""}
                </p>
              </div>
            )}
            {problem.category && (
              <div>
                <p className="text-gray-500">Категория:</p>
                <p className="font-medium">{problem.category.name}</p>
              </div>
            )}
            {problem.report?.moderator && (
              <div>
                <p className="text-gray-500">Ответственный:</p>
                <p className="font-medium">
                  {problem.report.moderator.name}{" "}
                  {problem.report.moderator.surname || ""}
                </p>
              </div>
            )}
          </div>

          {problem.report?.description && (
            <div className="mb-4">
              <h3 className="text-lg font-semibold mb-2">
                Комментарий к решению
              </h3>
              <div className="p-3 bg-gray-50 rounded-md">
                <p>{problem.report.description}</p>
              </div>
            </div>
          )}
        </div>

        <div>
          <h3 className="text-lg font-semibold mb-2">Фотографии</h3>
          {problem.photos && problem.photos.length > 0 ? (
            <div className="grid grid-cols-1 gap-4">
              {problem.photos.map((photo, index) => (
                <div
                  key={index}
                  className="relative aspect-video rounded-md overflow-hidden border border-gray-200 shadow-sm"
                >
                  <Image
                    src={photo}
                    alt={`Фотография проблемы ${index + 1}`}
                    fill
                    className="object-cover"
                  />
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-4 bg-gray-50 rounded-md">
              <p className="text-gray-500">Нет фотографий</p>
            </div>
          )}

          {problem.status === "done" && problem.report && (
            <>
              <h3 className="text-lg font-semibold mt-4 mb-2">
                Результат решения
              </h3>
              {problem.report.photos && problem.report.photos.length > 0 ? (
                <div className="grid grid-cols-1 gap-4">
                  {problem.report.photos.map((photo, index) => (
                    <div
                      key={index}
                      className="relative aspect-video rounded-md overflow-hidden border border-gray-200 shadow-sm"
                    >
                      <Image
                        src={photo}
                        alt={`Результат решения ${index + 1}`}
                        fill
                        className="object-cover"
                      />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-4 bg-gray-50 rounded-md">
                  <p className="text-gray-500">Нет фотографий решения</p>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    );
  };

  if (isLoadingIssues) {
    return (
      <div className="bg-gray-50 py-6">
        <div className="container max-w-[1200px] px-[15px] mx-auto">
          <div className="space-y-6">
            <div className="flex justify-between">
              <div>
                <Skeleton className="h-8 w-64 mb-2" />
                <Skeleton className="h-5 w-96" />
              </div>
              <Skeleton className="h-10 w-40" />
            </div>

            <div className="flex flex-col sm:flex-row gap-4">
              <Skeleton className="h-10 w-full sm:w-3/4" />
              <Skeleton className="h-10 w-full sm:w-1/4" />
            </div>

            <Skeleton className="h-10 w-full" />

            <div className="space-y-4">
              {[...Array(3)].map((_, i) => (
                <Card
                  key={i}
                  className="border border-gray-200 rounded-lg bg-white shadow-sm"
                >
                  <CardHeader className="p-4">
                    <div className="flex justify-between">
                      <div>
                        <Skeleton className="h-6 w-48 mb-2" />
                        <div className="flex gap-2">
                          <Skeleton className="h-5 w-20 rounded-full" />
                          <Skeleton className="h-5 w-24 rounded-full" />
                          <Skeleton className="h-5 w-32 rounded-full" />
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Skeleton className="h-10 w-10 rounded-md" />
                        <Skeleton className="h-10 w-10 rounded-md" />
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="p-4">
                    <Skeleton className="h-4 w-full mb-1" />
                    <Skeleton className="h-4 w-5/6 mb-1" />
                    <Skeleton className="h-4 w-4/6 mb-4" />

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Skeleton className="h-3 w-20 mb-1" />
                        <Skeleton className="h-5 w-32" />
                      </div>
                      <div>
                        <Skeleton className="h-3 w-20 mb-1" />
                        <Skeleton className="h-5 w-32" />
                      </div>
                    </div>

                    <div className="flex justify-between mt-4">
                      <div className="flex gap-4">
                        <div className="flex items-center gap-1">
                          <Skeleton className="h-4 w-4" />
                          <Skeleton className="h-4 w-8" />
                        </div>
                        <div className="flex items-center gap-1">
                          <Skeleton className="h-4 w-4" />
                          <Skeleton className="h-4 w-8" />
                        </div>
                      </div>
                      <Skeleton className="h-9 w-32" />
                    </div>
                  </CardContent>
                </Card>
              ))}
              <Skeleton className="h-10 w-64 mx-auto" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-50 py-6" data-active-status={activeStatus}>
      <div className="container max-w-[1200px] px-[15px] mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-gray-900">
              {isAdmin
                ? "Управление проблемами"
                : isModerator
                ? "Проблемы на исполнении"
                : "Мои проблемы"}
            </h1>
            <p className="text-gray-500">
              {isAdmin
                ? "Просмотр и управление всеми проблемами города"
                : isModerator
                ? "Список проблем, назначенных вам для решения"
                : "Список всех созданных вами проблем и их статусы"}
            </p>
          </div>
          {!isAdmin && !isModerator && (
            <Link href="/account/add-issue">
              <Button className="w-full sm:w-auto bg-blue-500 text-white hover:bg-blue-600">
                <FaPlusCircle className="mr-2" />
                Добавить проблему
              </Button>
            </Link>
          )}
        </div>

        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <FaSearch className="absolute left-3 top-3 h-4 w-4 text-blue-400" />
            <Input
              placeholder="Поиск проблем..."
              className="!pl-10 h-10 w-full rounded-md border border-gray-200 bg-white px-3 py-2 text-sm focus:border-blue-500"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className="h-10 px-3 border border-gray-200 bg-white flex items-center gap-2"
              >
                <FaCalendarAlt className="h-4 w-4 text-blue-500" />
                {dateFilter
                  ? format(dateFilter, "dd MMMM yyyy", { locale: ru })
                  : "Выберите дату"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="end">
              <div className="p-3 border-t">
                <div className="flex justify-between items-center mb-4">
                  <button
                    className="p-1 rounded-full hover:bg-gray-100"
                    onClick={() => {
                      const newDate = new Date(calendarDate);
                      newDate.setMonth(newDate.getMonth() - 1);
                      setCalendarDate(newDate);
                    }}
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="24"
                      height="24"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="h-5 w-5"
                    >
                      <path d="M15 18l-6-6 6-6" />
                    </svg>
                  </button>

                  <h3 className="text-lg font-medium">
                    {new Intl.DateTimeFormat("ru-RU", {
                      month: "long",
                      year: "numeric",
                    }).format(calendarDate)}
                  </h3>

                  <button
                    className="p-1 rounded-full hover:bg-gray-100"
                    onClick={() => {
                      const newDate = new Date(calendarDate);
                      newDate.setMonth(newDate.getMonth() + 1);
                      setCalendarDate(newDate);
                    }}
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="24"
                      height="24"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="h-5 w-5"
                    >
                      <path d="M9 18l6-6-6-6" />
                    </svg>
                  </button>
                </div>

                <div className="grid grid-cols-7 gap-1 mb-2 text-center">
                  <div className="text-sm font-medium">Вс</div>
                  <div className="text-sm font-medium">Пн</div>
                  <div className="text-sm font-medium">Вт</div>
                  <div className="text-sm font-medium">Ср</div>
                  <div className="text-sm font-medium">Чт</div>
                  <div className="text-sm font-medium">Пт</div>
                  <div className="text-sm font-medium">Сб</div>
                </div>

                <div className="grid grid-cols-7 gap-1 text-center">
                  {renderCalendar()}
                </div>
              </div>

              {dateFilter && (
                <div className="px-4 pb-2">
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={() => {
                      setSelectedDate(undefined);
                      setDateFilter(undefined);
                      setCalendarOpen(false);
                    }}
                  >
                    Сбросить фильтр
                  </Button>
                </div>
              )}
            </PopoverContent>
          </Popover>
        </div>

        <Tabs
          defaultValue={defaultStatus}
          className="w-full space-y-6"
          onValueChange={setActiveStatus}
        >
          <TabsList className="grid w-full grid-cols-5 h-10 items-center justify-center rounded-md bg-gray-100 p-1 text-gray-500">
            {statuses.map((status) => (
              <TabsTrigger
                key={status.value}
                value={status.value}
                className="inline-flex items-center justify-center whitespace-nowrap rounded-sm px-3 py-1.5 text-sm font-medium data-[state=active]:bg-white data-[state=active]:text-blue-600 data-[state=active]:shadow-sm"
              >
                {status.label}
              </TabsTrigger>
            ))}
          </TabsList>

          {statuses.map((statusItem) => (
            <TabsContent
              key={statusItem.value}
              value={statusItem.value}
              className="space-y-4"
            >
              {paginatedIssues(statusItem.value).length > 0 ? (
                <>
                  {paginatedIssues(statusItem.value).map((issue: IssueItem) => (
                    <Card
                      key={issue.id}
                      className="border border-gray-200 rounded-lg bg-white shadow-sm hover:shadow-md transition-shadow"
                    >
                      <CardHeader className="p-4 bg-gradient-to-r from-blue-50 to-white">
                        <div className="flex items-start justify-between">
                          <div>
                            <CardTitle className="text-xl font-bold text-gray-900">
                              {issue.title}
                            </CardTitle>
                            <div className="flex flex-wrap gap-2 mt-2">
                              <Badge
                                variant="outline"
                                className="border rounded-full px-2.5 py-0.5 text-xs font-semibold"
                              >
                                {getCategoryName(issue.category)}
                              </Badge>
                              <Badge
                                className={`${getStatusBadgeClass(
                                  issue.status
                                )} rounded-full px-2.5 py-0.5 text-xs font-semibold`}
                              >
                                {getStatusName(issue.status)}
                              </Badge>
                              {issue.importance && (
                                <Badge
                                  className={
                                    issue.importance === "high"
                                      ? "bg-red-100 text-red-800 hover:bg-red-100 rounded-full px-2.5 py-0.5 text-xs font-semibold"
                                      : issue.importance === "medium"
                                      ? "bg-orange-100 text-orange-800 hover:bg-orange-100 rounded-full px-2.5 py-0.5 text-xs font-semibold"
                                      : "bg-blue-100 text-blue-800 hover:bg-blue-100 rounded-full px-2.5 py-0.5 text-xs font-semibold"
                                  }
                                >
                                  {issue.importance === "high"
                                    ? "Высокий приоритет"
                                    : issue.importance === "medium"
                                    ? "Средний приоритет"
                                    : "Низкий приоритет"}
                                </Badge>
                              )}
                              {issue.city && (
                                <Badge className="bg-purple-100 text-purple-800 hover:bg-purple-100 rounded-full px-2.5 py-0.5 text-xs font-semibold">
                                  <FaMapMarkerAlt className="mr-1 h-3 w-3 inline" />
                                  {issue.city}
                                  {issue.district && `, ${issue.district}`}
                                </Badge>
                              )}
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-10 w-10 rounded-md hover:bg-blue-50 hover:text-blue-600"
                              onClick={() => handleViewIssueDetails(issue.id)}
                            >
                              <FaEye className="h-4 w-4" />
                            </Button>
                            {!isAdmin &&
                              !isModerator &&
                              issue.status === "to do" && (
                                <Link
                                  href={`/account/add-issue?id=${issue.id}`}
                                >
                                  <Button
                                    size="icon"
                                    variant="ghost"
                                    className="h-10 w-10 rounded-md hover:bg-blue-50 hover:text-blue-600"
                                  >
                                    <FaEdit className="h-4 w-4" />
                                  </Button>
                                </Link>
                              )}
                            {!isAdmin && !isModerator && (
                              <Button
                                size="icon"
                                variant="ghost"
                                className="text-red-500 h-10 w-10 rounded-md hover:bg-red-50"
                                onClick={() => {
                                  setIssueToDelete(issue);
                                  setDeleteModalOpen(true);
                                }}
                              >
                                <FaTrash className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="p-4">
                        <CardDescription className="mb-4 text-sm text-gray-500">
                          {issue.description.substring(0, 150)}
                          {issue.description.length > 150 && "..."}
                        </CardDescription>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                          <div>
                            <p className="text-gray-500">Создано:</p>
                            <p className="font-medium">
                              {formatDate(issue.createdAt)}
                            </p>
                          </div>
                          {issue.deadline && (
                            <div>
                              <p className="text-gray-500">Дедлайн:</p>
                              <p className="font-medium">
                                {formatDate(issue.deadline)}
                              </p>
                            </div>
                          )}
                          {issue.assignedTo && (
                            <div>
                              <p className="text-gray-500">Ответственный:</p>
                              <p className="font-medium">{issue.assignedTo}</p>
                            </div>
                          )}
                          {(isAdmin || isModerator) && (
                            <div>
                              <p className="text-gray-500">Автор:</p>
                              <p className="font-medium">{issue.userName}</p>
                            </div>
                          )}
                          {issue.adminComment && (
                            <div className="md:col-span-2 mt-2 p-3 bg-gray-50 rounded-md">
                              <p className="text-gray-500 font-medium">
                                Комментарий администратора:
                              </p>
                              <p>{issue.adminComment}</p>
                            </div>
                          )}
                        </div>

                        {isAdmin && (
                          <div className="flex gap-2 mt-4">
                            {issue.status === "to do" && (
                              <>
                                <Button
                                  size="sm"
                                  className="bg-green-600 hover:bg-green-700 text-white h-9 rounded-md px-3"
                                  onClick={() => handleAcceptIssue(issue)}
                                >
                                  Назначить исполнителя
                                </Button>
                                <Button
                                  size="sm"
                                  className="bg-red-500 text-white hover:bg-red-600 h-9 rounded-md px-3"
                                  onClick={() => {
                                    setIssueToReject(issue);
                                    setRejectModalOpen(true);
                                  }}
                                >
                                  Отклонить
                                </Button>
                              </>
                            )}

                            {issue.status === "review" && (
                              <>
                                <Button
                                  size="sm"
                                  className="bg-green-600 hover:bg-green-700 text-white h-9 rounded-md px-3"
                                  onClick={() =>
                                    handleAdminCompleteIssue(issue)
                                  }
                                >
                                  Подтвердить выполнение
                                </Button>
                                <Button
                                  size="sm"
                                  className="bg-red-500 text-white hover:bg-red-600 h-9 rounded-md px-3"
                                  onClick={() => {
                                    setIssueToReject(issue);
                                    setRejectModalOpen(true);
                                  }}
                                >
                                  Вернуть на доработку
                                </Button>
                              </>
                            )}
                          </div>
                        )}

                        {isModerator && (
                          <div className="flex gap-2 mt-4">
                            {issue.status === "progress" && (
                              <Button
                                size="sm"
                                className="bg-blue-600 hover:bg-blue-700 text-white h-9 rounded-md px-3"
                                onClick={() => handleCompleteIssue(issue)}
                              >
                                Отметить как выполненное
                              </Button>
                            )}
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  ))}

                  <Pagination
                    totalPages={getTotalPages(statusItem.value)}
                    currentPage={currentPage}
                    onPageChange={handlePageChange}
                  />
                </>
              ) : (
                <div className="flex flex-col items-center justify-center py-12 text-center bg-white rounded-lg shadow-sm border border-gray-200">
                  <div className="text-6xl mb-4">🔍</div>
                  <h3 className="text-xl font-semibold mb-1 text-gray-900">
                    Проблемы не найдены
                  </h3>
                  <p className="text-gray-500 mb-6">
                    {searchQuery || dateFilter
                      ? `Не найдено проблем по заданным параметрам`
                      : `В разделе "${getStatusName(
                          statusItem.value
                        )}" пока нет проблем`}
                  </p>
                  {!isAdmin && !isModerator && (
                    <Link href="/account/add-issue">
                      <Button className="bg-blue-500 hover:bg-blue-600 text-white">
                        <FaPlusCircle className="mr-2" />
                        Добавить проблему
                      </Button>
                    </Link>
                  )}
                </div>
              )}
            </TabsContent>
          ))}
        </Tabs>
      </div>

      <Dialog open={isAcceptModalOpen} onOpenChange={setIsAcceptModalOpen}>
        <DialogContent className="sm:max-w-md md:max-w-lg p-0 rounded-lg overflow-hidden shadow-lg">
          <DialogHeader className="p-6 bg-gradient-to-r from-blue-50 to-white">
            <DialogTitle className="text-xl font-bold text-gray-900">
              Назначение исполнителя
            </DialogTitle>
          </DialogHeader>

          <div className="p-6 space-y-6">
            <div className="flex items-center gap-4">
              <div className="w-8 h-8 flex-shrink-0 flex items-center justify-center text-blue-500">
                <FaUser className="h-5 w-5" />
              </div>
              <div className="flex-1">
                <p className="font-medium mb-2 text-gray-700">Ответственный</p>
                <Select
                  value={responsiblePerson}
                  onValueChange={setResponsiblePerson}
                >
                  <SelectTrigger className="w-full bg-white border border-gray-200 h-10">
                    <SelectValue placeholder="Выберите ответственного" />
                  </SelectTrigger>
                  <SelectContent>
                    {resources?.moderators?.map((moderator: Moderator) => (
                      <SelectItem key={moderator.email} value={moderator.email}>
                        {moderator.name} {moderator.surname || ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="w-8 h-8 flex-shrink-0 flex items-center justify-center text-blue-500">
                <FaClock className="h-5 w-5" />
              </div>
              <div className="flex-1">
                <p className="font-medium mb-2 text-gray-700">
                  Срок выполнения
                </p>
                <Select value={dueDate} onValueChange={setDueDate}>
                  <SelectTrigger className="w-full bg-white border border-gray-200 h-10">
                    <SelectValue placeholder="Выберите срок" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Today">Сегодня</SelectItem>
                    <SelectItem value="Tomorrow">Завтра</SelectItem>
                    <SelectItem value="Next week">Следующая неделя</SelectItem>
                    <SelectItem value="Custom">Выбрать дату</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="w-8 h-8 flex-shrink-0 flex items-center justify-center text-blue-500">
                <FaExclamationTriangle className="h-5 w-5" />
              </div>
              <div className="flex-1">
                <p className="font-medium mb-2 text-gray-700">
                  Уровень важности
                </p>
                <Select value={importance} onValueChange={setImportance}>
                  <SelectTrigger className="w-full bg-white border border-gray-200 h-10">
                    <SelectValue placeholder="Выберите важность" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Low">Низкий</SelectItem>
                    <SelectItem value="Medium">Средний</SelectItem>
                    <SelectItem value="High">Высокий</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="mt-6">
              <p className="font-medium mb-4 text-lg text-gray-900">
                Прикрепленные файлы
              </p>
              <div className="bg-white border border-gray-200 rounded-lg p-4 flex items-center justify-between">
                <div className="flex items-center text-gray-500">
                  <FaPaperclip className="h-5 w-5 mr-2" />
                  <span>Нет прикрепленных файлов</span>
                </div>
                <div>
                  <label htmlFor="file-upload" className="cursor-pointer">
                    <Button
                      variant="secondary"
                      className="bg-blue-500 text-white hover:bg-blue-600"
                    >
                      Прикрепить файл
                    </Button>
                    <input
                      id="file-upload"
                      type="file"
                      className="hidden"
                      multiple
                      onChange={(e) => handleAttachmentChange(e.target.files)}
                    />
                  </label>
                </div>
              </div>
            </div>
          </div>

          <DialogFooter className="p-6 bg-gray-50 border-t flex justify-end">
            <Button
              onClick={handleAcceptSubmit}
              className="bg-blue-500 text-white hover:bg-blue-600"
              disabled={!responsiblePerson}
            >
              Подтвердить
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isCompleteModalOpen} onOpenChange={setIsCompleteModalOpen}>
        <DialogContent className="sm:max-w-md lg:max-w-lg p-0 rounded-lg overflow-hidden shadow-lg">
          <DialogHeader className="p-6 bg-gradient-to-r from-blue-50 to-white">
            <DialogTitle className="text-xl font-bold text-gray-900">
              Отметить как выполненное
            </DialogTitle>
          </DialogHeader>

          <div className="p-6 space-y-6">
            <div className="bg-gray-50 p-4 rounded-lg">
              <h3 className="text-lg font-medium mb-2 text-gray-900">
                {selectedIssue?.title}
              </h3>
              <p className="text-gray-600 text-sm">
                {selectedIssue?.description}
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <Label className="block text-sm font-medium mb-2 text-gray-700">
                  Добавьте фото результата решения
                </Label>
                <div
                  className="border border-dashed border-gray-300 bg-gray-50 rounded-md p-6 flex flex-col items-center justify-center cursor-pointer hover:bg-gray-100 transition-colors"
                  onClick={() =>
                    document.getElementById("result-photos")?.click()
                  }
                >
                  <svg
                    className="h-10 w-10 text-blue-500 mb-2"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                    />
                  </svg>
                  <div className="text-sm text-center space-y-2">
                    <p className="font-medium text-gray-700">
                      Перетащите файлы сюда или нажмите для выбора
                    </p>
                    <p className="text-xs text-gray-500">
                      JPG, PNG или GIF. Максимум 5 файлов.
                    </p>
                  </div>
                  <Input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    multiple
                    onChange={(e) => handleResultPhotoChange(e.target.files)}
                    id="result-photos"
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

                {resultPreviewUrls.length > 0 && (
                  <div className="mt-4">
                    <p className="text-sm font-medium mb-2 text-gray-700">
                      Выбрано файлов: {resultPreviewUrls.length}
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                      {resultPreviewUrls.map((url) => (
                        <div
                          key={url}
                          className="relative aspect-square rounded-md overflow-hidden border border-gray-200 shadow-sm"
                        >
                          <Image
                            src={url}
                            alt="Превью"
                            width={200}
                            height={200}
                            className="w-full h-full object-cover"
                            unoptimized
                          />
                          <Button
                            variant="destructive"
                            size="icon"
                            className="absolute top-1 right-1 h-6 w-6 rounded-full bg-red-500 text-white hover:bg-red-600"
                            onClick={(e) => {
                              e.stopPropagation();
                              setResultPreviewUrls((prev) =>
                                prev.filter((item) => item !== url)
                              );
                              setResultPhotos((prev) =>
                                prev.filter(
                                  (_, i) =>
                                    prev.findIndex(
                                      (_, idx) =>
                                        URL.createObjectURL(prev[idx]) === url
                                    ) !== i
                                )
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
              </div>

              <div>
                <Label className="block text-sm font-medium mb-2 text-gray-700">
                  Комментарий о решении
                </Label>
                <Textarea
                  placeholder="Опишите, как была решена проблема"
                  value={completeComment}
                  onChange={(e) => setCompleteComment(e.target.value)}
                  rows={4}
                  className="w-full rounded-md border border-gray-200"
                />
              </div>
            </div>
          </div>

          <DialogFooter className="p-6 bg-gray-50 border-t flex justify-between">
            <Button
              variant="outline"
              onClick={() => setIsCompleteModalOpen(false)}
              className="border border-gray-200 bg-white hover:bg-gray-100"
            >
              Отмена
            </Button>
            <Button
              onClick={handleCompleteSubmit}
              className="bg-green-600 hover:bg-green-700 text-white"
              disabled={resultPreviewUrls.length === 0}
            >
              Отправить на проверку
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={completeAdminModalOpen}
        onOpenChange={setCompleteAdminModalOpen}
      >
        <DialogContent className="sm:max-w-md lg:max-w-lg p-0 rounded-lg overflow-hidden shadow-lg">
          <DialogHeader className="p-6 bg-gradient-to-r from-green-50 to-white">
            <DialogTitle className="text-xl font-bold text-gray-900">
              Подтверждение выполнения
            </DialogTitle>
          </DialogHeader>

          <div className="p-6 space-y-6">
            <div className="bg-gray-50 p-4 rounded-lg">
              <h3 className="text-lg font-medium mb-2 text-gray-900">
                {issueToComplete?.title}
              </h3>
              <p className="text-gray-600 text-sm">
                {issueToComplete?.description}
              </p>
            </div>

            <div className="mt-4">
              <Label className="block text-sm font-medium mb-2 text-gray-700">
                Комментарий администратора
              </Label>
              <Textarea
                placeholder="Добавьте комментарий о выполненной работе"
                value={adminComment}
                onChange={(e) => setAdminComment(e.target.value)}
                rows={4}
                className="w-full rounded-md border border-gray-200"
              />
            </div>
          </div>

          <DialogFooter className="p-6 bg-gray-50 border-t flex justify-between">
            <Button
              variant="outline"
              onClick={() => setCompleteAdminModalOpen(false)}
              className="border border-gray-200 bg-white hover:bg-gray-100"
            >
              Отмена
            </Button>
            <Button
              onClick={handleAdminCompleteSubmit}
              className="bg-green-600 hover:bg-green-700 text-white"
            >
              Подтвердить выполнение
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={viewModalOpen} onOpenChange={setViewModalOpen}>
        <DialogContent className="sm:max-w-4xl p-0 rounded-lg overflow-hidden shadow-lg">
          <DialogHeader className="p-6 bg-gradient-to-r from-blue-50 to-white">
            <DialogTitle className="text-xl font-bold text-gray-900">
              {issueToView?.title || 
                (currentIssue ? (
                  currentIssue.problem ? 
                    currentIssue.problem.title : 
                    currentIssue.data ? 
                      currentIssue.data.title : 
                      currentIssue.title || "Детали проблемы"
                ) : "Детали проблемы")}
            </DialogTitle>
          </DialogHeader>

          <div className="p-6 overflow-y-auto max-h-[80vh]">
            {isLoadingIssue
              ? renderIssueDetailSkeleton()
              : renderIssueDetailContent()}
          </div>

          <DialogFooter className="p-6 bg-gray-50 border-t flex justify-end">
            <Button
              onClick={() => setViewModalOpen(false)}
              className="bg-blue-500 text-white hover:bg-blue-600"
            >
              Закрыть
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteModalOpen} onOpenChange={setDeleteModalOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Вы уверены, что хотите удалить?</AlertDialogTitle>
            <AlertDialogDescription>
              Это действие нельзя отменить. Проблема &quot;
              {issueToDelete?.title}&quot; будет навсегда удалена из системы.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Отмена</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-500 text-white hover:bg-red-600"
              onClick={handleDeleteIssue}
              disabled={isSubmitting}
            >
              {isSubmitting ? "Удаление..." : "Удалить"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={rejectModalOpen} onOpenChange={setRejectModalOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Отклонить проблему?</AlertDialogTitle>
            <AlertDialogDescription>
              Вы собираетесь отклонить проблему &quot;{issueToReject?.title}
              &quot;. Пожалуйста, укажите причину отказа.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="mb-4">
            <Label htmlFor="reject-reason">Причина отклонения</Label>
            <Textarea
              id="reject-reason"
              placeholder="Укажите причину отклонения проблемы"
              className="mt-2"
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel>Отмена</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-500 text-white hover:bg-red-600"
              onClick={() => {
                console.log("Отклонение проблемы:", issueToReject?.id);
                setRejectModalOpen(false);
              }}
            >
              Отклонить
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}