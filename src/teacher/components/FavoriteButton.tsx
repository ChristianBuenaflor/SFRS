import { useEffect, useState, type MouseEvent } from "react";
import { Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { favoritesApi, type FavoriteType } from "@/services/favoritesApi";
import { toast } from "sonner";

interface FavoriteButtonProps {
  type: FavoriteType;
  itemId: number;
  isFavorite: boolean;
  onChange?: (isFavorite: boolean) => void;
  className?: string;
}

export const FavoriteButton = ({
  type,
  itemId,
  isFavorite,
  onChange,
  className,
}: FavoriteButtonProps) => {
  const [starred, setStarred] = useState(isFavorite);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setStarred(isFavorite);
  }, [isFavorite]);

  const toggle = async (event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    setSaving(true);
    try {
      const response = await favoritesApi.toggle(type, itemId, starred);
      if (!response.isSuccess || response.data?.is_favorite === undefined) {
        throw new Error(response.message || "Failed to update favorite.");
      }
      setStarred(response.data.is_favorite);
      onChange?.(response.data.is_favorite);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to update favorite.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className={className}
      disabled={saving}
      aria-label={starred ? "Remove from favorites" : "Add to favorites"}
      aria-pressed={starred}
      title={starred ? "Remove from favorites" : "Add to favorites"}
      onClick={(event) => void toggle(event)}
    >
      <Star
        aria-hidden="true"
        className={`h-4 w-4 ${starred ? "fill-amber-400 text-amber-500" : "text-slate-500"}`}
      />
    </Button>
  );
};
