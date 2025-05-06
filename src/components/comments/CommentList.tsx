"use client";

import { useEffect } from "react";
import { useAppDispatch, useAppSelector } from "@/lib/store";
import {
  fetchComments,
  removeComment,
} from "@/features/comments/commentsSlice";
import { formatDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { FaEdit, FaTrash } from "react-icons/fa";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import CommentForm from "./CommentForm";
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
import { useState } from "react";
import { Comment } from "@/features/comments/commentsSlice";

interface CommentListProps {
  problemId: string;
}

export default function CommentList({ problemId }: CommentListProps) {
  const dispatch = useAppDispatch();
  const { user } = useAppSelector((state) => state.auth);
  const {
    items: comments,
    isLoading,
    isSubmitting,
  } = useAppSelector((state) => state.comments);
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [commentToDelete, setCommentToDelete] = useState<string | null>(null);

  useEffect(() => {
    dispatch(fetchComments(problemId));
  }, [dispatch, problemId]);

  const handleEdit = (comment: Comment) => {
    if (comment && comment.id) {
      setEditingCommentId(String(comment.id));
    }
  };

  const handleCancelEdit = () => {
    setEditingCommentId(null);
  };

  const handleDelete = (commentId: string) => {
    setCommentToDelete(commentId);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = async () => {
    if (commentToDelete) {
      await dispatch(removeComment(commentToDelete));
      setDeleteDialogOpen(false);
      setCommentToDelete(null);
    }
  };

  if (isLoading) {
    return (
      <div className="h-[400px] overflow-y-auto pr-2">
        <div className="space-y-6">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="bg-gray-50 rounded-lg p-4 border border-gray-200"
            >
              <div className="flex items-start gap-3 mb-3">
                <Skeleton className="h-10 w-10 rounded-full flex-shrink-0" />

                <div className="flex-1">
                  <div className="flex justify-between mb-2">
                    <Skeleton className="h-5 w-32" />
                    <Skeleton className="h-4 w-20" />
                  </div>
                  <Skeleton className="h-4 w-full mb-2" />
                  <Skeleton className="h-4 w-4/5 mb-2" />
                  <Skeleton className="h-4 w-2/3" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (!comments.length) {
    return (
      <div className="h-[400px] overflow-y-auto flex items-center justify-center">
        <div className="text-center py-8 bg-gray-50 rounded-lg w-full">
          <p className="text-gray-500">
            Пока нет комментариев. Будьте первым, кто оставит комментарий!
          </p>
        </div>
      </div>
    );
  }

  const sortedComments = [...comments].sort((a, b) => {
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });

  const isOwnerOf = (comment: Comment) => {
    if (!user) return false;
    const commentUserId = String(comment.user_id);
    const currentUserId = String(user.user_id);
    console.log(currentUserId)
    return commentUserId === currentUserId;
  };

  return (
    <div className="h-[400px] overflow-y-auto pr-2 space-y-6">
      {sortedComments.map((comment) => (
        <div
          key={comment.id}
          className="bg-gray-50 rounded-lg p-4 border border-gray-200"
        >
          {editingCommentId === String(comment.id) ? (
            <CommentForm
              problemId={problemId}
              commentId={String(comment.id)}
              initialValue={comment.text}
              onCancel={handleCancelEdit}
              isEdit={true}
            />
          ) : (
            <>
              <div className="flex items-start gap-3 mb-3">
                <Avatar className="h-10 w-10 rounded-full overflow-hidden flex-shrink-0">
                  {comment.photo_url ||
                  (comment.user && comment.user.photo_url) ? (
                    <AvatarImage
                      src={
                        comment.photo_url ||
                        (comment.user && comment.user.photo_url)
                      }
                      alt={
                        comment.name ||
                        (comment.user && comment.user.name) ||
                        "User"
                      }
                    />
                  ) : (
                    <AvatarFallback className="bg-blue-500 text-white">
                      {comment.name || (comment.user && comment.user.name)
                        ? (comment.name || (comment.user && comment.user.name))
                            .charAt(0)
                            .toUpperCase()
                        : "U"}
                    </AvatarFallback>
                  )}
                </Avatar>

                <div className="flex-1">
                  <div className="flex justify-between">
                    <h4 className="font-medium text-gray-900">
                      {comment.name ||
                        (comment.user && comment.user.name) ||
                        "User"}
                      {(comment.surname ||
                        (comment.user && comment.user.surname)) &&
                        ` ${
                          comment.surname ||
                          (comment.user && comment.user.surname)
                        }`}
                    </h4>
                    <span className="text-xs text-gray-500">
                      {formatDate(comment.created_at)}
                    </span>
                  </div>
                  <p className="mt-1 text-gray-700 whitespace-pre-line">
                    {comment.text}
                  </p>
                </div>
              </div>

              {isOwnerOf(comment) && (
                <div className="flex justify-end gap-2 mt-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-blue-600 hover:text-blue-800 h-8 w-8 p-0"
                    onClick={() => handleEdit(comment)}
                  >
                    <FaEdit />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-red-600 hover:text-red-800 h-8 w-8 p-0"
                    onClick={() => handleDelete(String(comment.id))}
                    disabled={isSubmitting}
                  >
                    <FaTrash />
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      ))}

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Вы уверены?</AlertDialogTitle>
            <AlertDialogDescription>
              Это действие нельзя отменить. Комментарий будет навсегда удален.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Отмена</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-500 text-white hover:bg-red-600"
              onClick={confirmDelete}
            >
              Удалить
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
