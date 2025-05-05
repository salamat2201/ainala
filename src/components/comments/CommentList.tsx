"use client";

import { useEffect, useState } from "react";
import { useAppDispatch, useAppSelector } from "@/lib/store";
import {
  fetchComments,
  removeComment,
  Comment,
  likeComment,
} from "@/features/comments/commentsSlice";
import { formatDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { FaEdit, FaTrash, FaThumbsUp } from "react-icons/fa";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
  const [likedComments, setLikedComments] = useState<Record<string, boolean>>(
    {}
  );
  const [likeCounts, setLikeCounts] = useState<Record<string, number>>({});

  useEffect(() => {
    dispatch(fetchComments(problemId));
  }, [dispatch, problemId]);

  useEffect(() => {
    // Initialize liked state and counts from fetched comments
    if (comments && comments.length > 0) {
      const initialLikedState: Record<string, boolean> = {};
      const initialLikeCounts: Record<string, number> = {};

      comments.forEach((comment) => {
        if (comment.likes) {
          initialLikedState[String(comment.id)] = comment.likes.liked_by_user;
          initialLikeCounts[String(comment.id)] = comment.likes.count;
        }
      });

      setLikedComments(initialLikedState);
      setLikeCounts(initialLikeCounts);
    }
  }, [comments]);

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

  const handleLikeComment = async (commentId: string) => {
    if (!user) return;

    // Optimistic update
    setLikedComments((prev) => ({
      ...prev,
      [commentId]: !prev[commentId],
    }));

    setLikeCounts((prev) => ({
      ...prev,
      [commentId]: prev[commentId] + (likedComments[commentId] ? -1 : 1),
    }));

    try {
      await dispatch(likeComment(commentId)).unwrap();
    } catch (error) {
      // Revert on error
      setLikedComments((prev) => ({
        ...prev,
        [commentId]: !prev[commentId],
      }));

      setLikeCounts((prev) => ({
        ...prev,
        [commentId]: prev[commentId] + (likedComments[commentId] ? 1 : -1),
      }));
    }
  };

  if (isLoading) {
    return (
      <div className="flex justify-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (!comments.length) {
    return (
      <div className="text-center py-8 bg-gray-50 rounded-lg">
        <p className="text-gray-500">
          Пока нет комментариев. Будьте первым, кто оставит комментарий!
        </p>
      </div>
    );
  }

  // Sort comments to show newest first
  const sortedComments = [...comments].sort((a, b) => {
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });

  const isOwnerOf = (comment: Comment) => {
    if (!user) return false;

    const commentUserId = String(comment.user_id);
    const currentUserId = user.id;

    return commentUserId === currentUserId;
  };

  return (
    <div className="space-y-6">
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

              <div className="flex justify-between items-center mt-2">
                <Button
                  variant="ghost"
                  size="sm"
                  className={`text-sm flex items-center gap-1 ${
                    likedComments[String(comment.id)]
                      ? "text-blue-600"
                      : "text-gray-500 hover:text-blue-600"
                  }`}
                  onClick={() => handleLikeComment(String(comment.id))}
                  disabled={!user}
                >
                  <FaThumbsUp
                    className={`h-3 w-3 ${
                      likedComments[String(comment.id)] ? "text-blue-600" : ""
                    }`}
                  />
                  <span>
                    {likeCounts[String(comment.id)] ||
                      comment.likes?.count ||
                      0}{" "}
                    {(likeCounts[String(comment.id)] ||
                      comment.likes?.count ||
                      0) === 1
                      ? "Лайк"
                      : "Лайков"}
                  </span>
                </Button>

                {isOwnerOf(comment) && (
                  <div className="flex gap-2">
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
              </div>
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
