function buildDistractors(prompt, correctText) {
    const cleanPrompt = (prompt || "el tema").trim();
    const cleanCorrect = (correctText || "la respuesta correcta").trim();

    return [
        `Opción incorrecta relacionada con ${cleanPrompt}, pero distinta de "${cleanCorrect}".`,
        `Confusión frecuente sobre ${cleanPrompt} (no aplica en este caso).`,
        `Afirmación incompleta o errónea respecto a ${cleanPrompt}.`,
    ];
}

function getEmbedVideoUrl(url) {
    if (!url) return "";
    const watchMatch = url.match(/youtube\.com\/watch\?v=([^&]+)/);
    if (watchMatch?.[1]) {
        return `https://www.youtube.com/embed/${watchMatch[1]}`;
    }
    const shortMatch = url.match(/youtu\.be\/([^?&]+)/);
    if (shortMatch?.[1]) {
        return `https://www.youtube.com/embed/${shortMatch[1]}`;
    }
    return url;
}

export default function QuestionEditor({
    question,
    index,
    totalQuestions,
    onChangeQuestion,
    onDeleteQuestion,
    onMoveQuestion,
}) {
    const isSectionBlock =
        question.type === "section_text" || question.type === "text_block";
    const questionLabel =
        question.customLabel !== undefined
            ? question.customLabel
            : `Pregunta ${index + 1}`;

    const handleMediaFileUpload = (event) => {
        const file = event.target.files?.[0];
        if (!file) return;

        const mediaType = file.type.startsWith("video/") ? "video" : "image";
        const reader = new FileReader();
        reader.onload = () => {
            if (typeof reader.result === "string") {
                onChangeQuestion(question.id, {
                    media: { type: mediaType, url: reader.result },
                });
            }
        };
        reader.readAsDataURL(file);
    };

    const handleTypeChange = (newType) => {
        if (newType === "section_text") {
            onChangeQuestion(question.id, {
                type: "section_text",
                points: 0,
            });
            return;
        }

        if (newType === "multiple_choice") {
            const baseOptions =
                question.options && question.options.length === 4
                    ? question.options
                    : [
                        { id: "opt-1", text: "Respuesta correcta", isCorrect: true },
                        { id: "opt-2", text: "Distractor 1", isCorrect: false },
                        { id: "opt-3", text: "Distractor 2", isCorrect: false },
                        { id: "opt-4", text: "Distractor 3", isCorrect: false },
                    ];
            const activeCorrect =
                baseOptions.find((opt) => opt.id === question.correctOptionId) ||
                baseOptions[0];

            onChangeQuestion(question.id, {
                type: "multiple_choice",
                points: question.points > 0 ? question.points : 1,
                options: baseOptions,
                correctOptionId: activeCorrect.id,
            });
            return;
        }

        if (newType === "media_upload") {
            onChangeQuestion(question.id, {
                type: "media_upload",
                points: question.points > 0 ? question.points : 1,
                allowedUploadTypes:
                    question.allowedUploadTypes?.length > 0
                        ? question.allowedUploadTypes
                        : ["image", "video", "document"],
            });
            return;
        }

        onChangeQuestion(question.id, {
            type: newType,
            points: question.points > 0 ? question.points : 1,
        });
    };

    const handleGenerateFourOptions = () => {
        const currentOptions =
            question.options && question.options.length === 4
                ? question.options
                : [
                    { id: "opt-1", text: "", isCorrect: true },
                    { id: "opt-2", text: "", isCorrect: false },
                    { id: "opt-3", text: "", isCorrect: false },
                    { id: "opt-4", text: "", isCorrect: false },
                ];

        const currentCorrect =
            currentOptions.find((opt) => opt.id === question.correctOptionId) ||
            currentOptions[0];

        const goodAnswer =
            currentCorrect.text && currentCorrect.text.trim() !== ""
                ? currentCorrect.text.trim()
                : "Respuesta correcta";

        const badAnswers = buildDistractors(question.prompt, goodAnswer);

        let badIndex = 0;
        const updatedOptions = currentOptions.map((opt) => {
            if (opt.id === currentCorrect.id) {
                return { ...opt, text: goodAnswer, isCorrect: true };
            }
            const distractorText =
                badAnswers[badIndex] || `Opción incorrecta ${badIndex + 1}`;
            badIndex += 1;
            return { ...opt, text: distractorText, isCorrect: false };
        });

        onChangeQuestion(question.id, {
            options: updatedOptions,
            correctOptionId: currentCorrect.id,
        });
    };

    const handleOptionTextChange = (optionId, text) => {
        const updated = (question.options || []).map((opt) =>
            opt.id === optionId ? { ...opt, text } : opt
        );
        onChangeQuestion(question.id, { options: updated });
    };

    const handleSetCorrectOption = (optionId) => {
        const updated = (question.options || []).map((opt) => ({
            ...opt,
            isCorrect: opt.id === optionId,
        }));
        onChangeQuestion(question.id, {
            options: updated,
            correctOptionId: optionId,
        });
    };

    const handleToggleUploadType = (uploadType) => {
        const current = question.allowedUploadTypes || [];
        const exists = current.includes(uploadType);
        const next = exists
            ? current.filter((item) => item !== uploadType)
            : [...current, uploadType];
        onChangeQuestion(question.id, { allowedUploadTypes: next });
    };

    const mediaUrl = question.media?.url || "";
    const mediaType = question.media?.type || "none";

    return (
        <article className="question-editor-card">
            <div className="question-top-row">
                {isSectionBlock ? (
                    <span className="question-badge">Sección / Indicación</span>
                ) : (
                    <input
                        type="text"
                        value={questionLabel}
                        onChange={(e) =>
                            onChangeQuestion(question.id, { customLabel: e.target.value })
                        }
                        aria-label="Número o etiqueta de la pregunta"
                        placeholder={`Pregunta ${index + 1}`}
                        className="text-input question-badge-input"
                    />
                )}

                <div className="question-controls">
                    <button
                        type="button"
                        onClick={() => onMoveQuestion(index, -1)}
                        disabled={index === 0}
                        className="secondary-btn"
                    >
                        Subir
                    </button>
                    <button
                        type="button"
                        onClick={() => onMoveQuestion(index, 1)}
                        disabled={index === totalQuestions - 1}
                        className="secondary-btn"
                    >
                        Bajar
                    </button>
                    {!isSectionBlock && (
                        <label className="points-label">
                            Puntos:
                            <input
                                type="number"
                                min="1"
                                max="100"
                                value={question.points}
                                onChange={(e) =>
                                    onChangeQuestion(question.id, {
                                        points: Math.max(1, Number(e.target.value) || 1),
                                    })
                                }
                                className="points-input"
                            />
                        </label>
                    )}
                    <button
                        type="button"
                        onClick={() => onDeleteQuestion(question.id)}
                        className="danger-btn"
                    >
                        Eliminar
                    </button>
                </div>
            </div>
            {isSectionBlock ? (
                <div className="question-main-grid">
                    <label className="field-label">
                        Sección o indicación (solo texto)
                        <textarea
                            rows="3"
                            value={question.prompt}
                            onChange={(e) =>
                                onChangeQuestion(question.id, { prompt: e.target.value })
                            }
                            placeholder="Escribe aquí el título de sección o las indicaciones..."
                            className="text-input"
                        />
                    </label>

                    <label className="field-label">
                        Tipo de bloque
                        <select
                            value={question.type}
                            onChange={(e) => handleTypeChange(e.target.value)}
                            className="select-input"
                        >
                            <option value="section_text">
                                Sección / Indicación (solo texto)
                            </option>
                            <option value="short_text">Pregunta: Respuesta corta</option>
                            <option value="long_text">Pregunta: Respuesta larga</option>
                            <option value="multiple_choice">
                                Pregunta: Opción múltiple (1 buena + 3 malas)
                            </option>
                            <option value="media_upload">
                                Pregunta: Alumno sube video, archivo o captura
                            </option>
                        </select>
                    </label>
                </div>
            ) : (
                <div className="question-main-grid">
                    <label className="field-label">
                        Enunciado de la pregunta
                        <input
                            type="text"
                            value={question.prompt}
                            onChange={(e) =>
                                onChangeQuestion(question.id, { prompt: e.target.value })
                            }
                            placeholder="Escribe aquí tu pregunta..."
                            className="text-input"
                        />
                    </label>

                    <label className="field-label">
                        Tipo de bloque
                        <select
                            value={question.type}
                            onChange={(e) => handleTypeChange(e.target.value)}
                            className="select-input"
                        >
                            <option value="short_text">Respuesta corta</option>
                            <option value="long_text">Respuesta larga</option>
                            <option value="multiple_choice">
                                Opción múltiple (1 buena + 3 malas)
                            </option>
                            <option value="media_upload">
                                Alumno sube video, archivo o captura
                            </option>
                            <option value="section_text">
                                Sección / Indicación (solo texto)
                            </option>
                        </select>
                    </label>
                </div>
            )}

            <div className="media-reference-box">
                <div className="media-header">
                    <strong>
                        {isSectionBlock
                            ? "Recurso de apoyo para la sección o indicación"
                            : "Recurso de apoyo (Foto o Video para basar la pregunta)"}
                    </strong>
                    <div className="media-actions">
                        <select
                            value={mediaType}
                            onChange={(e) =>
                                onChangeQuestion(question.id, {
                                    media: { type: e.target.value, url: mediaUrl },
                                })
                            }
                            className="select-input compact-select"
                        >
                            <option value="none">Sin foto ni video</option>
                            <option value="image">Foto / Imagen</option>
                            <option value="video">Video (YouTube, enlace o archivo)</option>
                        </select>

                        <label className="upload-btn">
                            Subir foto o video
                            <input
                                type="file"
                                accept="image/*,video/*"
                                onChange={handleMediaFileUpload}
                                hidden
                            />
                        </label>
                    </div>
                </div>

                {mediaType !== "none" && (
                    <>
                        <input
                            type="text"
                            value={mediaUrl}
                            onChange={(e) =>
                                onChangeQuestion(question.id, {
                                    media: { type: mediaType, url: e.target.value },
                                })
                            }
                            placeholder={
                                mediaType === "video"
                                    ? "Pega un enlace de YouTube, URL de video o sube un archivo de video"
                                    : "Pega la URL de una imagen o sube una foto"
                            }
                            className="text-input"
                        />

                        {mediaUrl && mediaType === "image" && (
                            <div className="media-preview">
                                <img
                                    src={mediaUrl}
                                    alt={`Recurso visual de ${questionLabel || "sección"}`}
                                    className="preview-img"
                                />
                            </div>
                        )}

                        {mediaUrl && mediaType === "video" && (
                            <div className="media-preview">
                                {mediaUrl.includes("youtube.com") ||
                                    mediaUrl.includes("youtu.be") ? (
                                    <iframe
                                        src={getEmbedVideoUrl(mediaUrl)}
                                        title={`Video de ${questionLabel || "sección"}`}
                                        className="preview-video-frame"
                                        allowFullScreen
                                    />
                                ) : (
                                    <video src={mediaUrl} controls className="preview-video" />
                                )}
                            </div>
                        )}
                    </>
                )}
            </div>

            {!isSectionBlock && question.type === "multiple_choice" && (
                <div className="mcq-builder-box">
                    <div className="mcq-header">
                        <div>
                            <strong>Opciones (1 correcta y 3 incorrectas)</strong>
                            <p className="helper-text">
                                Marca cuál es la opción buena y haz clic en generar para armar 3
                                opciones malas y luego editarlas a tu gusto.
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={handleGenerateFourOptions}
                            className="primary-btn"
                        >
                            Generar 1 buena + 3 malas
                        </button>
                    </div>

                    <div className="options-list">
                        {(question.options || []).map((opt, optIdx) => {
                            const isCorrect = opt.id === question.correctOptionId;
                            return (
                                <div
                                    key={opt.id}
                                    className={`option-row ${isCorrect ? "option-correct" : "option-wrong"}`}
                                >
                                    <label className="radio-inline">
                                        <input
                                            type="radio"
                                            name={`correct-${question.id}`}
                                            checked={isCorrect}
                                            onChange={() => handleSetCorrectOption(opt.id)}
                                        />
                                        <span>{isCorrect ? "Buena" : "Mala"}</span>
                                    </label>

                                    <input
                                        type="text"
                                        value={opt.text}
                                        onChange={(e) =>
                                            handleOptionTextChange(opt.id, e.target.value)
                                        }
                                        placeholder={
                                            isCorrect
                                                ? "Escribe la respuesta correcta..."
                                                : `Escribe la opción incorrecta ${optIdx + 1}...`
                                        }
                                        className="text-input"
                                    />
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {!isSectionBlock && question.type === "media_upload" && (
                <div className="upload-config-box">
                    <strong>Tipos de entrega permitidos para el alumno:</strong>
                    <div className="upload-checkboxes">
                        <label className="checkbox-inline">
                            <input
                                type="checkbox"
                                checked={(question.allowedUploadTypes || []).includes("image")}
                                onChange={() => handleToggleUploadType("image")}
                            />
                            Capturas o fotos
                        </label>

                        <label className="checkbox-inline">
                            <input
                                type="checkbox"
                                checked={(question.allowedUploadTypes || []).includes("video")}
                                onChange={() => handleToggleUploadType("video")}
                            />
                            Videos (archivo o enlace)
                        </label>

                        <label className="checkbox-inline">
                            <input
                                type="checkbox"
                                checked={(question.allowedUploadTypes || []).includes("document")}
                                onChange={() => handleToggleUploadType("document")}
                            />
                            Archivos / documentos (PDF, Word, etc.)
                        </label>
                    </div>
                </div>
            )}
        </article>
    );
}