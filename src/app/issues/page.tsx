// src/app/issues/page.tsx
"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  FaSearch,
  FaThumbsUp,
  FaComment,
  FaEye,
  FaFilter,
  FaCalendarAlt,
  FaMapMarkerAlt,
} from "react-icons/fa";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useAppSelector, useAppDispatch } from "@/lib/store";
import {
  formatDate
} from "@/lib/utils";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { format } from "date-fns";
import { useToast } from "@/components/ui/use-toast";
import {
  fetchProblemResources,
  likeIssue,
  updateIssueLikeStatus,
} from "@/features/issues/issuesSlice";
import { fetchIssuesList } from "@/features/issues/issuesService";
import {
  Issue,
  IssueFilters,
  IssueStatus,
  City,
  Category,
  District
} from "@/features/issues/types";

export default function IssuesPage() {
  const dispatch = useAppDispatch();
  const { isAuthenticated } = useAppSelector((state) => state.auth);
  const { resources } = useAppSelector((state) => state.issues);
  const { toast } = useToast();

  const [searchQuery, setSearchQuery] = useState("");
  const [tempSearchQuery, setTempSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedCity, setSelectedCity] = useState("all");
  const [selectedDistrict, setSelectedDistrict] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [dateFrom, setDateFrom] = useState<Date | undefined>(undefined);
  const [dateTo, setDateTo] = useState<Date | undefined>(undefined);
  const [dateRange, setDateRange] = useState<"from" | "to">("from");
  const [calendarDate, setCalendarDate] = useState<Date>(new Date());
  const [currentTab, setCurrentTab] = useState<IssueStatus>("in_progress");
  const [issues, setIssues] = useState<Issue[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(false);

  const [likedIssues, setLikedIssues] = useState<Record<string, boolean>>({});
  const [likeCounts, setLikeCounts] = useState<Record<string, number>>({});
  const [likeLoadingStates, setLikeLoadingStates] = useState<Record<string, boolean>>({});

  useEffect(() => {
    dispatch(fetchProblemResources());
  }, [dispatch]);

  const getAvailableDistricts = () => {
    if (selectedCity === "all" || !resources) {
      return [];
    }

    const cityData = resources.cities.find(
      (city: City) => city.id.toString() === selectedCity
    );

    return cityData ? cityData.districts : [];
  };

  const getCityLabel = (cityId: string) => {
    if (!resources) return "Выберите город";

    const city = resources.cities.find((c: City) => c.id.toString() === cityId);
    return city ? city.name : "Выберите город";
  };

  const getDistrictLabel = (districtId: string) => {
    const districts = getAvailableDistricts();
    const district = districts.find((d: District) => d.id.toString() === districtId);
    return district ? district.name : "Выберите район";
  };

  const fetchIssues = useCallback(async () => {
    try {
      setIsLoading(true);
      const filters: IssueFilters = {
        status: currentTab,
        category_id: selectedCategory !== "all" ? selectedCategory : undefined,
        city_id: selectedCity !== "all" ? selectedCity : undefined,
        district_id: selectedDistrict !== "all" ? selectedDistrict : undefined,
        search: searchQuery || undefined,
        from_date: dateFrom ? format(dateFrom, "yyyy-MM-dd") : undefined,
        to_date: dateTo ? format(dateTo, "yyyy-MM-dd") : undefined,
        page: currentPage,
      };

      const response = await fetchIssuesList(filters);
      setIssues(response.data);
      setTotalPages(response.meta.last_page);

      const initialLikeCounts: Record<string, number> = {};
      const initialLikedStatus: Record<string, boolean> = {};

      response.data.forEach((issue: Issue) => {
        initialLikeCounts[issue.problem_id] = issue.likes.count;
        initialLikedStatus[issue.problem_id] = issue.likes.liked_by_user;
      });

      setLikeCounts(initialLikeCounts);
      setLikedIssues(initialLikedStatus);
    } catch {
      toast({
        title: "Ошибка",
        description:
          "Не удалось загрузить проблемы. Пожалуйста, попробуйте позже.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  }, [
    currentTab,
    selectedCategory,
    selectedCity,
    selectedDistrict,
    searchQuery,
    dateFrom,
    dateTo,
    currentPage,
    toast
  ]);

  useEffect(() => {
    fetchIssues();
  }, [
    currentTab,
    selectedCategory,
    selectedCity,
    selectedDistrict,
    searchQuery,
    dateFrom,
    dateTo,
    currentPage,
    fetchIssues
  ]);

  const handleSearch = () => {
    setSearchQuery(tempSearchQuery);
    setCurrentPage(1);
  };

  const handleSearchKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      handleSearch();
    }
  };

  const handleLike = async (issueId: string) => {
    if (!isAuthenticated) {
      toast({
        title: "Необходима авторизация",
        description: "Пожалуйста, войдите в систему, чтобы поддержать проблему",
        variant: "destructive",
      });
      return;
    }

    if (likeLoadingStates[issueId]) return;

    try {
      setLikeLoadingStates(prev => ({ ...prev, [issueId]: true }));

      const newLikedState = !likedIssues[issueId];
      const newCount = likeCounts[issueId] + (newLikedState ? 1 : -1);

      setLikedIssues(prev => ({ ...prev, [issueId]: newLikedState }));
      setLikeCounts(prev => ({ ...prev, [issueId]: newCount }));

      dispatch(updateIssueLikeStatus({
        issueId,
        liked: newLikedState,
        count: newCount
      }));

      await dispatch(likeIssue(issueId)).unwrap();
    } catch {
      const prevLikedState = !likedIssues[issueId];
      const prevCount = likeCounts[issueId] + (prevLikedState ? 1 : -1);

      setLikedIssues(prev => ({ ...prev, [issueId]: prevLikedState }));
      setLikeCounts(prev => ({ ...prev, [issueId]: prevCount }));

      dispatch(updateIssueLikeStatus({
        issueId,
        liked: prevLikedState,
        count: prevCount
      }));

      toast({
        title: "Ошибка",
        description:
          "Не удалось обновить статус лайка. Пожалуйста, попробуйте позже.",
        variant: "destructive",
      });
    } finally {
      setLikeLoadingStates(prev => ({ ...prev, [issueId]: false }));
    }
  };

  const handleCityChange = (city: string) => {
    setSelectedCity(city);
    setSelectedDistrict("all");
    setCurrentPage(1);
  };

  const handleDateSelect = (date: Date) => {
    if (dateRange === "from") {
      setDateFrom(date);
      setDateRange("to");

      if (dateTo && date > dateTo) {
        setDateTo(undefined);
      }
    } else {
      if (dateFrom && date < dateFrom) {
        setDateTo(dateFrom);
      } else {
        setDateTo(date);
      }
      setDateRange("from");
    }
    setCurrentPage(1);
  };

  const clearDateFilter = () => {
    setDateFrom(undefined);
    setDateTo(undefined);
    setDateRange("from");
    setCurrentPage(1);
  };

  const handleTabChange = (value: string) => {
    setCurrentTab(value as IssueStatus);
    setCurrentPage(1);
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

      const isInRange =
        dateFrom &&
        dateTo &&
        dayDate >= new Date(dateFrom.setHours(0, 0, 0, 0)) &&
        dayDate <= new Date(dateTo.setHours(23, 59, 59, 999));

      const isSelectedFrom =
        dateFrom &&
        day === dateFrom.getDate() &&
        month === dateFrom.getMonth() &&
        year === dateFrom.getFullYear();

      const isSelectedTo =
        dateTo &&
        day === dateTo.getDate() &&
        month === dateTo.getMonth() &&
        year === dateTo.getFullYear();

      const isToday =
        today.getDate() === day &&
        today.getMonth() === month &&
        today.getFullYear() === year;

      days.push(
        <button
          key={day}
          onClick={() => handleDateSelect(new Date(year, month, day))}
          className={`h-8 w-8 mx-auto rounded-full flex items-center justify-center text-sm ${isSelectedFrom
              ? "bg-blue-500 text-white font-medium"
              : isSelectedTo
                ? "bg-blue-700 text-white font-medium"
                : isInRange
                  ? "bg-blue-100 text-blue-700"
                  : isToday
                    ? "bg-gray-100 text-blue-600 font-medium"
                    : "text-gray-700 hover:bg-gray-100"
            }`}
        >
          {day}
        </button>
      );
    }

    return days;
  };

  const categories = resources?.categories
    ? [
      { value: "all", label: "Все категории" },
      ...resources.categories.map((category: Category) => ({
        value: category.id,
        label: category.name,
      })),
    ]
    : [
      { value: "all", label: "Все категории" },
      { value: "roads", label: "Дороги" },
      { value: "lighting", label: "Освещение" },
      { value: "safety", label: "Безопасность" },
      { value: "cleanliness", label: "Чистота" },
      { value: "parks", label: "Парки" },
      { value: "public_transport", label: "Общественный транспорт" },
      { value: "other", label: "Другое" },
    ];

  const renderSkeletonCards = () => {
    return Array(3)
      .fill(0)
      .map((_, index) => (
        <Card
          key={`skeleton-${index}`}
          className="border border-gray-200 rounded-lg bg-white shadow-sm"
        >
          <div className="flex flex-col md:flex-row">
            <div className="w-full md:w-1/3 relative min-h-[160px]">
              <Skeleton className="h-full w-full absolute" />
            </div>

            <div className="w-full md:w-2/3">
              <CardHeader className="p-3 sm:p-4">
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                  <div className="w-full sm:w-3/4">
                    <Skeleton className="h-6 w-3/4 mb-2" />
                    <div className="flex flex-wrap gap-1.5 sm:gap-2 mt-1.5">
                      <Skeleton className="h-5 w-20 rounded-full" />
                      <Skeleton className="h-5 w-24 rounded-full" />
                      <Skeleton className="h-5 w-16 rounded-full" />
                    </div>
                  </div>
                  <Skeleton className="h-9 w-full sm:w-24" />
                </div>
              </CardHeader>
              <CardContent className="px-3 sm:px-4 py-0">
                <Skeleton className="h-4 w-full mb-1" />
                <Skeleton className="h-4 w-5/6 mb-1" />
                <Skeleton className="h-4 w-4/6 mb-4" />
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-4">
                  <div>
                    <Skeleton className="h-3 w-16 mb-1" />
                    <Skeleton className="h-4 w-24" />
                  </div>
                  <div>
                    <Skeleton className="h-3 w-16 mb-1" />
                    <Skeleton className="h-4 w-24" />
                  </div>
                  <div>
                    <Skeleton className="h-3 w-16 mb-1" />
                    <Skeleton className="h-4 w-24" />
                  </div>
                </div>
              </CardContent>
              <CardFooter className="px-3 sm:px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-t border-gray-100 mt-3">
                <div className="flex items-center gap-4 sm:gap-6">
                  <div className="flex items-center gap-1.5">
                    <Skeleton className="h-4 w-4" />
                    <Skeleton className="h-4 w-6" />
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Skeleton className="h-4 w-4" />
                    <Skeleton className="h-4 w-6" />
                  </div>
                </div>
                <Skeleton className="h-8 w-full sm:w-24" />
              </CardFooter>
            </div>
          </div>
        </Card>
      ));
  };

  const renderSkeletonPagination = () => {
    return (
      <div className="flex flex-wrap justify-center gap-1.5 sm:gap-2 mt-4 sm:mt-6">
        <Skeleton className="h-9 w-16" />
        <div className="flex items-center gap-1">
          {Array(3)
            .fill(0)
            .map((_, i) => (
              <Skeleton key={`page-${i}`} className="h-8 w-8 rounded-md" />
            ))}
        </div>
        <Skeleton className="h-9 w-16" />
      </div>
    );
  };

  return (
    <div className="w-full py-6 sm:py-8">
      <div className="max-w-[1200px] px-[15px] mx-auto space-y-4 sm:space-y-6">
        <div>
          <h1 className="text-xl sm:text-2xl md:text-3xl font-bold tracking-tight text-gray-900">
            Городские проблемы
          </h1>
          <p className="text-sm sm:text-base text-gray-500">
            Список проблем, о которых сообщили жители города
          </p>
        </div>

        <div className="flex flex-col sm:flex-row flex-wrap items-start sm:items-center gap-3">
          <div className="relative flex-1 w-full flex">
            <div className="relative flex-1">
              <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
              <Input
                placeholder="Поиск проблем..."
                className="pl-9 h-9 w-full rounded-md border border-gray-200 bg-white px-3 py-2 text-xs sm:text-sm !pl-[35px]"
                value={tempSearchQuery}
                onChange={(e) => setTempSearchQuery(e.target.value)}
                onKeyPress={handleSearchKeyPress}
              />
            </div>
            <Button
              onClick={handleSearch}
              className="ml-2 h-9 bg-blue-500 text-white hover:bg-blue-600"
            >
              Поиск
            </Button>
          </div>
          <div>
            <Select
              value={selectedCategory}
              onValueChange={(value) => {
                setSelectedCategory(value);
                setCurrentPage(1);
              }}
            >
              <SelectTrigger className="h-9 w-full items-center justify-between rounded-md border border-gray-200 bg-white px-3 py-2 text-xs sm:text-sm">
                <div className="flex items-center">
                  <FaFilter className="mr-2 h-3 w-3 text-blue-500" />
                  <SelectValue placeholder="Все категории" />
                </div>
              </SelectTrigger>
              <SelectContent className="z-50 min-w-[8rem] overflow-hidden rounded-md border border-gray-200 bg-white p-1 text-gray-900 shadow-md">
                {categories.map((category) => (
                  <SelectItem
                    key={category.value}
                    value={category.value}
                    className="relative flex w-full cursor-default select-none items-center rounded-sm py-1.5 pl-8 pr-2 text-xs sm:text-sm outline-none focus:bg-gray-100 focus:text-gray-900"
                  >
                    {category.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Select value={selectedCity} onValueChange={handleCityChange}>
              <SelectTrigger className="h-9 w-full items-center justify-between rounded-md border border-gray-200 bg-white px-3 py-2 text-xs sm:text-sm">
                <div className="flex items-center">
                  <FaMapMarkerAlt className="mr-2 h-3 w-3 text-blue-500" />
                  <SelectValue placeholder="Выберите город" />
                </div>
              </SelectTrigger>
              <SelectContent className="z-50 min-w-[8rem] overflow-hidden rounded-md border border-gray-200 bg-white p-1 text-gray-900 shadow-md">
                <SelectItem
                  value="all"
                  className="relative flex w-full cursor-default select-none items-center rounded-sm py-1.5 pl-8 pr-2 text-xs sm:text-sm outline-none focus:bg-gray-100 focus:text-gray-900"
                >
                  Все города
                </SelectItem>
                {resources?.cities &&
                  resources.cities.map((city: City) => (
                    <SelectItem
                      key={city.id}
                      value={city.id.toString()}
                      className="relative flex w-full cursor-default select-none items-center rounded-sm py-1.5 pl-8 pr-2 text-xs sm:text-sm outline-none focus:bg-gray-100 focus:text-gray-900"
                    >
                      {city.name}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </div>
          {selectedCity !== "all" && (
            <div>
              <Select
                value={selectedDistrict}
                onValueChange={(value) => {
                  setSelectedDistrict(value);
                  setCurrentPage(1);
                }}
              >
                <SelectTrigger className="h-9 w-full items-center justify-between rounded-md border border-gray-200 bg-white px-3 py-2 text-xs sm:text-sm">
                  <div className="flex items-center">
                    <FaMapMarkerAlt className="mr-2 h-3 w-3 text-blue-500" />
                    <SelectValue placeholder="Выберите район" />
                  </div>
                </SelectTrigger>
                <SelectContent className="z-50 min-w-[8rem] overflow-hidden rounded-md border border-gray-200 bg-white p-1 text-gray-900 shadow-md">
                  <SelectItem
                    value="all"
                    className="relative flex w-full cursor-default select-none items-center rounded-sm py-1.5 pl-8 pr-2 text-xs sm:text-sm outline-none focus:bg-gray-100 focus:text-gray-900"
                  >
                    Все районы
                  </SelectItem>
                  {getAvailableDistricts().map((district: District) => (
                    <SelectItem
                      key={district.id}
                      value={district.id.toString()}
                      className="relative flex w-full cursor-default select-none items-center rounded-sm py-1.5 pl-8 pr-2 text-xs sm:text-sm outline-none focus:bg-gray-100 focus:text-gray-900"
                    >
                      {district.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className="h-9 px-3 border border-gray-200 bg-white flex items-center gap-2"
              >
                <FaCalendarAlt className="h-3.5 w-3.5 text-blue-500" />
                {dateFrom && dateTo
                  ? `${format(dateFrom, "dd.MM.yyyy")} - ${format(
                    dateTo,
                    "dd.MM.yyyy"
                  )}`
                  : dateFrom
                    ? `От ${format(dateFrom, "dd.MM.yyyy")}`
                    : dateTo
                      ? `До ${format(dateTo, "dd.MM.yyyy")}`
                      : "Выберите период"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="end">
              <div className="p-2 flex items-center justify-between">
                <span className="text-sm font-medium">
                  {dateRange === "from"
                    ? "Выберите начальную дату"
                    : "Выберите конечную дату"}
                </span>
                <Button
                  variant="ghost"
                  className="h-8 px-2 text-xs"
                  onClick={clearDateFilter}
                >
                  Сбросить
                </Button>
              </div>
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

              {(dateFrom || dateTo) && (
                <div className="px-4 pb-2">
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={clearDateFilter}
                  >
                    Сбросить фильтр
                  </Button>
                </div>
              )}
            </PopoverContent>
          </Popover>
        </div>

        <div className="flex flex-wrap gap-2 mt-2">
          {selectedCategory !== "all" && (
            <Badge className="bg-blue-100 text-blue-800 hover:bg-blue-100 flex gap-1 items-center">
              Категория:{" "}
              {categories.find((c) => c.value === selectedCategory)?.label ||
                ""}
              <Button
                variant="ghost"
                className="h-4 w-4 p-0 text-blue-800 hover:bg-transparent"
                onClick={() => setSelectedCategory("all")}
              >
                ×
              </Button>
            </Badge>
          )}
          {selectedCity !== "all" && (
            <Badge className="bg-purple-100 text-purple-800 hover:bg-purple-100 flex gap-1 items-center">
              Город: {getCityLabel(selectedCity)}
              <Button
                variant="ghost"
                className="h-4 w-4 p-0 text-purple-800 hover:bg-transparent"
                onClick={() => {
                  setSelectedCity("all");
                  setSelectedDistrict("all");
                }}
              >
                ×
              </Button>
            </Badge>
          )}
          {selectedDistrict !== "all" && (
            <Badge className="bg-purple-100 text-purple-800 hover:bg-purple-100 flex gap-1 items-center">
              Район: {getDistrictLabel(selectedDistrict)}
              <Button
                variant="ghost"
                className="h-4 w-4 p-0 text-purple-800 hover:bg-transparent"
                onClick={() => setSelectedDistrict("all")}
              >
                ×
              </Button>
            </Badge>
          )}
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
          {(dateFrom || dateTo) && (
            <Badge className="bg-orange-100 text-orange-800 hover:bg-orange-100 flex gap-1 items-center">
              Период: {dateFrom ? format(dateFrom, "dd.MM.yyyy") : ""}
              {dateFrom && dateTo ? " - " : ""}
              {dateTo ? format(dateTo, "dd.MM.yyyy") : ""}
              <Button
                variant="ghost"
                className="h-4 w-4 p-0 text-orange-800 hover:bg-transparent"
                onClick={clearDateFilter}
              >
                ×
              </Button>
            </Badge>
          )}
        </div>

        <Tabs
          defaultValue="in_progress"
          value={currentTab}
          onValueChange={handleTabChange}
          className="w-full space-y-4 sm:space-y-6"
        >
          <TabsList className="grid w-full grid-cols-3 h-9 sm:h-10 items-center justify-center rounded-md bg-blue-50 p-1 text-gray-600">
            <TabsTrigger
              value="in_progress"
              className="text-xs sm:text-sm inline-flex items-center justify-center whitespace-nowrap rounded-sm px-2 sm:px-3 py-1 sm:py-1.5 font-medium data-[state=active]:bg-white data-[state=active]:text-blue-600 data-[state=active]:shadow-sm"
            >
              В работе
            </TabsTrigger>
            <TabsTrigger
              value="in_review"
              className="text-xs sm:text-sm inline-flex items-center justify-center whitespace-nowrap rounded-sm px-2 sm:px-3 py-1 sm:py-1.5 font-medium data-[state=active]:bg-white data-[state=active]:text-blue-600 data-[state=active]:shadow-sm"
            >
              На проверке
            </TabsTrigger>
            <TabsTrigger
              value="done"
              className="text-xs sm:text-sm inline-flex items-center justify-center whitespace-nowrap rounded-sm px-2 sm:px-3 py-1 sm:py-1.5 font-medium data-[state=active]:bg-white data-[state=active]:text-blue-600 data-[state=active]:shadow-sm"
            >
              Выполнено
            </TabsTrigger>
          </TabsList>

          {["in_progress", "in_review", "done"].map((status) => (
            <TabsContent key={status} value={status} className="space-y-4">
              {isLoading ? (
                <>
                  {renderSkeletonCards()}
                  {renderSkeletonPagination()}
                </>
              ) : issues.length > 0 ? (
                <>
                  {issues.map((issue) => (
                    <Card
                      key={issue.problem_id}
                      className="border border-gray-200 rounded-lg bg-white shadow-sm hover:shadow transition-shadow"
                    >
                      <div className="flex flex-col md:flex-row">
                        <div className="w-full md:w-1/3 relative min-h-[160px]">
                          <Image
                            src={
                              issue.photos && issue.photos.length > 0
                                ? issue.photos[0]
                                : "https://www.infpol.ru/upload/resize_cache/iblock/a7e/800_8000_1/a7e270408c44b2d442b7fe7570cc97be.jpg"
                            }
                            alt={issue.title}
                            fill
                            unoptimized
                            className="object-cover"
                          />
                        </div>

                        <div className="w-full md:w-2/3">
                          <CardHeader className="p-3 sm:p-4">
                            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                              <div>
                                <CardTitle className="text-base sm:text-lg md:text-xl text-gray-900 line-clamp-2">
                                  {issue.title}
                                </CardTitle>
                                <div className="flex flex-wrap gap-1.5 sm:gap-2 mt-1.5">
                                  <Badge className="inline-flex items-center rounded-full border border-gray-200 px-2 py-0.5 text-xs font-semibold">
                                    {issue.category.name}
                                  </Badge>
                                  <Badge
                                    className={
                                      issue.status === "in_progress"
                                        ? "bg-yellow-100 text-yellow-800 hover:bg-yellow-100 inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold"
                                        : issue.status === "in_review"
                                          ? "bg-blue-100 text-blue-800 hover:bg-blue-100 inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold"
                                          : "bg-green-100 text-green-800 hover:bg-green-100 inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold"
                                    }
                                  >
                                    {issue.status === "in_progress"
                                      ? "В работе"
                                      : issue.status === "in_review"
                                        ? "На проверке"
                                        : "Выполнено"}
                                  </Badge>
                                  {issue.location?.city?.name && (
                                    <Badge className="bg-purple-100 text-purple-800 hover:bg-purple-100 inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold">
                                      <FaMapMarkerAlt className="mr-1 h-2 w-2" />
                                      {issue.location.city.name}
                                    </Badge>
                                  )}
                                </div>
                              </div>
                              <Link
                                href={`/issues/${issue.problem_id}`}
                                className="w-full sm:w-auto mt-2 sm:mt-0"
                              >
                                <Button className="w-full sm:w-auto h-8 sm:h-9 rounded-md px-2 sm:px-3 border border-blue-500 bg-blue-50 text-blue-700 hover:bg-blue-100 flex items-center justify-center gap-1.5">
                                  <FaEye className="h-3 w-3 sm:h-4 sm:w-4" />
                                  <span className="text-xs sm:text-sm">
                                    Подробнее
                                  </span>
                                </Button>
                              </Link>
                            </div>
                          </CardHeader>
                          <CardContent className="px-3 sm:px-4 py-0">
                            <CardDescription className="mb-3 sm:mb-4 text-xs sm:text-sm text-gray-500 line-clamp-2">
                              {issue.description.substring(0, 150)}
                              {issue.description.length > 150 && "..."}
                            </CardDescription>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-4 text-xs sm:text-sm">
                              <div>
                                <p className="text-gray-500">Создано:</p>
                                <p className="font-medium">
                                  {formatDate(issue.created_at)}
                                </p>
                              </div>
                              <div>
                                <p className="text-gray-500">Автор:</p>
                                <p className="font-medium">{issue.user.name}</p>
                              </div>
                              {issue.responsible && (
                                <div>
                                  <p className="text-gray-500">
                                    Ответственный:
                                  </p>
                                  <p className="font-medium">
                                    {issue.responsible}
                                  </p>
                                </div>
                              )}
                            </div>
                          </CardContent>
                          <CardFooter className="px-3 sm:px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-t border-gray-100 mt-3">
                            <div className="flex items-center gap-4 sm:gap-6">
                              <div className="flex items-center gap-1.5">
                                <FaThumbsUp className="h-3 w-3 sm:h-4 sm:w-4 text-blue-500" />
                                <span className="text-xs sm:text-sm text-gray-700 font-medium">
                                  {likeCounts[issue.problem_id] !== undefined
                                    ? likeCounts[issue.problem_id]
                                    : issue.likes.count}
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <FaComment className="h-3 w-3 sm:h-4 sm:w-4 text-blue-500" />
                                <span className="text-xs sm:text-sm text-gray-700 font-medium">
                                  {issue.comments_count}
                                </span>
                              </div>
                            </div>
                            {isAuthenticated && (
                              <Button
                                className={`w-full sm:w-auto h-8 rounded-md px-3 ${likedIssues[issue.problem_id] !== undefined
                                    ? likedIssues[issue.problem_id]
                                      ? "bg-blue-500 text-white hover:bg-blue-600"
                                      : "bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200"
                                    : issue.likes.liked_by_user
                                      ? "bg-blue-500 text-white hover:bg-blue-600"
                                      : "bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200"
                                  }`}
                                onClick={() => handleLike(issue.problem_id.toString())}
                                disabled={likeLoadingStates[issue.problem_id]}
                              >
                                <FaThumbsUp className="h-3 w-3 mr-1.5" />
                                <span className="text-xs">
                                  {likedIssues[issue.problem_id] !== undefined
                                    ? likedIssues[issue.problem_id]
                                      ? "Лайк"
                                      : "Нравится"
                                    : issue.likes.liked_by_user
                                      ? "Лайк"
                                      : "Нравится"}
                                </span>
                              </Button>
                            )}
                          </CardFooter>
                        </div>
                      </div>
                    </Card>
                  ))}

                  {totalPages > 1 && (
                    <div className="flex flex-wrap justify-center gap-1.5 sm:gap-2 mt-4 sm:mt-6">
                      <Button
                        className="h-8 sm:h-9 px-2 sm:px-3 text-xs sm:text-sm rounded-md border border-gray-200 bg-white text-gray-700 hover:bg-gray-100"
                        onClick={() =>
                          setCurrentPage((prev) => Math.max(1, prev - 1))
                        }
                        disabled={currentPage === 1 || isLoading}
                      >
                        Назад
                      </Button>
                      <div className="flex items-center gap-1">
                        {Array.from(
                          { length: totalPages },
                          (_, i) => i + 1
                        ).map((page) => (
                          <Button
                            key={page}
                            className={
                              currentPage === page
                                ? "h-8 w-8 p-0 rounded-md bg-blue-500 text-white hover:bg-blue-600"
                                : "h-8 w-8 p-0 rounded-md border border-gray-200 bg-white text-gray-700 hover:bg-gray-100"
                            }
                            onClick={() => setCurrentPage(page)}
                            disabled={isLoading}
                          >
                            <span className="text-xs">{page}</span>
                          </Button>
                        ))}
                      </div>
                      <Button
                        className="h-8 sm:h-9 px-2 sm:px-3 text-xs sm:text-sm rounded-md border border-gray-200 bg-white text-gray-700 hover:bg-gray-100"
                        onClick={() =>
                          setCurrentPage((prev) =>
                            Math.min(totalPages, prev + 1)
                          )
                        }
                        disabled={currentPage === totalPages || isLoading}
                      >
                        Далее
                      </Button>
                    </div>
                  )}
                </>
              ) : (
                <div className="flex flex-col items-center justify-center py-8 sm:py-12 text-center">
                  <div className="text-4xl sm:text-6xl mb-4">🔍</div>
                  <h3 className="text-lg sm:text-xl font-semibold mb-1 text-gray-900">
                    Проблемы не найдены
                  </h3>
                  <p className="text-sm sm:text-base text-gray-500 mb-4 sm:mb-6 px-4">
                    {searchQuery ||
                      selectedCategory !== "all" ||
                      selectedCity !== "all" ||
                      selectedDistrict !== "all" ||
                      dateFrom ||
                      dateTo
                      ? "Попробуйте изменить параметры поиска"
                      : `В разделе "${currentTab === "in_progress"
                        ? "В работе"
                        : currentTab === "in_review"
                          ? "На проверке"
                          : "Выполнено"
                      }" пока нет проблем`}
                  </p>
                  {isAuthenticated && (
                    <Link href="/account/add-issue">
                      <Button className="h-9 sm:h-10 px-3 sm:px-4 py-2 bg-blue-500 text-white hover:bg-blue-600 text-xs sm:text-sm">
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
  );
}