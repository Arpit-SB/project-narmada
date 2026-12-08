import React, { useEffect, useRef, useState } from "react";

const TREE_PATHS = [
  "M24.2 37V24",
  "M19.8 39.3c1.2-1.9 2.8-2.7 4.4-2.7s3.2.8 4.4 2.7",
  "M23.8 30.2c-2.8-.6-5.5-2.6-7.2-5-2-1.8-5.2-2-7-4.2-1.4-1.8-1.4-4.2 0-6 2-3 5.8-5.2 8.8-6.2 1.4-.5 2.8-1 4.2-1.3",
  "M14.8 23V13.2c0-1.4.8-2.6 2.4-3.4",
  "M24 24.2c-1.8-1.8-3.2-3.8-3.7-6.4-.5-2.6-.6-5.2-.3-7.2",
  "M24.3 23.2c1.5-3 3.5-6.4 4.3-10.2.4-2.6 1.2-4.1 2.8-4.3H35",
  "M24.6 25.7c3-.7 5.8-2.1 7.4-4.5 1.2-1.8 1.4-3.8 2.8-5.2 1.4-1.4 3.2-2.1 5.2-2.4",
];

const MOTH_WING_PATH =
  "M19.5 12.4C17.5 9.5 14 5 10.8 3 9.6 2.4 8 2.2 6 2.3 4.2 2.4 3.1 3 3 4.8L3.1 9.8C3.2 12.4 5 15 8.3 17.3 6.6 19.5 5.6 21.8 5.4 24.2 5.2 26.2 5.8 27.6 7.3 28 8.8 28.3 10.2 27.3 11.4 25.8 14.2 22.6 17.2 19.8 19.5 17.1Z";

const NAV_LINKS = [
  { href: "#work", label: "Work", className: "rv-nav-work" },
  { href: "#regenerate", label: "Regenerate", className: "rv-nav-regenerate", current: true },
  { href: "#nature", label: "Nature", className: "rv-nav-nature" },
  { href: "#earth", label: "Earth", className: "rv-nav-earth" },
  { href: "#news", label: "News", className: "rv-nav-news" },
];

export function RiverineHero({ videoReady }) {
  const stageRef = useRef(null);
  const logoRef = useRef(null);
  const treePathsRef = useRef([]);
  const mothRef = useRef(null);
  const navPillRef = useRef(null);
  const navLinksRef = useRef([]);
  const soundBtnRef = useRef(null);
  const menuBtnRef = useRef(null);
  const mobilePanelRef = useRef(null);
  const firstMobileLinkRef = useRef(null);
  const brandRef = useRef(null);
  const titleLinesRef = useRef([]);
  const ledeLinesRef = useRef([]);
  const actionsRef = useRef(null);
  const ctaRef = useRef(null);
  const textLinkRef = useRef(null);
  const cueRef = useRef(null);

  const [waiting, setWaiting] = useState(true);
  const [soundPressed, setSoundPressed] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const entranceStartedRef = useRef(false);

  useEffect(() => {
    if (!menuOpen) return;

    firstMobileLinkRef.current?.focus();

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
        menuBtnRef.current?.focus();
      }
    };

    const handlePointerDown = (e) => {
      if (
        mobilePanelRef.current &&
        !mobilePanelRef.current.contains(e.target) &&
        menuBtnRef.current &&
        !menuBtnRef.current.contains(e.target)
      ) {
        setMenuOpen(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", handlePointerDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [menuOpen]);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced) {
      setWaiting(false);
      return;
    }

    const failsafeTimer = setTimeout(() => {
      if (!entranceStartedRef.current) {
        entranceStartedRef.current = true;
        setWaiting(false);
      }
    }, 3500);

    let cancelled = false;

    const startTimeline = async () => {
      try {
        if (document.fonts?.ready) {
          await document.fonts.ready;
        }
      } catch {
        // Ignore font promise errors
      }
      if (cancelled || entranceStartedRef.current || !videoReady) return;

      entranceStartedRef.current = true;
      setWaiting(false);

      const ctaEl = ctaRef.current;
      const ctaH = ctaEl ? ctaEl.getBoundingClientRect().height || 46 : 46;
      const mobileFactor = window.innerWidth < 650 ? 0.8 : 1;
      const dist = (px) => `${Math.round(px * (ctaH / 46) * mobileFactor)}px`;

      const animations = [];
      const runAnim = (el, keyframes, options) => {
        if (!el || !el.animate) return;
        const anim = el.animate(keyframes, { fill: "backwards", ...options });
        animations.push(anim);
      };

      const QUART = "cubic-bezier(0.25, 1, 0.5, 1)";
      const EXPO = "cubic-bezier(0.16, 1, 0.3, 1)";
      const GROW = "cubic-bezier(0.45, 0, 0.2, 1)";

      runAnim(logoRef.current, [{ opacity: 0 }, { opacity: 1 }], {
        delay: 0,
        duration: 500,
        easing: QUART,
      });

      treePathsRef.current.forEach((pathEl, idx) => {
        if (!pathEl) return;
        const len = pathEl.getTotalLength ? pathEl.getTotalLength() : 60;
        pathEl.style.strokeDasharray = `${len}`;
        pathEl.style.strokeDashoffset = `${len}`;
        runAnim(
          pathEl,
          [{ strokeDashoffset: `${len}` }, { strokeDashoffset: "0" }],
          {
            delay: 80 + idx * 45,
            duration: 820,
            easing: GROW,
          }
        );
      });

      runAnim(
        mothRef.current,
        [
          { opacity: 0, transform: "scale(0.92)" },
          { opacity: 1, transform: "scale(1)" },
        ],
        { delay: 420, duration: 650, easing: EXPO }
      );

      const isNarrow = window.innerWidth < 650;
      runAnim(
        isNarrow ? menuBtnRef.current : navPillRef.current,
        [
          { opacity: 0, transform: `translateY(${dist(8)})` },
          { opacity: 1, transform: "translateY(0px)" },
        ],
        { delay: 120, duration: 700, easing: EXPO }
      );

      if (!isNarrow) {
        navLinksRef.current.forEach((linkEl, idx) => {
          runAnim(
            linkEl,
            [
              { opacity: 0, transform: `translateY(calc(-50% + ${dist(4)}))` },
              { opacity: 1, transform: "translateY(-50%)" },
            ],
            { delay: 260 + idx * 45, duration: 550, easing: EXPO }
          );
        });
      }

      runAnim(
        soundBtnRef.current,
        [
          { opacity: 0, transform: `translateY(${dist(8)})` },
          { opacity: 1, transform: "translateY(0px)" },
        ],
        { delay: 200, duration: 700, easing: EXPO }
      );

      runAnim(
        brandRef.current,
        [
          { opacity: 0, transform: `translateY(${dist(10)})` },
          { opacity: 1, transform: "translateY(0px)" },
        ],
        { delay: 300, duration: 650, easing: EXPO }
      );

      titleLinesRef.current.forEach((lineEl, idx) => {
        runAnim(
          lineEl,
          [{ transform: "translateY(115%)" }, { transform: "translateY(0%)" }],
          { delay: 380 + idx * 90, duration: 1050, easing: EXPO }
        );
      });

      ledeLinesRef.current.forEach((lineEl, idx) => {
        runAnim(
          lineEl,
          [
            { opacity: 0, transform: `translateY(${dist(14)})` },
            { opacity: 1, transform: "translateY(0px)" },
          ],
          { delay: idx === 0 ? 800 : 860, duration: 800, easing: EXPO }
        );
      });

      runAnim(
        ctaRef.current,
        [
          { opacity: 0, transform: `translateY(${dist(12)})` },
          { opacity: 1, transform: "translateY(0px)" },
        ],
        { delay: 1000, duration: 800, easing: EXPO }
      );

      runAnim(
        textLinkRef.current,
        [
          { opacity: 0, transform: `translateY(${dist(8)})` },
          { opacity: 1, transform: "translateY(0px)" },
        ],
        { delay: 1100, duration: 600, easing: QUART }
      );

      runAnim(
        cueRef.current,
        [
          { opacity: 0, transform: `translateY(${dist(-6)})` },
          { opacity: 1, transform: "translateY(0px)" },
        ],
        { delay: 1250, duration: 700, easing: EXPO }
      );

      Promise.allSettled(animations.map((a) => a.finished)).then(() => {
        treePathsRef.current.forEach((pathEl) => {
          if (pathEl) {
            pathEl.style.strokeDasharray = "";
            pathEl.style.strokeDashoffset = "";
          }
        });
        [logoRef.current, actionsRef.current].forEach((el) => {
          if (!el) return;
          el.style.transform = "translateZ(0)";
          requestAnimationFrame(() => {
            el.style.transform = "";
          });
        });
      });
    };

    if (videoReady) {
      startTimeline();
    }

    return () => {
      cancelled = true;
      clearTimeout(failsafeTimer);
    };
  }, [videoReady]);

  const scrollToDetails = (e) => {
    const target = document.getElementById("details");
    if (target) {
      e.preventDefault();
      target.scrollIntoView({ behavior: "smooth" });
    }
    setMenuOpen(false);
  };

  return (
    <section
      ref={stageRef}
      className={`rv-stage${waiting ? " rv-is-waiting" : ""}`}
      aria-label="riverine.ai Hero"
    >
      <header className="rv-header">
        <a ref={logoRef} href="#" className="rv-logo" aria-label="riverine.ai home">
          <span className="rv-logo-disc">
            <svg className="rv-logo-tree" viewBox="0 0 46 46" fill="none" aria-hidden="true">
              {TREE_PATHS.map((d, idx) => (
                <path
                  key={d}
                  ref={(el) => {
                    treePathsRef.current[idx] = el;
                  }}
                  d={d}
                  stroke="#7CC6B5"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
              ))}
            </svg>
          </span>
          <svg
            ref={mothRef}
            className="rv-logo-moth"
            viewBox="0 0 39 30"
            fill="#315352"
            aria-hidden="true"
          >
            <path d={MOTH_WING_PATH} />
            <path d={MOTH_WING_PATH} transform="matrix(-1 0 0 1 39 0)" />
          </svg>
        </a>

        <div className="rv-header-right">
          <nav ref={navPillRef} className="rv-nav-pill" aria-label="Primary">
            {NAV_LINKS.map((item, idx) => (
              <a
                key={item.href}
                ref={(el) => {
                  navLinksRef.current[idx] = el;
                }}
                href={item.href}
                onClick={scrollToDetails}
                aria-current={item.current ? "page" : undefined}
                className={`rv-nav-link ${item.className}`}
              >
                <span>{item.label}</span>
                {item.current && (
                  <svg width="11" height="6" viewBox="0 0 11 6" fill="none" aria-hidden="true">
                    <path
                      d="M.7.7 5.5 5.3 10.3.7"
                      stroke="#7CCBBA"
                      strokeWidth="1.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                )}
              </a>
            ))}

            <a href="#partner" onClick={scrollToDetails} className="rv-partner-pill">
              <span>Partner</span>
              <span className="rv-partner-disc">
                <svg width="4" height="7" viewBox="0 0 4 7" fill="none" aria-hidden="true">
                  <path
                    d="M.5.5 3.5 3.5.5 6.5"
                    stroke="#F5FAF6"
                    strokeWidth="1.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
            </a>
          </nav>

          <button
            ref={menuBtnRef}
            type="button"
            className="rv-menu-btn"
            aria-label="Navigation menu"
            aria-expanded={menuOpen}
            aria-controls="rv-mobile-nav"
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            <svg width="18" height="12" viewBox="0 0 18 12" fill="none" aria-hidden="true">
              {menuOpen ? (
                <>
                  <path d="M2 1 16 11" stroke="#F5FAF6" strokeWidth="1.6" strokeLinecap="round" />
                  <path d="M16 1 2 11" stroke="#F5FAF6" strokeWidth="1.6" strokeLinecap="round" />
                </>
              ) : (
                <>
                  <path d="M1 1h16" stroke="#F5FAF6" strokeWidth="1.6" strokeLinecap="round" />
                  <path d="M1 6h16" stroke="#F5FAF6" strokeWidth="1.6" strokeLinecap="round" />
                  <path d="M1 11h16" stroke="#F5FAF6" strokeWidth="1.6" strokeLinecap="round" />
                </>
              )}
            </svg>
          </button>

          <button
            ref={soundBtnRef}
            type="button"
            className="rv-sound-btn"
            aria-label="Ambient river sound"
            aria-pressed={soundPressed}
            onClick={() => setSoundPressed((prev) => !prev)}
          >
            <svg viewBox="0 0 48 48" fill="none" aria-hidden="true">
              <path d="M14.6 19.6h3.6l5.9-4.9v18.6l-5.9-4.9h-3.6z" fill="#7EC4B5" />
              <path
                className="rv-sound-wave"
                d="M27.6 19.6c1.9 2.8 1.9 6 0 8.8"
                stroke="#7EC4B5"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
              <path
                className="rv-sound-wave"
                d="M31.2 16.2c3.4 4.9 3.4 10.7 0 15.6"
                stroke="#7EC4B5"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>
      </header>

      <div
        id="rv-mobile-nav"
        ref={mobilePanelRef}
        className={`rv-mobile-panel${menuOpen ? " is-open" : ""}`}
      >
        <div className="rv-mobile-links">
          {NAV_LINKS.map((item, idx) => (
            <a
              key={item.href}
              ref={idx === 0 ? firstMobileLinkRef : undefined}
              href={item.href}
              onClick={scrollToDetails}
              className="rv-mobile-link"
            >
              <span>{item.label}</span>
              {item.current && (
                <svg width="11" height="6" viewBox="0 0 11 6" fill="none" aria-hidden="true">
                  <path
                    d="M.7.7 5.5 5.3 10.3.7"
                    stroke="#7CCBBA"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              )}
            </a>
          ))}
        </div>
        <a href="#partner" onClick={scrollToDetails} className="rv-mobile-partner">
          <span>Partner</span>
          <span className="rv-partner-disc">
            <svg width="4" height="7" viewBox="0 0 4 7" fill="none" aria-hidden="true">
              <path
                d="M.5.5 3.5 3.5.5 6.5"
                stroke="#F5FAF6"
                strokeWidth="1.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
        </a>
      </div>

      <div className="rv-hero">
        <div ref={brandRef} className="rv-brand">
          riverine.ai
        </div>

        <h1 className="rv-title">
          {["Where", "Regeneration Fuels", "Future Thinking"].map((line, idx) => (
            <span key={line} className="rv-title-line-wrap">
              <span
                ref={(el) => {
                  titleLinesRef.current[idx] = el;
                }}
                className={`rv-title-line rv-title-line-${idx + 1}`}
              >
                {line}
              </span>
            </span>
          ))}
        </h1>

        <p className="rv-lede">
          {[
            "Living waterways reveal a hidden logic of renewal",
            "Nature's patterns guide more caring AI",
          ].map((line, idx) => (
            <span
              key={line}
              ref={(el) => {
                ledeLinesRef.current[idx] = el;
              }}
              className="rv-lede-line"
            >
              {line}
            </span>
          ))}
        </p>

        <div ref={actionsRef} className="rv-actions">
          <a ref={ctaRef} href="#future" onClick={scrollToDetails} className="rv-cta-pill">
            <span>Shape our Future</span>
            <span className="rv-cta-disc">
              <svg width="5" height="8" viewBox="0 0 5 8" fill="none" aria-hidden="true">
                <path
                  d="M.6.6 4 4 .6 7.4"
                  stroke="#F5FAF6"
                  strokeWidth="1.3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
          </a>

          <a ref={textLinkRef} href="#rivers" onClick={scrollToDetails} className="rv-text-link">
            Discover the Rivers
          </a>
        </div>
      </div>

      <a ref={cueRef} href="#details" onClick={scrollToDetails} className="rv-cue">
        <span>Scroll for Details</span>
        <svg width="11" height="6" viewBox="0 0 11 6" fill="none" aria-hidden="true">
          <path
            d="M.7.7 5.5 5.3 10.3.7"
            stroke="#7CCBBA"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </a>
    </section>
  );
}
