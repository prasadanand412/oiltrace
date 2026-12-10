import { useState } from "react";
import { UserRound } from "lucide-react";

export function UserAvatar({ user, size = "medium" }) {
  const [failedPhoto, setFailedPhoto] = useState(null);
  const photo = user?.photoUrl;
  const showPhoto = photo && photo !== failedPhoto;

  return (
    <span
      className={`user-avatar user-avatar-${size}`}
      aria-hidden="true"
    >
      {showPhoto ? (
        <img src={photo} alt="" onError={() => setFailedPhoto(photo)} />
      ) : (
        <UserRound className="user-avatar-placeholder" strokeWidth={1.6} />
      )}
    </span>
  );
}
