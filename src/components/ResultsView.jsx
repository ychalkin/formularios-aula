import { useState } from "react";

function evaluateSubmission(questions, answers, manualGrades = {}) {
    let autoEarned = 0;
    let autoPossible = 0;
    let manualEarned = 0;
    let manualPossible = 0;

    const details = questions.map((q, idx) => {
        const ans = answers[q.id];
        const qPoints = Number(q.points) || 1;

        if (q.type === "multiple_choice") {
            autoPossible += qPoints;
            const selectedOption = (q.options || []).find((opt) => opt.id === ans);
            const isCorrect = Boolean(selectedOption?.isCorrect) || ans === q.correctOptionId;
            const earned = isCorrect ? qPoints : 0;
            autoEarned += earned;

            return {
                questionId: q.id,
                questionNumber: idx + 1,
                prompt: q.prompt,
                type: q.type,
                isAuto: true,
                isCorrect,
                earnedPoints: earned,
                maxPoints: qPoints,
                displayAnswer: selectedOption?.text || "Sin responder",
            };
        }

        manualPossible += qPoints;
        const savedManual = manualGrades[q.id];
        const hasManualGrade = typeof savedManual === "number" && !Number.isNaN(savedManual);
        const earned = hasManualGrade ? Math.min(qPoints, Math.max(0, savedManual)) : 0;
        manualEarned += earned;

        let displayAnswer = "Sin responder";
        if (q.type === "short_text" || q.type === "long_text") {
            displayAnswer = ans || "Sin responder";
        } else if (q.type === "media_upload") {
            const parts = [];
            if (ans?.fileName) parts.push(`Archivo: ${ans.fileName}`);
            if (ans?.videoLink) parts.push(`Enlace de video: ${ans.videoLink}`);
            displayAnswer = parts.length > 0 ? parts.join(" | ") : "Sin archivo ni enlace";
        }

        return {
            questionId: q.id,
            questionNumber: idx + 1,
            prompt: q.prompt,
            type: q.type,
            isAuto: false,
            isReviewed: hasManualGrade,
            earnedPoints: earned,
            maxPoints: qPoints,
            displayAnswer,
            rawAnswer: ans,
        };
    });

    const totalPossible = autoPossible + manualPossible;
    const totalEarned = autoEarned + manualEarned;

    return {
        details,
        autoEarned,
        autoPossible,
        manualEarned,
        manualPossible,
        totalEarned,
        totalPossible,
    };
}

function exportSubmissionsToCsv(submissions, questions, institutionName) {
    const headers = [
        "Institucion",
        "Nombre completo",
        "Grado",
        "Seccion",
        "Fecha",
        "Puntos obtenidos",
        "Puntos totales",
    ];

    const rows = submissions.map((sub) => {
        const evaluation = evaluateSubmission(
            questions,
            sub.answers,
            sub.manualGrades
        );

        const cells = [
            institutionName || "",
            sub.studentInfo?.fullName || "",
            sub.studentInfo?.grade || "",
            sub.studentInfo?.section || "",
            sub.submittedAt || "",
            evaluation.totalEarned,
            evaluation.totalPossible,
        ];

        return cells
            .map((cell) => `"${String(cell).replaceAll('"', '""')}"`)
            .join(",");
    });

    const csvContent = "\uFEFF" + [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.download = "resultados-formularios-aula.csv";
    link.click();

    URL.revokeObjectURL(url);
}

export default function ResultsView({
    formData,
    submissions,
    latestSubmission,
    isTeacherAuthenticated,
    onUpdateManualGrade,
    onBackToForm,
}) {
    const [gradeFilter, setGradeFilter] = useState("");
    const [sectionFilter, setSectionFilter] = useState("");

    const filteredSubmissions = submissions.filter((sub) => {
        const matchGrade =
            !gradeFilter.trim() ||
            (sub.studentInfo?.grade || "")
                .toLowerCase()
                .includes(gradeFilter.trim().toLowerCase());
        const matchSection =
            !sectionFilter.trim() ||
            (sub.studentInfo?.section || "")
                .toLowerCase()
                .includes(sectionFilter.trim().toLowerCase());
        return matchGrade && matchSection;
    });

    const latestEval = latestSubmission
        ? evaluateSubmission(
            formData.questions,
            latestSubmission.answers,
            latestSubmission.manualGrades
        )
        : null;

    return (
        <div className="results-container">
            {latestSubmission && latestEval && (
                <section className="student-result-card">
                    <div className="result-header-row">
                        <div>
                            <span className="status-pill">Entrega registrada</span>
                            <h2 className="result-title">
                                Resultado de {latestSubmission.studentInfo.fullName || "Estudiante"}
                            </h2>
                            <p className="section-subtitle">
                                Grado: <strong>{latestSubmission.studentInfo.grade || "—"}</strong> | Sección:{" "}
                                <strong>{latestSubmission.studentInfo.section || "—"}</strong>
                            </p>
                        </div>

                        <div className="score-box">
                            <div className="score-main">
                                {latestEval.totalEarned} / {latestEval.totalPossible} pts
                            </div>
                            <div className="score-sub">
                                Automático: {latestEval.autoEarned}/{latestEval.autoPossible} pts
                            </div>
                        </div>
                    </div>

                    <div className="review-list">
                        {latestEval.details.map((item) => (
                            <div key={item.questionId} className="review-item">
                                <div className="review-item-top">
                                    <strong>
                                        Pregunta {item.questionNumber}: {item.prompt}
                                    </strong>
                                    <span className="points-pill">
                                        {item.isAuto
                                            ? `${item.earnedPoints}/${item.maxPoints} pts`
                                            : item.isReviewed
                                                ? `${item.earnedPoints}/${item.maxPoints} pts`
                                                : `Pendiente (${item.maxPoints} pts)`}
                                    </span>
                                </div>
                                <p className="review-answer">Respuesta: {item.displayAnswer}</p>
                            </div>
                        ))}
                    </div>

                    <div className="result-actions">
                        <button type="button" onClick={onBackToForm} className="secondary-btn">
                            Volver al formulario
                        </button>
                    </div>
                </section>
            )}

            <section className="teacher-results-card">
                <div className="result-header-row">
                    <div>
                        <h2 className="result-title">Resultados para el docente</h2>
                        <p className="section-subtitle">
                            Revisa entregas por grado y sección, inspecciona capturas/videos y asigna puntaje manual.
                        </p>
                    </div>

                    {isTeacherAuthenticated && (
                        <div className="filter-group">
                            <input
                                type="text"
                                value={gradeFilter}
                                onChange={(e) => setGradeFilter(e.target.value)}
                                placeholder="Filtrar por grado..."
                                className="text-input compact-input"
                            />
                            <input
                                type="text"
                                value={sectionFilter}
                                onChange={(e) => setSectionFilter(e.target.value)}
                                placeholder="Filtrar por sección..."
                                className="text-input compact-input"
                            />
                            <button
                                type="button"
                                onClick={() =>
                                    exportSubmissionsToCsv(
                                        filteredSubmissions,
                                        formData.questions,
                                        formData.institutionName
                                    )
                                }
                                className="primary-btn compact-btn"
                            >
                                Exportar CSV
                            </button>
                        </div>
                    )}
                </div>

                {!isTeacherAuthenticated ? (
                    <div className="locked-box">
                        <p>
                            El historial completo de todos los alumnos está protegido. Inicia sesión como docente en la barra superior para ver y calificar todas las entregas.
                        </p>
                    </div>
                ) : filteredSubmissions.length === 0 ? (
                    <p className="empty-state">Aún no hay entregas registradas con este filtro.</p>
                ) : (
                    <div className="submissions-stack">
                        {filteredSubmissions.map((sub) => {
                            const evaluation = evaluateSubmission(
                                formData.questions,
                                sub.answers,
                                sub.manualGrades
                            );

                            return (
                                <article key={sub.id} className="submission-card">
                                    <div className="submission-top">
                                        <div>
                                            <h4>{sub.studentInfo.fullName || "Sin nombre"}</h4>
                                            <span className="meta-line">
                                                Grado: {sub.studentInfo.grade || "—"} • Sección:{" "}
                                                {sub.studentInfo.section || "—"} • {sub.submittedAt}
                                            </span>
                                        </div>
                                        <span className="score-badge">
                                            Total: {evaluation.totalEarned} / {evaluation.totalPossible} pts
                                        </span>
                                    </div>

                                    <div className="submission-details">
                                        {evaluation.details.map((item) => (
                                            <div key={item.questionId} className="submission-q-row">
                                                <div className="submission-q-text">
                                                    <strong>
                                                        P{item.questionNumber}: {item.prompt}
                                                    </strong>
                                                    <p>{item.displayAnswer}</p>

                                                    {item.type === "media_upload" &&
                                                        item.rawAnswer?.fileDataUrl &&
                                                        item.rawAnswer?.fileType?.startsWith("image/") && (
                                                            <img
                                                                src={item.rawAnswer.fileDataUrl}
                                                                alt={`Entrega de ${sub.studentInfo.fullName}`}
                                                                className="thumb-preview"
                                                            />
                                                        )}

                                                    {item.type === "media_upload" &&
                                                        item.rawAnswer?.fileDataUrl &&
                                                        item.rawAnswer?.fileType?.startsWith("video/") && (
                                                            <video
                                                                src={item.rawAnswer.fileDataUrl}
                                                                controls
                                                                className="thumb-video"
                                                            />
                                                        )}
                                                </div>

                                                <div className="submission-grade-control">
                                                    {item.isAuto ? (
                                                        <span className={item.isCorrect ? "tag-ok" : "tag-bad"}>
                                                            {item.earnedPoints}/{item.maxPoints} pts
                                                        </span>
                                                    ) : (
                                                        <label className="points-label">
                                                            Nota:
                                                            <input
                                                                type="number"
                                                                min="0"
                                                                max={item.maxPoints}
                                                                step="0.5"
                                                                value={sub.manualGrades?.[item.questionId] ?? ""}
                                                                onChange={(e) =>
                                                                    onUpdateManualGrade(
                                                                        sub.id,
                                                                        item.questionId,
                                                                        e.target.value === "" ? "" : Number(e.target.value)
                                                                    )
                                                                }
                                                                placeholder="0"
                                                                className="points-input"
                                                            />
                                                            <span>/ {item.maxPoints}</span>
                                                        </label>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                )}
            </section>
        </div>
    );
}