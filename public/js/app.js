// ============================================================
// public/js/app.js — Frontend application logic
// ============================================================
// Handles:
//   - Client-side page routing (SPA-style without a framework)
//   - Supabase CRUD via the Express API
//   - AI analysis calls + structured result rendering
//   - Quiz interactivity (option selection, scoring)

// ── App state ─────────────────────────────────────────────
const state = {
  currentPage: "home",
  currentSubject: null,  // { id, title, emoji, description }
  currentLesson: null,   // { id, title, notes, subject_id }
  quizAnswers: [],       // tracks user's quiz selections
  quizScore: { correct: 0, total: 0 },
};

// ── Page routing ──────────────────────────────────────────
function showPage(name) {
  document.querySelectorAll(".page").forEach(p => p.classList.remove("active"));
  const page = document.getElementById(`page-${name}`);
  if (!page) return;
  page.classList.add("active");
  state.currentPage = name;
  window.scrollTo({ top: 0, behavior: "smooth" });

  // Trigger data loads on page change
  if (name === "subjects") loadSubjects();
  if (name === "lessons" && state.currentSubject) loadLessons(state.currentSubject.id);
}

// ── Toast ─────────────────────────────────────────────────
function toast(msg, isError = false) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.className = `fixed bottom-6 right-6 z-[200] px-5 py-3 rounded-lg shadow-xl text-sm font-semibold text-white transition-all ${isError ? "bg-error" : "cta-gradient"}`;
  el.classList.remove("hidden");
  setTimeout(() => el.classList.add("hidden"), 3000);
}

// ── Modal helpers ─────────────────────────────────────────
function openModal(id) {
  const m = document.getElementById(id);
  m.classList.remove("hidden");
  m.classList.add("flex");
}
function closeModal(id) {
  const m = document.getElementById(id);
  m.classList.add("hidden");
  m.classList.remove("flex");
}
function openNewSubjectModal() { openModal("modal-subject"); }
function openNewLessonModal()  { openModal("modal-lesson"); }

// Close modal on backdrop click
document.querySelectorAll('[id^="modal-"]').forEach(modal => {
  modal.addEventListener("click", e => { if (e.target === modal) closeModal(modal.id); });
});

// ── API helpers ───────────────────────────────────────────
// All calls go through Express, which calls Supabase / Gemini
async function api(method, path, body) {
  const opts = { method, headers: { "Content-Type": "application/json" } };
  if (body) opts.body = JSON.stringify(body);
  const res = await fetch(`/api${path}`, opts);
  const json = await res.json();
  if (!json.success) throw new Error(json.error || "API error");
  return json.data;
}

// ── Subjects ──────────────────────────────────────────────
async function loadSubjects() {
  const grid = document.getElementById("subjects-grid");
  // Show skeletons while loading
  grid.innerHTML = `
    <div class="skeleton h-40 rounded-xl"></div>
    <div class="skeleton h-40 rounded-xl"></div>
    <div class="skeleton h-40 rounded-xl"></div>
  `;

  try {
    const subjects = await api("GET", "/subjects");

    if (!subjects.length) {
      grid.innerHTML = `
        <div class="col-span-full text-center py-20">
          <span class="material-symbols-outlined text-6xl text-on-surface-variant/30 block mb-4">school</span>
          <p class="font-headline text-lg font-bold text-on-surface-variant">No subjects yet</p>
          <p class="text-sm text-on-surface-variant mt-1">Create your first subject to get started.</p>
        </div>`;
      return;
    }

    grid.innerHTML = subjects.map(s => `
      <button onclick="openSubject('${s.id}', '${escHtml(s.title)}', '${escHtml(s.emoji || "📚")}', '${escHtml(s.description || "")}')"
        class="bg-surface-container-lowest rounded-xl border border-outline-variant/20 p-6 text-left hover:shadow-lg hover:border-secondary/30 transition-all group cursor-pointer">
        <div class="text-4xl mb-4">${s.emoji || "📚"}</div>
        <h3 class="font-headline text-lg font-bold text-on-background group-hover:text-secondary transition-colors">${escHtml(s.title)}</h3>
        <p class="text-sm text-on-surface-variant mt-1 line-clamp-2">${escHtml(s.description || "")}</p>
        <div class="flex items-center gap-1 mt-4 text-xs text-on-surface-variant/60">
          <span class="material-symbols-outlined text-sm">arrow_forward</span>
          View Lessons
        </div>
      </button>
    `).join("");
  } catch (err) {
    grid.innerHTML = `<p class="col-span-full text-error text-center py-10">Failed to load subjects: ${err.message}</p>`;
    toast("Failed to load subjects", true);
  }
}

function openSubject(id, title, emoji, description) {
  state.currentSubject = { id, title, emoji, description };
  document.getElementById("lesson-subject-label").textContent = emoji + " Subject";
  document.getElementById("lesson-subject-title").textContent = title;
  showPage("lessons");
}

async function createSubject() {
  const title = document.getElementById("subject-title").value.trim();
  const emoji = document.getElementById("subject-emoji").value.trim() || "📚";
  const description = document.getElementById("subject-description").value.trim();

  if (!title) { toast("Subject title is required", true); return; }

  try {
    await api("POST", "/subjects", { title, emoji, description });
    closeModal("modal-subject");
    document.getElementById("subject-title").value = "";
    document.getElementById("subject-description").value = "";
    document.getElementById("subject-emoji").value = "📚";
    toast("Subject created!");
    loadSubjects();
  } catch (err) {
    toast("Error: " + err.message, true);
  }
}

// ── Lessons ───────────────────────────────────────────────
async function loadLessons(subjectId) {
  const list = document.getElementById("lessons-list");
  list.innerHTML = `
    <div class="skeleton h-20 rounded-xl"></div>
    <div class="skeleton h-20 rounded-xl"></div>
    <div class="skeleton h-20 rounded-xl"></div>
  `;

  try {
    const lessons = await api("GET", `/lessons?subjectId=${subjectId}`);

    if (!lessons.length) {
      list.innerHTML = `
        <div class="text-center py-20">
          <span class="material-symbols-outlined text-6xl text-on-surface-variant/30 block mb-4">menu_book</span>
          <p class="font-headline text-lg font-bold text-on-surface-variant">No lessons yet</p>
          <p class="text-sm text-on-surface-variant mt-1">Add your first lesson to start learning with AI.</p>
        </div>`;
      return;
    }

    list.innerHTML = lessons.map(l => `
      <button onclick="openLesson('${l.id}', '${escHtml(l.title)}', \`${escHtml(l.notes || "")}\`)"
        class="w-full bg-surface-container-lowest rounded-xl border border-outline-variant/20 px-6 py-5 flex items-center gap-4 text-left hover:shadow-md hover:border-secondary/30 transition-all group cursor-pointer">
        <div class="w-10 h-10 bg-secondary-fixed rounded-lg flex items-center justify-center shrink-0">
          <span class="material-symbols-outlined text-secondary text-xl">menu_book</span>
        </div>
        <div class="flex-1 min-w-0">
          <h3 class="font-headline font-bold text-on-background group-hover:text-secondary transition-colors">${escHtml(l.title)}</h3>
          <p class="text-xs text-on-surface-variant mt-0.5">${l.notes ? l.notes.substring(0, 80) + "…" : "No notes yet"}</p>
        </div>
        <span class="material-symbols-outlined text-on-surface-variant group-hover:text-secondary transition-colors">chevron_right</span>
      </button>
    `).join("");
  } catch (err) {
    list.innerHTML = `<p class="text-error text-center py-10">Failed to load lessons: ${err.message}</p>`;
    toast("Failed to load lessons", true);
  }
}

function openLesson(id, title, notes) {
  state.currentLesson = { id, title, notes, subject_id: state.currentSubject?.id };

  // Populate workspace
  document.getElementById("notes-textarea").value = notes || "";
  document.getElementById("ws-lesson-title-breadcrumb").textContent = title;
  document.getElementById("ws-subject-breadcrumb").textContent = state.currentSubject?.title || "Lessons";

  // Reset AI output panel
  resetOutputPanel();
  showPage("workspace");
}

async function createLesson() {
  const title = document.getElementById("lesson-title-input").value.trim();
  if (!title) { toast("Lesson title is required", true); return; }
  if (!state.currentSubject) { toast("No subject selected", true); return; }

  try {
    await api("POST", "/lessons", { subject_id: state.currentSubject.id, title });
    closeModal("modal-lesson");
    document.getElementById("lesson-title-input").value = "";
    toast("Lesson created!");
    loadLessons(state.currentSubject.id);
  } catch (err) {
    toast("Error: " + err.message, true);
  }
}

// ── Save notes ────────────────────────────────────────────
async function saveNotes() {
  if (!state.currentLesson) { toast("No lesson open", true); return; }
  const notes = document.getElementById("notes-textarea").value;
  try {
    await api("PUT", `/lessons/${state.currentLesson.id}`, {
      title: state.currentLesson.title,
      notes,
    });
    state.currentLesson.notes = notes;
    toast("Notes saved!");
  } catch (err) {
    toast("Save failed: " + err.message, true);
  }
}

// ── AI Analysis ───────────────────────────────────────────
function getSelectedMode() {
  return document.querySelector('input[name="ai-mode"]:checked')?.value || "analyze";
}

async function runAnalysis() {
  const notes = document.getElementById("notes-textarea").value.trim();
  if (!notes || notes.length < 10) {
    toast("Please paste at least a sentence of notes.", true);
    return;
  }

  showLoadingState();

  try {
    const mode = getSelectedMode();
    // POST to Express → geminiService → Gemini API
    // The notes string is injected into the AI prompt inside geminiService.js
    const res = await fetch(`/api/ai/${mode}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        notes,
        lessonId: state.currentLesson?.id || null,
        subjectTitle: state.currentSubject?.title || "General",
      }),
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.error);

    renderAIOutput(json.data, mode);
  } catch (err) {
    hideLoadingState();
    toast("AI Error: " + err.message, true);
  }
}

// Demo page (no lesson context)
async function runDemoAnalysis() {
  const notes = document.getElementById("demo-textarea").value.trim();
  if (!notes || notes.length < 10) {
    toast("Please paste some notes first.", true);
    return;
  }

  const btn = document.querySelector("#page-demo button");
  btn.disabled = true;
  btn.innerHTML = `<span class="material-symbols-outlined text-xl spin">autorenew</span> Analyzing…`;
  document.getElementById("demo-output").innerHTML = `
    <div class="skeleton h-32 rounded-xl"></div>
    <div class="skeleton h-48 rounded-xl"></div>
  `;

  try {
    const res = await fetch("/api/ai/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ notes, subjectTitle: "General" }),
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.error);

    document.getElementById("demo-output").innerHTML = buildOutputHTML(json.data, "analyze");
    attachQuizHandlers(document.getElementById("demo-output"), json.data.quiz || []);
  } catch (err) {
    document.getElementById("demo-output").innerHTML = `<p class="text-error text-center">${err.message}</p>`;
    toast("AI Error: " + err.message, true);
  } finally {
    btn.disabled = false;
    btn.innerHTML = `<span class="material-symbols-outlined text-xl">auto_awesome</span> Analyze with Gemini AI`;
  }
}

// ── Output rendering ──────────────────────────────────────
function resetOutputPanel() {
  document.getElementById("ai-empty-state").classList.remove("hidden");
  document.getElementById("ai-loading-state").classList.add("hidden");
  document.getElementById("ai-results").classList.add("hidden");
  state.quizAnswers = [];
  state.quizScore = { correct: 0, total: 0 };
}

function showLoadingState() {
  document.getElementById("ai-empty-state").classList.add("hidden");
  document.getElementById("ai-results").classList.add("hidden");
  document.getElementById("ai-loading-state").classList.remove("hidden");

  const btn = document.getElementById("analyze-btn");
  btn.disabled = true;
  btn.innerHTML = `<span class="material-symbols-outlined text-xl spin">autorenew</span> Analyzing…`;
}

function hideLoadingState() {
  document.getElementById("ai-loading-state").classList.add("hidden");
  const btn = document.getElementById("analyze-btn");
  btn.disabled = false;
  btn.innerHTML = `<span class="material-symbols-outlined text-xl">auto_awesome</span> Analyze with AI`;
}

function renderAIOutput(data, mode) {
  hideLoadingState();

  // Determine which panels to show based on mode
  const showSummary     = !!data.summary;
  const showExplanation = !!data.explanation;
  const showTerms       = data.keyTerms && data.keyTerms.length;
  const showQuiz        = data.quiz && data.quiz.length;

  // Summary
  if (showSummary) {
    document.getElementById("output-summary").textContent = data.summary;
    document.getElementById("badge-difficulty").textContent = data.difficulty || "";
    document.getElementById("badge-readtime").textContent = data.estimatedReadTime ? `⏱ ${data.estimatedReadTime}` : "";
    document.getElementById("panel-summary").classList.remove("hidden");
  } else {
    document.getElementById("panel-summary").classList.add("hidden");
  }

  // Explanation
  if (showExplanation) {
    const el = document.getElementById("output-explanation");
    el.innerHTML = data.explanation
      .split("\n\n")
      .filter(p => p.trim())
      .map(p => `<p>${escHtml(p.trim())}</p>`)
      .join("");
    document.getElementById("panel-explanation").classList.remove("hidden");
  } else {
    document.getElementById("panel-explanation").classList.add("hidden");
  }

  // Key Terms
  if (showTerms) {
    document.getElementById("output-terms").innerHTML = data.keyTerms.map(t => `
      <div class="bg-surface-container-low rounded-lg p-3">
        <p class="font-semibold text-sm text-secondary mb-1">${escHtml(t.term)}</p>
        <p class="text-xs text-on-surface-variant leading-relaxed">${escHtml(t.definition)}</p>
      </div>
    `).join("");
    document.getElementById("panel-terms").classList.remove("hidden");
  } else {
    document.getElementById("panel-terms").classList.add("hidden");
  }

  // Quiz
  if (showQuiz) {
    renderQuiz(data.quiz, document.getElementById("output-quiz"));
    document.getElementById("panel-quiz").classList.remove("hidden");
  } else {
    document.getElementById("panel-quiz").classList.add("hidden");
  }

  document.getElementById("ai-results").classList.remove("hidden");
}

// ── Quiz rendering & interactivity ────────────────────────
function renderQuiz(questions, container) {
  state.quizScore = { correct: 0, total: questions.length };
  state.quizAnswers = new Array(questions.length).fill(null);

  container.innerHTML = questions.map((q, qi) => `
    <div class="quiz-question" data-index="${qi}">
      <p class="font-semibold text-sm text-on-background mb-3">
        <span class="font-bold text-secondary mr-1">Q${qi + 1}.</span> ${escHtml(q.question)}
      </p>
      <div class="space-y-2" data-correct="${q.answer}">
        ${q.options.map((opt, oi) => `
          <div class="quiz-option border border-outline-variant/30 rounded-lg px-4 py-2.5 text-sm text-on-surface"
               data-qi="${qi}" data-letter="${opt.charAt(0)}" onclick="selectOption(this)">
            ${escHtml(opt)}
          </div>
        `).join("")}
      </div>
      <div class="quiz-rationale hidden mt-3 px-4 py-3 bg-surface-container rounded-lg text-xs text-on-surface-variant leading-relaxed">
        <span class="font-bold text-on-background">Rationale: </span>${escHtml(q.rationale || "")}
      </div>
    </div>
  `).join("<hr class='border-outline-variant/20'>");
}

function selectOption(el) {
  const qi = parseInt(el.dataset.qi);
  // Already answered?
  if (state.quizAnswers[qi] !== null) return;

  const optionsContainer = el.parentElement;
  const correctLetter = optionsContainer.dataset.correct;
  const chosenLetter = el.dataset.letter;

  state.quizAnswers[qi] = chosenLetter;

  // Mark all options
  optionsContainer.querySelectorAll(".quiz-option").forEach(opt => {
    if (opt.dataset.letter === correctLetter) {
      opt.classList.add("correct");
    } else if (opt.dataset.letter === chosenLetter) {
      opt.classList.add("wrong");
    }
    opt.style.cursor = "default";
  });

  // Show rationale
  const rationale = optionsContainer.nextElementSibling;
  if (rationale && rationale.classList.contains("quiz-rationale")) {
    rationale.classList.remove("hidden");
  }

  if (chosenLetter === correctLetter) state.quizScore.correct++;

  // Update score badge after all answered
  const answered = state.quizAnswers.filter(a => a !== null).length;
  if (answered === state.quizScore.total) {
    const badge = document.getElementById("quiz-score-badge");
    if (badge) {
      badge.textContent = `Score: ${state.quizScore.correct}/${state.quizScore.total}`;
      badge.classList.remove("hidden");
    }
  }
}

function attachQuizHandlers(container, quiz) {
  // For demo page — handlers attached inline via onclick in renderQuiz
}

// ── Helpers ───────────────────────────────────────────────
function escHtml(str) {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

// Build raw HTML for demo page output (same structure as workspace panels)
function buildOutputHTML(data, mode) {
  let html = "";

  if (data.summary) {
    html += `
    <div class="bg-secondary-fixed/40 border border-secondary/20 rounded-xl p-6 fade-up mb-4">
      <div class="flex items-center gap-3 mb-3">
        <span class="material-symbols-outlined text-secondary">summarize</span>
        <h3 class="font-headline font-bold text-on-background">Summary</h3>
        ${data.difficulty ? `<span class="ml-auto px-2 py-0.5 text-xs font-bold rounded-full bg-secondary text-white">${escHtml(data.difficulty)}</span>` : ""}
      </div>
      <p class="text-on-surface leading-relaxed text-sm">${escHtml(data.summary)}</p>
    </div>`;
  }

  if (data.explanation) {
    html += `
    <div class="bg-surface-container-lowest border border-outline-variant/30 rounded-xl p-6 shadow-sm fade-up mb-4">
      <div class="flex items-center gap-3 mb-4">
        <span class="material-symbols-outlined text-secondary">psychology</span>
        <h3 class="font-headline font-bold text-on-background">Explanation</h3>
      </div>
      <div class="text-on-surface leading-relaxed text-sm space-y-3">
        ${data.explanation.split("\n\n").filter(p => p.trim()).map(p => `<p>${escHtml(p.trim())}</p>`).join("")}
      </div>
    </div>`;
  }

  if (data.keyTerms?.length) {
    html += `
    <div class="bg-surface-container-lowest border border-outline-variant/30 rounded-xl p-6 shadow-sm fade-up mb-4">
      <div class="flex items-center gap-3 mb-4">
        <span class="material-symbols-outlined text-secondary">key</span>
        <h3 class="font-headline font-bold text-on-background">Key Terms</h3>
      </div>
      <div class="grid sm:grid-cols-2 gap-3">
        ${data.keyTerms.map(t => `
          <div class="bg-surface-container-low rounded-lg p-3">
            <p class="font-semibold text-sm text-secondary mb-1">${escHtml(t.term)}</p>
            <p class="text-xs text-on-surface-variant leading-relaxed">${escHtml(t.definition)}</p>
          </div>
        `).join("")}
      </div>
    </div>`;
  }

  if (data.quiz?.length) {
    html += `
    <div class="bg-surface-container-lowest border border-outline-variant/30 rounded-xl p-6 shadow-sm fade-up mb-4">
      <div class="flex items-center gap-3 mb-4">
        <span class="material-symbols-outlined text-secondary">quiz</span>
        <h3 class="font-headline font-bold text-on-background">Mini Quiz</h3>
      </div>
      <div class="space-y-6">
        ${data.quiz.map((q, qi) => `
          <div class="quiz-question" data-index="${qi}">
            <p class="font-semibold text-sm text-on-background mb-3">
              <span class="font-bold text-secondary mr-1">Q${qi + 1}.</span> ${escHtml(q.question)}
            </p>
            <div class="space-y-2" data-correct="${q.answer}">
              ${q.options.map(opt => `
                <div class="quiz-option border border-outline-variant/30 rounded-lg px-4 py-2.5 text-sm text-on-surface"
                     data-qi="${qi}" data-letter="${opt.charAt(0)}" onclick="selectOption(this)">
                  ${escHtml(opt)}
                </div>
              `).join("")}
            </div>
            <div class="quiz-rationale hidden mt-3 px-4 py-3 bg-surface-container rounded-lg text-xs text-on-surface-variant leading-relaxed">
              <span class="font-bold text-on-background">Rationale: </span>${escHtml(q.rationale || "")}
            </div>
          </div>
          ${qi < data.quiz.length - 1 ? "<hr class='border-outline-variant/20'>" : ""}
        `).join("")}
      </div>
    </div>`;
    // Initialize quiz state for demo
    state.quizAnswers = new Array(data.quiz.length).fill(null);
    state.quizScore = { correct: 0, total: data.quiz.length };
  }

  return html || "<p class='text-on-surface-variant text-center py-8'>No output generated.</p>";
}

// ── Init ──────────────────────────────────────────────────
document.addEventListener("DOMContentLoaded", () => {
  console.log("🎨 The Intelligent Canvas loaded");
});
