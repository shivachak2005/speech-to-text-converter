(function () {
  const SpeechRecognition =
    typeof window !== "undefined" &&
    (window.SpeechRecognition || window.webkitSpeechRecognition);

  const micBtn = document.getElementById("micBtn");
  const langSelect = document.getElementById("langSelect");
  const statusEl = document.getElementById("status");
  const transcriptEl = document.getElementById("transcript");
  const copyBtn = document.getElementById("copyBtn");
  const clearBtn = document.getElementById("clearBtn");
  const charCountEl = document.getElementById("charCount");

  let recognition = null;
  let listening = false;
  let finalBuffer = "";
  let noSpeechHintTimer = null;
  let noSpeechWhileEmpty = 0;
  let sawRecognitionText = false;

  function setStatus(message, isError) {
    statusEl.textContent = message || "";
    statusEl.classList.toggle("error", Boolean(isError));
  }

  function updateCharCount() {
    if (transcriptEl.querySelector(".placeholder")) {
      charCountEl.textContent = "0 characters";
      return;
    }
    const text = transcriptEl.innerText.replace(/\s+/g, " ").trim();
    const n = text.length;
    charCountEl.textContent = n === 1 ? "1 character" : `${n} characters`;
  }

  function renderTranscript(interimText) {
    transcriptEl.innerHTML = "";

    if (!finalBuffer && !interimText) {
      const span = document.createElement("span");
      span.className = "placeholder";
      span.textContent =
        "Your speech will show up here. Click the microphone to begin.";
      transcriptEl.appendChild(span);
      updateCharCount();
      return;
    }

    if (finalBuffer) {
      transcriptEl.appendChild(document.createTextNode(finalBuffer));
    }

    if (interimText) {
      if (finalBuffer) {
        transcriptEl.appendChild(document.createTextNode(" "));
      }
      const interimSpan = document.createElement("span");
      interimSpan.className = "interim";
      interimSpan.textContent = interimText;
      transcriptEl.appendChild(interimSpan);
    }

    transcriptEl.scrollTop = transcriptEl.scrollHeight;
    updateCharCount();
  }

  function getPlainText() {
    if (transcriptEl.querySelector(".placeholder")) return "";
    return transcriptEl.innerText.replace(/\s+/g, " ").trim();
  }

  function appendFinalPhrase(text) {
    const t = (text || "").trim();
    if (!t) return;
    if (finalBuffer.length && !/\s$/.test(finalBuffer)) {
      finalBuffer += " ";
    }
    finalBuffer += t;
  }

  function initRecognition() {
    if (!SpeechRecognition) {
      setStatus(
        "Speech recognition is not supported in this browser. Try Chrome or Edge.",
        true
      );
      micBtn.disabled = true;
      return null;
    }

    const rec = new SpeechRecognition();
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    rec.lang = langSelect.value;

    rec.onaudiostart = function () {
      if (listening) {
        setStatus("Microphone is active — speak in short phrases (pause briefly between sentences).");
      }
    };

    rec.onsoundstart = function () {
      if (listening) {
        setStatus("Hearing audio…");
      }
    };

    rec.onspeechstart = function () {
      if (listening) {
        setStatus("Recognizing…");
      }
    };

    rec.onresult = function (event) {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const alt = event.results[i][0];
        const piece = alt && typeof alt.transcript === "string" ? alt.transcript : "";
        if (event.results[i].isFinal) {
          appendFinalPhrase(piece);
        } else {
          interim += piece;
        }
      }

      let rebuildInterim = interim;
      if (!rebuildInterim && event.results.length > 0) {
        const last = event.results[event.results.length - 1];
        if (!last.isFinal) {
          const alt = last[0];
          rebuildInterim = alt && typeof alt.transcript === "string" ? alt.transcript : "";
        }
      }

      renderTranscript(rebuildInterim.trim());

      if (rebuildInterim.trim() || finalBuffer) {
        sawRecognitionText = true;
        noSpeechWhileEmpty = 0;
      }

      if (listening && (finalBuffer || rebuildInterim.trim())) {
        setStatus("Listening…");
      }
    };

    rec.onerror = function (event) {
      if (event.error === "aborted") {
        return;
      }
      if (event.error === "no-speech") {
        if (!sawRecognitionText) {
          noSpeechWhileEmpty += 1;
          if (noSpeechWhileEmpty >= 2) {
            if (noSpeechHintTimer) {
              clearTimeout(noSpeechHintTimer);
            }
            setStatus(
              "Still no words recognized. In Windows, set the correct microphone (Settings → System → Sound). Match the Language menu to how you speak, and use Chrome or Edge outside the editor.",
              true
            );
            noSpeechHintTimer = setTimeout(function () {
              noSpeechHintTimer = null;
              if (listening) {
                setStatus("Listening…");
              }
            }, 6000);
          }
        }
        return;
      }
      if (event.error === "not-allowed") {
        setStatus("Microphone access was blocked. Allow the mic in your browser settings.", true);
        stopListening();
        return;
      }
      if (event.error === "network") {
        setStatus(
          "Network error: Chrome and Edge send your voice to Google's speech servers — you need internet, and the editor's built-in browser often fails here. Open this same address in normal Chrome or Edge (http://127.0.0.1:8080), allow the mic, and try again. Check VPN/firewall if it still fails.",
          true
        );
        stopListening();
        return;
      }
      if (event.error === "service-not-allowed") {
        setStatus(
          "Speech service blocked in this browser context. Open the page in standalone Chrome or Edge.",
          true
        );
        stopListening();
        return;
      }
      setStatus("Recognition error: " + event.error, true);
    };

    rec.onend = function () {
      if (listening) {
        try {
          rec.start();
        } catch (e) {
          setStatus("Could not restart listening. Try stopping and starting again.", true);
        }
      }
    };

    return rec;
  }

  function startListening() {
    if (!SpeechRecognition) return;

    if (noSpeechHintTimer) {
      clearTimeout(noSpeechHintTimer);
      noSpeechHintTimer = null;
    }
    noSpeechWhileEmpty = 0;
    sawRecognitionText = false;

    recognition = initRecognition();
    if (!recognition) return;

    listening = true;
    micBtn.classList.add("listening");
    micBtn.setAttribute("aria-pressed", "true");
    micBtn.querySelector(".mic-label").textContent = "Stop listening";
    setStatus("Listening… speak clearly.");

    try {
      recognition.start();
    } catch (e) {
      setStatus("Could not start microphone. Check permissions.", true);
      stopListening();
    }
  }

  function stopListening() {
    listening = false;
    if (noSpeechHintTimer) {
      clearTimeout(noSpeechHintTimer);
      noSpeechHintTimer = null;
    }
    micBtn.classList.remove("listening");
    micBtn.setAttribute("aria-pressed", "false");
    micBtn.querySelector(".mic-label").textContent = "Start listening";

    if (recognition) {
      try {
        recognition.stop();
      } catch (e) {
        /* ignore */
      }
      recognition = null;
    }

    setStatus("");
    renderTranscript("");
  }

  micBtn.addEventListener("click", function () {
    if (!SpeechRecognition) return;
    if (listening) {
      stopListening();
    } else {
      startListening();
    }
  });

  langSelect.addEventListener("change", function () {
    if (listening) {
      stopListening();
      startListening();
    }
  });

  copyBtn.addEventListener("click", async function () {
    const text = getPlainText();
    if (!text) {
      setStatus("Nothing to copy yet.");
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      setStatus("Copied to clipboard.");
    } catch (e) {
      setStatus("Could not copy. Select the text manually.", true);
    }
  });

  clearBtn.addEventListener("click", function () {
    finalBuffer = "";
    renderTranscript("");
    setStatus("Transcript cleared.");
  });

  renderTranscript("");
})();
