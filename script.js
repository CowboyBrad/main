const rawInput = document.getElementById("rawInput");
const recordButton = document.getElementById("recordButton");
const generateButton = document.getElementById("generateButton");
const clearButton = document.getElementById("clearButton");
const summaryOutput = document.getElementById("summaryOutput");
const draftList = document.getElementById("draftList");
const draftCount = document.getElementById("draftCount");
const toneSelect = document.getElementById("toneSelect");
const audienceSelect = document.getElementById("audienceSelect");
const recordingStatus = document.getElementById("recordingStatus");
const voiceSupportBadge = document.getElementById("voiceSupportBadge");
const draftTemplate = document.getElementById("draftTemplate");

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
let recognition;
let isRecording = false;

const audienceMap = {
  team: "team@example.com",
  client: "client@example.com",
  leadership: "leadership@example.com",
};

const toneOpeners = {
  professional: "Hi team,",
  friendly: "Hello everyone,",
  concise: "Hi,",
};

const toneClosers = {
  professional: "Best regards,",
  friendly: "Thanks so much,",
  concise: "Thanks,",
};

function updateVoiceSupport() {
  if (!SpeechRecognition) {
    recordButton.disabled = true;
    voiceSupportBadge.textContent = "Voice input unavailable in this browser";
    voiceSupportBadge.classList.add("unsupported");
    recordingStatus.textContent =
      "Voice transcription needs the Web Speech API. Text input still works normally.";
    return;
  }

  recognition = new SpeechRecognition();
  recognition.lang = "en-US";
  recognition.interimResults = true;
  recognition.continuous = true;

  recognition.onstart = () => {
    isRecording = true;
    recordButton.textContent = "Stop voice input";
    voiceSupportBadge.textContent = "Voice input ready";
    recordingStatus.textContent = "Listening… speak naturally to build your email request.";
  };

  recognition.onresult = (event) => {
    const transcript = Array.from(event.results)
      .map((result) => result[0].transcript)
      .join(" ")
      .replace(/\s+/g, " ")
      .trim();

    rawInput.value = transcript;
  };

  recognition.onerror = (event) => {
    recordingStatus.textContent = `Voice transcription error: ${event.error}. You can keep using text input.`;
  };

  recognition.onend = () => {
    isRecording = false;
    recordButton.textContent = "Start voice input";
    recordingStatus.textContent = "Voice capture stopped. You can generate drafts or keep editing the text.";
  };

  voiceSupportBadge.textContent = "Voice input available";
}

function splitIdeas(text) {
  const cleanText = text.replace(/\s+/g, " ").trim();
  if (!cleanText) {
    return [];
  }

  const sentenceChunks = cleanText
    .split(/(?<=[.!?])\s+/)
    .map((chunk) => chunk.trim())
    .filter(Boolean);

  const grouped = [];
  let buffer = [];

  sentenceChunks.forEach((chunk) => {
    buffer.push(chunk);
    const shouldBreak = /\b(also|separately|another|in addition|and send|follow up with)\b/i.test(chunk);

    if (shouldBreak || buffer.join(" ").length > 200) {
      grouped.push(buffer.join(" ").trim());
      buffer = [];
    }
  });

  if (buffer.length) {
    grouped.push(buffer.join(" ").trim());
  }

  return grouped.slice(0, 4);
}

function createSummary(text) {
  const chunks = splitIdeas(text);
  if (!chunks.length) {
    return {
      summary: "Summaries will appear here after the user speaks or types.",
      drafts: [],
    };
  }

  const summary = chunks
    .map((chunk, index) => `Draft ${index + 1}: ${chunk}`)
    .join("\n\n");

  const drafts = chunks.map((chunk, index) => createDraftFromChunk(chunk, index));
  return { summary, drafts };
}

function sentenceCase(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function extractAction(chunk) {
  const words = chunk
    .replace(/[^a-zA-Z0-9\s'-]/g, "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 8);

  return sentenceCase(words.join(" "));
}

function createDraftFromChunk(chunk, index) {
  const tone = toneSelect.value;
  const audience = audienceSelect.value;
  const opener = toneOpeners[tone];
  const closer = toneClosers[tone];
  const action = extractAction(chunk) || `Follow-up item ${index + 1}`;

  const bodyLines = [
    opener,
    "",
    `Here is a quick summary of the request: ${chunk}`,
    "",
    "Key next steps:",
    `- Review the request details above.`,
    `- Confirm ownership, timing, and any reply needed.`,
    "",
    `${closer}`,
  ];

  return {
    to: audienceMap[audience],
    subject: `${action}${index > 0 ? ` (${index + 1})` : ""}`,
    body: bodyLines.join("\n"),
  };
}

function renderSummary(summary) {
  summaryOutput.textContent = summary;
  summaryOutput.classList.toggle(
    "empty",
    summary === "Summaries will appear here after the user speaks or types.",
  );
}

function updateDraftCount(count) {
  draftCount.textContent = `${count} draft${count === 1 ? "" : "s"}`;
}

function renderDrafts(drafts) {
  draftList.innerHTML = "";

  if (!drafts.length) {
    draftList.className = "draft-list empty-state";
    draftList.innerHTML = `
      <div class="empty-message">
        <h3>No drafts yet</h3>
        <p>Generate drafts from text or voice input to review them here.</p>
      </div>
    `;
    updateDraftCount(0);
    return;
  }

  draftList.className = "draft-list";

  drafts.forEach((draft) => {
    const fragment = draftTemplate.content.cloneNode(true);
    const draftNode = fragment.querySelector(".draft-item");
    const toField = fragment.querySelector(".draft-to");
    const subjectField = fragment.querySelector(".draft-subject");
    const bodyField = fragment.querySelector(".draft-body");
    const copyButton = fragment.querySelector(".copy-button");

    toField.value = draft.to;
    subjectField.value = draft.subject;
    bodyField.value = draft.body;

    copyButton.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(bodyField.value);
        copyButton.textContent = "Copied";
        copyButton.classList.add("copied");
        window.setTimeout(() => {
          copyButton.textContent = "Copy body";
          copyButton.classList.remove("copied");
        }, 1800);
      } catch {
        copyButton.textContent = "Clipboard unavailable";
      }
    });

    draftList.appendChild(draftNode);
  });

  updateDraftCount(drafts.length);
}

function generateDrafts() {
  const input = rawInput.value.trim();

  if (!input) {
    renderSummary("Please add text or voice input so the app can summarize it into draft emails.");
    renderDrafts([]);
    return;
  }

  const { summary, drafts } = createSummary(input);
  renderSummary(summary);
  renderDrafts(drafts);
}

recordButton.addEventListener("click", () => {
  if (!recognition) {
    return;
  }

  if (isRecording) {
    recognition.stop();
    return;
  }

  recognition.start();
});

generateButton.addEventListener("click", generateDrafts);

clearButton.addEventListener("click", () => {
  rawInput.value = "";
  renderSummary("Summaries will appear here after the user speaks or types.");
  renderDrafts([]);
  recordingStatus.textContent =
    "Use the microphone button to dictate when browser voice transcription is available.";
});

updateVoiceSupport();
renderDrafts([]);
renderSummary("Summaries will appear here after the user speaks or types.");
