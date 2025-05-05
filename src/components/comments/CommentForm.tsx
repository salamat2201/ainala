// src/components/comments/CommentForm.tsx
"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useAppDispatch, useAppSelector } from "@/lib/store";
import { addComment, editComment, resetCommentState } from "@/features/comments/commentsSlice";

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
  const dispatch = useAppDispatch();
  const { isSubmitting, success } = useAppSelector((state) => state.comments);

  useEffect(() => {
    if (success && !isSubmitting) {
      setText("");
      if (onCancel && isEdit) {
        onCancel();
      }
      dispatch(resetCommentState());
    }
  }, [success, isSubmitting, dispatch, onCancel, isEdit]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;

    if (isEdit && commentId) {
      await dispatch(editComment({ id: commentId, text }));
    } else {
      await dispatch(addComment({ problem_id: parseInt(problemId), text }));
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Textarea
        placeholder="Напишите комментарий..."
        value={text}
        onChange={(e) => setText(e.target.value)}
        className="w-full min-h-[100px] p-3 border border-gray-300 rounded-md"
        disabled={isSubmitting}
      />
      <div className="flex justify-end space-x-2">
        {isEdit && onCancel && (
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={isSubmitting}
          >
            Отмена
          </Button>
        )}
        <Button
          type="submit"
          disabled={isSubmitting || !text.trim()}
          className={`${
            isEdit ? "bg-yellow-500 hover:bg-yellow-600" : "bg-blue-500 hover:bg-blue-600"
          } text-white`}
        >
          {isSubmitting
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