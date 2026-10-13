import { useState, useRef, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { Settings, UserRound, LogOut, ChevronsUpDown } from "lucide-react";
import { UserAvatar } from "../Common/UserAvatar";

export function SidebarAccountMenu({ user, onSignOut }) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const location = useLocation();

  // Close on outside click
  useEffect(() => {
    function handleClickOutside(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("touchstart", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("touchstart", handleClickOutside);
    };
  }, [isOpen]);

  // Close on Escape and handle keyboard navigation
  useEffect(() => {
    function handleKeyDown(event) {
      if (!isOpen) return;

      if (event.key === "Escape") {
        event.preventDefault();
        setIsOpen(false);
        triggerRef.current?.focus();
      } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        const focusable = menuRef.current?.querySelectorAll(
          "a, button[role='menuitem']"
        );
        if (!focusable || focusable.length === 0) return;

        const items = Array.from(focusable);
        const currentIndex = items.indexOf(document.activeElement);

        let nextIndex;
        if (event.key === "ArrowDown") {
          nextIndex = currentIndex < items.length - 1 ? currentIndex + 1 : 0;
        } else {
          nextIndex = currentIndex > 0 ? currentIndex - 1 : items.length - 1;
        }
        items[nextIndex]?.focus();
      }
    }

    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);


  function handleSignOutClick() {
    setIsOpen(false);
    if (onSignOut) {
      onSignOut();
    }
  }

  const displayName = user?.name || "Incident Commander";
  const displayRole = user?.designation || user?.role || "Maritime Operations";

  return (
    <div className="sidebar-account-menu-container" ref={containerRef}>
      {isOpen && (
        <div
          ref={menuRef}
          className="sidebar-account-popover"
          role="menu"
          aria-label="Account options"
        >
          <div className="sidebar-account-header">
            <UserAvatar user={user} size="small" />
            <div className="sidebar-account-header-info">
              <b>{displayName}</b>
              <small>{user?.email || displayRole}</small>
            </div>
          </div>

          <div className="sidebar-account-links" role="none">
            <Link
              to="/dashboard/settings"
              role="menuitem"
              className={`sidebar-account-item ${
                location.pathname === "/dashboard/settings" ? "active" : ""
              }`}
              onClick={() => setIsOpen(false)}
            >
              <Settings size={16} />
              <span>Settings</span>
            </Link>

            <Link
              to="/dashboard/profile"
              role="menuitem"
              className={`sidebar-account-item ${
                location.pathname === "/dashboard/profile" ? "active" : ""
              }`}
              onClick={() => setIsOpen(false)}
            >
              <UserRound size={16} />
              <span>Profile</span>
            </Link>

            <button
              type="button"
              role="menuitem"
              className="sidebar-account-item account-signout signout"
              onClick={handleSignOutClick}
            >
              <LogOut size={16} />
              <span>Log out</span>
            </button>
          </div>
        </div>
      )}

      <button
        ref={triggerRef}
        type="button"
        className="sidebar-account-trigger"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-label="Account menu"
      >
        <UserAvatar user={user} size="small" />
        <div className="sidebar-account-trigger-info">
          <b>{displayName}</b>
          <small>{displayRole}</small>
        </div>
        <ChevronsUpDown size={16} className="sidebar-account-chevron" />
      </button>
    </div>
  );
}
