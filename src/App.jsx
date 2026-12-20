
import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { jsPDF } from "jspdf";
import { extractPDFText } from "./pdfReader";
import { selectImportantQuestions } from "./questionAnalyzer";

import {
  BookOpen,
  BrainCircuit,
  UploadCloud,
  FileText,
  Sparkles,
  ChevronRight,
  Settings,
  Clock3,
  ShieldCheck,
  Zap,
  Menu,
  X,
  Plus,
  Target,
  CheckCircle2,
  Layers,
  Download
} from "lucide-react";

import "./App.css";

// Render backend URL
const API_URL = "https://smart-study-soew.onrender.com";

// Detect numbered questions from PDF
function extractQuestions(text) {
  if (!text || !text.trim()) return [];

  const cleanText = text
    .replace(/\r/g, " ")
    .replace(/\n/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const markerRegex =
    /(?:^|\s)(?:(?:question|q)\s*\.?\s*)?(\d{1,3})\s*[.)\-:]\s+|(?:^|\s)\((\d{1,3})\)\s+/gi;

  const matches = [...cleanText.matchAll(markerRegex)];
  const questions = [];

  for (let i = 0; i < matches.length; i++) {
    const match = matches[i];
    const start = match.index + match[0].length;
    const end =
      i + 1 < matches.length
        ? matches[i + 1].index
        : cleanText.length;

    const question = cleanText.slice(start, end).trim();

    if (
      question.length >= 15 &&
      !/^(page|unit|module)\s+\d+/i.test(question)
    ) {
      questions.push(question);
    }
  }

  const uniqueQuestions = [];
  const seen = new Set();

  for (const question of questions) {
    const key = question.toLowerCase().replace(/\s+/g, " ");

    if (!seen.has(key)) {
      seen.add(key);
      uniqueQuestions.push(question);
    }
  }

  return uniqueQuestions;
}

// Clean Markdown formatting for PDF
function cleanMarkdown(text) {
  return String(text || "")
    .replace(/\*\*(.*?)\*\*/g, "$1")
    .replace(/\*(.*?)\*/g, "$1")
    .replace(/__(.*?)__/g, "$1")
    .replace(/`(.*?)`/g, "$1")
    .replace(/^#{1,6}\s*/gm, "")
    .replace(/^\s*[-*]\s+/gm, "• ")
    .replace(/^\s*\d+\.\s+/gm, "• ")
    .replace(/[ \t]+/g, " ")
    .trim();
}

// Generate complete study PDF
function downloadStudyPDF(questions, answers, mode) {
  const completedQuestions = questions.filter(
    question => answers[question]
  );

  if (completedQuestions.length === 0) {
    alert("Please generate at least one answer before downloading.");
    return;
  }

  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4"
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  const margin = 18;
  const contentWidth = pageWidth - margin * 2;

  let y = 20;

  function checkPage(height = 10) {
    if (y + height > pageHeight - 18) {
      doc.addPage();
      y = 20;
    }
  }

  function writeText(text, options = {}) {
    const {
      fontSize = 11,
      bold = false,
      color = [45, 45, 55],
      spacing = 6,
      indent = 0
    } = options;

    doc.setFont("helvetica", bold ? "bold" : "normal");
    doc.setFontSize(fontSize);
    doc.setTextColor(...color);

    const lines = doc.splitTextToSize(
      text,
      contentWidth - indent
    );

    for (const line of lines) {
      checkPage(spacing + 2);
      doc.text(line, margin + indent, y);
      y += spacing;
    }

    y += 2;
  }

  // PDF heading
  doc.setFillColor(31, 27, 55);
  doc.rect(0, 0, pageWidth, 47, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(23);
  doc.text("SMART STUDY", margin, 20);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.text(
    mode === "important"
      ? "IMPORTANT QUESTIONS & ANSWERS"
      : "FULL QUESTION BANK & ANSWERS",
    margin,
    30
  );

  doc.setFontSize(9);
  doc.text(
    `Generated on: ${new Date().toLocaleDateString("en-IN")}`,
    margin,
    39
  );

  y = 59;

  writeText("STUDY MATERIAL", {
    fontSize: 15,
    bold: true,
    color: [100, 70, 190],
    spacing: 8
  });

  writeText(
    `Total questions: ${completedQuestions.length}`,
    { fontSize: 10 }
  );

  y += 5;

  completedQuestions.forEach((question, index) => {
    checkPage(30);

    doc.setFillColor(241, 237, 251);
    doc.roundedRect(
      margin,
      y - 5,
      contentWidth,
      12,
      2,
      2,
      "F"
    );

    writeText(`Q${index + 1}. ${cleanMarkdown(question)}`, {
      fontSize: 12,
      bold: true,
      color: [75, 48, 145],
      spacing: 7
    });

    writeText("ANSWER", {
      fontSize: 10,
      bold: true,
      color: [105, 75, 175],
      spacing: 6
    });

    const answer = cleanMarkdown(answers[question]);

    const paragraphs = answer
      .split(/\n+/)
      .map(line => line.trim())
      .filter(Boolean);

    paragraphs.forEach(paragraph => {
      const isBullet = paragraph.startsWith("•");

      writeText(paragraph, {
        fontSize: 10.5,
        color: [45, 45, 55],
        spacing: 5.5,
        indent: isBullet ? 3 : 0
      });
    });

    y += 7;
  });

  // Page numbers
  const totalPages = doc.internal.getNumberOfPages();

  for (let page = 1; page <= totalPages; page++) {
    doc.setPage(page);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(130, 130, 140);

    doc.text(
      `SMART STUDY | Page ${page} of ${totalPages}`,
      pageWidth / 2,
      pageHeight - 8,
      { align: "center" }
    );
  }

  doc.save(
    mode === "important"
      ? "Smart-Study-Important-Questions.pdf"
      : "Smart-Study-Full-Questions.pdf"
  );
}

export default function App() {
  const [mode, setMode] = useState("important");

  const [questionFile, setQuestionFile] = useState(null);
  const [notesFile, setNotesFile] = useState(null);

  const [pdfText, setPdfText] = useState("");
  const [notesText, setNotesText] = useState("");

  const [pdfStatus, setPdfStatus] = useState("");
  const [questionStatus, setQuestionStatus] = useState("");

  const [questions, setQuestions] = useState([]);

  const [provider, setProvider] = useState("Gemini");
  const [menuOpen, setMenuOpen] = useState(false);

  const [answers, setAnswers] = useState({});
  const [loading, setLoading] = useState({});
  const [answerError, setAnswerError] = useState("");

  const importantQuestions = selectImportantQuestions(questions);

  const displayedQuestions =
    mode === "important" ? importantQuestions : questions;

  const completedCount = displayedQuestions.filter(
    question => answers[question]
  ).length;

  // Read Question Bank PDF
  useEffect(() => {
    if (!questionFile) {
      setPdfText("");
      setPdfStatus("");
      setQuestions([]);
      setQuestionStatus("");
      setAnswers({});
      return;
    }

    let cancelled = false;

    async function readPDF() {
      try {
        setPdfText("");
        setQuestions([]);
        setAnswers({});
        setQuestionStatus("");
        setPdfStatus("Reading PDF...");

        const text = await extractPDFText(questionFile);

        if (cancelled) return;

        setPdfText(text);

        if (!text) {
          setPdfStatus("No readable text found in PDF.");
          setQuestionStatus("Please upload a text-based PDF.");
          return;
        }

        setPdfStatus("PDF extracted successfully!");

        const extractedQuestions = extractQuestions(text);

        setQuestions(extractedQuestions);

        setQuestionStatus(
          extractedQuestions.length > 0
            ? `${extractedQuestions.length} questions detected!`
            : "No questions detected. PDF numbering may need adjustment."
        );
      } catch (error) {
        if (cancelled) return;

        setPdfText("");
        setQuestions([]);
        setPdfStatus("PDF reading failed: " + error.message);
      }
    }

    readPDF();

    return () => {
      cancelled = true;
    };
  }, [questionFile]);

  // Read Subject Notes PDF
  useEffect(() => {
    if (!notesFile) {
      setNotesText("");
      return;
    }

    let cancelled = false;

    async function readNotes() {
      try {
        setNotesText("");

        const text = await extractPDFText(notesFile);

        if (!cancelled) {
          setNotesText(text);
        }
      } catch (error) {
        if (!cancelled) {
          console.error("Notes PDF error:", error);
          setNotesText("");
        }
      }
    }

    readNotes();

    return () => {
      cancelled = true;
    };
  }, [notesFile]);

  // Generate answer using deployed Gemini backend
  async function generateAnswer(question) {
    if (provider !== "Gemini") {
      setAnswerError(
        "Currently only Gemini is connected. Select Gemini to generate answers."
      );
      return;
    }

    setAnswerError("");

    setLoading(previous => ({
      ...previous,
      [question]: true
    }));

    try {
      const response = await fetch(
        `${API_URL}/api/generate-answer`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            question,
            notes: notesText
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "Answer generation failed."
        );
      }

      if (!data.answer) {
        throw new Error("Gemini returned an empty answer.");
      }

      setAnswers(previous => ({
        ...previous,
        [question]: data.answer
      }));

    } catch (error) {
      setAnswerError(
        error.message || "Something went wrong. Please try again."
      );
    } finally {
      setLoading(previous => ({
        ...previous,
        [question]: false
      }));
    }
  }

  // PDF Upload Card
  const UploadCard = ({
    title,
    subtitle,
    file,
    setFile,
    required
  }) => (
    <label className="upload-card">
      <input
        type="file"
        accept=".pdf,application/pdf"
        hidden
        onChange={(e) =>
          setFile(e.target.files?.[0] || null)
        }
      />

      <div className="upload-icon">
        <UploadCloud size={23} />
      </div>

      <div className="upload-info">
        <strong>
          {title} {required && <span className="required">*</span>}
        </strong>

        <p>{file ? file.name : subtitle}</p>

        <small>
          {file
            ? "PDF selected successfully"
            : "PDF format · Click to browse"}
        </small>
      </div>

      <span className="upload-action">
        {file ? "Change" : <Plus size={19} />}
      </span>
    </label>
  );

  return (
    <div className="app-shell">

      {/* SIDEBAR */}
      <aside className={`sidebar ${menuOpen ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-icon">
            <BrainCircuit size={25} />
          </div>

          <div>
            <b>smart<span>study.</span></b>
            <small>AI LEARNING SPACE</small>
          </div>

          <button
            className="mobile-close"
            onClick={() => setMenuOpen(false)}
          >
            <X />
          </button>
        </div>

        <div className="side-label">WORKSPACE</div>

        <button className="nav-item active">
          <BookOpen size={19} /> Study workspace
        </button>

        <button className="nav-item">
          <FileText size={19} /> My documents
        </button>

        <button className="nav-item">
          <Clock3 size={19} /> Recent sessions
        </button>

        <div className="side-label tools-label">PREFERENCES</div>

        <button className="nav-item">
          <Settings size={19} /> Settings
        </button>

        <div className="sidebar-bottom">
          <div className="pro-card">
            <Sparkles size={20} />
            <b>Study smarter with AI</b>
            <p>Turn your notes into exam-ready answers.</p>
          </div>

          <div className="profile">
            <div className="avatar">S</div>

            <div>
              <b>Student workspace</b>
              <small>Ready to learn</small>
            </div>

            <ShieldCheck size={17} />
          </div>
        </div>
      </aside>

      {/* MAIN AREA */}
      <main className="main-area">

        <header className="topbar">
          <button
            className="mobile-menu"
            onClick={() => setMenuOpen(true)}
          >
            <Menu />
          </button>

          <div className="breadcrumb">
            Workspace <ChevronRight size={15} />
            <b>Smart Study</b>
          </div>

          <div className="top-right">
            <span className="status-dot" /> AI SYSTEM ONLINE
          </div>
        </header>

        <div className="content">

          {/* HERO */}
          <motion.section
            className="hero"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <div className="hero-text">
              <div className="eyebrow">
                <Sparkles size={14} /> YOUR PERSONAL AI STUDY PARTNER
              </div>

              <h1>
                Learn smarter.<br />
                <span>Prepare better.</span>
              </h1>

              <p>
                Upload your question bank and notes. Let AI turn them into
                clear, structured, exam-ready answers.
              </p>

              <div className="hero-points">
                <span><Zap size={15} /> AI-powered answers</span>
                <span><ShieldCheck size={15} /> Notes-first approach</span>
              </div>
            </div>

            <div className="hero-art">
              <div className="orbit orbit-one" />
              <div className="orbit orbit-two" />

              <div className="brain-glow">
                <BrainCircuit size={76} />
              </div>

              <div className="floating-tag tag-one">
                <FileText size={16} /> PDF analysis
              </div>

              <div className="floating-tag tag-two">
                <Sparkles size={16} /> Smart answers
              </div>
            </div>
          </motion.section>

          {/* STEP 01 */}
          <section className="section-heading">
            <div>
              <span className="step-label">STEP 01</span>
              <h2>Set up your study session</h2>

              <p>
                Upload your study material and choose how you want to prepare.
              </p>
            </div>

            <span className="secure-label">
              <ShieldCheck size={15} /> Secure study workspace
            </span>
          </section>

          <section className="workspace-grid">

            {/* UPLOAD PANEL */}
            <div className="panel upload-panel">

              <div className="panel-title">
                <div className="title-icon">
                  <UploadCloud />
                </div>

                <div>
                  <h3>Upload your PDFs</h3>
                  <p>Start with your question bank.</p>
                </div>
              </div>

              <UploadCard
                title="Question Bank"
                subtitle="Upload questions PDF"
                file={questionFile}
                setFile={setQuestionFile}
                required
              />

              {pdfStatus && (
                <div className="info-strip">
                  <FileText size={17} />
                  <p>{pdfStatus}</p>
                </div>
              )}

              {questionStatus && (
                <div className="info-strip">
                  <CheckCircle2 size={17} />
                  <p>{questionStatus}</p>
                </div>
              )}

              <div className="notes-heading">
                <b>Subject Notes</b>
                <span>OPTIONAL</span>
              </div>

              <UploadCard
                title="Reference Notes"
                subtitle="Upload notes PDF (optional)"
                file={notesFile}
                setFile={setNotesFile}
              />

              <div className="info-strip">
                <Sparkles size={17} />

                <p>
                  {notesFile
                    ? notesText
                      ? "Notes PDF extracted successfully. Gemini will use this content."
                      : "Reading your notes PDF..."
                    : "No notes uploaded. Gemini will use general knowledge."}
                </p>
              </div>
            </div>

            {/* SETTINGS PANEL */}
            <div className="panel settings-panel">

              <div className="panel-title">
                <div className="title-icon purple">
                  <Target />
                </div>

                <div>
                  <h3>Choose your study mode</h3>
                  <p>Prepare according to your needs.</p>
                </div>
              </div>

              <button
                onClick={() => setMode("important")}
                className={`study-mode-card ${
                  mode === "important" ? "mode-active" : ""
                }`}
              >
                <div className="study-mode-icon">
                  <Target size={23} />
                </div>

                <div className="study-mode-info">
                  <b>Important Questions</b>

                  <small>
                    Select a shorter set of questions for quick preparation.
                  </small>

                  <span className="mode-tag">
                    QUICK EXAM PREPARATION
                  </span>
                </div>

                {mode === "important" && (
                  <CheckCircle2 className="mode-check" />
                )}
              </button>

              <button
                onClick={() => setMode("full")}
                className={`study-mode-card ${
                  mode === "full" ? "mode-active" : ""
                }`}
              >
                <div className="study-mode-icon full-icon">
                  <Layers size={23} />
                </div>

                <div className="study-mode-info">
                  <b>Full PDF Questions & Answers</b>

                  <small>
                    Include every detected question from your PDF.
                  </small>

                  <span className="mode-tag full-tag">
                    COMPLETE PREPARATION
                  </span>
                </div>

                {mode === "full" && (
                  <CheckCircle2 className="mode-check" />
                )}
              </button>

              <div className="selection-note">
                <Sparkles size={16} />

                {mode === "important"
                  ? "Currently selects approximately 55% of detected questions. This is not yet AI exam prediction."
                  : "All detected questions from your question bank will be included."}
              </div>

              <div className="field-label provider-label">
                AI PROVIDER
              </div>

              <div className="provider-options">
                {["Gemini", "ChatGPT"].map((item) => (
                  <button
                    key={item}
                    onClick={() => setProvider(item)}
                    className={`provider ${
                      provider === item ? "provider-active" : ""
                    }`}
                  >
                    <span className="provider-symbol">
                      {item === "Gemini" ? "✦" : "◉"}
                    </span>

                    {item}

                    {provider === item && (
                      <span className="provider-check">✓</span>
                    )}
                  </button>
                ))}
              </div>

              <div className="provider-note">
                Gemini is currently connected. ChatGPT integration is not configured yet.
              </div>
            </div>
          </section>

          {/* DETECTED QUESTIONS AND ANSWERS */}
          {questions.length > 0 && (
            <section
              className="panel"
              style={{
                marginTop: "24px",
                padding: "24px"
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: "14px",
                  marginBottom: "20px"
                }}
              >
                <div>
                  <h3 style={{ margin: 0 }}>
                    {mode === "important"
                      ? `Important Questions (${importantQuestions.length})`
                      : `All Detected Questions (${questions.length})`}
                  </h3>

                  <p style={{ fontSize: "13px", opacity: 0.7 }}>
                    {completedCount} of {displayedQuestions.length} answers generated
                  </p>
                </div>

                <button
                  onClick={() =>
                    downloadStudyPDF(
                      displayedQuestions,
                      answers,
                      mode
                    )
                  }
                  disabled={completedCount === 0}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "9px",
                    padding: "12px 17px",
                    borderRadius: "9px",
                    border: "none",
                    background: "#7652d8",
                    color: "#fff",
                    fontWeight: "600",
                    cursor: completedCount === 0 ? "not-allowed" : "pointer",
                    opacity: completedCount === 0 ? 0.5 : 1
                  }}
                >
                  <Download size={18} />
                  Download PDF
                </button>
              </div>

              {answerError && (
                <div className="info-strip">
                  <FileText size={17} />
                  <p>{answerError}</p>
                </div>
              )}

              {displayedQuestions.map((question, index) => (
                <div
                  key={`${mode}-${question}`}
                  style={{
                    padding: "16px 0",
                    borderBottom: "1px solid #333"
                  }}
                >
                  <p>
                    <strong>{index + 1}. {question}</strong>
                  </p>

                  <button
                    onClick={() => generateAnswer(question)}
                    disabled={Boolean(loading[question])}
                    style={{
                      padding: "10px 16px",
                      marginTop: "8px",
                      borderRadius: "8px",
                      border: "none",
                      background: "#7652d8",
                      color: "#fff",
                      cursor: loading[question] ? "wait" : "pointer",
                      opacity: loading[question] ? 0.7 : 1
                    }}
                  >
                    {loading[question]
                      ? "Generating Answer..."
                      : answers[question]
                        ? "Regenerate Answer"
                        : "✦ Generate Answer"}
                  </button>

                  {answers[question] && (
                    <div
                      style={{
                        marginTop: "14px",
                        padding: "16px",
                        borderRadius: "10px",
                        background: "rgba(118,82,216,0.10)",
                        border: "1px solid rgba(118,82,216,0.35)",
                        lineHeight: 1.7,
                        whiteSpace: "pre-wrap"
                      }}
                    >
                      <strong>AI Generated Answer</strong>
                      <p>{answers[question]}</p>
                    </div>
                  )}
                </div>
              ))}
            </section>
          )}

          {/* ANSWER FORMAT */}
          <section className="answer-preview">

            <div>
              <div className="step-label">
                STEP 02 · ANSWER FORMAT
              </div>

              <h2>Answers made for exams.</h2>

              <p>
                Every answer follows a structured, easy-to-understand format.
              </p>
            </div>

            <div className="format-list">
              <span><b>01</b> Written theory and explanation</span>
              <span><b>02</b> Detailed key bullet points</span>
              <span><b>03</b> Diagrams & flowcharts when needed</span>
            </div>
          </section>

          <footer>
            <span>✦ SMART STUDY</span>
            <span>Built to make learning easier.</span>
          </footer>

        </div>
      </main>
    </div>
  );
}
