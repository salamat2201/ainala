// src/app/account/issues/page.tsx
"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  FaEdit,
  FaEye,
  FaTrash,
  FaSearch,
  FaUser,
  FaClock,
  FaPlusCircle,
  FaPaperclip,
  FaCalendarAlt,
  FaMapMarkerAlt,
  FaChevronLeft,
  FaChevronRight,
  FaCheck,
  FaComments,
  FaThumbsUp,
  FaTag,
  FaBuilding,
  FaCity,
  FaInfoCircle,
  FaFileUpload,
  FaSpinner,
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
import * as issuesService from "@/features/issues/issuesService";
import {
  deleteIssue,
  fetchProblemResources,
  getIssueById,
  assignModerator,
  rejectIssue,
  completeIssue,
  adminCompleteIssue,
} from "@/features/issues/issuesSlice";
import { UserIssue, ProblemResponse } from "@/features/issues/types";
import { Skeleton } from "@/components/ui/skeleton";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";

mapboxgl.accessToken =
  process.env.NEXT_PUBLIC_MAPBOX_API_KEY ||
  "pk.eyJ1IjoibWVpcm1hbi1pcy1yZWF0b3IiLCJhIjoiY2x5NjVnajRtMDc0ZjJsc2F3N2Q0NDRzbSJ9.13Tc_KoZqw1j0Fo79Eo1iw";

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
  user_id: number;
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
  const [tempSearchQuery, setTempSearchQuery] = useState("");
  const [isAcceptModalOpen, setIsAcceptModalOpen] = useState(false);
  const [isCompleteModalOpen, setIsCompleteModalOpen] = useState(false);
  const [selectedIssue, setSelectedIssue] = useState<IssueItem | null>(null);
  const [loadedIssues, setLoadedIssues] = useState<UserIssue[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(true);

  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [completeAdminModalOpen, setCompleteAdminModalOpen] = useState(false);
  const [issueToDelete, setIssueToDelete] = useState<IssueItem | null>(null);
  const [issueToReject, setIssueToReject] = useState<IssueItem | null>(null);
  const [issueToComplete, setIssueToComplete] = useState<IssueItem | null>(
    null
  );

  const [responsiblePerson, setResponsiblePerson] = useState("");

  const [completeComment, setCompleteComment] = useState("");
  const [resultPhotos, setResultPhotos] = useState<File[]>([]);
  const [resultPreviewUrls, setResultPreviewUrls] = useState<string[]>([]);

  const [adminComment, setAdminComment] = useState("");
  const [rejectReason, setRejectReason] = useState("");

  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined);
  const [dateFilter, setDateFilter] = useState<Date | undefined>(undefined);
  const [calendarDate, setCalendarDate] = useState<Date>(new Date());
  const [calendarOpen, setCalendarOpen] = useState(false);

  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const marker = useRef<mapboxgl.Marker | null>(null);
  const tabsContainerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const fetchIssuesDirectly = useCallback(async () => {
    setIsLoadingData(true);
    try {
      const isUserAdmin = user?.role === "admin";
      const isUserModerator = user?.role === "moderator";
      const response = await issuesService.getUserIssues(
        isUserAdmin,
        isUserModerator
      );
      setLoadedIssues(response.data || []);
    } catch (error) {
      console.error("Error fetching issues:", error);
    } finally {
      setIsLoadingData(false);
    }
  }, [user?.role]);

  useEffect(() => {
    fetchIssuesDirectly();
    if (!resources && !isLoadingResources) {
      dispatch(fetchProblemResources());
    }
  }, [dispatch, resources, isLoadingResources, fetchIssuesDirectly]);

  useEffect(() => {
    if (successMessage && isSubmitting === false) {
      fetchIssuesDirectly();
    }
  }, [successMessage, isSubmitting, fetchIssuesDirectly]);

  useEffect(() => {
    if (viewModalOpen && currentIssue && mapContainer.current) {
      let coordinates;

      if ("problem" in currentIssue && currentIssue.problem) {
        coordinates = currentIssue.problem.location?.coordinates;
      } else if ("data" in currentIssue && currentIssue.data) {
        coordinates = currentIssue.data.location?.coordinates;
      } else if (currentIssue.location?.coordinates) {
        coordinates = currentIssue.location.coordinates;
      }

      if (coordinates && coordinates.lat && coordinates.lng) {
        const lat = parseFloat(coordinates.lat);
        const lng = parseFloat(coordinates.lng);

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

          const address =
            "problem" in currentIssue && currentIssue.problem
              ? currentIssue.problem.location?.address
              : "data" in currentIssue && currentIssue.data
                ? currentIssue.data.location?.address
                : currentIssue.location?.address;

          const popup = new mapboxgl.Popup({ offset: 25 })
            .setLngLat([lng, lat])
            .setHTML(`<p>${address || "Местоположение проблемы"}</p>`)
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
  }, [currentIssue, viewModalOpen]);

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
  const defaultStatus = isModerator ? "progress" : statuses[0].value;
  const [activeStatus, setActiveStatus] = useState(defaultStatus);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  useEffect(() => {
    setCurrentPage(1);
  }, [activeStatus, searchQuery, dateFilter]);

  const filteredIssues = (status: string) => {
    if (!loadedIssues.length) return [];

    const statusMap: Record<string, string> = {
      pending: "to do",
      in_progress: "progress",
      in_review: "review",
      done: "done",
      declined: "reject",
    };

    let result = loadedIssues.map((issue: UserIssue) => ({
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
      importance: issue.importance || "medium",
      assignedTo: issue.responsible,
      deadline: issue.deadline,
      adminComment: issue.admin_comment,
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
  };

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

  const handleRejectIssue = (issue: IssueItem) => {
    setIssueToReject(issue);
    setRejectReason("");
    setRejectModalOpen(true);
  };

  const handleAcceptSubmit = async () => {
    if (!selectedIssue || !responsiblePerson) return;

    try {
      const moderator = resources?.moderators?.find(
        (mod: Moderator) => mod.email === responsiblePerson
      );

      if (!moderator) {
        console.error("Moderator not found");
        return;
      }

      await dispatch(
        assignModerator({
          issueId: selectedIssue.id,
          moderatorId: moderator.user_id.toString(),
        })
      ).unwrap();

      await fetchIssuesDirectly();
      setIsAcceptModalOpen(false);
    } catch (error) {
      console.error("Error assigning moderator:", error);
    }
  };

  const handleCompleteSubmit = async () => {
    if (!selectedIssue) return;

    try {
      const formData = new FormData();
      formData.append("description", completeComment);

      resultPhotos.forEach((photo) => {
        formData.append("photos[]", photo);
      });

      await dispatch(
        completeIssue({
          issueId: selectedIssue.id,
          formData,
        })
      ).unwrap();

      await fetchIssuesDirectly();
      setIsCompleteModalOpen(false);
    } catch (error) {
      console.error("Error completing issue:", error);
    }
  };

  const handleAdminCompleteSubmit = async () => {
    if (!issueToComplete) return;

    try {
      await dispatch(
        adminCompleteIssue({
          issueId: issueToComplete.id,
          comment: adminComment,
        })
      ).unwrap();

      await fetchIssuesDirectly();
      setCompleteAdminModalOpen(false);
    } catch (error) {
      console.error("Error completing issue:", error);
    }
  };

  const handleRejectSubmit = async () => {
    if (!issueToReject) return;

    try {
      await dispatch(
        rejectIssue({
          issueId: issueToReject.id,
          comment: rejectReason,
        })
      ).unwrap();

      await fetchIssuesDirectly();
      setRejectModalOpen(false);
    } catch (error) {
      console.error("Error rejecting issue:", error);
    }
  };

  const handleDeleteIssue = async () => {
    if (issueToDelete) {
      await dispatch(deleteIssue(issueToDelete.id)).unwrap();
      await fetchIssuesDirectly();
      setDeleteModalOpen(false);
    }
  };

  const handleResultPhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      const fileArray = Array.from(files);
      setResultPhotos(fileArray);

      const newPreviewUrls = fileArray.map((file) => URL.createObjectURL(file));
      setResultPreviewUrls(newPreviewUrls);
    }
  };

  const handleSearch = () => {
    setSearchQuery(tempSearchQuery);
    setCurrentPage(1);
  };

  const handleSearchKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      handleSearch();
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

  const getImportanceBadgeClass = (importance: string) => {
    const importanceColors = {
      high: "bg-red-100 text-red-800 hover:bg-red-100",
      medium: "bg-orange-100 text-orange-800 hover:bg-orange-100",
      low: "bg-blue-100 text-blue-800 hover:bg-blue-100",
    };

    return (
      importanceColors[importance as keyof typeof importanceColors] ||
      importanceColors["medium"]
    );
  };

  const hasIssueOnDate = (day: Date) => {
    if (!loadedIssues || !loadedIssues.length) return false;

    return loadedIssues.some((issue: UserIssue) => {
      const issueDate = new Date(issue.created_at);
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
          className={`h-8 w-8 mx-auto rounded-full flex items-center justify-center text-sm ${isToday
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
              className={`h-8 w-8 p-0 ${currentPage === page ? "bg-blue-500 text-white" : ""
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

          {selectedIssue?.status === "done" && (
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

    const hasLocationData =
      problem.location?.coordinates?.lat && problem.location?.coordinates?.lng;

    const hasReportPhotos =
      problem.report &&
      problem.report.photos &&
      problem.report.photos.length > 0;

    const hasReportDescription = problem.report && problem.report.description;

    const isInReviewOrDone =
      problem.status === "in_review" || problem.status === "done";

    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <div className="mb-6">
            <div className="flex flex-wrap items-center gap-3 mb-3">
              <h3 className="text-xl font-bold text-gray-800">
                {problem.title}
              </h3>
              <Badge
                className={`${getStatusBadgeClass(
                  problem.status === "pending"
                    ? "to do"
                    : problem.status === "in_progress"
                      ? "progress"
                      : problem.status === "in_review"
                        ? "review"
                        : problem.status === "done"
                          ? "done"
                          : problem.status === "declined"
                            ? "reject"
                            : "to do"
                )}`}
              >
                {problem.status === "pending"
                  ? "К выполнению"
                  : problem.status === "in_progress"
                    ? "В работе"
                    : problem.status === "in_review"
                      ? "На проверке"
                      : problem.status === "done"
                        ? "Выполнено"
                        : problem.status === "declined"
                          ? "Отклонено"
                          : "К выполнению"}
              </Badge>
            </div>
            <p className="text-gray-700 whitespace-pre-line">
              {problem.description}
            </p>
          </div>

          <div className="bg-gray-50 p-4 rounded-lg mb-6">
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
              <div>
                <p className="text-gray-500 flex items-center">
                  <FaCalendarAlt className="text-blue-500 mr-2" size={14} />
                  Создано:
                </p>
                <p className="font-medium">{formatDate(problem.created_at)}</p>
              </div>

              <div>
                <p className="text-gray-500 flex items-center">
                  <FaTag className="text-blue-500 mr-2" size={14} />
                  Категория:
                </p>
                <p className="font-medium">
                  {problem.category?.name || "Не указано"}
                </p>
              </div>

              <div>
                <p className="text-gray-500 flex items-center">
                  <FaUser className="text-blue-500 mr-2" size={14} />
                  Автор:
                </p>
                <p className="font-medium">
                  {problem.user && (
                    <>
                      {problem.user.name} {problem.user.surname || ""}
                    </>
                  )}
                </p>
              </div>

              <div>
                <p className="text-gray-500 flex items-center">
                  <FaCity className="text-blue-500 mr-2" size={14} />
                  Город:
                </p>
                <p className="font-medium">
                  {problem.location?.city?.name || "Не указано"}
                </p>
              </div>

              <div>
                <p className="text-gray-500 flex items-center">
                  <FaBuilding className="text-blue-500 mr-2" size={14} />
                  Район:
                </p>
                <p className="font-medium">
                  {problem.location?.district?.name || "Не указано"}
                </p>
              </div>

              <div>
                <p className="text-gray-500 flex items-center">
                  <FaMapMarkerAlt className="text-blue-500 mr-2" size={14} />
                  Адрес:
                </p>
                <p className="font-medium">
                  {problem.location?.address || "Не указано"}
                </p>
              </div>

              {problem.status !== "pending" &&
                problem.status !== "declined" && (
                  <div className="col-span-2">
                    <p className="text-gray-500 flex items-center">
                      {problem.status === "done" ? (
                        <FaCheck className="text-green-500 mr-2" size={14} />
                      ) : (
                        <FaClock className="text-yellow-500 mr-2" size={14} />
                      )}
                      Статус обработки:
                    </p>
                    <p className="font-medium">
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

              {problem.report?.moderator && (
                <div className="col-span-2">
                  <p className="text-gray-500 flex items-center">
                    <FaUser className="text-blue-500 mr-2" size={14} />
                    Ответственный:
                  </p>
                  <p className="font-medium">
                    {problem.report.moderator.name}{" "}
                    {problem.report.moderator.surname || ""}
                  </p>
                </div>
              )}
            </div>
          </div>

          {hasReportDescription && (
            <div className="mb-4">
              <h3 className="text-lg font-semibold mb-2 flex items-center">
                <FaInfoCircle className="text-blue-500 mr-2" size={16} />
                Комментарий к решению
              </h3>
              <div className="p-4 bg-blue-50 rounded-md border border-blue-100">
                <p className="text-gray-700">{problem.report?.description}</p>
              </div>
            </div>
          )}

          <div className="flex items-center space-x-4 mt-4">
            <div className="flex items-center space-x-1 text-gray-500">
              <FaThumbsUp size={14} />
              <span>{problem.likes?.count || 0}</span>
            </div>
            <div className="flex items-center space-x-1 text-gray-500">
              <FaComments size={14} />
              <span>{problem.comments_count || 0}</span>
            </div>
          </div>
        </div>

        <div>
          {hasLocationData && (
            <div className="mb-6">
              <h3 className="text-lg font-semibold mb-3 flex items-center">
                <FaMapMarkerAlt className="text-blue-500 mr-2" size={16} />
                Расположение на карте
              </h3>
              <div
                ref={mapContainer}
                className="h-[300px] w-full rounded-lg border border-gray-200 shadow-sm"
              ></div>
              {problem.location?.address && (
                <p className="mt-2 text-sm text-gray-600">
                  <FaMapMarkerAlt className="inline mr-2 text-blue-500" />
                  {problem.location.address}
                </p>
              )}
            </div>
          )}

          <Tabs defaultValue="photos" className="w-full">
            <TabsList className="w-full grid grid-cols-2 mb-3">
              <TabsTrigger
                value="photos"
                className="data-[state=active]:bg-blue-500 data-[state=active]:text-white"
              >
                Фото проблемы
              </TabsTrigger>
              <TabsTrigger
                value="solution"
                className="data-[state=active]:bg-green-500 data-[state=active]:text-white"
                disabled={!hasReportPhotos}
              >
                Результат решения
              </TabsTrigger>
            </TabsList>

            <TabsContent value="photos">
              <h3 className="text-lg font-semibold mb-3 flex items-center">
                <FaFileUpload className="text-blue-500 mr-2" size={16} />
                Фотографии проблемы
              </h3>
              {problem.photos && problem.photos.length > 0 ? (
                <div className="grid grid-cols-1 gap-4">
                  {problem.photos.map((photo, index) => (
                    <div
                      key={index}
                      className="relative aspect-video rounded-lg overflow-hidden border border-gray-200 shadow-sm"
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
                <div className="text-center py-10 bg-gray-50 rounded-lg border border-gray-200">
                  <FaFileUpload
                    className="mx-auto text-gray-400 mb-2"
                    size={24}
                  />
                  <p className="text-gray-500">Нет фотографий</p>
                </div>
              )}
            </TabsContent>

            <TabsContent value="solution">
              {isInReviewOrDone && hasReportPhotos && (
                <>
                  <h3 className="text-lg font-semibold mb-3 flex items-center">
                    <FaCheck className="text-green-500 mr-2" size={16} />
                    Результат решения
                  </h3>
                  <div className="grid grid-cols-1 gap-4">
                    {problem.report?.photos.map((photo, index) => (
                      <div
                        key={index}
                        className="relative aspect-video rounded-lg overflow-hidden border border-gray-200 shadow-sm"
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
                </>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </div>
    );
  };

  const renderSkeletonCard = (index: number) => (
    <Card
      key={index}
      className="border border-gray-200 rounded-lg bg-white shadow-sm"
    >
      <CardHeader className="p-4">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
          <div className="w-full sm:w-3/4">
            <Skeleton className="h-6 w-full sm:w-48 mb-2" />
            <div className="flex flex-wrap gap-2">
              <Skeleton className="h-5 w-20 rounded-full" />
              <Skeleton className="h-5 w-24 rounded-full" />
              <Skeleton className="h-5 w-32 rounded-full" />
            </div>
          </div>
          <div className="flex gap-2 mt-2 sm:mt-0">
            <Skeleton className="h-9 w-24 sm:w-9 rounded-md" />
            <Skeleton className="h-9 w-24 sm:w-9 rounded-md" />
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-4">
        <Skeleton className="h-4 w-full mb-1" />
        <Skeleton className="h-4 w-5/6 mb-1" />
        <Skeleton className="h-4 w-4/6 mb-4" />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
          <div>
            <Skeleton className="h-3 w-20 mb-1" />
            <Skeleton className="h-5 w-32" />
          </div>
          <div>
            <Skeleton className="h-3 w-20 mb-1" />
            <Skeleton className="h-5 w-32" />
          </div>
          <div className="hidden sm:block">
            <Skeleton className="h-3 w-20 mb-1" />
            <Skeleton className="h-5 w-32" />
          </div>
          <div className="hidden lg:block">
            <Skeleton className="h-3 w-20 mb-1" />
            <Skeleton className="h-5 w-32" />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row justify-between mt-4 gap-3">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1">
              <Skeleton className="h-4 w-4" />
              <Skeleton className="h-4 w-8" />
            </div>
            <div className="flex items-center gap-1">
              <Skeleton className="h-4 w-4" />
              <Skeleton className="h-4 w-8" />
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Skeleton className="h-9 w-32 sm:w-40" />
            <Skeleton className="h-9 w-32 sm:w-40" />
          </div>
        </div>
      </CardContent>
    </Card>
  );

  if (isLoadingData || isLoadingIssues) {
    return (
      <div className="bg-gray-50 py-6">
        <div className="container max-w-[1200px] px-[15px] mx-auto">
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div>
                <Skeleton className="h-8 w-full sm:w-64 mb-2" />
                <Skeleton className="h-5 w-full sm:w-96" />
              </div>
              <Skeleton className="h-10 w-full sm:w-40" />
            </div>

            <div className="flex flex-col sm:flex-row gap-4">
              <Skeleton className="h-10 w-full sm:w-3/4" />
              <Skeleton className="h-10 w-full sm:w-1/4" />
            </div>

            <div className="overflow-x-auto">
              <Skeleton className="h-12 w-full" />
            </div>

            <div className="space-y-4">
              {[...Array(3)].map((_, i) => renderSkeletonCard(i))}
              <div className="flex justify-center">
                <Skeleton className="h-10 w-64" />
              </div>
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
          <div className="relative flex-1 flex">
            <div className="relative flex-1">
              <FaSearch className="absolute left-3 top-3 h-4 w-4 text-blue-400" />
              <Input
                placeholder="Поиск проблем..."
                className="!pl-10 h-10 w-full rounded-md border border-gray-200 bg-white px-3 py-2 text-sm focus:border-blue-500"
                value={tempSearchQuery}
                onChange={(e) => setTempSearchQuery(e.target.value)}
                onKeyPress={handleSearchKeyPress}
                ref={searchInputRef}
              />
            </div>
            <Button
              onClick={handleSearch}
              className="ml-2 h-10 bg-blue-500 text-white hover:bg-blue-600"
            >
              Поиск
            </Button>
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

        <div className="flex flex-wrap gap-2 mt-2">
          {searchQuery && (
            <Badge className="bg-blue-100 text-blue-800 hover:bg-blue-100 flex gap-1 items-center">
              Поиск: {searchQuery}
              <Button
                variant="ghost"
                className="h-4 w-4 p-0 text-blue-800 hover:bg-transparent"
                onClick={() => {
                  setSearchQuery("");
                  setTempSearchQuery("");
                }}
              >
                ×
              </Button>
            </Badge>
          )}
          {dateFilter && (
            <Badge className="bg-orange-100 text-orange-800 hover:bg-orange-100 flex gap-1 items-center">
              Дата: {format(dateFilter, "dd.MM.yyyy")}
              <Button
                variant="ghost"
                className="h-4 w-4 p-0 text-orange-800 hover:bg-transparent"
                onClick={() => {
                  setSelectedDate(undefined);
                  setDateFilter(undefined);
                }}
              >
                ×
              </Button>
            </Badge>
          )}
        </div>

        <div ref={tabsContainerRef} className="w-full overflow-y-auto">
          <Tabs
            defaultValue={defaultStatus}
            className="w-full space-y-6"
            onValueChange={setActiveStatus}
          >
            <TabsList className="flex rounded-md bg-gray-100 p-1 text-gray-500 overflow-x-auto max-w-full">
              {statuses.map((status) => (
                <TabsTrigger
                  key={status.value}
                  value={status.value}
                  className="flex items-center justify-center rounded-sm px-3 py-2 text-sm font-medium whitespace-nowrap data-[state=active]:bg-white data-[state=active]:text-blue-600 data-[state=active]:shadow-sm"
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
                    {paginatedIssues(statusItem.value).map(
                      (issue: IssueItem) => (
                        <Card
                          key={issue.id}
                          className="border border-gray-200 rounded-lg bg-white shadow-sm hover:shadow-md transition-shadow"
                        >
                          <CardHeader className="p-4 bg-gradient-to-r from-blue-50 to-white">
                            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                              <div className="w-full sm:w-3/4">
                                <CardTitle className="text-base sm:text-lg font-bold text-gray-900 line-clamp-2">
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
                                      className={getImportanceBadgeClass(
                                        issue.importance
                                      )}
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
                              <div className="flex sm:flex-col md:flex-row gap-2 mt-2 sm:mt-0">
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="h-8 sm:h-9 rounded-md hover:bg-blue-50 hover:text-blue-600"
                                  onClick={() =>
                                    handleViewIssueDetails(issue.id)
                                  }
                                  disabled={isLoadingIssue}
                                >
                                  {isLoadingIssue ? (
                                    <FaSpinner className="h-4 w-4 mr-1 animate-spin" />
                                  ) : (
                                    <FaEye className="h-4 w-4 mr-1" />
                                  )}
                                  <span className="hidden sm:inline">
                                    Просмотр
                                  </span>
                                </Button>
                                {!isAdmin &&
                                  !isModerator &&
                                  issue.status === "to do" && (
                                    <Link
                                      href={`/account/add-issue?id=${issue.id}`}
                                    >
                                      <Button
                                        size="sm"
                                        variant="ghost"
                                        className="h-8 sm:h-9 rounded-md hover:bg-blue-50 hover:text-blue-600"
                                        disabled={isSubmitting}
                                      >
                                        <FaEdit className="h-4 w-4 mr-1" />
                                        <span className="hidden sm:inline">
                                          Редактировать
                                        </span>
                                      </Button>
                                    </Link>
                                  )}
                                {!isAdmin && !isModerator && (
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    className="text-red-500 h-8 sm:h-9 rounded-md hover:bg-red-50"
                                    onClick={() => {
                                      setIssueToDelete(issue);
                                      setDeleteModalOpen(true);
                                    }}
                                    disabled={isSubmitting}
                                  >
                                    {isSubmitting &&
                                      issueToDelete?.id === issue.id ? (
                                      <FaSpinner className="h-4 w-4 mr-1 animate-spin" />
                                    ) : (
                                      <FaTrash className="h-4 w-4 mr-1" />
                                    )}
                                    <span className="hidden sm:inline">
                                      Удалить
                                    </span>
                                  </Button>
                                )}
                              </div>
                            </div>
                          </CardHeader>
                          <CardContent className="p-4">
                            <CardDescription className="mb-4 text-sm text-gray-500 line-clamp-2">
                              {issue.description.substring(0, 150)}
                              {issue.description.length > 150 && "..."}
                            </CardDescription>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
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
                                  <p className="text-gray-500">
                                    Ответственный:
                                  </p>
                                  <p className="font-medium">
                                    {issue.assignedTo}
                                  </p>
                                </div>
                              )}
                              {(isAdmin || isModerator) && (
                                <div>
                                  <p className="text-gray-500">Автор:</p>
                                  <p className="font-medium">
                                    {issue.userName}
                                  </p>
                                </div>
                              )}
                            </div>

                            {issue.adminComment && (
                              <div className="mt-4 p-3 bg-gray-50 rounded-md">
                                <p className="text-gray-500 font-medium">
                                  Комментарий администратора:
                                </p>
                                <p className="text-sm">{issue.adminComment}</p>
                              </div>
                            )}

                            <div className="flex flex-col sm:flex-row justify-between mt-4 gap-3">
                              <div className="flex items-center gap-4">
                                <div className="flex items-center gap-1 text-gray-500">
                                  <FaThumbsUp className="h-4 w-4" />
                                  <span>{issue.likes || 0}</span>
                                </div>
                                <div className="flex items-center gap-1 text-gray-500">
                                  <FaComments className="h-4 w-4" />
                                  <span>{issue.comments || 0}</span>
                                </div>
                              </div>

                              {isAdmin && (
                                <div className="flex flex-wrap gap-2">
                                  {issue.status === "to do" && (
                                    <>
                                      <Button
                                        size="sm"
                                        className="bg-green-600 hover:bg-green-700 text-white h-9 rounded-md px-3"
                                        onClick={() => handleAcceptIssue(issue)}
                                        disabled={isSubmitting}
                                      >
                                        {isSubmitting &&
                                          selectedIssue?.id === issue.id ? (
                                          <FaSpinner className="mr-2 h-4 w-4 animate-spin" />
                                        ) : null}
                                        Назначить исполнителя
                                      </Button>
                                      <Button
                                        size="sm"
                                        className="bg-red-500 text-white hover:bg-red-600 h-9 rounded-md px-3"
                                        onClick={() => handleRejectIssue(issue)}
                                        disabled={isSubmitting}
                                      >
                                        {isSubmitting &&
                                          issueToReject?.id === issue.id ? (
                                          <FaSpinner className="mr-2 h-4 w-4 animate-spin" />
                                        ) : null}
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
                                        disabled={isSubmitting}
                                      >
                                        {isSubmitting &&
                                          issueToComplete?.id === issue.id ? (
                                          <FaSpinner className="mr-2 h-4 w-4 animate-spin" />
                                        ) : null}
                                        Подтвердить выполнение
                                      </Button>
                                      <Button
                                        size="sm"
                                        className="bg-red-500 text-white hover:bg-red-600 h-9 rounded-md px-3"
                                        onClick={() => handleRejectIssue(issue)}
                                        disabled={isSubmitting}
                                      >
                                        {isSubmitting &&
                                          issueToReject?.id === issue.id ? (
                                          <FaSpinner className="mr-2 h-4 w-4 animate-spin" />
                                        ) : null}
                                        Вернуть на доработку
                                      </Button>
                                    </>
                                  )}
                                </div>
                              )}

                              {isModerator && (
                                <div className="flex gap-2">
                                  {issue.status === "progress" && (
                                    <Button
                                      size="sm"
                                      className="bg-blue-600 hover:bg-blue-700 text-white h-9 rounded-md px-3"
                                      onClick={() => handleCompleteIssue(issue)}
                                      disabled={isSubmitting}
                                    >
                                      {isSubmitting &&
                                        selectedIssue?.id === issue.id ? (
                                        <FaSpinner className="mr-2 h-4 w-4 animate-spin" />
                                      ) : null}
                                      Отметить как выполненное
                                    </Button>
                                  )}
                                </div>
                              )}
                            </div>
                          </CardContent>
                        </Card>
                      )
                    )}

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
      </div>

      <Dialog open={isAcceptModalOpen} onOpenChange={setIsAcceptModalOpen}>
        <DialogContent className="sm:max-w-md md:max-w-lg p-0 rounded-lg overflow-hidden shadow-lg max-h-[90vh] overflow-y-auto w-[95vw]">
          <DialogHeader className="p-6 bg-gradient-to-r from-blue-50 to-white">
            <DialogTitle className="text-xl font-bold text-gray-900">
              Назначение исполнителя
            </DialogTitle>
          </DialogHeader>

          <div className="p-6 space-y-6">
            <div className="flex flex-col md:flex-row md:items-center gap-4">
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
          </div>

          <DialogFooter className="p-6 bg-gray-50 border-t flex justify-end">
            <Button
              onClick={handleAcceptSubmit}
              className="bg-blue-500 text-white hover:bg-blue-600"
              disabled={!responsiblePerson || isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <FaSpinner className="mr-2 h-4 w-4 animate-spin" />
                  Подтверждение...
                </>
              ) : (
                "Подтвердить"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isCompleteModalOpen} onOpenChange={setIsCompleteModalOpen}>
        <DialogContent className="sm:max-w-md lg:max-w-lg p-0 rounded-lg overflow-hidden shadow-lg max-h-[90vh] overflow-y-auto w-[95vw]">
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
                <div className="border border-dashed border-gray-300 bg-gray-50 rounded-md p-6 text-center">
                  <input
                    type="file"
                    id="result-photos"
                    className="hidden"
                    multiple
                    accept="image/*"
                    onChange={handleResultPhotoChange}
                  />
                  <label
                    htmlFor="result-photos"
                    className="cursor-pointer flex flex-col items-center"
                  >
                    <FaPaperclip className="h-8 w-8 text-gray-400 mb-2" />
                    <span className="text-sm text-gray-500">
                      Нажмите для загрузки фото
                    </span>
                    <span className="text-xs text-gray-400 mt-1">
                      JPG, PNG или GIF
                    </span>
                  </label>
                </div>

                {resultPreviewUrls.length > 0 && (
                  <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {resultPreviewUrls.map((url, index) => (
                      <div
                        key={index}
                        className="relative aspect-square rounded-md overflow-hidden"
                      >
                        <Image
                          src={url}
                          alt={`Предпросмотр ${index + 1}`}
                          fill
                          className="object-cover"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <Label className="block text-sm font-medium mb-2 text-gray-700">
                  Описание выполненной работы
                </Label>
                <Textarea
                  placeholder="Опишите, что было сделано для решения проблемы..."
                  value={completeComment}
                  onChange={(e) => setCompleteComment(e.target.value)}
                  className="w-full rounded-md border border-gray-200"
                  rows={4}
                />
              </div>
            </div>
          </div>

          <DialogFooter className="p-6 bg-gray-50 border-t flex flex-col sm:flex-row justify-between gap-2">
            <Button
              variant="outline"
              onClick={() => setIsCompleteModalOpen(false)}
              className="border border-gray-200 bg-white hover:bg-gray-100"
              disabled={isSubmitting}
            >
              Отмена
            </Button>
            <Button
              onClick={handleCompleteSubmit}
              className="bg-blue-500 text-white hover:bg-blue-600"
              disabled={
                resultPhotos.length === 0 || completeComment === "" || isSubmitting
              }
            >
              {isSubmitting ? (
                <>
                  <FaSpinner className="mr-2 h-4 w-4 animate-spin" />
                  Отправка...
                </>
              ) : (
                "Отправить на проверку"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={completeAdminModalOpen}
        onOpenChange={setCompleteAdminModalOpen}
      >
        <DialogContent className="sm:max-w-md lg:max-w-lg p-0 rounded-lg overflow-hidden shadow-lg max-h-[90vh] overflow-y-auto w-[95vw]">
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

          <DialogFooter className="p-6 bg-gray-50 border-t flex flex-col sm:flex-row justify-between gap-2">
            <Button
              variant="outline"
              onClick={() => setCompleteAdminModalOpen(false)}
              className="border border-gray-200 bg-white hover:bg-gray-100"
              disabled={isSubmitting}
            >
              Отмена
            </Button>
            <Button
              onClick={handleAdminCompleteSubmit}
              className="bg-green-600 hover:bg-green-700 text-white"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <FaSpinner className="mr-2 h-4 w-4 animate-spin" />
                  Подтверждение...
                </>
              ) : (
                "Подтвердить выполнение"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={viewModalOpen} onOpenChange={setViewModalOpen}>
        <DialogContent className="sm:max-w-4xl p-0 rounded-lg overflow-hidden shadow-lg max-h-[90vh] overflow-y-auto w-[95vw]">
          <DialogHeader className="p-6 bg-gradient-to-r from-blue-50 to-white">
            <DialogTitle className="text-xl font-bold text-gray-900 flex flex-wrap items-center gap-2">
              <span className="break-words">
                {currentIssue
                  ? "problem" in currentIssue
                    ? currentIssue.problem.title
                    : "data" in currentIssue
                      ? currentIssue.data.title
                      : currentIssue.title || "Детали проблемы"
                  : "Детали проблемы"}
              </span>
              {currentIssue && (
                <Badge
                  className={`${getStatusBadgeClass(
                    currentIssue.problem?.status === "pending"
                      ? "to do"
                      : currentIssue.problem?.status === "in_progress"
                        ? "progress"
                        : currentIssue.problem?.status === "in_review"
                          ? "review"
                          : currentIssue.problem?.status === "done"
                            ? "done"
                            : currentIssue.problem?.status === "declined"
                              ? "reject"
                              : currentIssue.data?.status === "pending"
                                ? "to do"
                                : currentIssue.data?.status === "in_progress"
                                  ? "progress"
                                  : currentIssue.data?.status === "in_review"
                                    ? "review"
                                    : currentIssue.data?.status === "done"
                                      ? "done"
                                      : currentIssue.data?.status === "declined"
                                        ? "reject"
                                        : currentIssue.status === "pending"
                                          ? "to do"
                                          : currentIssue.status === "in_progress"
                                            ? "progress"
                                            : currentIssue.status === "in_review"
                                              ? "review"
                                              : currentIssue.status === "done"
                                                ? "done"
                                                : currentIssue.status === "declined"
                                                  ? "reject"
                                                  : "to do"
                  )} ml-3 py-1 inline-flex`}
                >
                  {currentIssue.problem?.status === "pending"
                    ? "К выполнению"
                    : currentIssue.problem?.status === "in_progress"
                      ? "В работе"
                      : currentIssue.problem?.status === "in_review"
                        ? "На проверке"
                        : currentIssue.problem?.status === "done"
                          ? "Выполнено"
                          : currentIssue.problem?.status === "declined"
                            ? "Отклонено"
                            : currentIssue.data?.status === "pending"
                              ? "К выполнению"
                              : currentIssue.data?.status === "in_progress"
                                ? "В работе"
                                : currentIssue.data?.status === "in_review"
                                  ? "На проверке"
                                  : currentIssue.data?.status === "done"
                                    ? "Выполнено"
                                    : currentIssue.data?.status === "declined"
                                      ? "Отклонено"
                                      : currentIssue.status === "pending"
                                        ? "К выполнению"
                                        : currentIssue.status === "in_progress"
                                          ? "В работе"
                                          : currentIssue.status === "in_review"
                                            ? "На проверке"
                                            : currentIssue.status === "done"
                                              ? "Выполнено"
                                              : currentIssue.status === "declined"
                                                ? "Отклонено"
                                                : "К выполнению"}
                </Badge>
              )}
            </DialogTitle>
          </DialogHeader>

          <div className="p-6 overflow-y-auto">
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
        <AlertDialogContent className="max-w-[95vw] w-full sm:max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle>Вы уверены, что хотите удалить?</AlertDialogTitle>
            <AlertDialogDescription>
              Это действие нельзя отменить. Проблема &quot;
              {issueToDelete?.title}&quot; будет навсегда удалена из системы.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col sm:flex-row gap-2">
            <AlertDialogCancel disabled={isSubmitting}>Отмена</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-500 text-white hover:bg-red-600"
              onClick={handleDeleteIssue}
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <FaSpinner className="mr-2 h-4 w-4 animate-spin" />
                  Удаление...
                </>
              ) : (
                "Удалить"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={rejectModalOpen} onOpenChange={setRejectModalOpen}>
        <AlertDialogContent className="max-w-[95vw] w-full sm:max-w-md">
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
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
            />
          </div>
          <AlertDialogFooter className="flex-col sm:flex-row gap-2">
            <AlertDialogCancel disabled={isSubmitting}>Отмена</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-500 text-white hover:bg-red-600"
              onClick={handleRejectSubmit}
              disabled={isSubmitting || !rejectReason.trim()}
            >
              {isSubmitting ? (
                <>
                  <FaSpinner className="mr-2 h-4 w-4 animate-spin" />
                  Отклонение...
                </>
              ) : (
                "Отклонить"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}