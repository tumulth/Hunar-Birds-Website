import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { ArtworkRecord, ContentPath, JournalRecord, ProductRecord, SiteRecord } from "@/content/schema";
import { api, ApiError, type StorageInfo } from "./api";
import { blobToBase64, type PreparedPhoto } from "./image";

export const PATHS = {
  products: "src/content/products.json",
  artworks: "src/content/artworks.json",
  journal: "src/content/journal.json",
  site: "src/content/site.json",
} as const satisfies Record<string, ContentPath>;

export interface ContentData {
  products: ProductRecord[];
  artworks: ArtworkRecord[];
  journal: JournalRecord[];
  site: SiteRecord;
}

type FileEntry = { sha: string; data: unknown };

export interface PublishArgs {
  message: string;
  changes: Partial<Record<ContentPath, unknown>>;
  uploads?: Array<{ path: string; photo: PreparedPhoto }>;
  deletes?: string[];
  onProgress?: (text: string) => void;
}

interface ContentValue {
  data: ContentData;
  storage: StorageInfo;
  publish: (args: PublishArgs) => Promise<void>;
  reload: () => Promise<void>;
  /** Shows a photo that may not be live yet (just published, site still rebuilding). */
  imageUrl: (path: string) => string;
  fallbackImageUrl: (path: string) => string | null;
}

const ContentContext = createContext<ContentValue | null>(null);

export function useContent() {
  const value = useContext(ContentContext);
  if (!value) throw new Error("useContent must be used inside ContentProvider");
  return value;
}

function toData(files: Record<string, FileEntry>): ContentData {
  return {
    products: files[PATHS.products].data as ProductRecord[],
    artworks: files[PATHS.artworks].data as ArtworkRecord[],
    journal: files[PATHS.journal].data as JournalRecord[],
    site: files[PATHS.site].data as SiteRecord,
  };
}

export function ContentProvider({ children, onExpired }: { children: ReactNode; onExpired: () => void }) {
  const [files, setFiles] = useState<Record<string, FileEntry> | null>(null);
  const [storage, setStorage] = useState<StorageInfo | null>(null);
  const [error, setError] = useState<string | null>(null);

  const guard = useCallback(
    (err: unknown) => {
      if (err instanceof ApiError && err.status === 401) onExpired();
      throw err;
    },
    [onExpired],
  );

  const reload = useCallback(async () => {
    try {
      const response = await api<{ files: Record<string, FileEntry>; storage: StorageInfo }>("content");
      setFiles(response.files);
      setStorage(response.storage);
      setError(null);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) return onExpired();
      setError(err instanceof Error ? err.message : String(err));
    }
  }, [onExpired]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const publish = useCallback(
    async ({ message, changes, uploads = [], deletes = [], onProgress }: PublishArgs) => {
      if (!files) return;
      try {
        const images: Array<{ path: string; blobId: string }> = [];
        for (const [index, upload] of uploads.entries()) {
          onProgress?.(`Uploading photo ${index + 1} of ${uploads.length}…`);
          const base64 = await blobToBase64(upload.photo.blob);
          const { id } = await api<{ id: string }>("blob", { method: "POST", body: { base64 } });
          images.push({ path: upload.path, blobId: id });
        }
        onProgress?.("Publishing…");
        const paths = Object.keys(changes) as ContentPath[];
        const result = await api<{ files: Record<string, FileEntry> }>("commit", {
          method: "POST",
          body: {
            message,
            files: paths.map((path) => ({ path, data: changes[path] })),
            images,
            deletes,
            expected: Object.fromEntries(paths.map((path) => [path, files[path]?.sha])),
          },
        });
        setFiles((current) => ({ ...(current ?? {}), ...result.files }));
      } catch (err) {
        guard(err);
      }
    },
    [files, guard],
  );

  const value = useMemo<ContentValue | null>(() => {
    if (!files || !storage) return null;
    const raw =
      storage.mode === "github" && storage.repo && storage.branch
        ? `https://raw.githubusercontent.com/${storage.repo}/${encodeURIComponent(storage.branch)}/public`
        : null;
    return {
      data: toData(files),
      storage,
      publish,
      reload,
      imageUrl: (path) => path,
      fallbackImageUrl: (path) => (raw && path.startsWith("/images/") ? `${raw}${path}` : null),
    };
  }, [files, storage, publish, reload]);

  if (error) {
    return (
      <div className="mx-auto max-w-lg p-8">
        <h1 className="text-[26px]">The admin could not load the website's content</h1>
        <p className="mt-3 text-soft">{error}</p>
        <button type="button" onClick={() => void reload()} className="mt-5 rounded-lg bg-accent px-4 py-2.5 font-medium text-white">
          Try again
        </button>
      </div>
    );
  }
  if (!value) {
    return <p className="p-8 text-soft">Loading the website's content…</p>;
  }
  return <ContentContext.Provider value={value}>{children}</ContentContext.Provider>;
}
