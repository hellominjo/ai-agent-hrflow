"use client";

import { useEffect } from "react";

export default function PWARegister() {
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js")
        .then(() => {
          console.log("HR FLOW PWA 등록 완료");
        })
        .catch((error) => {
          console.error("PWA 등록 실패:", error);
        });
    }
  }, []);

  return null;
}