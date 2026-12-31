import { useEffect, useState } from "react";
import { getPresignedUrl } from "@/api/filesApi";

/**
 * Displays a stored private S3 image key (via presigned URL) or a public URL.
 * Used for evaluation template logos (IAO/BNU) and inline banner images.
 */
export default function SecureTemplateImage({
  fileUrl,
  alt = "",
  className = "",
}) {
  const [resolvedUrl, setResolvedUrl] = useState("");
  const target = fileUrl || "";

  useEffect(() => {
    let active = true;
    if (!target) {
      setResolvedUrl("");
      return undefined;
    }
    if (
      target.startsWith("blob:") ||
      target.startsWith("data:") ||
      (/^https?:\/\//i.test(target) && !target.includes(".amazonaws.com"))
    ) {
      setResolvedUrl(target);
      return undefined;
    }
    getPresignedUrl(target)
      .then((url) => {
        if (active && url) setResolvedUrl(url);
      })
      .catch(() => {
        if (active) setResolvedUrl("");
      });
    return () => {
      active = false;
    };
  }, [target]);

  if (!resolvedUrl) return null;

  return <img src={resolvedUrl} alt={alt} className={className} />;
}
