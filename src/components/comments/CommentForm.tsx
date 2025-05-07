// src/components/comments/CommentForm.tsx
"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useAppDispatch, useAppSelector } from "@/lib/store";
import {
  addComment,
  editComment,
  addOptimisticComment,
} from "@/features/comments/commentsSlice";
import { useAuth } from "@/hooks/useAuth";

interface CommentFormProps {
  problemId: string;
  commentId?: string;
  initialValue?: string;
  onCancel?: () => void;
  isEdit?: boolean;
  onSubmit?: () => void;
}

export default function CommentForm({
  problemId,
  commentId,
  initialValue = "",
  onCancel,
  isEdit = false,
  onSubmit,
}: CommentFormProps) {
  const [text, setText] = useState(initialValue);
  const [localSubmitting, setLocalSubmitting] = useState(false);
  const dispatch = useAppDispatch();
  const { isSubmitting } = useAppSelector((state) => state.comments);
  const { user } = useAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!text.trim() || !user) return;
    setLocalSubmitting(true);
    
    try {
      if (isEdit && commentId) {
        // For editing comments
        await dispatch(editComment({ id: commentId, text: text.trim() })).unwrap();
        if (onCancel) onCancel();
      } else {
        // For adding new comments
        // First dispatch optimistic update to show immediately in UI
        if (user.user_id) {
          dispatch(
            addOptimisticComment({
              problem_id: parseInt(problemId),
              text: text.trim(),
              user: {
                id: parseInt(user.user_id),
                name: user.name,
                surname: user.surname || "",
                photo_url: user.photo_url,
              },
            })
          );
        }
        
        // Then dispatch the actual API call
        const result = await dispatch(
          addComment({
            problem_id: parseInt(problemId),
            text: text.trim()
          })
        ).unwrap();
        
        // Call the onSubmit callback if the API call was successful
        if (result && result.status === true && onSubmit) {
          onSubmit();
        }
        
        // Clear form immediately after submission
        if (!isEdit) setText("");
      }
    } catch (error) {
      console.error("Failed to submit comment:", error);
    } finally {
      setLocalSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Textarea
        placeholder="Напишите комментарий..."
        value={text}
        onChange={(e) => setText(e.target.value)}
        className="w-full min-h-[100px] p-3 border border-gray-300 rounded-md"
        disabled={localSubmitting || isSubmitting}
      />
      <div className="flex justify-end space-x-2">
        {isEdit && onCancel && (
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={localSubmitting || isSubmitting}
          >
            Отмена
          </Button>
        )}
        <Button
          type="submit"
          disabled={localSubmitting || isSubmitting || !text.trim()}
          className={`${
            isEdit
              ? "bg-yellow-500 hover:bg-yellow-600"
              : "bg-blue-500 hover:bg-blue-600"
          } text-white`}
        >
          {localSubmitting || isSubmitting
            ? isEdit
              ? "Обновление..."
              : "Отправка..."
            : isEdit
            ? "Обновить"
            : "Отправить"}
        </Button>
      </div>
    </form>
  );
}