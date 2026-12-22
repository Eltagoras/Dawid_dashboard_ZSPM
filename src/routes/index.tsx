import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";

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
  const [unavailable, setUnavailable] = useState(false);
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
        window.history.state,
        "",
        `${window.location.pathname}${window.location.search}${child.location.hash}`,
      );
    };

    const syncFromParent = () => {
      stripCredentials();
      const child = frame.contentWindow;
      if (child && frame.contentDocument?.getElementById("root") && child.location.hash !== window.location.hash) {
        child.location.hash = window.location.hash;
      }
    };

    const handleLoad = () => {
      if (!frame.contentDocument?.getElementById("root")) return;
      clearTimeout(watchdog);
      setUnavailable(false);
      syncFromParent();
      frame.contentWindow?.addEventListener("hashchange", syncToParent);
    };

    const watchdog = window.setTimeout(() => {
      if (!frame.contentDocument?.getElementById("root")) setUnavailable(true);
    }, 12000);
    window.addEventListener("pageshow", handleLoad);
    frame.addEventListener("load", handleLoad);
    window.addEventListener("hashchange", syncFromParent);
    if (frame.contentDocument?.readyState === "complete") handleLoad();

    return () => {
      clearTimeout(watchdog);
      window.removeEventListener("pageshow", handleLoad);
      frame.removeEventListener("load", handleLoad);
      frame.contentWindow?.removeEventListener("hashchange", syncToParent);
      window.removeEventListener("hashchange", syncFromParent);
    };
  }, []);

  return (
    <main className="h-dvh w-full overflow-hidden">
      {unavailable && (
        <p className="p-6">Nie udało się wczytać strony. <a className="underline" href="/dashboard/index.html?v=frekwencja-20261222c">Otwórz dashboard bezpośrednio</a></p>
      )}
      <iframe
        style={{ display: unavailable ? "none" : "block", height: "100dvh", width: "100%" }}
        ref={frameRef}
        src="/dashboard/index.html?v=frekwencja-20261222c"
        title="Pracownia grafiki, reklamy i druku"
        className="block h-full w-full border-0"
      />
    </main>
  );
}
