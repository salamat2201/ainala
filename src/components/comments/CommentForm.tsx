// src/components/comments/CommentForm.tsx
"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useAppDispatch, useAppSelector } from "@/lib/store";
import {
  addComment,
  editComment,
  resetCommentState,
  addOptimisticComment,
} from "@/features/comments/commentsSlice";

interface CommentFormProps {
  problemId: string;
  commentId?: string;
  initialValue?: string;
  onCancel?: () => void;
  isEdit?: boolean;
}

export default function CommentForm({
  problemId,
  commentId,
  initialValue = "",
  onCancel,
  isEdit = false,
}: CommentFormProps) {
  const [text, setText] = useState(initialValue);
  const [localSubmitting, setLocalSubmitting] = useState(false);
  const dispatch = useAppDispatch();
  const { isSubmitting, success } = useAppSelector((state) => state.comments);
  const { user } = useAppSelector((state) => state.auth);

  useEffect(() => {
    if (success && !isSubmitting) {
      if (!isEdit) {
        setText("");
      }

      if (isEdit && onCancel) {
        onCancel();
      }

      dispatch(resetCommentState());
    }
  }, [success, isSubmitting, dispatch, onCancel, isEdit]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;

    setLocalSubmitting(true);

    try {
      if (isEdit && commentId) {
        await dispatch(editComment({ id: commentId, text }));
      } else {
        if (user) {
          // Добавляем оптимистичный комментарий сразу в интерфейс
          dispatch(
            addOptimisticComment({
              problem_id: parseInt(problemId),
              text,
              user: {
                id: user.id,
                name: user.name,
                surname: user.surname,
                photo_url: user.photo_url,
              },
            })
          );
        }

        await dispatch(addComment({ problem_id: parseInt(problemId), text }));
      }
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
        disabled={localSubmitting}
      />
      <div className="flex justify-end space-x-2">
        {isEdit && onCancel && (
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={localSubmitting}
          >
            Отмена
          </Button>
        )}
        <Button
          type="submit"
          disabled={localSubmitting || !text.trim()}
          className={`${
            isEdit
              ? "bg-yellow-500 hover:bg-yellow-600"
              : "bg-blue-500 hover:bg-blue-600"
          } text-white`}
        >
          {localSubmitting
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
