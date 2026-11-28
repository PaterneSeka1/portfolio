"use client"

import { Toaster } from "react-hot-toast"

/** In-app notifications (React Hot Toast) styled with the admin design system. */
export default function AdminToaster() {
  return (
    <Toaster
      position="top-center"
      gutter={8}
      containerClassName="admin-toaster"
      toastOptions={{
        duration: 4000,
        className: "admin-toast",
        style: {
          borderRadius: "12px",
          fontSize: "14px",
          color: "#0d1b2a",
          background: "#fff",
          boxShadow: "0 10px 30px rgba(13,27,42,0.14), 0 0 0 1px rgba(13,27,42,0.06)",
          maxWidth: "min(92vw, 420px)",
        },
        success: { iconTheme: { primary: "#059669", secondary: "#fff" } },
        error: { duration: 6000, iconTheme: { primary: "#dc2626", secondary: "#fff" } },
      }}
    />
  )
}
