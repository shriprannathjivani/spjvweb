"use client";

import React, { useEffect, useState, useMemo, useRef } from "react";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import Fuse from "fuse.js";
import {
  Search,
  X,
  Sparkles,
  BookOpen,
  Bookmark,
  ArrowRight,
  ChevronLeft,
  CheckCircle2,
  ArrowUp,
} from "lucide-react";
import clsx from "clsx";

/* ---------------- TYPES ---------------- */
type ChaupaiItem = {
  id: number;
  sortOrder: number;
  title: string;
  meaning: string;
  prakaranID: number;
  prakaranName: string;
  bookID: number;
  bookName: string;
};

type ProgressMap = Record<string, number>; // { "BookName": lastReadGlobalIndex }

const basePath = process.env.NODE_ENV === "production" ? "" : "";

/* ---------------- HELPERS ---------------- */
const DEVANAGARI = ["०", "१", "२", "३", "४", "५", "६", "७", "८", "९"];
const ARABIC = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];
const digitMap: Record<string, string> = {};
DEVANAGARI.forEach((d, i) => (digitMap[d] = ARABIC[i]));

const normalizeDigits = (str: string) =>
  str ? str.replace(/[०-९]/g, (d) => digitMap[d] || d) : "";

function formatChopai(text: string) {
  if (!text) return "";
  const parts = text.split("।");
  if (parts.length >= 2) {
    return parts[0] + "।\n" + parts.slice(1).join("।");
  }
  return text;
}

function formatChopaiListing(text: string) {
  if (!text) return "";
  const index = text.indexOf("।");
  let result = index !== -1 ? text.slice(0, index + 1) : text;
  return result.replace(/[,\u0964]/g, "").trim();
}

/* HIGHLIGHT SEARCH TERM FUNCTION */
const highlight = (text: string, q: string) => {
  if (!q || !q.trim() || !text) return text;
  const trimmedQ = normalizeDigits(q.trim());
  const escapedQ = trimmedQ.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(`(${escapedQ})`, "gi");

  return text.replace(
    re,
    `<mark class="bg-amber-200 text-amber-950 font-semibold px-0.5 rounded-xs">$1</mark>`
  );
};

/* ---------------- COMPACT CHAUPAI CARD (SEARCH RESULTS VIEW) ---------------- */
function ChaupaiCard({
  item,
  index,
  query,
}: {
  item: ChaupaiItem;
  index: number;
  query: string;
}) {
  const formattedTitle = useMemo(() => {
    const formatted = formatChopai(item.title);
    return highlight(formatted, query);
  }, [item.title, query]);

  return (
    <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-amber-100/80 shadow-2xs hover:shadow-xs transition-all space-y-2">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="bg-amber-100/80 text-amber-900 px-2.5 py-0.5 rounded-md font-semibold flex items-center gap-1">
          <Sparkles size={11} className="text-amber-600 shrink-0" />
          परिणाम #{index + 1}
        </span>

        {item.bookName && (
          <span className="bg-orange-50 text-orange-700 px-2.5 py-0.5 rounded-md border border-orange-200/50 font-medium flex items-center gap-1 truncate max-w-[140px] sm:max-w-none">
            <BookOpen size={11} className="shrink-0" />
            <span className="truncate">{item.bookName}</span>
          </span>
        )}
      </div>

      <div className="py-0.5">
        <p
          className="text-base sm:text-lg font-medium text-gray-900 leading-snug whitespace-pre-line"
          dangerouslySetInnerHTML={{
            __html: formattedTitle,
          }}
        />
      </div>

      {item.prakaranName && (
        <div className="pt-2 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
          <span className="flex items-center gap-1 text-amber-800 bg-amber-50/60 px-2 py-0.5 rounded-md font-medium truncate">
            <Bookmark size={11} className="text-amber-600 shrink-0" />
            प्रकरण: {formatChopaiListing(item.prakaranName)}
          </span>
        </div>
      )}
    </div>
  );
}

/* ---------------- CONTINUOUS SINGLE-BOOK READER VIEW ---------------- */
function BookReaderView({
  bookName,
  allChaupais,
  onBack,
}: {
  bookName: string;
  allChaupais: ChaupaiItem[];
  onBack: () => void;
}) {
  // प्रकरण ID और फिर sortOrder के आधार पर पूरी किताब की चौपाइयों का सही क्रम बनाना
  const bookChaupais = useMemo(() => {
    return allChaupais
      .filter((item) => item.bookName === bookName)
      .sort((a, b) => {
        if (a.prakaranID !== b.prakaranID) {
          return (a.prakaranID || 0) - (b.prakaranID || 0);
        }
        return (a.sortOrder || 0) - (b.sortOrder || 0);
      });
  }, [allChaupais, bookName]);

  const totalCount = bookChaupais.length;

  const [readIndex, setReadIndex] = useState<number>(0);
  const [savedLastIndex, setSavedLastIndex] = useState<number>(0);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const raw = localStorage.getItem("chaupai_reading_progress");
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        const lastRead = parsed[bookName] || 0;
        setSavedLastIndex(lastRead);
        setReadIndex(lastRead);
      } catch (e) {
        console.error("Progress read error", e);
      }
    }
  }, [bookName]);

  const saveProgress = (currentGlobalIndex: number) => {
    setReadIndex((prev) => {
      const nextIndex = Math.max(prev, currentGlobalIndex);
      const raw = localStorage.getItem("chaupai_reading_progress");
      const currentMap = raw ? JSON.parse(raw) : {};
      currentMap[bookName] = nextIndex;
      localStorage.setItem("chaupai_reading_progress", JSON.stringify(currentMap));
      return nextIndex;
    });
  };

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const currentGlobalIndex = Number(entry.target.getAttribute("data-globalindex"));
            if (!isNaN(currentGlobalIndex) && currentGlobalIndex > 0) {
              saveProgress(currentGlobalIndex);
            }
          }
        });
      },
      { threshold: 0.5 }
    );

    cardRefs.current.forEach((el) => {
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [bookChaupais]);

  const scrollToLastRead = () => {
    if (savedLastIndex > 0 && cardRefs.current[savedLastIndex - 1]) {
      cardRefs.current[savedLastIndex - 1]?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }
  };

  const percentage =
    totalCount > 0 ? Math.min(100, Math.round((readIndex / totalCount) * 100)) : 0;

  return (
    <div className="min-h-screen bg-gray-50 pb-16">
      {/* STICKY HEADER */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur-md border-b border-gray-200 shadow-2xs">
        <div className="w-full bg-gray-100 h-1.5 overflow-hidden">
          <div
            className="bg-gradient-to-r from-orange-500 to-amber-500 h-full transition-all duration-300"
            style={{ width: `${percentage}%` }}
          />
        </div>

        <div className="max-w-3xl mx-auto px-3 py-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <button
              onClick={onBack}
              className="p-1.5 text-gray-600 hover:text-orange-600 hover:bg-orange-50 rounded-xl transition-all cursor-pointer shrink-0"
              title="पीछे जाएं"
            >
              <ChevronLeft size={20} />
            </button>
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-bold text-gray-900 truncate">
                {bookName}
              </h1>
              <p className="text-[11px] text-gray-500 font-medium truncate">
                {readIndex} / {totalCount} चौपाई पढ़ी गईं ({percentage}%)
              </p>
            </div>
          </div>

          {savedLastIndex > 0 && savedLastIndex < totalCount && (
            <button
              onClick={scrollToLastRead}
              className="bg-orange-50 hover:bg-orange-100 text-orange-700 border border-orange-200 px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1 transition-all cursor-pointer shrink-0"
            >
              <ArrowUp size={13} className="text-orange-600" />
              <span className="hidden sm:inline">अंतिम स्थान पर जाएं</span>
              <span className="sm:hidden"># {savedLastIndex}</span>
            </button>
          )}
        </div>
      </header>

      {/* CONTINUOUS LISTING FROM 1 TO N */}
      <main className="max-w-3xl mx-auto px-3 sm:px-4 pt-4 space-y-3">
        {bookChaupais.map((item, idx) => {
          // Continuous Sequence Index for the whole book
          const globalContinuousIndex = idx + 1;
          const isRead = globalContinuousIndex <= readIndex;

          return (
            <div
              key={item.id || idx}
              ref={(el) => {
                cardRefs.current[idx] = el;
              }}
              data-globalindex={globalContinuousIndex}
              className={clsx(
                "bg-white p-4 sm:p-5 rounded-2xl border transition-all space-y-2.5",
                isRead
                  ? "border-amber-100/90 shadow-2xs"
                  : "border-gray-200 opacity-90"
              )}
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  {/* लगातार चलने वाला चौपाई नंबर (Continuous Number) */}
                  <span className="bg-amber-100/80 text-amber-900 px-2.5 py-0.5 rounded-md font-bold flex items-center gap-1">
                    <Sparkles size={11} className="text-amber-600 shrink-0" />
                    चौपाई #{globalContinuousIndex}
                  </span>

                  {isRead && (
                    <span className="bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-md text-[11px] font-semibold flex items-center gap-1 border border-emerald-200/50">
                      <CheckCircle2 size={11} className="text-emerald-600 shrink-0" />
                      पढ़ा गया
                    </span>
                  )}
                </div>

                {item.prakaranName && (
                  <span className="text-amber-800 bg-amber-50/70 px-2 py-0.5 rounded-md text-[11px] font-medium flex items-center gap-1 truncate max-w-[150px] sm:max-w-none">
                    <Bookmark size={11} className="text-amber-600 shrink-0" />
                    {formatChopaiListing(item.prakaranName)}
                  </span>
                )}
              </div>

              <div className="py-1">
                <p className="text-base sm:text-xl font-medium text-gray-900 leading-relaxed sm:leading-loose whitespace-pre-line">
                  {formatChopai(item.title)}
                </p>
              </div>

              {item.meaning && (
                <div className="pt-2.5 border-t border-gray-100 text-xs sm:text-sm text-gray-600 leading-normal bg-orange-50/40 p-2.5 rounded-xl border-orange-100">
                  <strong className="text-orange-900 font-semibold block mb-0.5">
                    भावार्थ / अर्थ:
                  </strong>
                  {item.meaning}
                </div>
              )}
            </div>
          );
        })}
      </main>
    </div>
  );
}

/* ---------------- MAIN PAGE ---------------- */
export default function Page() {
  const [allChaupais, setAllChaupais] = useState<ChaupaiItem[]>([]);
  const [selectedBook, setSelectedBook] = useState<string>("ALL");
  const [results, setResults] = useState<ChaupaiItem[]>([]);
  const [query, setQuery] = useState("");
  const [activeQuery, setActiveQuery] = useState("");
  const [isExactMatch, setIsExactMatch] = useState(false);

  const [readingProgress, setReadingProgress] = useState<ProgressMap>({});

  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const squery = searchParams.get("q") || "";

  useEffect(() => {
    fetch(`${basePath}/allvani/allinonechaupais.json`)
      .then((r) => r.json())
      .then((data: ChaupaiItem[]) => setAllChaupais(data))
      .catch((err) => console.error("LOAD FAILED", err));

    const savedProgress = localStorage.getItem("chaupai_reading_progress");
    if (savedProgress) {
      try {
        setReadingProgress(JSON.parse(savedProgress));
      } catch (e) {
        console.error("Failed to parse progress", e);
      }
    }
  }, []);

  const refreshProgress = () => {
    const savedProgress = localStorage.getItem("chaupai_reading_progress");
    if (savedProgress) {
      try {
        setReadingProgress(JSON.parse(savedProgress));
      } catch (e) {
        console.error("Failed to parse progress", e);
      }
    }
  };

  const booksMap = useMemo(() => {
    const map = new Map<string, number>();
    allChaupais.forEach((item) => {
      if (item.bookName) {
        map.set(item.bookName, (map.get(item.bookName) || 0) + 1);
      }
    });

    return Array.from(map.entries()).map(([name, total]) => {
      const read = readingProgress[name] || 0;
      const percentage = Math.min(100, Math.round((read / total) * 100));
      return { name, total, read, percentage };
    });
  }, [allChaupais, readingProgress]);

  const runFilter = (
    searchQuery: string,
    bookName: string,
    exact: boolean,
    dataset = allChaupais
  ) => {
    const nq = normalizeDigits(searchQuery.trim());

    if (!nq) {
      if (bookName !== "ALL") {
        const bookChaupais = dataset
          .filter((b) => b.bookName === bookName)
          .sort((a, b) => {
            if (a.prakaranID !== b.prakaranID) {
              return (a.prakaranID || 0) - (b.prakaranID || 0);
            }
            return (a.sortOrder || 0) - (b.sortOrder || 0);
          });
        setResults(bookChaupais);
      } else {
        setResults([]);
      }
      return;
    }

    const datasetToSearch =
      bookName === "ALL"
        ? dataset
        : dataset.filter((b) => b.bookName === bookName);

    if (exact) {
      const filtered = datasetToSearch.filter((item) =>
        normalizeDigits(item.title).toLowerCase().includes(nq.toLowerCase())
      );
      setResults(filtered);
    } else {
      const tempFuse = new Fuse(datasetToSearch, {
        keys: ["title"],
        threshold: 0.35,
        ignoreLocation: true,
        minMatchCharLength: 2,
      });
      const filtered = tempFuse.search(nq).map((res) => res.item);
      setResults(filtered);
    }
  };

  useEffect(() => {
    const trimmedQuery = squery.trim();
    if (allChaupais.length > 0) {
      if (trimmedQuery) {
        setQuery(trimmedQuery);
        setActiveQuery(trimmedQuery);
        runFilter(trimmedQuery, selectedBook, isExactMatch, allChaupais);
      } else if (selectedBook !== "ALL") {
        runFilter("", selectedBook, isExactMatch, allChaupais);
      }
    }
  }, [squery, allChaupais]);

  const handleSearchSubmit = () => {
    setActiveQuery(query);
    runFilter(query, selectedBook, isExactMatch);

    const params = new URLSearchParams(searchParams.toString());
    if (query.trim()) {
      params.set("q", query.trim());
    } else {
      params.delete("q");
    }
    router.replace(`${pathname}?${params.toString()}`);
  };

  const handleInputChange = (val: string) => {
    setQuery(val);
    if (!val) {
      setActiveQuery("");
      runFilter("", selectedBook, isExactMatch);
      const params = new URLSearchParams(searchParams.toString());
      params.delete("q");
      router.replace(`${pathname}?${params.toString()}`);
    }
  };

  const clearSearch = () => {
    setQuery("");
    setActiveQuery("");
    runFilter("", selectedBook, isExactMatch);

    const params = new URLSearchParams(searchParams.toString());
    params.delete("q");
    router.replace(`${pathname}?${params.toString()}`);
  };

  const handleSelectBook = (book: string) => {
    setSelectedBook(book);
    runFilter(query, book, isExactMatch);
  };

  const toggleExactMatch = () => {
    const nextExact = !isExactMatch;
    setIsExactMatch(nextExact);
    runFilter(query, selectedBook, nextExact);
  };

  if (selectedBook !== "ALL" && !activeQuery) {
    return (
      <BookReaderView
        bookName={selectedBook}
        allChaupais={allChaupais}
        onBack={() => {
          handleSelectBook("ALL");
          refreshProgress();
        }}
      />
    );
  }

  return (
    <section className="min-h-screen bg-gray-50 pb-12 pt-20">
      <header className="sticky top-2 z-40 md:static py-2 px-3 sm:px-6">
        <div className="max-w-4xl mx-auto flex items-center gap-2 sm:gap-3">
          <div className="relative flex-1 flex items-center bg-white border border-gray-200 rounded-2xl shadow-sm md:shadow-md focus-within:ring-2 focus-within:ring-orange-500/30 focus-within:border-orange-500 transition-all p-1 sm:p-1.5">
            <Search className="ml-2.5 text-gray-400 shrink-0 hidden sm:block" size={18} />
            <input
              type="text"
              value={query}
              onChange={(e) => handleInputChange(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSearchSubmit()}
              placeholder={
                selectedBook === "ALL"
                  ? "चौपाई या शब्द खोजें..."
                  : `"${selectedBook}" में खोजें...`
              }
              className="w-full pl-2.5 sm:pl-2 pr-16 sm:pr-20 py-1 sm:py-2 text-xs sm:text-base font-medium text-gray-900 outline-none placeholder:text-gray-400 bg-transparent"
            />

            {query && (
              <button
                onClick={clearSearch}
                className="absolute right-10 sm:right-14 text-gray-400 hover:text-gray-600 p-1 cursor-pointer transition-colors"
              >
                <X size={15} />
              </button>
            )}

            <button
              onClick={handleSearchSubmit}
              className="absolute right-1 sm:right-1.5 bg-orange-600 hover:bg-orange-700 active:scale-95 text-white px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer flex items-center gap-1 shrink-0 shadow-xs"
            >
              <Search size={14} className="sm:hidden" />
              <span className="hidden sm:inline">खोजें</span>
            </button>
          </div>

          <button
            onClick={toggleExactMatch}
            className={clsx(
              "flex items-center gap-1.5 px-3 py-2 sm:py-2.5 rounded-2xl text-xs sm:text-sm font-semibold border transition-all cursor-pointer shrink-0 shadow-2xs active:scale-95",
              isExactMatch
                ? "bg-orange-600 border-orange-600 text-white"
                : "bg-white border-gray-200 text-gray-600 hover:bg-gray-100 hover:text-gray-900"
            )}
            title="सटीक शब्द खोजें"
          >
            <CheckCircle2
              size={14}
              className={clsx(
                "transition-opacity shrink-0",
                isExactMatch ? "opacity-100" : "opacity-40"
              )}
            />
            <span className="hidden sm:inline">Exact Match</span>
            <span className="sm:hidden text-[11px]">सटीक</span>
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-3 sm:px-6 pt-3 space-y-4">
        {!activeQuery && selectedBook === "ALL" && (
          <div className="space-y-3 pt-1">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-sm sm:text-base font-bold text-gray-800 flex items-center gap-1.5">
                <BookOpen size={17} className="text-orange-600" />
                क्रमानुसार पढ़ने के लिए पुस्तक चुनें:
              </h2>
              <span className="text-xs text-gray-500 font-medium">
                कुल पुस्तकें: {booksMap.length}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {booksMap.map((b) => (
                <div
                  key={b.name}
                  onClick={() => handleSelectBook(b.name)}
                  className="bg-white p-4 rounded-2xl border border-gray-200/90 hover:border-orange-300 shadow-2xs hover:shadow-xs transition-all cursor-pointer space-y-3 group"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-orange-50 to-amber-100 border border-orange-200/60 flex items-center justify-center text-orange-600 shrink-0 group-hover:bg-orange-600 group-hover:text-white transition-all">
                        <BookOpen size={18} />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-sm sm:text-base font-bold text-gray-900 group-hover:text-orange-600 transition-colors truncate">
                          {b.name}
                        </h3>
                        <p className="text-xs text-gray-500 font-medium">
                          {b.total} चौपाई
                        </p>
                      </div>
                    </div>
                    <ArrowRight size={16} className="text-gray-400 group-hover:text-orange-600 shrink-0 transition-all mt-1" />
                  </div>

                  <div className="space-y-1 pt-1">
                    <div className="flex items-center justify-between text-[11px] font-semibold">
                      <span className="text-gray-400">प्रगति (Progress)</span>
                      <span className={clsx(b.percentage > 0 ? "text-orange-600" : "text-gray-400")}>
                        {b.percentage}%
                      </span>
                    </div>

                    <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden">
                      <div
                        className="bg-gradient-to-r from-orange-500 to-amber-500 h-full rounded-full transition-all duration-500"
                        style={{ width: `${b.percentage}%` }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {results.length > 0 && activeQuery && (
          <div className="flex items-center justify-between text-xs sm:text-sm font-semibold text-gray-600 px-1 pt-1">
            <span>
              कुल मिली चौपाई: <strong className="text-orange-600">{results.length}</strong>
            </span>
            <span className="text-gray-500 truncate max-w-[150px] sm:max-w-xs">
              खोज: &quot;{activeQuery}&quot;
            </span>
          </div>
        )}

        {results.length === 0 && activeQuery && (
          <div className="bg-white p-8 rounded-2xl border border-gray-200 text-center space-y-1 max-w-md mx-auto my-6">
            <p className="text-sm font-semibold text-gray-700">कोई चौपाई नहीं मिली</p>
            <p className="text-xs text-gray-400">कृपया दूसरा शब्द टाइप करें या Exact Match बंद करें।</p>
          </div>
        )}

        {activeQuery && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {results.map((item, index) => (
              <ChaupaiCard
                key={item.id || index}
                item={item}
                index={index}
                query={activeQuery}
              />
            ))}
          </div>
        )}
      </main>
    </section>
  );
}