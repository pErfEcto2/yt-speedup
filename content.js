(function () {
  "use strict";

  const SPEEDS = [1, 1.25, 1.5, 1.75, 2, 2.5, 3, 3.5, 4];
  const STEP = 0.25;
  let currentSpeed = 1;
  let panel = null;
  let badge = null;
  let toast = null;
  let toastTimeout = null;

  function getVideo() {
    return document.querySelector("video");
  }

  function setSpeed(speed) {
    const video = getVideo();
    if (!video) return;
    currentSpeed = Math.max(0.25, Math.min(4, speed));
    video.playbackRate = currentSpeed;
    updateUI();
  }

  function showToast() {
    if (!document.fullscreenElement) return;
    if (!toast) {
      toast = document.createElement("div");
      toast.id = "yt-speed-toast";
      document.body.appendChild(toast);
    }
    toast.textContent = currentSpeed + "x";
    toast.classList.remove("yt-speed-toast-show");
    // Force reflow to restart animation
    void toast.offsetWidth;
    toast.classList.add("yt-speed-toast-show");
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
      toast.classList.remove("yt-speed-toast-show");
    }, 800);
  }

  function updateUI() {
    if (badge) {
      badge.textContent = currentSpeed === 1 ? "1x" : currentSpeed + "x";
    }

    showToast();

    if (!panel) return;
    const display = panel.querySelector(".yt-speed-display");
    if (display) display.textContent = currentSpeed + "x";

    panel.querySelectorAll(".yt-speed-btn").forEach((btn) => {
      btn.classList.toggle(
        "yt-speed-active",
        parseFloat(btn.dataset.speed) === currentSpeed
      );
    });
  }

  function createPanel() {
    if (panel) return;

    panel = document.createElement("div");
    panel.id = "yt-speed-panel";
    panel.innerHTML = `
      <div class="yt-speed-header">
        <span class="yt-speed-title">Speed</span>
        <span class="yt-speed-display">${currentSpeed}x</span>
      </div>
      <div class="yt-speed-buttons">
        ${SPEEDS.map(
          (s) =>
            `<button class="yt-speed-btn ${s === currentSpeed ? "yt-speed-active" : ""}" data-speed="${s}">${s}x</button>`
        ).join("")}
      </div>
      <div class="yt-speed-fine">
        <button class="yt-speed-dec">&minus;</button>
        <span class="yt-speed-step">${STEP}</span>
        <button class="yt-speed-inc">+</button>
      </div>
    `;

    panel.querySelectorAll(".yt-speed-btn").forEach((btn) => {
      btn.addEventListener("click", () =>
        setSpeed(parseFloat(btn.dataset.speed))
      );
    });

    panel.querySelector(".yt-speed-dec").addEventListener("click", () => {
      setSpeed(Math.round((currentSpeed - STEP) * 100) / 100);
    });

    panel.querySelector(".yt-speed-inc").addEventListener("click", () => {
      setSpeed(Math.round((currentSpeed + STEP) * 100) / 100);
    });

    document.body.appendChild(panel);
  }

  function createBadge() {
    if (badge) return;

    badge = document.createElement("div");
    badge.id = "yt-speed-badge";
    badge.textContent = "1x";
    badge.addEventListener("click", togglePanel);

    // Try to inject into YouTube's navbar; fall back to body
    function inject() {
      const end = document.querySelector("ytd-masthead #end");
      if (end) {
        end.appendChild(badge);
      } else {
        document.body.appendChild(badge);
      }
    }

    inject();

    // YouTube loads its masthead dynamically, so retry if not found yet
    if (!badge.parentElement || badge.parentElement === document.body) {
      const obs = new MutationObserver(() => {
        const end = document.querySelector("ytd-masthead #end");
        if (end && badge.parentElement !== end) {
          end.appendChild(badge);
          obs.disconnect();
        }
      });
      obs.observe(document.body, { childList: true, subtree: true });
    }
  }

  function togglePanel() {
    if (!panel) createPanel();
    panel.classList.toggle("yt-speed-visible");
  }

  function init() {
    createBadge();

    // Keep playback rate in sync (YouTube resets it on advancement)
    const observer = new MutationObserver(() => {
      const video = getVideo();
      if (video && video.playbackRate !== currentSpeed) {
        video.playbackRate = currentSpeed;
      }
    });

    observer.observe(document.body, { childList: true, subtree: true });

    // Also re-apply on ratechange events from YouTube's own controls
    document.addEventListener(
      "ratechange",
      (e) => {
        if (e.target.tagName === "VIDEO" && e.target.playbackRate !== currentSpeed) {
          e.target.playbackRate = currentSpeed;
        }
      },
      true
    );

    // Keyboard shortcuts: [ to slow down, ] to speed up
    document.addEventListener("keydown", (e) => {
      if (
        e.target.tagName === "INPUT" ||
        e.target.tagName === "TEXTAREA" ||
        e.target.isContentEditable
      )
        return;

      if (e.key === "[") {
        e.preventDefault();
        setSpeed(Math.round((currentSpeed - STEP) * 100) / 100);
      } else if (e.key === "]") {
        e.preventDefault();
        setSpeed(Math.round((currentSpeed + STEP) * 100) / 100);
      }
    });

    // Toggle panel with the badge click (already wired), also add a hotkey
    document.addEventListener("keydown", (e) => {
      if (
        e.target.tagName === "INPUT" ||
        e.target.tagName === "TEXTAREA" ||
        e.target.isContentEditable
      )
        return;

      if (e.key === "S" && e.shiftKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        togglePanel();
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
