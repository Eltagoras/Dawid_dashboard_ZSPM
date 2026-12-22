import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef } from "react";

const title = "Pracownia grafiki, reklamy i druku | ZSPM Katowice";
const description =
  "Materiały dydaktyczne i narzędzia dla nauczyciela ZSPM w Katowicach.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title },
      { name: "referrer", content: "no-referrer" },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const frameRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;

    const stripCredentials = () => {
      const url = new URL(window.location.href);
      const sensitive = /^(haslo|hasło|password|pass|access_token|refresh_token|token|apikey)$/i;
      for (const key of Array.from(url.searchParams.keys())) {
        if (sensitive.test(key)) url.searchParams.delete(key);
      }
      const fields = new URLSearchParams(url.hash.slice(1).replace("?", "&"));
      if (Array.from(fields.keys()).some((key) => sensitive.test(key))) url.hash = "";
      if (url.href !== window.location.href) window.history.replaceState(window.history.state, "", url);
    };
    stripCredentials();

    const syncToParent = () => {
      const child = frame.contentWindow;
      if (!child || child.location.hash === window.location.hash) return;
      window.history.replaceState(
        null,
        "",
        `${window.location.pathname}${window.location.search}${child.location.hash}`,
      );
    };

    const syncFromParent = () => {
      stripCredentials();
      const child = frame.contentWindow;
      if (child && child.location.hash !== window.location.hash) {
        child.location.hash = window.location.hash;
      }
    };

    const handleLoad = () => {
      syncFromParent();
      frame.contentWindow?.addEventListener("hashchange", syncToParent);
    };

    frame.addEventListener("load", handleLoad);
    window.addEventListener("hashchange", syncFromParent);
    if (frame.contentDocument?.readyState === "complete") handleLoad();

    return () => {
      frame.removeEventListener("load", handleLoad);
      frame.contentWindow?.removeEventListener("hashchange", syncToParent);
      window.removeEventListener("hashchange", syncFromParent);
    };
  }, []);

  return (
    <main className="h-dvh w-full overflow-hidden">
      <iframe
        ref={frameRef}
        src="/dashboard/index.html?v=raporty-2026-1"
        title="Pracownia grafiki, reklamy i druku"
        className="block h-full w-full border-0"
      />
    </main>
  );
}
