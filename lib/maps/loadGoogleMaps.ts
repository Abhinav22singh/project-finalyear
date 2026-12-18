let loader: Promise<void> | null = null;

const CALLBACK = "__potholeGoogleMapsReady";

/** Loads the Google Maps JS API once (async bootstrap). */
export function loadGoogleMaps(apiKey: string): Promise<void> {
  if (typeof window === "undefined") return Promise.reject(new Error("Google Maps needs a browser"));
  if (typeof google !== "undefined" && typeof google.maps?.importLibrary === "function") return Promise.resolve();
  if (!loader) {
    loader = new Promise<void>((resolve, reject) => {
      const callbacks = window as unknown as Record<string, unknown>;
      callbacks[CALLBACK] = () => {
        delete callbacks[CALLBACK];
        resolve();
      };
      const script = document.createElement("script");
      const params = new URLSearchParams({ key: apiKey, v: "weekly", loading: "async", callback: CALLBACK });
      script.src = `https://maps.googleapis.com/maps/api/js?${params.toString()}`;
      script.async = true;
      script.onerror = () => {
        loader = null;
        script.remove();
        reject(new Error("The Google Maps script failed to load"));
      };
      document.head.appendChild(script);
    });
  }
  return loader;
}
