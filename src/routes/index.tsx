import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef } from "react";

const title = "Pracownia grafiki, reklamy i druku | ZSPM Katowice";
const description =
  "Materiały dydaktyczne, egzaminy zawodowe i narzędzia dla nauczyciela ZSPM w Katowicach.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title },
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
        src="/dashboard/index.html"
        title="Pracownia grafiki, reklamy i druku"
        className="block h-full w-full border-0"
      />
    </main>
  );
}
